import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  aheadMs,
  appendChunk,
  extensionTarget,
  retain,
  INITIAL_FORM,
  readForm,
  startDrawing,
  type Drawing,
  type DrawRequest,
} from "./draw";
import { createDrawClient, type DrawClient } from "./drawClient";
import { MAPS, orientedMap, type MapId, type Orientation } from "./geo/maps";
import type { Heat } from "./heat";
import { createHeatClient, type HeatClient } from "./heatClient";
import { HeatLegend, type LegendHandle } from "./HeatLegend";
import { MapCanvas, type MapHandle } from "./MapCanvas";
import { Panel, type HeatSettings } from "./Panel";
import { Playback } from "./Playback";
import type { HeatReading } from "./render/heat";
import { hasPoints } from "./track/build";
import { countBins } from "./track/occupancy";

// The map, its orientation and the step, in seconds, of the request the drawing was computed for.
type Drawn = Drawing & { id: number; map: MapId; orientation: Orientation; dt: number };

/** How long input must pause before the tracks are redrawn, in ms. */
const REDRAW_DELAY_MS = 300;

/** The viewer: the map canvas under the control panel. The sample TLEs are drawn on load. */
export default function App() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [drawn, setDrawn] = useState<Drawn | null>(null);
  // Kept here rather than in Playback, which remounts per drawing, so the chosen speed survives a redraw.
  const [speed, setSpeed] = useState(60);
  const [heatSettings, setHeatSettings] = useState<HeatSettings>({ shown: false, sigma: 4, tracks: false });
  // The newest heat map and the id of the drawing it was computed for.
  const [heat, setHeat] = useState<{ id: number; heat: Heat } | null>(null);
  const heatClient = useRef<HeatClient | null>(null);
  const legend = useRef<LegendHandle>(null);
  const [status, setStatus] = useState("");
  const [computing, startTransition] = useTransition();
  const client = useRef<DrawClient | null>(null);
  const lastId = useRef(0);
  const map = useRef<MapHandle>(null);
  // The drawing being extended, how far ahead of the clock its range is kept and how far it has been asked to
  // reach; null until a computation's first chunk arrives.
  const extension = useRef<{ id: number; aheadMs: number; askedMs: number } | null>(null);
  // Called with the id of the drawing whose clock it is, so the clock of a drawing being replaced, which may run
  // a frame more before its Playback unmounts, asks the new computation for nothing and drops nothing from it.
  const showTime = useCallback((id: number, ms: number) => {
    map.current?.showTime(ms);
    setDrawn((prev) => (prev?.id === id ? retain(prev, ms) : prev));
    const x = extension.current;
    const target = x?.id === id ? extensionTarget(ms, x.aheadMs, x.askedMs) : null;
    if (x && target !== null) {
      x.askedMs = target;
      client.current?.ensure(target);
    }
  }, []);

  // A computation keeps the previous tracks on the map until its first chunk arrives, and the drawing grows by a
  // chunk at a time from then on; a newer request supersedes a running one, whose parts then stop arriving. Each
  // chunk is appended to the drawing as held, which drops may have trimmed since the last one.
  const compute = useCallback((request: DrawRequest) => {
    const c = client.current;
    if (!c) return;
    const id = ++lastId.current;
    extension.current = null;
    startTransition(async () => {
      let start: Drawing | null = null;
      let ahead = 0;
      try {
        const end = await c.draw(request, (part) => {
          if (part.kind === "start") {
            start = startDrawing(part);
            ahead = aheadMs(part.heads);
            return;
          }
          const opened = start!;
          if (extension.current?.id !== id) extension.current = { id, aheadMs: ahead, askedMs: 0 };
          // Not a transition: one started while this async action is pending would be committed with the action,
          // at its end, so no chunk would show before the last.
          setDrawn((prev) => ({
            ...appendChunk(prev?.id === id ? prev : opened, part),
            id,
            map: request.map,
            orientation: request.orientation,
            dt: request.dt,
          }));
        });
        if (!end) return;
        startTransition(() => setStatus(end.status));
      } catch (e) {
        startTransition(() => setStatus((e as Error).message));
      }
    });
  }, []);

  // The initial form is drawn as soon as the client exists rather than after the redraw delay: no typing is
  // pausing yet.
  useEffect(() => {
    const c = createDrawClient();
    client.current = c;
    const r = readForm(INITIAL_FORM);
    if (r.ok) compute(r.request);
    return () => {
      c.dispose();
      client.current = null;
    };
  }, [compute]);

  // Redraws once typing pauses. Input that cannot be read stops the computation for the input before it, whose
  // drawing would no longer match the panel, and keeps the previous tracks on the map.
  useEffect(() => {
    // Every edit makes a new form object, so only the untouched initial form, drawn above, is the same object.
    if (form === INITIAL_FORM) return;
    const timer = setTimeout(() => {
      const r = readForm(form);
      if (r.ok) return compute(r.request);
      client.current?.cancel();
      setStatus(r.status);
    }, REDRAW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [form, compute]);

  // Only the satellites with something drawn; one that never propagates is named in the status instead.
  const shown = useMemo(() => drawn?.tracks.filter(hasPoints) ?? [], [drawn]);
  // A trimmed track has had points, so the clock keeps running even after drops leave nothing to draw.
  const playable = drawn?.tracks.some((t) => t.trimmed || hasPoints(t)) ?? false;
  // The map of the drawing, not of the form: until a drawing's first chunk arrives, the map before it stays.
  const mapId = drawn?.map ?? INITIAL_FORM.map;
  const { meridian, turn } = drawn?.orientation ?? MAPS[mapId];
  const drawnMap = useMemo(() => orientedMap(mapId, { meridian, turn }), [mapId, meridian, turn]);
  const drawnId = drawn?.id ?? 0;
  // Computed once the window is, since the density of a part of it would mislead, and again as the held range moves.
  // It stays computed for its drawing while hidden, but is not kept up to date.
  const { shown: heatShown, sigma } = heatSettings;
  useEffect(() => {
    if (!heatShown || computing || !shown.length) return;
    const client = (heatClient.current ??= createHeatClient());
    client.request(
      () => ({
        map: mapId,
        orientation: { meridian, turn },
        counts: countBins(shown.flatMap((t) => t.chunks)),
        sigma,
      }),
      (h) => setHeat({ id: drawnId, heat: h }),
    );
  }, [heatShown, sigma, computing, shown, mapId, meridian, turn, drawnId]);
  useEffect(
    () => () => {
      heatClient.current?.dispose();
      heatClient.current = null;
    },
    [],
  );
  const drawnHeat = heatShown && heat?.id === drawnId ? heat.heat : null;
  const onReading = useCallback((r: HeatReading | null) => legend.current?.showReading(r), []);
  const heldMs = drawn ? drawn.untilMs - drawn.fromMs : 0;
  const onTime = useCallback((ms: number) => showTime(drawnId, ms), [showTime, drawnId]);

  return (
    <>
      <MapCanvas
        ref={map}
        map={drawnMap}
        tracks={shown}
        heat={drawnHeat}
        fadedTracks={!heatShown || heatSettings.tracks}
        onReading={onReading}
      />
      {heatShown && <HeatLegend ref={legend} satellites={shown.length} heldMs={heldMs} computing={!drawnHeat} />}
      <Panel
        form={form}
        onChange={setForm}
        heat={heatSettings}
        onHeat={setHeatSettings}
        computing={computing}
        status={status}
        tracks={shown}
        heldMs={heldMs}
        dt={drawn?.dt ?? 0}
        playback={
          drawn &&
          playable && (
            <Playback
              key={drawn.id}
              fromMs={drawn.fromMs}
              untilMs={drawn.untilMs}
              speed={speed}
              onSpeed={setSpeed}
              onTime={onTime}
            />
          )
        }
      />
    </>
  );
}
