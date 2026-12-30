import { toUnit, type LonLat, type Point, type Projection, type Run, type Vec3 } from "./projection";

/** Length of the image of an edge of the tetrahedron, B(1/6, 1/2) / 3. */
export const EDGE = 2.4286506478875816;

/** Longitude (degrees) of the edge on a meridian, unless the map is turned; there every branch point is at least 7° from land. */
const MERIDIAN = -35;

/** Half the angle (degrees) an edge of a regular tetrahedron subtends from the center of the sphere. */
const HALF_EDGE_DEG = (Math.atan(Math.SQRT2) * 180) / Math.PI;

const HALF_WIDTH = Math.sqrt(3) * EDGE;

// The four vertices of the tetrahedron, which are the branch points, with their images in one copy of the sphere.
const NORTH = { at: toUnit(MERIDIAN, HALF_EDGE_DEG), image: [0, 0] as Point };
const SOUTH = { at: toUnit(MERIDIAN, -HALF_EDGE_DEG), image: [0, -EDGE] as Point };
const WEST = { at: toUnit(MERIDIAN + 180 + HALF_EDGE_DEG, 0), image: [-HALF_WIDTH / 2, -EDGE / 2] as Point };
const EAST = { at: toUnit(MERIDIAN + 180 - HALF_EDGE_DEG, 0), image: [HALF_WIDTH / 2, -EDGE / 2] as Point };
type Vertex = typeof NORTH;

/**
 * The map around one vertex. `e1` and `e2` span the tangent plane there, `e1` toward the vertex `toward` and `e2`
 * a quarter turn counter-clockwise from it seen from outside the sphere; `axis` is the unit vector in the plane from
 * this vertex's image to that of `toward`.
 */
type Chart = { at: Vec3; e1: Vec3; e2: Vec3; image: Point; axis: Point };

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function chart({ at, image }: Vertex, toward: Vertex): Chart {
  const d = dot(toward.at, at);
  const t: Vec3 = [toward.at[0] - d * at[0], toward.at[1] - d * at[1], toward.at[2] - d * at[2]];
  const n = Math.hypot(...t);
  const e1: Vec3 = [t[0] / n, t[1] / n, t[2] / n];
  return {
    at,
    e1,
    e2: [at[1] * e1[2] - at[2] * e1[1], at[2] * e1[0] - at[0] * e1[2], at[0] * e1[1] - at[1] * e1[0]],
    image,
    axis: [(toward.image[0] - image[0]) / EDGE, (toward.image[1] - image[1]) / EDGE],
  };
}

const CHARTS: readonly Chart[] = [chart(NORTH, SOUTH), chart(SOUTH, NORTH), chart(WEST, NORTH), chart(EAST, NORTH)];

// binom(2n, n) / (4ⁿ (6n + 1)): the coefficients of ∫ t^(−1/2) (1 − t³)^(−1/2) dt from 0 to ζ, divided by 2 √ζ, in
// powers of ζ³. With |ζ³| at most 1/8, 18 terms leave a remainder below the rounding of a double.
const COEFFICIENTS: readonly number[] = Array.from({ length: 18 }).reduce<{ a: number[]; b: number }>(
  ({ a, b }, _, n) => ({ a: [...a, b / (6 * n + 1)], b: (b * (2 * n + 1)) / (2 * n + 2) }),
  { a: [], b: 1 },
).a;

/**
 * Lee's conformal tetrahedral projection in an oblique aspect (monograph §7.2): the sphere on the net of a regular
 * tetrahedron with one edge on the meridian 35°W and the opposite edge on the equator. The meridian edge is drawn
 * vertical with north up, and lengths are those of a unit sphere at the monograph's scale.
 *
 * A point is mapped in the chart of its nearest vertex: ζ is its stereographic coordinate there, scaled so that the
 * other three vertices lie at the cube roots of unity, which leaves |ζ| at most 1/2, and its image is a
 * Schwarz–Christoffel integral of ζ. Neighbouring points in different charts, or on either side of the square root's
 * cut, may get images in different copies of the sphere.
 */
