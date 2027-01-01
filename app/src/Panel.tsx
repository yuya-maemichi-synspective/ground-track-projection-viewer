import { useState, type ReactNode } from "react";
import { INPUT_RANGES, MERIDIAN_RANGE, MONOGRAPH_WINDOW_HOURS, type DrawForm } from "./draw";
import { MAPS, type MapId } from "./geo/maps";
import type { DrawnTrack } from "./render/cell";
import { trackStats } from "./track/build";

/** The analysis behind the map and the speed measures. */
const MONOGRAPH_URL = "https://github.com/yuya-maemichi-synspective/ground-track-projection/blob/HEAD/report.md";

/** The longest step, in seconds, at which the monograph checks that σ_ls barely changes. */
const MONOGRAPH_MAX_STEP_S = 30;

/** The heat map's settings: whether it is shown, its smoothing radius (degrees), and whether all tracks are drawn on it. */
export type HeatSettings = { shown: boolean; sigma: number; tracks: boolean };

/** The smoothing radii offered, in degrees. */
const SMOOTHING = [2, 4, 8];

/** What lies on each map's meridian, as the panel says it. */
const MERIDIAN_NOTES: Record<MapId, string> = {
  lee: "the edge drawn upright at 0° turn, with a singular point at each end,",
  peirce: "one of the four singular points",
};

/** Matches a phone in either orientation, where the panel would hide the map. index.css repeats this query. */
const COMPACT = "(max-width: 640px), (max-height: 480px)";

/**
 * The control panel: map, TLE and window inputs, status, the playback slot and the per-satellite table. It can be
 * collapsed to its toggle button, or on a phone, where it opens collapsed, to the button and the playback slot.
 */
