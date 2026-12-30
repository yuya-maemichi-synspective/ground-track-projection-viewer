import type { SatRec } from "satellite.js";
import type { LonLat, Point, Projection } from "../geo/projection";
import { epochMs, inclinationDeg, propagate, subpoint, toSatRec } from "../orbit/propagate";
import { parseTle, SAMPLE_TLE } from "../orbit/tle";
import { timeMarks } from "./marks";
import { binsOf } from "./occupancy";
import { mergeMoments, NO_SPEEDS, speedMoments, speedStats, type SpeedMoments, type SpeedStats } from "./stats";

/** The grid chunks are cut on: start (Unix ms), step (seconds) and mark interval (seconds). */
export type Window = { t0ms: number; dt: number; markInterval: number };

/** A run of a track, continuous in the plane, with the time (Unix ms) of each of its points. */
export type Piece = { points: Point[]; t: number[] };

/** A time mark at one of its images in the plane, with its time (Unix ms). */
export type Mark = { at: Point; t: number };

/** One satellite's part of a chunk of the window, in the map units of the projection it was built for. */
export type TrackChunk = {
  /** Time (Unix ms) of the chunk's first step. */
  from: number;
  /** Time (Unix ms) of the chunk's last step, which is the first step of the next chunk. */
  to: number;
  /** The images of the chunk's samples, as the projection's runs. */
  pieces: Piece[];
  /** Positions at equal time intervals from the window start, timed from `from` up to, not including, `to`. */
  marks: Mark[];
  /** Position at the chunk's first sample that propagated and projected, or null if none did. */
  first: Point | null;
  speeds: SpeedMoments;
  /** The bin of the sphere under each sample from `from` up to, not including, `to`. */
  bins: Uint16Array;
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
 * The step ranges [from, to] of the chunks that continue a computed range ending at step `from` until it reaches
 * `untilMs` (Unix ms): each spans CHUNK_SEC rounded to whole steps (at least one), and consecutive ranges share
 * their boundary step. Starting from step 0, the chunks lie on one grid from the start time, so the last one ends at
 * the first boundary at or past `untilMs`. None when the range already reaches `untilMs`.
 */
export function chunkRanges(w: Window, from: number, untilMs: number): [number, number][] {
  const steps = chunkSteps(w.dt);
  const ranges: [number, number][] = [];
  for (let a = from; w.t0ms + a * w.dt * 1000 < untilMs; a += steps) ranges.push([a, a + steps]);
  return ranges;
}

/** Steps per chunk: CHUNK_SEC rounded to whole steps of dt seconds, at least one. */
const chunkSteps = (dt: number): number => Math.max(1, Math.round(CHUNK_SEC / dt));

/** Propagates one satellite over steps `from` to `to` of the window and assembles its part of that chunk on a map. */
export function buildChunk(rec: SatRec, map: Projection, w: Window, [from, to]: [number, number]): TrackChunk {
  const samples = propagate(rec, w.t0ms, w.dt, from, to);
  const ms = (t: number) => w.t0ms + t * 1000;
  const pieces = map.runs(samples.points).map(({ points, first }) => ({
    points,
    t: points.map((_, i) => ms(samples.t[first + i])),
  }));
  const marks = samples.points.length
    ? timeMarks(samples, w.markInterval).flatMap(({ at: [lon, lat], t }) => {
        const p = map.project(lon, lat);
        return p ? [{ at: p, t: ms(t) }] : [];
      })
    : [];
  return {
    from: ms(from * w.dt),
    to: ms(to * w.dt),
    pieces,
    marks,
    first: firstProjected(map, samples.points),
    speeds: speedMoments(samples, w.dt, map.branchPoints),
    // The step at `to` is also the first of the next chunk, which counts it.
    bins: binsOf(samples.t.at(-1) === to * w.dt ? samples.points.slice(0, -1) : samples.points),
  };
}

/** Projection of the first of `points` that projects, or null if none does; the points after it are not projected. */
function firstProjected(map: Projection, points: readonly LonLat[]): Point | null {
  for (const [lon, lat] of points) {
    const p = map.project(lon, lat);
    if (p) return p;
  }
  return null;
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
  const { OBLIQUE_LEE } = await import("../geo/lee");
  const { PEIRCE } = await import("../geo/peirce");
  const recs = parseTle(SAMPLE_TLE).map((t) => toSatRec(t) as SatRec);
  const w: Window = { t0ms: newestEpochMs(recs), dt: 10, markInterval: 600 };
  // A 3 h window, cut as the computation cuts it.
  const ranges = (win: Window) => chunkRanges(win, 0, win.t0ms + 3 * 3600_000);
  const build = (rec: SatRec, win = w): Track => ({
    ...trackHead("x", rec),
    chunks: ranges(win).map((r) => buildChunk(rec, PEIRCE, win, r)),
    trimmed: false,
  });
  // The same steps as one chunk, as they were computed before chunks.
  const whole = (rec: SatRec, win = w) => buildChunk(rec, PEIRCE, win, [0, ranges(win).at(-1)![1]]);

  describe("chunkRanges", () => {
    it("cuts 30 minutes of steps until the time is reached, sharing each boundary step", () => {
      expect(chunkRanges({ ...w, dt: 10 }, 0, w.t0ms + 3600_000)).toEqual([[0, 180], [180, 360]]);
    });

    it("ends at the first boundary at or past the time when the step does not divide 30 minutes", () => {
      // Chunks of 257 steps of 7 s are 1799 s long, so two of them stop 2 s short of the hour.
      expect(chunkRanges({ ...w, dt: 7 }, 0, w.t0ms + 3600_000)).toEqual([[0, 257], [257, 514], [514, 771]]);
    });

    it("cuts a range of one step when the step is longer than half a chunk", () => {
      expect(chunkRanges({ ...w, dt: 3600 }, 0, w.t0ms + 1800_000)).toEqual([[0, 1]]);
    });

    it("continues from the given step on the same grid", () => {
      expect(chunkRanges({ ...w, dt: 10 }, 360, w.t0ms + 3600_000 + 1)).toEqual([[360, 540]]);
      expect(chunkRanges({ ...w, dt: 10 }, 360, w.t0ms + 5400_000 + 1)).toEqual([[360, 540], [540, 720]]);
    });

    it("adds nothing once the range reaches the time", () => {
      expect(chunkRanges({ ...w, dt: 10 }, 360, w.t0ms + 3600_000)).toEqual([]);
    });
  });

  describe("buildChunk", () => {
    it("builds a track for every sample satellite", () => {
      for (const rec of recs) {
        const tr = build(rec);
        expect(tr.chunks).toHaveLength(6);
        expect(trackStart(tr)).toEqual(tr.chunks[0].pieces[0].points[0]);
        expect(trackStats(tr).sigmaLs).toBeGreaterThan(0);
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
      expect(chunks.at(-1)!.to).toBe(w.t0ms + 10800_000);
    });

    it("starts each chunk at its first sample that projects", () => {
      for (const c of build(recs[0]).chunks) {
        const [lon, lat] = subpoint(recs[0], c.from)!;
        expect(c.first).toEqual(PEIRCE.project(lon, lat));
      }
    });

    it("places the same marks as the whole window, once each, at multiples of the interval", () => {
      for (const dt of [10, 7]) {
        const win = { ...w, dt };
        const marks = build(recs[0], win).chunks.flatMap((c) => c.marks);
        expect(marks.map((m) => m.t)).toEqual(marks.map((_, i) => w.t0ms + i * w.markInterval * 1000));
        expect(marks).toEqual(whole(recs[0], win).marks);
      }
    });

    it("scores the sun-synchronous sample as the monograph scores Peirce at that inclination", () => {
      // Monograph §6.3: σ_ls 0.23 over 24 h at 10 s steps, in the column at 82.6°, the effective inclination of the
      // SSO at 97.4°.
      const day = { ...w, dt: 10 };
      const chunks = chunkRanges(day, 0, day.t0ms + 24 * 3600_000).map((r) => buildChunk(recs[0], PEIRCE, day, r));
      expect(trackStats({ ...trackHead("x", recs[0]), chunks, trimmed: false }).sigmaLs).toBeCloseTo(0.23, 2);
    });

    it("scores the same orbit lower on the oblique Lee map, as the monograph does", () => {
      // Monograph §7.2, by inclination: 0.19 at 82.6° effective inclination (SSO at 97.4°) for the regular member.
      const day = { ...w, dt: 10 };
      const chunks = chunkRanges(day, 0, day.t0ms + 24 * 3600_000).map((r) => buildChunk(recs[0], OBLIQUE_LEE, day, r));
      expect(trackStats({ ...trackHead("x", recs[0]), chunks, trimmed: false }).sigmaLs).toBeCloseTo(0.19, 2);
    });

    it("counts every step of the whole window once in the merged speeds", () => {
      const merged = build(recs[0]).chunks.map((c) => c.speeds).reduce(mergeMoments, NO_SPEEDS);
      const once = whole(recs[0]).speeds;
      expect([merged.logs.n, merged.far.n]).toEqual([once.logs.n, once.far.n]);
      expect(speedStats(merged).sigmaLs).toBeCloseTo(speedStats(once).sigmaLs, 12);
      expect(speedStats(merged).cvEps).toBeCloseTo(speedStats(once).cvEps, 12);
    });

    it("bins every step of the whole window once, whatever the step", () => {
      for (const dt of [10, 7, 2.3]) {
        const win = { ...w, dt };
        const chunks = build(recs[0], win).chunks;
        expect(chunks.flatMap((c) => [...c.bins])).toEqual([...whole(recs[0], win).bins]);
        expect(chunks.reduce((n, c) => n + c.bins.length, 0)).toBe(ranges(win).at(-1)![1]);
      }
    });

    it("bins the time by latitude as a circular orbit spends it", () => {
      // Over many revolutions a circular orbit is below geocentric latitude φ for ½ + asin(sin φ / sin i) / π of the time.
      const RAD = Math.PI / 180;
      const win = { ...w, dt: 30 };
      const chunks = chunkRanges(win, 0, win.t0ms + 48 * 3600_000).map((r) => buildChunk(recs[1], PEIRCE, win, r));
      const rows = chunks.flatMap((c) => [...c.bins]).map((b) => Math.floor(b / 360));
      for (const lat of [-50, -30, 0, 20, 45]) {
        const geocentric = Math.atan((1 - 0.00669438) * Math.tan(lat * RAD));
        const expected = 0.5 + Math.asin(Math.sin(geocentric) / Math.sin(51.6 * RAD)) / Math.PI;
        expect(rows.filter((r) => r < lat + 90).length / rows.length).toBeCloseTo(expected, 2);
      }
    });

    it("splits a sun-synchronous track at the cuts about 2.1 times per orbit", () => {
      // 3 h is about 1.9 revolutions at 15 rev/day.
      const n = whole(recs[0]).pieces.length - 1;
      expect(n).toBeGreaterThanOrEqual(3);
      expect(n).toBeLessThanOrEqual(7);
    });
  });
}
