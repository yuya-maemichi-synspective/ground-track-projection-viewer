import type { SatRec } from "satellite.js";
import { peirce, type Point } from "../geo/peirce";
import { splitAtCuts } from "../geo/pieces";
import { epochMs, inclinationDeg, propagate, toSatRec } from "../orbit/propagate";
import { parseTle, SAMPLE_TLE } from "../orbit/tle";
import { timeMarks } from "./marks";
import { speedStats, type SpeedStats } from "./stats";

/** Propagation window: start (Unix ms), length (hours), step (seconds) and mark interval (seconds). */
export type Window = { t0ms: number; hours: number; dt: number; markInterval: number };

/** One satellite's track, in base-square coordinates, ready to draw under the tile transforms. */
export type Track = {
  name: string;
  rec: SatRec;
  inclination: number;
  /** The track split at cuts; each piece stays inside the base square. */
  pieces: Point[][];
  /** Positions at equal time intervals from the window start. */
  marks: Point[];
  /** Position at the first propagated sample. */
  start: Point | null;
  stats: SpeedStats;
};

/** Propagates one satellite over the window and assembles its track, or returns null if no point propagated. */
export function buildTrack(name: string, rec: SatRec, w: Window): Track | null {
  const samples = propagate(rec, w.t0ms, w.hours, w.dt);
  if (!samples.points.length) return null;
  const pieces = splitAtCuts(samples.points);
  const marks = timeMarks(samples, w.markInterval).flatMap(([lon, lat]) => {
    const p = peirce(lon, lat);
    return p ? [p] : [];
  });
  const start = samples.points.map(([lon, lat]) => peirce(lon, lat)).find((p) => p !== null) ?? null;
  return { name, rec, inclination: inclinationDeg(rec), pieces, marks, start, stats: speedStats(pieces, w.dt) };
}

/** The default window start: the newest epoch among the element sets. */
export const newestEpochMs = (recs: readonly SatRec[]): number => Math.max(...recs.map(epochMs));

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest;
  const recs = parseTle(SAMPLE_TLE).map((t) => toSatRec(t) as SatRec);
  const w: Window = { t0ms: newestEpochMs(recs), hours: 3, dt: 10, markInterval: 600 };

  describe("buildTrack", () => {
    it("builds a track for every sample satellite", () => {
      for (const rec of recs) {
        const tr = buildTrack("x", rec, w)!;
        expect(tr.pieces.length).toBeGreaterThan(0);
        expect(tr.start).toEqual(tr.pieces[0][0]);
        expect(tr.stats.cv).toBeGreaterThan(0);
      }
    });

    it("places one mark per interval over the window", () => {
      expect(buildTrack("x", recs[0], w)!.marks).toHaveLength(18);
    });

    it("splits a sun-synchronous track at the cuts about 2.5 times per orbit", () => {
      // 3 h is about 1.9 revolutions at 15 rev/day.
      const n = buildTrack("x", recs[0], w)!.pieces.length - 1;
      expect(n).toBeGreaterThanOrEqual(3);
      expect(n).toBeLessThanOrEqual(7);
    });
  });
}