export function Panel({
  form,
  onChange,
  heat,
  onHeat,
  computing,
  status,
  tracks,
  heldMs,
  dt,
  playback,
}: {
  form: DrawForm;
  onChange: (form: DrawForm) => void;
  heat: HeatSettings;
  onHeat: (heat: HeatSettings) => void;
  /** Whether a drawing is being computed; editing the inputs meanwhile replaces that computation. */
  computing: boolean;
  status: string;
  tracks: readonly DrawnTrack[];
  /** The length of the held range the tracks and their speed figures cover, in ms. */
  heldMs: number;
  /** The step of the drawing, in seconds. */
  dt: number;
  playback: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(() => matchMedia(COMPACT).matches);
  const field = (key: Exclude<keyof DrawForm, "meridians" | "turns">) => ({
    value: form[key],
    onChange: (e: { target: { value: string } }) => onChange({ ...form, [key]: e.target.value }),
  });

  return (
    <aside id="panel" className={collapsed ? "collapsed" : undefined}>
      <button id="toggle" type="button" aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}>
        {collapsed ? "Show controls" : "Hide controls"}
      </button>
      <h1>Ground tracks</h1>
      <p className="lead">Paste TLEs. Drag the map; it repeats without a seam, so no track is ever cut.</p>
      <label htmlFor="projection">Map projection</label>
      <select id="projection" {...field("map")}>
        {(Object.keys(MAPS) as MapId[]).map((id) => (
          <option key={id} value={id}>
            {MAPS[id].name}
          </option>
        ))}
      </select>
      <div className="fields">
        <label htmlFor="meridian">Meridian</label>
        <input
          id="meridian"
          type="number"
          min={MERIDIAN_RANGE[0]}
          max={MERIDIAN_RANGE[1]}
          step="5"
          aria-describedby="meridian-note"
          value={form.meridians[form.map]}
          onChange={(e) => onChange({ ...form, meridians: { ...form.meridians, [form.map]: e.target.value } })}
        />
        <span>°E</span>
        <label htmlFor="turn">Turn</label>
        <select
          id="turn"
          value={form.turns[form.map]}
          onChange={(e) => onChange({ ...form, turns: { ...form.turns, [form.map]: Number(e.target.value) } })}
        >
          {MAPS[form.map].turns.map((t) => (
            <option key={t} value={t}>
              {t}°
            </option>
          ))}
        </select>
        <span>CCW</span>
      </div>
      <p id="meridian-note" className="note">
        The meridian turns the globe under the map: {MERIDIAN_NOTES[form.map]} is at this longitude (west is negative; default{" "}
        {MAPS[form.map].meridian}). The turn rotates the drawing counter-clockwise.
      </p>
      <label className="check">
        <input type="checkbox" checked={heat.shown} onChange={(e) => onHeat({ ...heat, shown: e.target.checked })} />
        Fleet density
      </label>
      {heat.shown && (
        <>
          <div className="fields">
            <label htmlFor="sigma">Smoothing</label>
            <select id="sigma" value={heat.sigma} onChange={(e) => onHeat({ ...heat, sigma: Number(e.target.value) })}>
              {SMOOTHING.map((s) => (
                <option key={s} value={s}>
                  {s}°
                </option>
              ))}
            </select>
            <span>on the globe</span>
          </div>
          <label className="check">
            <input type="checkbox" checked={heat.tracks} onChange={(e) => onHeat({ ...heat, tracks: e.target.checked })} />
            Also draw the whole window's tracks
          </label>
          <p className="note">
            The satellites' time per area of the globe over the range held; 1× is the average over the whole globe.
          </p>
        </>
      )}
      <label htmlFor="tle">Two-line elements (name line optional)</label>
      <textarea id="tle" spellCheck={false} {...field("tle")} />
      <label htmlFor="start">Start, RFC 3339 (blank = newest TLE epoch)</label>
      <input id="start" type="text" placeholder="2026-10-15T00:00:00Z" spellCheck={false} {...field("start")} />
      <div className="fields">
        <label htmlFor="hours">Window</label>
        <input
          id="hours"
          type="number"
          min={INPUT_RANGES.hours[0]}
          max={INPUT_RANGES.hours[1]}
          step="0.5"
          {...field("hours")}
        />
        <span>h</span>
        <label htmlFor="dt">Step</label>
        <input id="dt" type="number" min={INPUT_RANGES.dt[0]} max={INPUT_RANGES.dt[1]} step="1" {...field("dt")} />
        <span>s</span>
        <label htmlFor="tick">Marks every</label>
        <input
          id="tick"
          type="number"
          min={INPUT_RANGES.markMinutes[0]}
          max={INPUT_RANGES.markMinutes[1]}
          step="1"
          {...field("markMinutes")}
        />
        <span>min</span>
      </div>
      <p id="status" aria-live="polite" aria-busy={computing}>
        {computing ? "Computing…" : status}
      </p>
      {playback}
      {tracks.length > 0 && (
        <table id="results">
          <thead>
            <tr>
              <th></th>
              <th>Satellite</th>
              <th>Incl.</th>
              <th>σ ln s</th>
              <th>CVε</th>
            </tr>
          </thead>
          <tbody>
            {tracks.map((t, i) => {
              const stats = trackStats(t);
              return (
                <tr key={i}>
                  <td className="sw">
                    <span style={{ background: t.color }} />
                  </td>
                  <td>{t.name}</td>
                  <td>{t.inclination.toFixed(1)}°</td>
                  <td>{stats.sigmaLs.toFixed(3)}</td>
                  <td>{stats.cvEps.toFixed(3)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {tracks.length > 0 && (heldMs < MONOGRAPH_WINDOW_HOURS * 3600_000 || dt > MONOGRAPH_MAX_STEP_S) && (
        <p className="note">
          These figures cover {+(heldMs / 3600_000).toFixed(1)} h at {dt} s steps. The{" "}
          <a href={MONOGRAPH_URL} target="_blank" rel="noreferrer">
            monograph
          </a>{" "}
          scores {MONOGRAPH_WINDOW_HOURS} h and checks its values only at steps up to {MONOGRAPH_MAX_STEP_S} s, so these
          figures are not comparable with the monograph's.
        </p>
      )}
      <p className="note">
        σ ln s is the standard deviation of the log of the apparent speed of the drawn point over every step; CVε is
        the coefficient of variation of that speed over the steps more than 1° from the four singular points. Lower is
        more uniform. Marks are equal time intervals, so even spacing means even apparent speed.
      </p>
    </aside>
  );
}
