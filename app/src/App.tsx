import { useCallback, useRef, useState } from "react";
import { drawTracks, INITIAL_FORM, type DrawResult } from "./draw";
import { MapCanvas, type MapHandle } from "./MapCanvas";
import { Panel } from "./Panel";
import { Playback } from "./Playback";

type Drawn = Extract<DrawResult, { ok: true }> & { id: number };

/** The viewer: the map canvas under the control panel. The sample TLEs are drawn on load. */
export default function App() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [drawn, setDrawn] = useState<Drawn | null>(() => {
    const r = drawTracks(INITIAL_FORM);
    return r.ok ? { ...r, id: 0 } : null;
  });
  // Kept here rather than in Playback, which remounts per drawing, so the chosen speed survives a redraw.
  const [speed, setSpeed] = useState(60);
  const [status, setStatus] = useState(() => drawn?.status ?? "");
  const map = useRef<MapHandle>(null);
  const showTime = useCallback((ms: number) => map.current?.showTime(ms), []);

  const onDraw = () => {
    const r = drawTracks(form);
    setStatus(r.status);
    // A failed request keeps the previous tracks on the map.
    if (r.ok) setDrawn({ ...r, id: (drawn?.id ?? 0) + 1 });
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
