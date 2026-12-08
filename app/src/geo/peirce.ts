import { geoPeirceQuincuncial } from "d3-geo-projection";

/** A point in map units: the base square spans [-1, 1] in both axes. */
export type Point = [number, number];

/** An axis-aligned rectangle in map units. */
export type Rect = { x0: number; x1: number; y0: number; y1: number };

const proj = geoPeirceQuincuncial().translate([0, 0]).scale(1);

// d3 places the square at an arbitrary rotation and scale; calibrate both from a south-pole image so the corners
// sit at (±1, ±1).
const corner = proj([0, -89.999])!;
const halfSide = Math.hypot(corner[0], corner[1]) / Math.SQRT2;
const rotation = Math.PI / 4 - Math.atan2(corner[1], corner[0]);
const cos = Math.cos(rotation);
const sin = Math.sin(rotation);

/**
 * Peirce quincuncial projection onto the base square of half side 1.
 *
 * The north pole is at the center, the south pole at the four corners, and the four singular points (on the
 * equator) at the edge midpoints: lon 0 at (1, 0), lon 90 at (0, -1), lon 180 at (-1, 0), lon 270 at (0, 1).
 * Returns null where the projection is undefined.
 */
export function peirce(lon: number, lat: number): Point | null {
  const p = proj([lon, lat]);
  if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) return null;
  return [(p[0] * cos - p[1] * sin) / halfSide, (p[0] * sin + p[1] * cos) / halfSide];
}

/**
 * Places a base-square point in tile (a, b) of the plane tiling. Tiles with odd a + b are rotated by 180°, so
 * coastlines and tracks continue smoothly across tile edges.
 */
export function tile(p: Point, a: number, b: number): Point {
  const s = (a + b) & 1 ? -1 : 1;
  return [s * p[0] + 2 * a, s * p[1] + 2 * b];
}

/**
 * The unit cell: the 2×2 block of tiles that fills the plane by translation alone, with period 4 map units in
 * each axis.
 */
export const CELL: Rect = { x0: -1, x1: 3, y0: -1, y1: 3 };

/** The four tile transforms inside the unit cell; drawing the base square under each fills the cell. */
export const TILE_TRANSFORMS: readonly ((p: Point) => Point)[] = [
  (p) => tile(p, 0, 0),
  (p) => tile(p, 1, 0),
  (p) => tile(p, 0, 1),
  (p) => tile(p, 1, 1),
];

/** Outlines of the four tiles of the unit cell, as polygons in map units. */
export const TILE_OUTLINES: readonly (readonly Point[])[] = [
  [[-1, -1], [1, -1], [1, 1], [-1, 1]],
  [[1, -1], [3, -1], [3, 1], [1, 1]],
  [[-1, 1], [1, 1], [1, 3], [-1, 3]],
  [[1, 1], [3, 1], [3, 3], [1, 3]],
];

/**
 * Finds where the segment (lon0, lat0)–(lon1, lat1) crosses one of the given meridians, taking the shorter way
 * around. Segments spanning more than 90° of longitude are not treated as crossing. The latitude is interpolated
 * linearly in longitude.
 */
export function meridianCrossing(
  lon0: number,
  lat0: number,
  lon1: number,
  lat1: number,
  meridians: readonly number[],
): { m: number; lat: number } | null {
  const d = ((lon1 - lon0 + 540) % 360) - 180;
  if (Math.abs(d) > 90) return null;
  for (const m of meridians) {
    const a = ((lon0 - m + 540) % 360) - 180;
    const b = a + d;
    if ((a < 0 && b >= 0) || (a >= 0 && b < 0)) return { m, lat: lat0 + (a / (a - b)) * (lat1 - lat0) };
  }
  return null;
}

const EDGE_MERIDIANS = [0, 90, 180, 270];

/**
 * Whether the segment crosses a cut of the base square. The cuts are the four southern half-meridians through
 * the singular points; a segment crossing one leaves the base square through an edge.
 */
export function crossesCut(lon0: number, lat0: number, lon1: number, lat1: number): boolean {
  const c = meridianCrossing(lon0, lat0, lon1, lat1, EDGE_MERIDIANS);
  return c !== null && c.lat < 0;
}

/** A point on the unit sphere. */
export type Vec3 = [number, number, number];

/** The point at longitude `lon` and latitude `lat` (degrees) on the unit sphere. */
export function toUnit(lon: number, lat: number): Vec3 {
  const [l, p] = [(lon * Math.PI) / 180, (lat * Math.PI) / 180];
  return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)];
}

/** The four branch points of the base square: the equator at the edge meridians. */
export const BRANCH_POINTS: readonly Vec3[] = EDGE_MERIDIANS.map((m) => toUnit(m, 0));

/**
 * The natural logarithm of the projection's scale factor at `p`, up to an additive constant. The flat metric of a
 * sphere with four cone points of angle π makes the scale factor proportional to ∏ chord(p, Aᵢ)^(−1/2) over the
 * branch points Aᵢ, so ln k = −¼ Σ ln |p − Aᵢ|² + constant. Infinite at a branch point.
 */
