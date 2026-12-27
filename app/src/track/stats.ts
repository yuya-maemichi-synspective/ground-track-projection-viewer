import { logScale, toUnit, type Vec3 } from "../geo/projection";
import type { Samples } from "../orbit/propagate";

/** Count, mean and sum of squared deviations from the mean of some values; it merges without the values. */
export type Moments = { n: number; mean: number; m2: number };

/**
 * A summary of the apparent speeds s of a track's steps that merges without the speeds themselves: the moments of
 * ln s over every step, and of s over the steps whose midpoint lies more than EPSILON_DEG from every branch point.
 * The speeds are known up to a constant factor, which neither statistic depends on.
 */
export type SpeedMoments = { logs: Moments; far: Moments };

/** Apparent-speed dispersion: σ_ls, the standard deviation of ln s, and CV_ε. NaN when no step counts. */
export type SpeedStats = { sigmaLs: number; cvEps: number };

/** Steps whose midpoint lies within this angle (degrees) of a branch point are left out of CV_ε. */
export const EPSILON_DEG = 1;

const NONE: Moments = { n: 0, mean: 0, m2: 0 };

/** The summary of no speeds; merging with it changes nothing. */
export const NO_SPEEDS: SpeedMoments = { logs: NONE, far: NONE };

// The squared chord of EPSILON_DEG on the unit sphere.
const FAR_CHORD2 = (2 * Math.sin((EPSILON_DEG * Math.PI) / 360)) ** 2;

/**
 * The moments with one more value, accumulated one value at a time (Welford), so a spread tiny against the mean
 * survives.
 */
function add({ n, mean, m2 }: Moments, x: number): Moments {
  const d = x - mean;
  const next = mean + d / (n + 1);
  return { n: n + 1, mean: next, m2: m2 + d * (x - next) };
}

/**
 * The apparent speeds, on the projection with these branch points, of the steps between consecutive samples, `dt`
 * seconds apart; samples further apart, where SGP4 failed in between, make no step. A step's speed is the projection's scale factor at its midpoint on the
 * sphere times its arc, so a step that crosses a cut counts like any other. A step whose speed is not finite (a
 * midpoint on a branch point, or a repeated sample) is left out.
 */
