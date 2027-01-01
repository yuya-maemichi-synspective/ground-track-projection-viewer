import { toUnit, type LonLat } from "../geo/projection";

/** The bins that samples are counted in: 1° × 1° of longitude and latitude, row by row from the south-west corner. */
const COLS = 360;
const ROWS = 180;

const RAD = Math.PI / 180;

/** The latitude (degrees) of the middle of row r. */
const rowLat = (r: number) => r + 0.5 - ROWS / 2;

/** The solid angle (steradians) of one bin of row r. */
const binArea = (r: number) => (Math.sin((rowLat(r) + 0.5) * RAD) - Math.sin((rowLat(r) - 0.5) * RAD)) * RAD;

/** The bin of each point. Counts of bins add up over satellites and chunks, so the density needs no other sample data. */
export function binsOf(points: readonly LonLat[]): Uint16Array {
  return Uint16Array.from(points, ([lon, lat]) => {
    const col = Math.floor((((lon + 180) % 360) + 360) % 360) % COLS;
    const row = Math.max(0, Math.min(ROWS - 1, Math.floor(lat + ROWS / 2)));
    return row * COLS + col;
  });
}

/** How many samples of all the given chunks fall in each bin. */
export function countBins(chunks: Iterable<{ bins: Uint16Array }>): Float32Array {
  const counts = new Float32Array(ROWS * COLS);
  for (const { bins } of chunks) for (const b of bins) counts[b]++;
  return counts;
}

/**
 * For each row of a sample's bin, the rows its weight reaches and the weight per steradian there at each difference
 * of longitude, in whole degrees from 0.
 */
type Kernel = readonly (readonly { row: number; weights: Float64Array }[])[];

/** How far a kernel reaches, in smoothing radii; the Gaussian beyond holds about 0.2% of its weight. */
const REACH = 3.5;

/** The kernel of a Gaussian on the sphere with the standard deviation `sigma` (degrees); each row's weights sum to 1. */
function kernelOf(sigma: number): Kernel {
  const kappa = 1 / (sigma * RAD) ** 2;
  const reach = REACH * sigma;
  const cosReach = Math.cos(reach * RAD);
  return Array.from({ length: ROWS }, (_, r) => {
    const from = toUnit(0, rowLat(r));
    const rows: { row: number; weights: Float64Array }[] = [];
    let total = 0;
    const last = Math.min(ROWS - 1, Math.ceil(r + reach));
    for (let row = Math.max(0, Math.floor(r - reach)); row <= last; row++) {
      const weights: number[] = [];
      for (let d = 0; d <= COLS / 2; d++) {
        const to = toUnit(d, rowLat(row));
        const cos = from[0] * to[0] + from[1] * to[1] + from[2] * to[2];
        if (cos < cosReach) break;
        const w = Math.exp(kappa * (cos - 1));
        weights.push(w);
        // The bins at 0° and 180° of longitude from the sample are single, the others lie on both sides.
        total += w * binArea(row) * (d === 0 || d === COLS / 2 ? 1 : 2);
      }
      if (weights.length) rows.push({ row, weights: Float64Array.from(weights) });
    }
    for (const { weights } of rows) for (let d = 0; d < weights.length; d++) weights[d] /= total;
    return rows;
  });
}

const kernels = new Map<number, Kernel>();

/** The density of samples on the sphere, one value per bin, as a multiple of the same samples spread evenly over it. */
export type Density = Float32Array;

/**
 * The density of the counted samples, smoothed over the sphere by a Gaussian with the standard deviation `sigma`
 * (degrees), so its mean over the sphere is 1. Zero everywhere when nothing is counted.
 */
export function densityOf(counts: Float32Array, sigma: number): Density {
  const density = new Float32Array(ROWS * COLS);
  const n = counts.reduce((sum, c) => sum + c, 0);
  if (!n) return density;
  const kernel = kernels.get(sigma) ?? kernelOf(sigma);
  kernels.set(sigma, kernel);
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const share = (counts[r * COLS + c] * 4 * Math.PI) / n;
      if (!share) continue;
      for (const { row, weights } of kernel[r]) {
        const at = row * COLS;
        density[at + c] += share * weights[0];
        for (let d = 1; d < weights.length; d++) {
          const w = share * weights[d];
          density[at + ((c + d) % COLS)] += w;
          if (d < COLS / 2) density[at + ((c - d + COLS) % COLS)] += w;
        }
      }
    }
  return density;
}

