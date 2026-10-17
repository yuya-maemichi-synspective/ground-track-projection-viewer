import type { SatRec } from "satellite.js";
import { toSatRec } from "./orbit/propagate";
import { parseTle, SAMPLE_TLE, type Tle } from "./orbit/tle";
import { parseRfc3339 } from "./rfc3339";
import { TRACK_COLORS, type DrawnTrack } from "./render/cell";
import { buildTrack, newestEpochMs } from "./track/build";

/** The panel's inputs, as typed. */
export type DrawForm = { tle: string; start: string; hours: string; dt: string; markMinutes: string };

/**
 * A validated drawing request: readable element sets, the window start (Unix ms), its length (hours), the
 * step (seconds) and the mark interval (seconds). It holds only plain data so it can be posted to a worker.
 */
export type DrawRequest = { sats: Tle[]; t0ms: number; hours: number; dt: number; markInterval: number };

/** What reading the panel's inputs produced: a request, or a message saying why the input could not be read. */
export type ReadResult = { ok: true; request: DrawRequest } | { ok: false; status: string };

/** The tracks drawn for a request over its time span (empty when no satellite propagated), and a status message. */
export type Drawing = { tracks: DrawnTrack[]; t0ms: number; spanSec: number; status: string };

/**
 * The range, both ends included, of each numeric input of the panel, in the unit the panel shows: hours, seconds
 * and minutes.
 */
export const INPUT_RANGES = { hours: [0.5, 48], dt: [1, 300], markMinutes: [1, 120] } as const;

/** The panel's initial inputs. */
export const INITIAL_FORM: DrawForm = { tle: SAMPLE_TLE, start: "", hours: "3", dt: "10", markMinutes: "10" };

/** Formats Unix ms as an RFC 3339 date-time in UTC, without milliseconds when they are zero. */
export const formatUtc = (ms: number): string => new Date(ms).toISOString().replace(".000Z", "Z");

/**
 * Reads and validates the panel's inputs. This is cheap, so it runs where the input is typed and an error is
 * reported without starting any computation; on an error the previous tracks should stay.
 */
export function readForm(form: DrawForm): ReadResult {
  const sats = parseTle(form.tle);
  if (!sats.length)
    return {
      ok: false,
      status: 'No TLE found. Each satellite needs a line starting with "1 " followed by a line starting with "2 ".',
    };
  const inRange = (key: keyof typeof INPUT_RANGES) => {
    const v = Number(form[key]);
    return v >= INPUT_RANGES[key][0] && v <= INPUT_RANGES[key][1];
  };
  if (!(inRange("hours") && inRange("dt") && inRange("markMinutes"))) {
    const { hours: h, dt: s, markMinutes: m } = INPUT_RANGES;
    return {
      ok: false,
      status: `Window must be ${h[0]}–${h[1]} h, step ${s[0]}–${s[1]} s and marks every ${m[0]}–${m[1]} min.`,
    };
  }
  const hours = Number(form.hours);
  const dt = Number(form.dt);
  const markInterval = Number(form.markMinutes) * 60;
  const recs: SatRec[] = [];
  for (const sat of sats) {
    const rec = toSatRec(sat);
    if (typeof rec === "string") return { ok: false, status: rec };
    recs.push(rec);
  }
  const startText = form.start.trim();
  const t0ms = startText ? parseRfc3339(startText) : newestEpochMs(recs);
  if (t0ms === null)
    return { ok: false, status: "Start time not understood. Use an RFC 3339 date-time, e.g. 2026-10-15T00:00:00Z." };
  return { ok: true, request: { sats, t0ms, hours, dt, markInterval } };
}

/**
 * Propagates every satellite of a validated request and assembles the colored tracks. When no satellite
 * propagates, the drawing has no tracks and the map should be cleared.
 */
