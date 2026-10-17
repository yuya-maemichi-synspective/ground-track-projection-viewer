import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { INITIAL_FORM, readForm, type Drawing, type DrawRequest } from "./draw";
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
  const map = useRef<MapHandle>(null);
  const showTime = useCallback((ms: number) => map.current?.showTime(ms), []);

  // A computation keeps the previous tracks on the map until its drawing arrives; a newer request supersedes a
  // running one, whose drawing then never arrives.
  const compute = useCallback((request: DrawRequest) => {
    const c = client.current;
    if (!c) return;
    startTransition(async () => {
      try {
        const d = await c.draw(request);
        if (!d) return;
        startTransition(() => {
          setStatus(d.status);
          setDrawn((prev) => ({ ...d, id: (prev?.id ?? 0) + 1 }));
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
