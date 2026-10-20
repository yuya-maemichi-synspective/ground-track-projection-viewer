import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  aheadMs,
  appendChunk,
  extensionTarget,
  INITIAL_FORM,
  readForm,
  startDrawing,
  type Drawing,
  type DrawRequest,
} from "./draw";
import { createDrawClient, type DrawClient } from "./drawClient";
import { MapCanvas, type MapHandle } from "./MapCanvas";
import { Panel } from "./Panel";
import { Playback } from "./Playback";
import { hasPoints } from "./track/build";

type Drawn = Drawing & { id: number };

/** How long input must pause before the tracks are redrawn, in ms. */
const REDRAW_DELAY_MS = 300;

/** The viewer: the map canvas under the control panel. The sample TLEs are drawn on load. */
export default function App() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [drawn, setDrawn] = useState<Drawn | null>(null);
  // Kept here rather than in Playback, which remounts per drawing, so the chosen speed survives a redraw.
  const [speed, setSpeed] = useState(60);
  const [status, setStatus] = useState("");
  const [computing, startTransition] = useTransition();
  const client = useRef<DrawClient | null>(null);
  const lastId = useRef(0);
  const map = useRef<MapHandle>(null);
  // The drawing being extended, how far ahead of the clock its range is kept and how far it has been asked to
  // reach; null until a computation's first chunk arrives.
  const extension = useRef<{ id: number; aheadMs: number; askedMs: number } | null>(null);
  // Called with the id of the drawing whose clock it is, so the clock of a drawing being replaced, which may run
  // a frame more before its Playback unmounts, asks the new computation for nothing.
  const showTime = useCallback((id: number, ms: number) => {
    map.current?.showTime(ms);
    const x = extension.current;
    const target = x?.id === id ? extensionTarget(ms, x.aheadMs, x.askedMs) : null;
    if (x && target !== null) {
      x.askedMs = target;
      client.current?.ensure(target);
    }
  }, []);

  // A computation keeps the previous tracks on the map until its first chunk arrives, and the drawing grows by a
  // chunk at a time from then on; a newer request supersedes a running one, whose parts then stop arriving.
  const compute = useCallback((request: DrawRequest) => {
    const c = client.current;
    if (!c) return;
    const id = ++lastId.current;
    extension.current = null;
    startTransition(async () => {
      let building: Drawing | null = null;
      let ahead = 0;
      // Not a transition: one started while this async action is pending would be committed with the action, at
      // its end, so no chunk would show before the last.
      const show = (d: Drawing) => setDrawn({ ...d, id });
      try {
        const end = await c.draw(request, (part) => {
          if (part.kind === "start") {
            building = startDrawing(part);
            ahead = aheadMs(part.heads);
            return;
          }
          if (!building!.tracks[0]?.chunks.length) extension.current = { id, aheadMs: ahead, askedMs: 0 };
          show((building = appendChunk(building!, part)));
        });
        if (!end) return;
        // A window with no step shows no chunk, so its drawing replaces the previous tracks only here.
        const empty = building!;
        startTransition(() => {
          setStatus(end.status);
          setDrawn((prev) => (prev?.id === id ? prev : { ...empty, id }));
        });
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
  const drawnId = drawn?.id ?? 0;
  const onTime = useCallback((ms: number) => showTime(drawnId, ms), [showTime, drawnId]);

  return (
    <>
      <MapCanvas ref={map} tracks={shown} />
      <Panel
        form={form}
        onChange={setForm}
        computing={computing}
        status={status}
        tracks={shown}
        playback={
          drawn &&
          shown.length > 0 && (
            <Playback
              key={drawn.id}
              t0ms={drawn.t0ms}
              spanSec={(drawn.untilMs - drawn.t0ms) / 1000}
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