export function lee(lon: number, lat: number): Point {
  const p = toUnit(lon, lat);
  let c = CHARTS[0];
  let nearest = -Infinity;
  for (const candidate of CHARTS) {
    const d = dot(p, candidate.at);
    if (d > nearest) [nearest, c] = [d, candidate];
  }
  const den = Math.SQRT2 * (1 + nearest);
  const [zr, zi] = [dot(p, c.e1) / den, dot(p, c.e2) / den];
  // ζ³
  const [qr, qi] = [zr * zr - zi * zi, 2 * zr * zi];
  const [cr, ci] = [qr * zr - qi * zi, qr * zi + qi * zr];
  // The series in ζ³, by Horner's rule.
  let [sr, si] = [0, 0];
  for (let n = COEFFICIENTS.length - 1; n >= 0; n--)
    [sr, si] = [sr * cr - si * ci + COEFFICIENTS[n], sr * ci + si * cr];
  // The principal square root of ζ, then w = 2 √ζ times the series.
  const m = Math.hypot(zr, zi);
  const rr = Math.sqrt((m + zr) / 2);
  const ri = (zi < 0 ? -1 : 1) * Math.sqrt(Math.max(0, (m - zr) / 2));
  const [wr, wi] = [2 * (rr * sr - ri * si), 2 * (rr * si + ri * sr)];
  return [c.image[0] + c.axis[0] * wr - c.axis[1] * wi, c.image[1] + c.axis[0] * wi + c.axis[1] * wr];
}

// The images of a point z are ±z + t, with t in the lattice of the translations by whole cells and those by whole
// cells plus half a cell in both directions.
const CELL = { x0: 0, x1: 2 * HALF_WIDTH, y0: 0, y1: 2 * EDGE };
const HALF_CELL: Point = [HALF_WIDTH, EDGE];

const distance2 = (p: Point, q: Point) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;

/** Of the points `p` plus a translation of the lattice, the one nearest to `target`. */
function nearestTranslate(p: Point, target: Point): Point {
  const near = (half: 0 | 1): Point => [
    p[0] + CELL.x1 * (Math.round((target[0] - p[0]) / CELL.x1 - half / 2) + half / 2),
    p[1] + CELL.y1 * (Math.round((target[1] - p[1]) / CELL.y1 - half / 2) + half / 2),
  ];
  const [a, b] = [near(0), near(1)];
  return distance2(a, target) <= distance2(b, target) ? a : b;
}

/** The image of the point with image `p` that is nearest to `target`. */
function nearestImage(p: Point, target: Point): Point {
  const a = nearestTranslate(p, target);
  const b = nearestTranslate([-p[0], -p[1]], target);
  return distance2(a, target) <= distance2(b, target) ? a : b;
}

/**
 * The continuous image of a polyline: each point goes to its image nearest to that of the point before it. A segment
 * subtends less than 180° at a branch point, so less than 90° at its image, and the image turned half around is
 * farther.
 */
function unfold(line: readonly LonLat[]): Run[] {
  if (line.length < 2) return [];
  const points: Point[] = [];
  for (const [lon, lat] of line) {
    const p = lee(lon, lat);
    points.push(points.length ? nearestImage(p, points[points.length - 1]) : p);
  }
  return [{ points, first: 0 }];
}

/**
 * The tiling of the plane by {@link lee}. The unit cell holds four copies of the sphere, two of them turned by 180°.
 * No line is ever cut, so a polyline is one run, which may leave the cell. The outlines are the six edges of the
 * tetrahedron; the map is centered on the middle of the meridian edge.
 */
