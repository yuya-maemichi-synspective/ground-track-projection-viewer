import { useCallback, useRef, useState } from "react";
import { computeTracks, INITIAL_FORM, readForm, type Drawing } from "./draw";
import { MapCanvas, type MapHandle } from "./MapCanvas";
import { Panel } from "./Panel";
import { Playback } from "./Playback";

type Drawn = Drawing & { id: number };

/** The viewer: the map canvas under the control panel. The sample TLEs are drawn on load. */
export default function App() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [drawn, setDrawn] = useState<Drawn | null>(() => {
    const r = readForm(INITIAL_FORM);
    return r.ok ? { ...computeTracks(r.request), id: 0 } : null;
  });
  // Kept here rather than in Playback, which remounts per drawing, so the chosen speed survives a redraw.
  const [speed, setSpeed] = useState(60);
  const [status, setStatus] = useState(() => drawn?.status ?? "");
  const map = useRef<MapHandle>(null);
  const showTime = useCallback((ms: number) => map.current?.showTime(ms), []);

  const onDraw = () => {
    const r = readForm(form);
    // A failed request keeps the previous tracks on the map.
    if (!r.ok) return setStatus(r.status);
    const d = computeTracks(r.request);
    setStatus(d.status);
    setDrawn({ ...d, id: (drawn?.id ?? 0) + 1 });
  };

  return (
    <>
      <MapCanvas ref={map} tracks={drawn?.tracks ?? []} />
      <Panel
        form={form}
        onChange={setForm}
        onDraw={onDraw}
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