/** The density at a point (degrees), interpolated between the middles of the bins. */
export function densityAt(density: Density, lon: number, lat: number): number {
  const x = lon + 180 - 0.5;
  const y = Math.max(0, Math.min(ROWS - 1, lat + ROWS / 2 - 0.5));
  const col = Math.floor(x);
  const row = Math.min(ROWS - 2, Math.floor(y));
  const [fx, fy] = [x - col, y - row];
  const [west, east] = [(col + COLS) % COLS, (col + 1 + COLS) % COLS];
  const along = (r: number) => density[r * COLS + west] * (1 - fx) + density[r * COLS + east] * fx;
  return along(row) * (1 - fy) + along(row + 1) * fy;
}

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest;
  const count = (...points: LonLat[]) => countBins([{ bins: binsOf(points) }]);
  /** The mean of a density over the sphere, or over one row of bins. */
  const mean = (d: Density) => d.reduce((sum, x, b) => sum + x * binArea(Math.floor(b / COLS)), 0) / (4 * Math.PI);

  describe("binsOf", () => {
    it("bins by whole degrees from the south-west corner, with 180° the same as −180°", () => {
      expect([...binsOf([[-180, -90], [180, -90], [-179.5, -88.5], [179.9, 89.9]])]).toEqual([0, 0, COLS, ROWS * COLS - 1]);
    });

    it("keeps the poles in the first and last rows", () => {
      expect([...binsOf([[-180, -90], [-180, 90]])]).toEqual([0, (ROWS - 1) * COLS]);
    });
  });

  describe("countBins", () => {
    it("adds up the chunks", () => {
      const counts = countBins([{ bins: binsOf([[0, 0], [10, 0]]) }, { bins: binsOf([[0.5, 0.5]]) }]);
      expect(counts[binsOf([[0, 0]])[0]]).toBe(2);
      expect(counts.reduce((a, b) => a + b)).toBe(3);
    });
  });

  describe("densityOf", () => {
    it("has a mean of 1 over the sphere, wherever the samples are and however far they are smoothed", () => {
      for (const sigma of [2, 4, 8])
        for (const p of [[0, 0], [179.9, 45], [30, 82], [-100, -89.9]] as LonLat[])
          expect(mean(densityOf(count(p), sigma))).toBeCloseTo(1, 5);
    });

    it("falls off with the angle on the sphere alike in every direction, over the antimeridian and near a pole", () => {
      const at60 = densityOf(count([179.5, 60.5]), 4);
      // 4° north, and 4° of arc due east: Δλ with cos 4° = sin² φ + cos² φ cos Δλ.
      const [s, c] = [Math.sin(60.5 * RAD), Math.cos(60.5 * RAD)];
      const dlon = Math.acos((Math.cos(4 * RAD) - s * s) / (c * c)) / RAD;
      const peak = densityAt(at60, 179.5, 60.5);
      for (const [lon, lat] of [[179.5, 64.5], [179.5, 56.5], [179.5 + dlon - 360, 60.5], [179.5 - dlon, 60.5]])
        expect(densityAt(at60, lon, lat) / peak).toBeCloseTo(Math.exp(-0.5), 2);
    });

    it("is 1 everywhere for samples spread evenly", () => {
      const even = Float32Array.from({ length: ROWS * COLS }, (_, b) => binArea(Math.floor(b / COLS)));
      const d = densityOf(even, 4);
      for (const lat of [0, 30, 60, 85]) expect(densityAt(d, 12, lat)).toBeCloseTo(1, 1);
    });

    it("is zero without samples", () => {
      expect(Math.max(...densityOf(countBins([]), 4))).toBe(0);
    });
  });
}
