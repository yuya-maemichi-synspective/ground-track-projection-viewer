import type { SatRec } from "satellite.js";
import { peirce, type Point } from "../geo/peirce";
import { splitAtCutsIndexed } from "../geo/pieces";
import { epochMs, inclinationDeg, propagate, toSatRec } from "../orbit/propagate";
import { parseTle, SAMPLE_TLE } from "../orbit/tle";
import { timeMarks } from "./marks";
import { speedStats, type SpeedStats } from "./stats";

/** Propagation window: start (Unix ms), length (hours), step (seconds) and mark interval (seconds). */
export type Window = { t0ms: number; hours: number; dt: number; markInterval: number };

/** A run of a track inside the base square, with the time (Unix ms) of each of its points. */
export type Piece = { points: Point[]; t: number[] };

/** A time mark in base-square coordinates, with its time (Unix ms). */
export type Mark = { at: Point; t: number };

/** One satellite's track, in base-square coordinates, ready to draw under the tile transforms. */
export type Track = {
  name: string;
  rec: SatRec;
  inclination: number;
  /** The track split at cuts; each piece stays inside the base square. */
  pieces: Piece[];
  /** Positions at equal time intervals from the window start. */
  marks: Mark[];
  /** Position at the first propagated sample. */
  start: Point | null;
  stats: SpeedStats;
};

/** Propagates one satellite over the window and assembles its track, or returns null if no point propagated. */
export function buildTrack(name: string, rec: SatRec, w: Window): Track | null {
  const samples = propagate(rec, w.t0ms, w.hours, w.dt);
  if (!samples.points.length) return null;
  const ms = (t: number) => w.t0ms + t * 1000;
  const pieces = splitAtCutsIndexed(samples.points).map(({ points, first }) => ({
    points,
    t: points.map((_, i) => ms(samples.t[first + i])),
  }));
  const marks = timeMarks(samples, w.markInterval).flatMap(({ at: [lon, lat], t }) => {
    const p = peirce(lon, lat);
    return p ? [{ at: p, t: ms(t) }] : [];
  });
  const start = samples.points.map(([lon, lat]) => peirce(lon, lat)).find((p) => p !== null) ?? null;
  return { name, rec, inclination: inclinationDeg(rec), pieces, marks, start, stats: speedStats(pieces.map((p) => p.points), w.dt) };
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
        expect(tr.start).toEqual(tr.pieces[0].points[0]);
        expect(tr.stats.cv).toBeGreaterThan(0);
      }
    });

    it("times every point of every piece in Unix ms", () => {
      const { pieces } = buildTrack("x", recs[0], w)!;
      expect(pieces[0].t[0]).toBe(w.t0ms);
      for (const { points, t } of pieces) {
        expect(t).toHaveLength(points.length);
        for (let i = 1; i < t.length; i++) expect(t[i] - t[i - 1]).toBe(w.dt * 1000);
      }
    });

    it("times every mark in Unix ms at multiples of the interval", () => {
      const { marks } = buildTrack("x", recs[0], w)!;
      expect(marks.map((m) => m.t)).toEqual(marks.map((_, i) => w.t0ms + i * w.markInterval * 1000));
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
