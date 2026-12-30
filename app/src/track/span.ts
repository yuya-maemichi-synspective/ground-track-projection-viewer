import type { Point } from "../geo/projection";
import type { Mark, Piece, TrackChunk } from "./build";

/**
 * The parts of the pieces between times `from` and `to` (Unix ms). An end that falls between two samples is
 * interpolated linearly, so the span moves smoothly with the times rather than by whole steps.
 */
export function clipPieces(pieces: readonly Piece[], from: number, to: number): Point[][] {
  const clipped: Point[][] = [];
  for (const { points, t } of pieces) {
    if (t[t.length - 1] < from || t[0] > to) continue;
    // lo is the first sample at or after `from`, hi the last at or before `to`; lo = hi + 1 when both ends fall
    // within one segment.
    const lo = countWhile(t, (x) => x < from);
    const hi = countWhile(t, (x) => x <= to) - 1;
    const at = (k: number, tm: number): Point => {
      const f = (tm - t[k]) / (t[k + 1] - t[k]);
      const [[x0, y0], [x1, y1]] = [points[k], points[k + 1]];
      return [x0 + f * (x1 - x0), y0 + f * (y1 - y0)];
    };
    const part = points.slice(lo, hi + 1);
    if (lo > 0 && t[lo] !== from) part.unshift(at(lo - 1, from));
    if (hi < t.length - 1 && t[hi] !== to) part.push(at(hi, to));
    if (part.length > 1) clipped.push(part);
  }
  return clipped;
}

/** How many leading times of ascending `t` satisfy `before`, which must hold for a prefix of `t` only. */
function countWhile(t: readonly number[], before: (x: number) => boolean): number {
  let lo = 0;
  let hi = t.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (before(t[mid])) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** The positions of the marks timed between `from` and `to` (Unix ms), both included. */
export function marksWithin(marks: readonly Mark[], from: number, to: number): Point[] {
  return marks.filter((m) => m.t >= from && m.t <= to).map((m) => m.at);
}

/**
 * The pieces and marks of the chunks between times `from` and `to` (Unix ms), clipped as {@link clipPieces} and
 * {@link marksWithin} do. Only the chunks that overlap the span are searched.
 */
export function spanOf(chunks: readonly TrackChunk[], from: number, to: number): { pieces: Point[][]; marks: Point[] } {
  const near = chunks.filter((c) => c.to >= from && c.from <= to);
  return {
    pieces: near.flatMap((c) => clipPieces(c.pieces, from, to)),
    marks: near.flatMap((c) => marksWithin(c.marks, from, to)),
  };
}

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest;
  // Points on the x axis whose coordinate equals their time, so expected clips can be read off the times.
  const piece = (...t: number[]): Piece => ({ points: t.map((x): Point => [x, 0]), t });

  describe("clipPieces", () => {
    it("keeps a piece that lies inside the span", () => {
      expect(clipPieces([piece(0, 10, 20)], -5, 25)).toEqual([[[0, 0], [10, 0], [20, 0]]]);
    });

    it("drops pieces outside the span", () => {
      expect(clipPieces([piece(0, 10), piece(20, 30), piece(40, 50)], 21, 29)).toEqual([[[21, 0], [29, 0]]]);
    });

    it("interpolates the ends between samples", () => {
      expect(clipPieces([piece(0, 10, 20)], 5, 15)).toEqual([[[5, 0], [10, 0], [15, 0]]]);
    });

    it("clips within a single segment", () => {
      expect(clipPieces([piece(0, 10)], 2, 4)).toEqual([[[2, 0], [4, 0]]]);
    });

    it("adds no point when an end falls on a sample", () => {
      expect(clipPieces([piece(0, 10, 20, 30)], 10, 20)).toEqual([[[10, 0], [20, 0]]]);
    });

    it("keeps the parts of every piece the span overlaps", () => {
      expect(clipPieces([piece(0, 10), piece(20, 30)], 5, 25)).toEqual([
        [[5, 0], [10, 0]],
        [[20, 0], [25, 0]],
      ]);
    });

    it("interpolates across a gap in the samples", () => {
      expect(clipPieces([piece(0, 10, 40)], 20, 30)).toEqual([[[20, 0], [30, 0]]]);
    });

    it("drops a part that shrinks to a point", () => {
      expect(clipPieces([piece(0, 10), piece(20, 30)], 10, 20)).toEqual([]);
    });
  });

  describe("marksWithin", () => {
    const marks: Mark[] = [0, 10, 20, 30].map((t): Mark => ({ at: [t, 0], t }));

    it("keeps the marks timed within the span, ends included", () => {
      expect(marksWithin(marks, 10, 20)).toEqual([[10, 0], [20, 0]]);
    });
  });

  describe("spanOf", () => {
    const chunk = (from: number, to: number): TrackChunk => ({
      from,
      to,
      pieces: [piece(from, (from + to) / 2, to)],
      marks: [{ at: [from, 0], t: from }],
      first: [from, 0],
      speeds: { logs: { n: 0, mean: 0, m2: 0 }, far: { n: 0, mean: 0, m2: 0 } },
      bins: new Uint16Array(),
    });
    const chunks = [chunk(0, 10), chunk(10, 20), chunk(20, 30)];

    it("clips the chunks the span overlaps, across their boundary", () => {
      expect(spanOf(chunks, 15, 25)).toEqual({ pieces: [[[15, 0], [20, 0]], [[20, 0], [25, 0]]], marks: [[20, 0]] });
    });

    it("leaves out the chunks outside the span", () => {
      expect(spanOf(chunks, 31, 40)).toEqual({ pieces: [], marks: [] });
    });
  });
}