export function logScale(p: Vec3): number {
  let sum = 0;
  for (const a of BRANCH_POINTS) sum += Math.log((p[0] - a[0]) ** 2 + (p[1] - a[1]) ** 2 + (p[2] - a[2]) ** 2);
  return -sum / 4;
}

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest;
  const expectPoint = (p: readonly [number, number] | null, x: number, y: number, digits = 6) => {
    expect(p).not.toBeNull();
    expect(p![0]).toBeCloseTo(x, digits);
    expect(p![1]).toBeCloseTo(y, digits);
  };

  describe("peirce", () => {
    it("puts the north pole at the center of the base square", () => {
      expectPoint(peirce(0, 90), 0, 0);
    });

    it.each([
      [0, 1, 0],
      [90, 0, -1],
      [180, -1, 0],
      [-90, 0, 1],
    ])("puts the singular point at lon %d on an edge midpoint", (lon, x, y) => {
      expectPoint(peirce(lon, 0), x, y, 4);
    });

    it("puts the south pole at a corner", () => {
      const p = peirce(45, -89.999)!;
      expect(Math.abs(p[0])).toBeCloseTo(1, 3);
      expect(Math.abs(p[1])).toBeCloseTo(1, 3);
    });

    it("keeps every point inside the base square", () => {
      for (let lon = -180; lon < 180; lon += 15)
        for (let lat = -85; lat <= 90; lat += 15) {
          const p = peirce(lon, lat)!;
          expect(Math.max(Math.abs(p[0]), Math.abs(p[1]))).toBeLessThanOrEqual(1 + 1e-4);
        }
    });
  });

  describe("logScale", () => {
    // ln k measured on the projection: the map distance of a small step east and north over its angle on the sphere.
    const measured = (lon: number, lat: number) => {
      const h = 1e-5;
      const p = peirce(lon, lat)!;
      const dist = (q: Point | null) => Math.hypot(q![0] - p[0], q![1] - p[1]);
      const east = dist(peirce(lon + h, lat)) / ((h * Math.PI) / 180) / Math.cos((lat * Math.PI) / 180);
      const north = dist(peirce(lon, lat + h)) / ((h * Math.PI) / 180);
      return Math.log((east + north) / 2);
    };
    // Points spread over the sphere, away from the cuts and from the branch points.
    const points = [-60, -30, 0, 30, 60].flatMap((lat) => [20, 65, 110, 160, 200, 250, 335].map((lon) => [lon, lat]));

    it("matches the projection's scale factor up to a constant", () => {
      const offsets = points.map(([lon, lat]) => measured(lon, lat) - logScale(toUnit(lon, lat)));
      const spread = Math.max(...offsets) - Math.min(...offsets);
      expect(spread).toBeLessThan(1e-4);
    });

    it("grows without bound toward a branch point", () => {
      expect(logScale(toUnit(0.001, 0))).toBeGreaterThan(logScale(toUnit(1, 0)) + 1);
    });
  });

  describe("tile", () => {
    it("translates even tiles", () => {
      expect(tile([0.25, -0.5], 2, 0)).toEqual([4.25, -0.5]);
    });

    it("rotates odd tiles by 180 degrees", () => {
      expect(tile([0.25, -0.5], 1, 0)).toEqual([1.75, 0.5]);
      expect(tile([0.25, -0.5], 0, 1)).toEqual([-0.25, 2.5]);
    });

    it("covers the 2x2 unit cell with four transforms", () => {
      expect(TILE_TRANSFORMS.map((m) => m([0, 0]))).toEqual([
        [0, 0],
        [2, 0],
        [0, 2],
        [2, 2],
      ]);
    });
  });

  describe("meridianCrossing", () => {
    it("finds the crossing latitude by linear interpolation", () => {
      expect(meridianCrossing(-1, 10, 3, 30, [0])).toEqual({ m: 0, lat: 15 });
    });

    it("handles the antimeridian wrap", () => {
      expect(meridianCrossing(179, -10, -179, -20, [180])).toEqual({ m: 180, lat: -15 });
    });

    it("ignores segments longer than 90 degrees in longitude", () => {
      expect(meridianCrossing(-100, 0, 100, 0, [0])).toBeNull();
    });

    it("returns null when no meridian is crossed", () => {
      expect(meridianCrossing(10, 0, 20, 0, [0, 90])).toBeNull();
    });
  });

  describe("crossesCut", () => {
    it("is true for a southern crossing of an edge meridian", () => {
      expect(crossesCut(89, -30, 91, -31)).toBe(true);
    });

    it("is false for a northern crossing of the same meridian", () => {
      expect(crossesCut(89, 30, 91, 31)).toBe(false);
    });

    it("is false away from the edge meridians", () => {
      expect(crossesCut(40, -30, 50, -31)).toBe(false);
    });
  });
}
