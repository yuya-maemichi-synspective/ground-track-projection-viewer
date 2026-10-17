import type { LonLat } from "../geo/pieces";
import type { Samples } from "../orbit/propagate";

/**
 * Positions at exact multiples of the mark interval (seconds), interpolated linearly between the neighbouring
 * samples so the marks do not depend on the step. Longitude is interpolated the short way across the
 * antimeridian. Only marks from the first sample on and strictly before the last sample are produced.
 */
export function timeMarks({ points, t }: Samples, interval: number): LonLat[] {
  const marks: LonLat[] = [];
  for (let m = Math.ceil(t[0] / interval), k = 0; m * interval < t[t.length - 1]; m++) {
    const tm = m * interval;
    while (k + 1 < t.length && t[k + 1] <= tm) k++;
    if (k + 1 >= t.length) break;
    const f = (tm - t[k]) / (t[k + 1] - t[k]);
    const [lon0, lat0] = points[k];
    const [lon1, lat1] = points[k + 1];
    const dlon = ((lon1 - lon0 + 540) % 360) - 180;
    marks.push([lon0 + f * dlon, lat0 + f * (lat1 - lat0)]);
  }
  return marks;
}

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest;

  describe("timeMarks", () => {
    it("puts marks at exact multiples of the interval between samples", () => {
      const s: Samples = { points: [[0, 0], [10, 20], [20, 40]], t: [0, 10, 20] };
      expect(timeMarks(s, 5)).toEqual([[0, 0], [5, 10], [10, 20], [15, 30]]);
    });

    it("stops before the last sample", () => {
      const s: Samples = { points: [[0, 0], [10, 0]], t: [0, 10] };
      expect(timeMarks(s, 10)).toEqual([[0, 0]]);
    });

    it("interpolates across the antimeridian the short way", () => {
      const s: Samples = { points: [[170, 0], [-170, 0], [-160, 0]], t: [0, 10, 20] };
      expect(timeMarks(s, 5)[1]).toEqual([180, 0]);
    });

    it("skips over gaps in the samples", () => {
      const s: Samples = { points: [[0, 0], [30, 0], [40, 0]], t: [0, 30, 40] };
      expect(timeMarks(s, 10)).toEqual([[0, 0], [10, 0], [20, 0], [30, 0]]);
    });

    it("puts no marks before the first sample", () => {
      const s: Samples = { points: [[10, 0], [20, 0], [30, 0]], t: [10, 20, 30] };
      expect(timeMarks(s, 5)).toEqual([[10, 0], [15, 0], [20, 0], [25, 0]]);
    });
  });
}