export function computeTracks({ sats, t0ms, hours, dt, markInterval }: DrawRequest): Drawing {
  const tracks: DrawnTrack[] = [];
  let status = "";
  sats.forEach((sat, i) => {
    const tr = buildTrack(sat.name, toSatRec(sat) as SatRec, { t0ms, hours, dt, markInterval });
    if (tr) tracks.push({ ...tr, color: TRACK_COLORS[i % TRACK_COLORS.length] });
    else status = `${sat.name}: propagation produced no points.`;
  });
  const n = tracks.length;
  if (n) status = `${n} track${n > 1 ? "s" : ""} from ${formatUtc(t0ms)}, ${hours} h at ${dt} s steps. Squares mark start points; the map repeats, so each start appears once per period.`;
  return { tracks, t0ms, spanSec: hours * 3600, status };
}

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest;
  const draw = (form: DrawForm) => {
    const r = readForm(form);
    return r.ok ? computeTracks(r.request) : null;
  };

  describe("readForm", () => {
    it("starts the sample at the newest epoch", () => {
      const r = readForm(INITIAL_FORM);
      expect(r.ok && formatUtc(r.request.t0ms)).toBe("2025-11-21T00:00:00Z");
      expect(r.ok && [r.request.hours, r.request.dt, r.request.markInterval]).toEqual([3, 10, 600]);
    });

    it("uses an explicit start time", () => {
      const r = readForm({ ...INITIAL_FORM, start: "2026-10-15T00:00:00Z" });
      expect(r.ok && r.request.t0ms).toBe(Date.parse("2026-10-15T00:00:00Z"));
    });

    it.each([
      { hours: "0.5", dt: "1" },
      { hours: "48", dt: "300" },
      { markMinutes: "1" },
      { markMinutes: "120" },
    ])("accepts %o, at the ends of the ranges", (patch) => {
      expect(readForm({ ...INITIAL_FORM, ...patch }).ok).toBe(true);
    });

    it.each([
      [{ tle: "nothing here" }, /^No TLE found/],
      [{ start: "yesterday" }, /^Start time not understood/],
      [{ start: "2026-10-15" }, /^Start time not understood/],
      [{ hours: "" }, /^Window must be 0\.5–48 h/],
      [{ hours: "0.4" }, /^Window must be 0\.5–48 h/],
      [{ hours: "48.5" }, /^Window must be 0\.5–48 h/],
      [{ dt: "0.5" }, /step 1–300 s/],
      [{ dt: "301" }, /step 1–300 s/],
      [{ markMinutes: "0.5" }, /marks every 1–120 min\.$/],
      [{ markMinutes: "121" }, /marks every 1–120 min\.$/],
    ])("reports %o", (patch, message) => {
      const r = readForm({ ...INITIAL_FORM, ...patch });
      expect(r.ok).toBe(false);
      expect(!r.ok && r.status).toMatch(message);
    });
  });

  describe("computeTracks", () => {
    it("draws the sample", () => {
      const d = draw(INITIAL_FORM)!;
      expect(d.tracks.map((t) => t.color)).toEqual(TRACK_COLORS.slice(0, 3));
      expect(d.spanSec).toBe(10800);
      expect(d.status).toMatch(/^3 tracks from 2025-11-21T00:00:00Z, 3 h at 10 s steps\./);
    });

    it("draws nothing, rather than failing, when no satellite propagates", () => {
      // A drag term of 0.1 brings the orbit down within days, so SGP4 fails a month after the epoch.
      const tle = `SYN-DECAYED
1 00000U          25325.00000000  .00000000  00000-0  10000-0 0    09
2 00000  30.0000 200.0000 0000000   0.0000   0.0000 16.00000000    03`;
      const d = draw({ ...INITIAL_FORM, tle, start: "2025-12-21T00:00:00Z" })!;
      expect(d.tracks).toEqual([]);
      expect(d.status).toBe("SYN-DECAYED: propagation produced no points.");
    });
  });
}
