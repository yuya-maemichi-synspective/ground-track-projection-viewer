import { useCallback, useEffect, useRef, useState } from "react";

const SPEEDS = [1, 10, 60, 600];

/**
 * Time slider, play/pause and speed for one drawn window. The current time lives in a ref and is written to the
 * slider and the clock text imperatively each frame; React state holds only whether it plays. The speed is
 * controlled by the parent. Remount (change the key) for a new window.
 */
export function Playback({
  t0ms,
  spanSec,
  speed,
  onSpeed,
  onTime,
}: {
  t0ms: number;
  spanSec: number;
  speed: number;
  onSpeed: (speed: number) => void;
  onTime: (ms: number) => void;
}) {
  const [playing, setPlaying] = useState(false);
  const now = useRef(0);
  const slider = useRef<HTMLInputElement>(null);
  const clock = useRef<HTMLSpanElement>(null);

  const setNow = useCallback(
    (sec: number) => {
      now.current = Math.max(0, Math.min(spanSec, sec));
      slider.current!.value = String(Math.round((1000 * now.current) / spanSec));
      // Always three subsecond digits, so the text keeps its width while the clock runs.
      clock.current!.textContent = new Date(t0ms + now.current * 1000).toISOString();
      onTime(t0ms + now.current * 1000);
    },
    [t0ms, spanSec, onTime],
  );

  useEffect(() => setNow(0), [setNow]);

  useEffect(() => {
    if (!playing) return;
    let last = 0;
    let id = 0;
    const frame = (ts: number) => {
      setNow(now.current + (last ? (ts - last) / 1000 : 0) * speed);
      last = ts;
      if (now.current >= spanSec) setPlaying(false);
      else id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [playing, speed, spanSec, setNow]);

  const togglePlay = () => {
    if (!playing && now.current >= spanSec) now.current = 0;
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
          setNow((spanSec * Number(e.currentTarget.value)) / 1000);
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
