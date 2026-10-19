import { crossesCut, peirce, type Point } from "./peirce";

/** A point on the sphere as [longitude, latitude] in degrees. */
export type LonLat = [number, number];

/**
 * Projects a polyline on the sphere and splits it into pieces that each stay inside the base square.
 *
 * A piece ends where a segment crosses a cut (that segment is dropped) or where the projection is undefined.
 * Pieces of fewer than two points are discarded.
 */
export function splitAtCuts(
  line: readonly LonLat[],
  project: (lon: number, lat: number) => Point | null = peirce,
  crossed: (lon0: number, lat0: number, lon1: number, lat1: number) => boolean = crossesCut,
): Point[][] {
  return splitAtCutsIndexed(line, project, crossed).map((r) => r.points);
}

/**
 * Splits as {@link splitAtCuts} does, and tells for each piece the index in `line` of its first point. A piece
 * is a run of consecutive points of the line, so point i of a piece is point `first + i` of the line.
 */
export function splitAtCutsIndexed(
  line: readonly LonLat[],
  project: (lon: number, lat: number) => Point | null = peirce,
  crossed: (lon0: number, lat0: number, lon1: number, lat1: number) => boolean = crossesCut,
): { points: Point[]; first: number }[] {
  const pieces: { points: Point[]; first: number }[] = [];
  let piece: Point[] = [];
  let first = 0;
  line.forEach(([lon, lat], k) => {
    const p = project(lon, lat);
    if (!p || (k > 0 && crossed(line[k - 1][0], line[k - 1][1], lon, lat))) {
      if (piece.length > 1) pieces.push({ points: piece, first });
      piece = p ? [p] : [];
      first = k;
    } else {
      if (!piece.length) first = k;
      piece.push(p);
    }
  });
  if (piece.length > 1) pieces.push({ points: piece, first });
  return pieces;
}

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest;
  // Identity projection and a cut at lon 0, so the expected pieces can be read off the input.
  const identity = (lon: number, lat: number): Point => [lon, lat];
  const cutAtZero = (lon0: number, _lat0: number, lon1: number) => lon0 < 0 !== lon1 < 0;

  describe("splitAtCuts", () => {
    it("keeps an uncut line as one piece", () => {
      const line: LonLat[] = [[1, 0], [2, 0], [3, 0]];
      expect(splitAtCuts(line, identity, cutAtZero)).toEqual([[[1, 0], [2, 0], [3, 0]]]);
    });

    it("splits where a segment crosses a cut, dropping that segment", () => {
      const line: LonLat[] = [[-2, 0], [-1, 0], [1, 0], [2, 0]];
      expect(splitAtCuts(line, identity, cutAtZero)).toEqual([
        [[-2, 0], [-1, 0]],
        [[1, 0], [2, 0]],
      ]);
    });

    it("drops single-point pieces", () => {
      const line: LonLat[] = [[-1, 0], [1, 0], [2, 0]];
      expect(splitAtCuts(line, identity, cutAtZero)).toEqual([[[1, 0], [2, 0]]]);
    });

    it("splits at points the projection cannot place", () => {
      const holeAt5 = (lon: number, lat: number): Point | null => (lon === 5 ? null : [lon, lat]);
      const line: LonLat[] = [[3, 0], [4, 0], [5, 0], [6, 0], [7, 0]];
      expect(splitAtCuts(line, holeAt5, cutAtZero)).toEqual([
        [[3, 0], [4, 0]],
        [[6, 0], [7, 0]],
      ]);
    });

    it("tells where in the line each piece starts", () => {
      const line: LonLat[] = [[-3, 0], [-2, 0], [-1, 0], [1, 0], [2, 0]];
      expect(splitAtCutsIndexed(line, identity, cutAtZero).map((r) => r.first)).toEqual([0, 3]);
    });

    it("tells where a piece starts after a point the projection cannot place", () => {
      const holeAt5 = (lon: number, lat: number): Point | null => (lon === 5 ? null : [lon, lat]);
      const line: LonLat[] = [[3, 0], [4, 0], [5, 0], [6, 0], [7, 0]];
      expect(splitAtCutsIndexed(line, holeAt5, cutAtZero).map((r) => r.first)).toEqual([0, 3]);
    });

    it("uses the Peirce projection and its cuts by default", () => {
      // Crosses the southern half of meridian 90, one of the four cuts.
      const line: LonLat[] = [[88, -30], [89, -30], [91, -30], [92, -30]];
      expect(splitAtCuts(line)).toHaveLength(2);
    });
  });
}
