import type { SatRec } from "satellite.js";
import { peirce, type Point } from "../geo/peirce";
import { splitAtCutsIndexed } from "../geo/pieces";
import { epochMs, inclinationDeg, propagate, toSatRec } from "../orbit/propagate";
import { parseTle, SAMPLE_TLE } from "../orbit/tle";
import { timeMarks } from "./marks";
import { mergeMoments, NO_SPEEDS, speedMoments, speedStats, type SpeedMoments, type SpeedStats } from "./stats";

/** Propagation window: start (Unix ms), length (hours), step (seconds) and mark interval (seconds). */
export type Window = { t0ms: number; hours: number; dt: number; markInterval: number };

/** A run of a track inside the base square, with the time (Unix ms) of each of its points. */
export type Piece = { points: Point[]; t: number[] };

/** A time mark in base-square coordinates, with its time (Unix ms). */
export type Mark = { at: Point; t: number };

/** One satellite's part of a chunk of the window, in base-square coordinates. */
export type TrackChunk = {
  /** Time (Unix ms) of the chunk's first step. */
  from: number;
  /** Time (Unix ms) of the chunk's last step, which is the first step of the next chunk. */
  to: number;
  /** The chunk's samples split at cuts; each piece stays inside the base square. */
  pieces: Piece[];
  /** Positions at equal time intervals from the window start, timed from `from` up to, not including, `to`. */
  marks: Mark[];
  /** Position at the chunk's first sample that propagated and projected, or null if none did. */
  first: Point | null;
  speeds: SpeedMoments;
};

/** What a satellite's track is drawn for, known before any chunk is computed. */
export type TrackHead = { name: string; rec: SatRec; inclination: number };

/** One satellite's track: its head and the chunks held, in time order. */
export type Track = TrackHead & {
  chunks: TrackChunk[];
  /** Whether chunks from the window start have been dropped; the track's start is then no longer drawn. */
  trimmed: boolean;
};

/** The nominal chunk length in seconds; a chunk is this rounded to a whole number of steps. */
export const CHUNK_SEC = 1800;

/** The head of a satellite's track. */
export const trackHead = (name: string, rec: SatRec): TrackHead => ({ name, rec, inclination: inclinationDeg(rec) });

/**
 * The step ranges [from, to] of the window's chunks, in order. The window holds steps 0 to ⌊hours · 3600 / dt⌋ − 1;
 * a range spans CHUNK_SEC rounded to whole steps (at least one), and consecutive ranges share their boundary step.
 */
export function chunkRanges(w: Window): [number, number][] {
  const last = Math.floor((w.hours * 3600) / w.dt) - 1;
  const steps = chunkSteps(w.dt);
  const ranges: [number, number][] = [];
  for (let from = 0; from <= last; from += steps) {
    const to = Math.min(from + steps, last);
    ranges.push([from, to]);
    if (to === last) break;
  }
  return ranges;
}

/**
 * The step ranges of the chunks that continue a computed range ending at step `from` until it reaches `untilMs`
 * (Unix ms): each spans CHUNK_SEC rounded to whole steps, the first starts at `from`, and consecutive ranges
 * share their boundary step. None when the range already reaches `untilMs`.
 */
export function extensionRanges(w: Window, from: number, untilMs: number): [number, number][] {
  const steps = chunkSteps(w.dt);
  const ranges: [number, number][] = [];
  for (let a = from; w.t0ms + a * w.dt * 1000 < untilMs; a += steps) ranges.push([a, a + steps]);
  return ranges;
}

/** Steps per chunk: CHUNK_SEC rounded to whole steps of dt seconds, at least one. */
const chunkSteps = (dt: number): number => Math.max(1, Math.round(CHUNK_SEC / dt));

/** Propagates one satellite over steps `from` to `to` of the window and assembles its part of that chunk. */
export function buildChunk(rec: SatRec, w: Window, [from, to]: [number, number]): TrackChunk {
  const samples = propagate(rec, w.t0ms, w.dt, from, to);
  const ms = (t: number) => w.t0ms + t * 1000;
  const pieces = splitAtCutsIndexed(samples.points).map(({ points, first }) => ({
    points,
    t: points.map((_, i) => ms(samples.t[first + i])),
  }));
  const marks = samples.points.length
    ? timeMarks(samples, w.markInterval).flatMap(({ at: [lon, lat], t }) => {
        const p = peirce(lon, lat);
        return p ? [{ at: p, t: ms(t) }] : [];
      })
    : [];
  const first = samples.points.map(([lon, lat]) => peirce(lon, lat)).find((p) => p !== null) ?? null;
  return {
    from: ms(from * w.dt),
    to: ms(to * w.dt),
    pieces,
    marks,
    first,
    speeds: speedMoments(pieces.map((p) => p.points), w.dt),
  };
}

/**
 * Position at the track's first sample that propagated and projected, or null if none has yet or the chunk that
 * held it has been dropped.
 */
export const trackStart = (tr: Track): Point | null =>
  tr.trimmed ? null : (tr.chunks.find((c) => c.first)?.first ?? null);

