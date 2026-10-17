import { useState, type ReactNode } from "react";
import { INPUT_RANGES, type DrawForm } from "./draw";
import type { DrawnTrack } from "./render/cell";

/**
 * The control panel: TLE and window inputs, the draw button, status, the playback slot and the per-satellite
 * table. It can be collapsed to its toggle button.
 */
export function Panel({
  form,
  onChange,
  onDraw,
  computing,
  status,
  tracks,
  playback,
}: {
  form: DrawForm;
  onChange: (form: DrawForm) => void;
  onDraw: () => void;
  /** Whether a drawing is being computed; drawing again meanwhile replaces that computation. */
  computing: boolean;
  status: string;
  tracks: readonly DrawnTrack[];
  playback: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const field = (key: keyof DrawForm) => ({
    value: form[key],
    onChange: (e: { target: { value: string } }) => onChange({ ...form, [key]: e.target.value }),
  });

  return (
    <aside id="panel" className={collapsed ? "collapsed" : undefined}>
      <button id="toggle" type="button" aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}>
        {collapsed ? "Show controls" : "Hide controls"}
      </button>
      <h1>Ground tracks, Peirce quincuncial tiling</h1>
      <p className="lead">Paste TLEs. Drag the map; it repeats without a seam, so no track is ever cut.</p>
      <label htmlFor="tle">Two-line elements (name line optional)</label>
      <textarea id="tle" spellCheck={false} {...field("tle")} />
      <label htmlFor="start">Start, RFC 3339 (blank = newest TLE epoch)</label>
      <input id="start" type="text" placeholder="2026-10-15T00:00:00Z" spellCheck={false} {...field("start")} />
      <div className="row">
        <div>
          <label htmlFor="hours">Window, hours</label>
          <input
            id="hours"
            type="number"
            min={INPUT_RANGES.hours[0]}
            max={INPUT_RANGES.hours[1]}
            step="0.5"
            {...field("hours")}
          />
        </div>
        <div>
          <label htmlFor="dt">Step, seconds</label>
          <input id="dt" type="number" min={INPUT_RANGES.dt[0]} max={INPUT_RANGES.dt[1]} step="1" {...field("dt")} />
        </div>
        <div>
          <label htmlFor="tick">Marks every, min</label>
          <input
            id="tick"
            type="number"
            min={INPUT_RANGES.markMinutes[0]}
            max={INPUT_RANGES.markMinutes[1]}
            step="1"
            {...field("markMinutes")}
          />
        </div>
      </div>
      <button id="run" type="button" aria-busy={computing} onClick={onDraw}>
        {computing ? "Computing…" : "Draw tracks"}
      </button>
      <p id="status">{status}</p>
      {playback}
      {tracks.length > 0 && (
        <table id="results">
          <thead>
            <tr>
              <th></th>
              <th>Satellite</th>
              <th>Incl.</th>
              <th>Speed CV</th>
              <th>Max/min</th>
            </tr>
          </thead>
          <tbody>
            {tracks.map((t, i) => (
              <tr key={i}>
                <td className="sw">
                  <span style={{ background: t.color }} />
                </td>
                <td>{t.name}</td>
                <td>{t.inclination.toFixed(1)}°</td>
                <td>{t.stats.cv.toFixed(3)}</td>
                <td>{t.stats.ratio.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="note">
        Speed CV is the coefficient of variation of the apparent speed of the drawn point at the chosen step; lower is
        more uniform. Marks are equal time intervals, so even spacing means even apparent speed.
      </p>
    </aside>
  );
}
