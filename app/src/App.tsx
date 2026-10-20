import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { appendChunk, finishDrawing, INITIAL_FORM, readForm, startDrawing, type Drawing, type DrawRequest } from "./draw";
import { createDrawClient, type DrawClient } from "./drawClient";
import { MapCanvas, type MapHandle } from "./MapCanvas";
import { Panel } from "./Panel";
import { Playback } from "./Playback";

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
  const showTime = useCallback((ms: number) => map.current?.showTime(ms), []);

  // A computation keeps the previous tracks on the map until its first chunk arrives, and the drawing grows by a
  // chunk at a time from then on; a newer request supersedes a running one, whose parts then stop arriving.
  const compute = useCallback((request: DrawRequest) => {
    const c = client.current;
    if (!c) return;
    const id = ++lastId.current;
    startTransition(async () => {
      let building: Drawing | null = null;
      // Not a transition: one started while this async action is pending would be committed with the action, at
      // its end, so no chunk would show before the last.
      const show = (d: Drawing) => setDrawn({ ...d, id });
      try {
        const end = await c.draw(request, (part) => {
          if (part.kind === "start") building = startDrawing(part);
          else show((building = appendChunk(building!, part)));
        });
        if (!end) return;
        const done = finishDrawing(building!);
        startTransition(() => {
          setStatus(end.status);
          setDrawn({ ...done, id });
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

  return (
    <>
      <MapCanvas ref={map} tracks={drawn?.tracks ?? []} />
      <Panel
        form={form}
        onChange={setForm}
        computing={computing}
        status={status}
        tracks={drawn?.tracks ?? []}
        playback={
          drawn &&
          drawn.tracks.length > 0 && (
            <Playback
              key={drawn.id}
              t0ms={drawn.t0ms}
              spanSec={drawn.spanSec}
              speed={speed}
              onSpeed={setSpeed}
              onTime={showTime}
            />
          )
        }
      />
    </>
  );
}