export function speedMoments({ points, t }: Samples, dt: number, branchPoints: readonly Vec3[]): SpeedMoments {
  let logs = NONE;
  let far = NONE;
  const units = points.map(([lon, lat]) => toUnit(lon, lat));
  for (let k = 1; k < units.length; k++) {
    // Times are whole multiples of dt, so a gap is at least 2 dt; exact equality fails for most fractional dt.
    if (t[k] - t[k - 1] > 1.5 * dt) continue;
    const [a, b] = [units[k - 1], units[k]];
    const sum: Vec3 = [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
    const norm = Math.hypot(...sum);
    const mid: Vec3 = [sum[0] / norm, sum[1] / norm, sum[2] / norm];
    const arc = 2 * Math.asin(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2);
    const ls = logScale(mid, branchPoints) + Math.log(arc);
    if (!Number.isFinite(ls)) continue;
    logs = add(logs, ls);
    const nearest = Math.min(
      ...branchPoints.map((p) => (mid[0] - p[0]) ** 2 + (mid[1] - p[1]) ** 2 + (mid[2] - p[2]) ** 2),
    );
    if (nearest > FAR_CHORD2) far = add(far, Math.exp(ls));
  }
  return { logs, far };
}

/** The moments of the values of both together (the pairwise update of Chan, Golub and LeVeque). */
function merge(a: Moments, b: Moments): Moments {
  if (!a.n) return b;
  if (!b.n) return a;
  const n = a.n + b.n;
  const d = b.mean - a.mean;
  return { n, mean: a.mean + (d * b.n) / n, m2: a.m2 + b.m2 + (d * d * a.n * b.n) / n };
}

/** The summary of the speeds of both summaries together. */
export const mergeMoments = (a: SpeedMoments, b: SpeedMoments): SpeedMoments => ({
  logs: merge(a.logs, b.logs),
  far: merge(a.far, b.far),
});

/** σ_ls and CV_ε of the summarized speeds, both with the population standard deviation. */
export const speedStats = ({ logs, far }: SpeedMoments): SpeedStats => ({
  sigmaLs: logs.n ? Math.sqrt(logs.m2 / logs.n) : NaN,
  cvEps: far.n ? Math.sqrt(far.m2 / far.n) / far.mean : NaN,
});

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest;
  const { branchPoints } = (await import("../geo/peirce")).PEIRCE;
  // Two steps of equal arc, one across the north pole and one along the equator at lon 45, with a gap between them
  // so the jump from one to the other is no step. ln k is −ln 2 at the pole and −½ ln 2 at (45°, 0°), so ln s
  // differs by ½ ln 2 between the two, and s by a factor √2.
  const twoSteps: Samples = {
    points: [[0, 89.9], [180, 89.9], [44.9, 0], [45.1, 0]],
    t: [0, 10, 30, 40],
  };
  const stats = (s: Samples) => speedStats(speedMoments(s, 10, branchPoints));

  describe("speedMoments", () => {
    it("measures the dispersion of ln s over the steps", () => {
      expect(stats(twoSteps).sigmaLs).toBeCloseTo(Math.LN2 / 4, 6);
    });

    it("measures the CV of s away from the branch points", () => {
      expect(stats(twoSteps).cvEps).toBeCloseTo(3 - 2 * Math.SQRT2, 6);
    });

    it("counts a step near a branch point in σ_ls only", () => {
      // The midpoint at (0.6°, 0°) lies within 1° of the branch point at lon 0.
      const near: Samples = { points: [...twoSteps.points, [0.5, 0], [0.7, 0]], t: [...twoSteps.t, 60, 70] };
      const { logs, far } = speedMoments(near, 10, branchPoints);
      expect([logs.n, far.n]).toEqual([3, 2]);
    });

    it("counts a step that crosses a cut", () => {
      // Across the southern half-meridian at lon 90, a cut of the base square.
      const across: Samples = { points: [[89.9, -30], [90.1, -30]], t: [0, 10] };
      expect(speedMoments(across, 10, branchPoints).logs.n).toBe(1);
    });

    it("counts every step of a fractional dt", () => {
      // The sample times k · 2.3 are not exactly 2.3 apart in floating point for most k.
      const points: Samples["points"] = Array.from({ length: 10 }, (_, k) => [10 + 0.1 * k, 20]);
      const t = Array.from({ length: 10 }, (_, k) => (k + 1000) * 2.3);
      expect(speedMoments({ points, t }, 2.3, branchPoints).logs.n).toBe(9);
    });

    it("is zero at constant speed", () => {
      expect(stats({ points: [[10, 20], [10.1, 20]], t: [0, 10] })).toEqual({ sigmaLs: 0, cvEps: 0 });
    });

    it("is NaN without steps", () => {
      expect(stats({ points: [[10, 20]], t: [0] })).toEqual({ sigmaLs: NaN, cvEps: NaN });
    });
  });

  describe("mergeMoments", () => {
    const run: Samples = {
      points: [[0, 0.5], [3, 2], [6, 5], [9, 9], [12, 14], [15, 20]],
      t: [0, 10, 20, 30, 40, 50],
    };
    const part = (from: number, to: number) =>
      speedMoments({ points: run.points.slice(from, to), t: run.t.slice(from, to) }, 10, branchPoints);

    it("merges two runs that share a sample into the summary of both", () => {
      const merged = mergeMoments(part(0, 3), part(2, 6));
      const whole = part(0, 6);
      for (const key of ["logs", "far"] as const) {
        expect(merged[key].n).toBe(whole[key].n);
        expect(merged[key].mean).toBeCloseTo(whole[key].mean, 12);
        expect(merged[key].m2).toBeCloseTo(whole[key].m2, 12);
      }
    });

    it("leaves a summary unchanged when merged with no speeds", () => {
      const m = part(0, 6);
      expect([mergeMoments(m, NO_SPEEDS), mergeMoments(NO_SPEEDS, m)]).toEqual([m, m]);
    });
  });
}
