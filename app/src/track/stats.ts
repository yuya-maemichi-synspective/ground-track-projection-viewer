import type { Point } from "../geo/peirce";

/** Apparent-speed uniformity: coefficient of variation and max/min ratio. NaN when there is no segment. */
export type SpeedStats = { cv: number; ratio: number };

/**
 * A summary of apparent speeds that merges without the speeds themselves: count, mean, sum of squared deviations
 * from the mean, min and max.
 */
export type SpeedMoments = { n: number; mean: number; m2: number; min: number; max: number };

/** The summary of no speeds; merging with it changes nothing. */
export const NO_SPEEDS: SpeedMoments = { n: 0, mean: 0, m2: 0, min: Infinity, max: -Infinity };

/**
 * Apparent speed of the drawn point, from consecutive samples within each piece (map units per second at step
 * dt). Segments that cross a cut belong to no piece and are excluded, as in the offline evaluation. The mean and
 * squared deviations are accumulated one speed at a time (Welford), so a spread tiny against the mean survives.
 */
export function speedMoments(pieces: readonly (readonly Point[])[], dt: number): SpeedMoments {
  let { n, mean, m2, min, max } = NO_SPEEDS;
  for (const piece of pieces)
    for (let k = 1; k < piece.length; k++) {
      const s = Math.hypot(piece[k][0] - piece[k - 1][0], piece[k][1] - piece[k - 1][1]) / dt;
      n++;
      const d = s - mean;
      mean += d / n;
      m2 += d * (s - mean);
      min = Math.min(min, s);
      max = Math.max(max, s);
    }
  return { n, mean, m2, min, max };
}

/** The summary of the speeds of both summaries together (the pairwise update of Chan, Golub and LeVeque). */
export function mergeMoments(a: SpeedMoments, b: SpeedMoments): SpeedMoments {
  if (!a.n) return b;
  if (!b.n) return a;
  const n = a.n + b.n;
  const d = b.mean - a.mean;
  return {
    n,
    mean: a.mean + (d * b.n) / n,
    m2: a.m2 + b.m2 + (d * d * a.n * b.n) / n,
    min: Math.min(a.min, b.min),
    max: Math.max(a.max, b.max),
  };
}

/** CV, with the population standard deviation, and max/min ratio of the summarized speeds. */
export function speedStats({ n, mean, m2, min, max }: SpeedMoments): SpeedStats {
  if (!n) return { cv: NaN, ratio: NaN };
  return { cv: Math.sqrt(m2 / n) / mean, ratio: max / min };
}

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest;
  const stats = (pieces: Point[][], dt: number) => speedStats(speedMoments(pieces, dt));

  describe("speedStats", () => {
    it("is zero CV and unit ratio at constant speed", () => {
      expect(stats([[[0, 0], [1, 0], [2, 0]]], 10)).toEqual({ cv: 0, ratio: 1 });
    });

    it("measures speeds 1 and 3 as CV 0.5 and ratio 3", () => {
      expect(stats([[[0, 0], [1, 0], [4, 0]]], 1)).toEqual({ cv: 0.5, ratio: 3 });
    });

    it("does not count the jump between pieces", () => {
      expect(stats([[[0, 0], [1, 0]], [[100, 0], [101, 0]]], 1)).toEqual({ cv: 0, ratio: 1 });
    });

    it("handles 48 h at 1 s steps", () => {
      const piece = Array.from({ length: 172_801 }, (_, k): Point => [k, 0]);
      expect(stats([piece], 1)).toEqual({ cv: 0, ratio: 1 });
    });

    it("keeps a spread tiny against the mean", () => {
      // Speeds 1e9 + 1 and 1e9 + 3, where Σs² − n·mean² would cancel to nothing.
      expect(stats([[[0, 0], [1e9 + 1, 0], [2e9 + 4, 0]]], 1).cv).toBe(1 / (1e9 + 2));
    });

    it("is NaN without segments", () => {
      expect(stats([], 1)).toEqual({ cv: NaN, ratio: NaN });
    });
  });

  describe("mergeMoments", () => {
    const piece: Point[] = [[0, 0], [1, 0], [4, 0], [4, 2], [9, 2], [9, 3]];

    it("merges two runs into the summary of both", () => {
      const merged = mergeMoments(speedMoments([piece.slice(0, 3)], 1), speedMoments([piece.slice(2)], 1));
      const whole = speedMoments([piece], 1);
      expect(merged.n).toBe(whole.n);
      expect([merged.min, merged.max]).toEqual([whole.min, whole.max]);
      expect(merged.mean).toBeCloseTo(whole.mean, 12);
      expect(merged.m2).toBeCloseTo(whole.m2, 12);
    });

    it("leaves a summary unchanged when merged with no speeds", () => {
      const m = speedMoments([piece], 1);
      expect([mergeMoments(m, NO_SPEEDS), mergeMoments(NO_SPEEDS, m)]).toEqual([m, m]);
    });
  });
}