/** Whether any sample of the track propagated and projected, so there is something to draw. */
export const hasPoints = (tr: Track): boolean => tr.chunks.some((c) => c.first);

/** Apparent-speed uniformity over the track's chunks. */
export const trackStats = (tr: Track): SpeedStats =>
  speedStats(tr.chunks.map((c) => c.speeds).reduce(mergeMoments, NO_SPEEDS));

/** The default window start: the newest epoch among the element sets. */
export const newestEpochMs = (recs: readonly SatRec[]): number => Math.max(...recs.map(epochMs));

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest;
  const recs = parseTle(SAMPLE_TLE).map((t) => toSatRec(t) as SatRec);
  const w: Window = { t0ms: newestEpochMs(recs), hours: 3, dt: 10, markInterval: 600 };
  const build = (rec: SatRec, win = w): Track => ({
    ...trackHead("x", rec),
    chunks: chunkRanges(win).map((r) => buildChunk(rec, win, r)),
    trimmed: false,
  });
  // The whole window as one chunk, as it was computed before chunks.
  const whole = (rec: SatRec, win = w) => buildChunk(rec, win, [0, Math.floor((win.hours * 3600) / win.dt) - 1]);

  describe("chunkRanges", () => {
    it("cuts 30 minutes of steps, sharing each boundary step", () => {
      expect(chunkRanges({ ...w, hours: 1, dt: 10 })).toEqual([[0, 180], [180, 359]]);
    });

    it("rounds a chunk to whole steps when the step does not divide 30 minutes", () => {
      expect(chunkRanges({ ...w, hours: 1, dt: 7 })).toEqual([[0, 257], [257, 513]]);
    });

    it("keeps a window of a single step as one chunk, and none of no step", () => {
      expect([chunkRanges({ ...w, hours: 1, dt: 3600 }), chunkRanges({ ...w, hours: 0.5, dt: 3600 })]).toEqual([
        [[0, 0]],
        [],
      ]);
    });
  });

  describe("extensionRanges", () => {
    it("continues from the computed end in chunks until the given time is reached", () => {
      expect(extensionRanges({ ...w, dt: 10 }, 359, w.t0ms + 3600_000 + 1)).toEqual([[359, 539]]);
      expect(extensionRanges({ ...w, dt: 10 }, 359, w.t0ms + 5400_000 + 1)).toEqual([[359, 539], [539, 719]]);
    });

    it("adds nothing once the computed end reaches the time", () => {
      expect(extensionRanges({ ...w, dt: 10 }, 359, w.t0ms + 3590_000)).toEqual([]);
    });
  });

  describe("buildChunk", () => {
    it("builds a track for every sample satellite", () => {
      for (const rec of recs) {
        const tr = build(rec);
        expect(tr.chunks).toHaveLength(6);
        expect(trackStart(tr)).toEqual(tr.chunks[0].pieces[0].points[0]);
        expect(trackStats(tr).cv).toBeGreaterThan(0);
      }
    });

    it("times every point of every piece in Unix ms", () => {
      const { chunks } = build(recs[0]);
      expect(chunks[0].pieces[0].t[0]).toBe(w.t0ms);
      for (const { pieces } of chunks)
        for (const { points, t } of pieces) {
          expect(t).toHaveLength(points.length);
          for (let i = 1; i < t.length; i++) expect(t[i] - t[i - 1]).toBe(w.dt * 1000);
        }
    });

    it("times each chunk by its first and last step, the last being the next chunk's first", () => {
      const { chunks } = build(recs[0]);
      expect(chunks.map((c) => (c.from - w.t0ms) / 1000)).toEqual([0, 1800, 3600, 5400, 7200, 9000]);
      expect(chunks.at(-1)!.to).toBe(w.t0ms + 10790_000);
    });

    it("places the same marks as the whole window, once each, at multiples of the interval", () => {
      for (const dt of [10, 7]) {
        const win = { ...w, dt };
        const marks = build(recs[0], win).chunks.flatMap((c) => c.marks);
        expect(marks.map((m) => m.t)).toEqual(marks.map((_, i) => w.t0ms + i * w.markInterval * 1000));
        expect(marks).toEqual(whole(recs[0], win).marks);
      }
    });

    it("counts every segment of the whole window once in the merged speeds", () => {
      const merged = build(recs[0]).chunks.map((c) => c.speeds).reduce(mergeMoments, NO_SPEEDS);
      const once = whole(recs[0]).speeds;
      expect([merged.n, merged.min, merged.max]).toEqual([once.n, once.min, once.max]);
      expect(speedStats(merged).cv).toBeCloseTo(speedStats(once).cv, 12);
    });

    it("splits a sun-synchronous track at the cuts about 2.5 times per orbit", () => {
      // 3 h is about 1.9 revolutions at 15 rev/day.
      const n = whole(recs[0]).pieces.length - 1;
      expect(n).toBeGreaterThanOrEqual(3);
      expect(n).toBeLessThanOrEqual(7);
    });
  });
}