export const OBLIQUE_LEE: Projection = {
  name: "Lee tetrahedral, oblique",
  meridian: MERIDIAN,
  turn: 0,
  turns: [0, 30, 60, 90, 120, 150],
  project: lee,
  runs: unfold,
  cell: CELL,
  transforms: [
    ([x, y]) => [x, y],
    ([x, y]) => [x + HALF_CELL[0], y + HALF_CELL[1]],
    ([x, y]) => [-x, -y],
    ([x, y]) => [HALF_CELL[0] - x, HALF_CELL[1] - y],
  ],
  outlines: [
    // The four edges between the two pairs, around the meridian edge.
    [NORTH.image, WEST.image, SOUTH.image, EAST.image, NORTH.image],
    [NORTH.image, SOUTH.image],
    // The edge on the equator, from the east vertex to the next image of the west one.
    [EAST.image, [HALF_WIDTH / 2, EDGE / 2]],
  ],
  branchPoints: [NORTH, SOUTH, WEST, EAST].map((v) => v.at),
  home: { center: [0, -EDGE / 2], side: 2 * EDGE },
};

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest;
  const { boundsOf, cellShifts, logScale, toUnit } = await import("./projection");
  const { COASTLINE } = await import("./coast");
  const { project, runs, transforms, cell, branchPoints } = OBLIQUE_LEE;
  const ALPHA = 54.735610317245346;
  const [W, H] = [cell.x1 - cell.x0, cell.y1 - cell.y0];
  const dist = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  /** Distance from `q` to the nearest image of the point whose image is `p`. */
  const toImages = (p: Point, q: Point) =>
    Math.min(
      ...transforms.flatMap((m) => {
        const a = m(p);
        return cellShifts(boundsOf([a]), boundsOf([q], W), cell).map(([dx, dy]) => dist([a[0] + dx, a[1] + dy], q));
      }),
    );
  // Points spread evenly over the sphere (a Fibonacci lattice).
  const spread = Array.from({ length: 500 }, (_, k): LonLat => [
    ((k * 137.50776405) % 360) - 180,
    (Math.asin(1 - (2 * k + 1) / 500) * 180) / Math.PI,
  ]);

  describe("project", () => {
    // Monograph §7.2: the meridian pair at 35°W and the equatorial pair at 90.26°E and 160.26°W go to the corners
    // of two equilateral triangles of side L, with the meridian edge vertical and north up.
    it.each([
      ["north", -35, ALPHA, 0, 0],
      ["south", -35, -ALPHA, 0, -2.42865],
      ["west", -160.26439, 0, -2.10327, -1.21433],
      ["east", 90.26439, 0, 2.10327, -1.21433],
    ])("puts the %s branch point at a corner of the triangles", (_, lon, lat, x, y) => {
      expect(toImages(project(lon, lat)!, [x, y])).toBeLessThan(1e-3);
    });

    it("draws the meridian edge downward and the equator eastward to the right", () => {
      const p = project(-35, 0)!;
      expect(toImages(p, [0, -EDGE / 2])).toBeLessThan(1e-12);
      const [north, east] = [runs([[-35, 0], [-35, 1]])[0].points, runs([[-35, 0], [-34, 0]])[0].points];
      const turned = north[1][1] > north[0][1] ? 1 : -1;
      expect((north[1][0] - north[0][0]) * turned).toBeCloseTo(0, 12);
      expect((east[1][0] - east[0][0]) * turned).toBeGreaterThan(0);
    });

    it("scales by K₀ ∏ chord^(−1/2) in every direction, everywhere", () => {
      const K0 = (2 * Math.SQRT2) / 3 ** 0.75;
      const h = 1e-4;
      const rad = Math.PI / 180;
      for (const [lon, lat] of spread) {
        if (Math.abs(lat) > 89) continue;
        const k = K0 * Math.exp(logScale(toUnit(lon, lat), branchPoints));
        const [w, e] = runs([[lon - h, lat], [lon + h, lat]])[0].points;
        const [s, n] = runs([[lon, lat - h], [lon, lat + h]])[0].points;
        expect(dist(w, e) / (2 * h * rad * Math.cos(lat * rad)) / k).toBeCloseTo(1, 5);
        expect(dist(s, n) / (2 * h * rad) / k).toBeCloseTo(1, 5);
      }
    });
  });

  describe("runs", () => {
    it("draws an edge of the tetrahedron as one straight segment of length L", () => {
      // The meridian edge, through the pole-free side; its ends are branch points.
      const line = Array.from({ length: 101 }, (_, k): LonLat => [-35, ALPHA - (2 * ALPHA * k) / 100]);
      const [{ points }] = runs(line);
      expect(dist(points[0], points[100])).toBeCloseTo(EDGE, 6);
      const length = points.slice(1).reduce((sum, p, k) => sum + dist(points[k], p), 0);
      expect(length).toBeCloseTo(EDGE, 6);
    });

    it("keeps a closed loop around the globe in one run without a jump", () => {
      const line = Array.from({ length: 721 }, (_, k): LonLat => [((k * 0.5 + 180) % 360) - 180, 20]);
      const all = runs(line);
      expect(all.map((r) => [r.first, r.points.length])).toEqual([[0, 721]]);
      // Half a degree at latitude 20 is 0.0082 rad, and the scale there stays below 1.6.
      for (let k = 1; k < 721; k++) expect(dist(all[0].points[k - 1], all[0].points[k])).toBeLessThan(0.0135);
    });

    it.each([-60, -40, -20, 20, 40, 60])("moves by the scale factor times the arc at every step around latitude %d", (lat) => {
      const K0 = (2 * Math.SQRT2) / 3 ** 0.75;
      const arc = (0.5 * Math.PI * Math.cos((lat * Math.PI) / 180)) / 180;
      const [{ points }] = runs(Array.from({ length: 721 }, (_, k): LonLat => [k * 0.5 - 180, lat]));
      for (let k = 1; k < 721; k++) {
        const scale = K0 * Math.exp(logScale(toUnit(k * 0.5 - 180.25, lat), branchPoints));
        expect(Math.abs(dist(points[k - 1], points[k]) / (scale * arc) - 1)).toBeLessThan(0.01);
      }
    });

    it("places every point at one of its images", () => {
      const line = COASTLINE[4];
      runs(line)[0].points.forEach((p, k) => expect(toImages(project(...line[k])!, p)).toBeLessThan(1e-9));
    });

    it("gives nothing for a single point", () => {
      expect(runs([[0, 0]])).toEqual([]);
    });
  });

  describe("tiling", () => {
    it("has a unit cell with the area of four copies of the sphere", () => {
      const K0 = (2 * Math.SQRT2) / 3 ** 0.75;
      const areas = spread.map(([lon, lat]) => (K0 * Math.exp(logScale(toUnit(lon, lat), branchPoints))) ** 2);
      const copy = (4 * Math.PI * areas.reduce((sum, a) => sum + a, 0)) / spread.length;
      expect((W * H) / copy).toBeCloseTo(4, 1);
    });

    it("puts the images of a point at different places in the cell", () => {
      const p = project(10, 40)!;
      const placed = transforms.map((m) => {
        const [x, y] = m(p);
        return [x - W * Math.floor(x / W), y - H * Math.floor(y / H)].map((v) => v.toFixed(6)).join();
      });
      expect(new Set(placed).size).toBe(4);
    });

    it("outlines the edge on the equator through its middle at 145°E", () => {
      const [[x0, y0], [x1, y1]] = OBLIQUE_LEE.outlines[2];
      expect(toImages(project(145, 0)!, [(x0 + x1) / 2, (y0 + y1) / 2])).toBeLessThan(1e-12);
      expect(dist([x0, y0], [x1, y1])).toBeCloseTo(EDGE, 12);
    });

    it("turns the map half around each branch point's image onto itself", () => {
      const p = project(10, 40)!;
      for (const [cx, cy] of [[0, 0], [0, -EDGE], [(-Math.sqrt(3) / 2) * EDGE, -EDGE / 2], [(Math.sqrt(3) / 2) * EDGE, -EDGE / 2]])
        expect(toImages(p, [2 * cx - p[0], 2 * cy - p[1]])).toBeLessThan(1e-9);
    });
  });
}
