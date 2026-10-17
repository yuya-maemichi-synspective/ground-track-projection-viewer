import type { Point } from "../geo/peirce";

/** Apparent-speed uniformity: coefficient of variation and max/min ratio. NaN when there is no segment. */
export type SpeedStats = { cv: number; ratio: number };

/**
 * Apparent speed of the drawn point, from consecutive samples within each piece (map units per second at step
 * dt). Segments that cross a cut belong to no piece and are excluded, as in the offline evaluation. CV uses the
 * population standard deviation.
 */
export function speedStats(pieces: readonly (readonly Point[])[], dt: number): SpeedStats {
  const s: number[] = [];
  for (const piece of pieces)
    for (let k = 1; k < piece.length; k++)
      s.push(Math.hypot(piece[k][0] - piece[k - 1][0], piece[k][1] - piece[k - 1][1]) / dt);
  if (!s.length) return { cv: NaN, ratio: NaN };
  const mean = s.reduce((x, y) => x + y, 0) / s.length;
  const sd = Math.sqrt(s.reduce((x, y) => x + (y - mean) ** 2, 0) / s.length);
  // A reduce, not Math.max(...s): long windows at short steps exceed the engine's argument-count limit.
  const max = s.reduce((x, y) => Math.max(x, y));
  const min = s.reduce((x, y) => Math.min(x, y));
  return { cv: sd / mean, ratio: max / min };
}

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest;

  describe("speedStats", () => {
    it("is zero CV and unit ratio at constant speed", () => {
      expect(speedStats([[[0, 0], [1, 0], [2, 0]]], 10)).toEqual({ cv: 0, ratio: 1 });
    });

    it("measures speeds 1 and 3 as CV 0.5 and ratio 3", () => {
      expect(speedStats([[[0, 0], [1, 0], [4, 0]]], 1)).toEqual({ cv: 0.5, ratio: 3 });
    });

    it("does not count the jump between pieces", () => {
      expect(speedStats([[[0, 0], [1, 0]], [[100, 0], [101, 0]]], 1)).toEqual({ cv: 0, ratio: 1 });
    });

    it("handles 48 h at 1 s steps", () => {
      const piece = Array.from({ length: 172_801 }, (_, k): Point => [k, 0]);
      expect(speedStats([piece], 1)).toEqual({ cv: 0, ratio: 1 });
    });

    it("is NaN without segments", () => {
      expect(speedStats([], 1)).toEqual({ cv: NaN, ratio: NaN });
    });
  });
}
