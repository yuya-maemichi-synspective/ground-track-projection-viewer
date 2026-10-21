import { useCallback, useEffect, useRef, useState } from "react";

const SPEEDS = [1, 10, 60, 600];

/**
 * Time slider, play/pause and speed for one drawing; the slider spans its held range, from `fromMs` to `untilMs`
 * (Unix ms), whose ends may move right. The current time lives in a ref and is written to the slider and the clock
 * text imperatively each frame; React state holds only whether it plays. The speed is controlled by the parent.
 * Remount (change the key) for a new drawing.
 */
export function Playback({
  fromMs,
  untilMs,
  speed,
  onSpeed,
  onTime,
}: {
  fromMs: number;
  untilMs: number;
  speed: number;
  onSpeed: (speed: number) => void;
  onTime: (ms: number) => void;
}) {
  const [playing, setPlaying] = useState(false);
  // The current time (Unix ms); it starts at the range start of the drawing this is mounted for.
  const now = useRef(fromMs);
  const slider = useRef<HTMLInputElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const span = untilMs - fromMs;

  const setNow = useCallback(
    (ms: number) => {
      now.current = Math.max(fromMs, Math.min(untilMs, ms));
      // A window of one step has no span until its range is extended.
      slider.current!.value = String(span ? Math.round((1000 * (now.current - fromMs)) / span) : 0);
      // Always three subsecond digits, so the text keeps its width while the clock runs.
      clock.current!.textContent = new Date(now.current).toISOString();
      onTime(now.current);
    },
    [fromMs, untilMs, span, onTime],
  );

  // Keeps the time when the held range moves: the slider then spans another range.
  useEffect(() => setNow(now.current), [setNow]);

  useEffect(() => {
    if (!playing) return;
    let last = 0;
    let id = 0;
    const frame = (ts: number) => {
      setNow(now.current + (last ? ts - last : 0) * speed);
      last = ts;
      if (now.current >= untilMs) setPlaying(false);
      else id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [playing, speed, untilMs, setNow]);

  const togglePlay = () => {
    if (!playing && now.current >= untilMs) now.current = fromMs;
    setPlaying(!playing);
  };

  return (
    <div id="playback">
      <input
        id="slider"
        ref={slider}
        type="range"
        min="0"
        max="1000"
        step="1"
        defaultValue="0"
        aria-label="Time"
        onInput={(e) => {
          setPlaying(false);
          setNow(fromMs + (span * Number(e.currentTarget.value)) / 1000);
        }}
      />
      <div className="row pb">
        <button id="play" type="button" className="small" onClick={togglePlay}>
          {playing ? "Pause" : "Play"}
        </button>
        <select id="speed" aria-label="Playback speed" value={speed} onChange={(e) => onSpeed(Number(e.target.value))}>
          {SPEEDS.map((s) => (
            <option key={s} value={s}>
              {s}×
            </option>
          ))}
        </select>
        <span id="clock" ref={clock} />
      </div>
    </div>
  );
}
