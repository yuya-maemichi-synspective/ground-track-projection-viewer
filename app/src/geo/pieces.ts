import type { LonLat, Point, Run } from "./projection";

/**
 * Projects a polyline on the sphere and splits it into runs that each lie on one side of the cuts.
 *
 * A run ends where a segment crosses a cut (that segment is dropped) or where the projection is undefined. Runs of
 * fewer than two points are discarded.
 */
export function splitAtCuts(
  line: readonly LonLat[],
  project: (lon: number, lat: number) => Point | null,
  crossed: (lon0: number, lat0: number, lon1: number, lat1: number) => boolean,
): Run[] {
  const runs: Run[] = [];
  let points: Point[] = [];
  let first = 0;
  line.forEach(([lon, lat], k) => {
    const p = project(lon, lat);
    if (!p || (k > 0 && crossed(line[k - 1][0], line[k - 1][1], lon, lat))) {
      if (points.length > 1) runs.push({ points, first });
      points = p ? [p] : [];
      first = k;
    } else {
      if (!points.length) first = k;
      points.push(p);
    }
  });
  if (points.length > 1) runs.push({ points, first });
  return runs;
}

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest;
  // Identity projection and a cut at lon 0, so the expected runs can be read off the input.
  const identity = (lon: number, lat: number): Point => [lon, lat];
  const cutAtZero = (lon0: number, _lat0: number, lon1: number) => lon0 < 0 !== lon1 < 0;

  describe("splitAtCuts", () => {
    const pointsOf = (line: LonLat[], project = identity as (lon: number, lat: number) => Point | null) =>
      splitAtCuts(line, project, cutAtZero).map((r) => r.points);

    it("keeps an uncut line as one run", () => {
      const line: LonLat[] = [[1, 0], [2, 0], [3, 0]];
      expect(pointsOf(line)).toEqual([[[1, 0], [2, 0], [3, 0]]]);
    });

    it("splits where a segment crosses a cut, dropping that segment", () => {
      const line: LonLat[] = [[-2, 0], [-1, 0], [1, 0], [2, 0]];
      expect(pointsOf(line)).toEqual([
        [[-2, 0], [-1, 0]],
        [[1, 0], [2, 0]],
      ]);
    });

    it("drops single-point runs", () => {
      const line: LonLat[] = [[-1, 0], [1, 0], [2, 0]];
      expect(pointsOf(line)).toEqual([[[1, 0], [2, 0]]]);
    });

    it("splits at points the projection cannot place", () => {
      const holeAt5 = (lon: number, lat: number): Point | null => (lon === 5 ? null : [lon, lat]);
      const line: LonLat[] = [[3, 0], [4, 0], [5, 0], [6, 0], [7, 0]];
      expect(pointsOf(line, holeAt5)).toEqual([
        [[3, 0], [4, 0]],
        [[6, 0], [7, 0]],
      ]);
    });

    it("tells where in the line each run starts", () => {
      const line: LonLat[] = [[-3, 0], [-2, 0], [-1, 0], [1, 0], [2, 0]];
      expect(splitAtCuts(line, identity, cutAtZero).map((r) => r.first)).toEqual([0, 3]);
    });

    it("tells where a run starts after a point the projection cannot place", () => {
      const holeAt5 = (lon: number, lat: number): Point | null => (lon === 5 ? null : [lon, lat]);
      const line: LonLat[] = [[3, 0], [4, 0], [5, 0], [6, 0], [7, 0]];
      expect(splitAtCuts(line, holeAt5, cutAtZero).map((r) => r.first)).toEqual([0, 3]);
    });
  });
}
