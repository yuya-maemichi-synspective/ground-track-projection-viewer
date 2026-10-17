import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { INITIAL_FORM, readForm, type Drawing, type DrawRequest } from "./draw";
import { createDrawClient, type DrawClient } from "./drawClient";
import { MapCanvas, type MapHandle } from "./MapCanvas";
import { Panel } from "./Panel";
import { Playback } from "./Playback";

type Drawn = Drawing & { id: number };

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

  useEffect(() => {
    client.current = createDrawClient();
    const r = readForm(INITIAL_FORM);
    if (r.ok) compute(r.request);
    return () => {
      client.current?.dispose();
      client.current = null;
    };
  }, [compute]);

  const onDraw = () => {
    const r = readForm(form);
    // A failed read keeps the previous tracks on the map and starts no computation.
    if (r.ok) compute(r.request);
    else setStatus(r.status);
  };

  return (
    <>
      <MapCanvas ref={map} tracks={drawn?.tracks ?? []} />
      <Panel
        form={form}
        onChange={setForm}
        onDraw={onDraw}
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
