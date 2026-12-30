/** A point in map units. */
export type Point = [number, number];

/** An axis-aligned rectangle in map units. */
export type Rect = { x0: number; x1: number; y0: number; y1: number };

/** A point on the sphere as [longitude, latitude] in degrees. */
export type LonLat = [number, number];

/** A point on the unit sphere. */
export type Vec3 = [number, number, number];

/** The image of consecutive points of a polyline, continuous in the plane; point i of it is point `first + i` there. */
export type Run = { points: Point[]; first: number };

/**
 * A conformal world map with four branch points, which fills the plane without a seam: every point of the sphere has
 * many images, the copies of any one of them under `transforms` and the translations by whole cells. What is drawn
 * at one image is drawn at all of them, so it does not matter which image `project` or `runs` picks.
 */
export type Projection = {
  name: string;
  /** The longitude (degrees) of a branch point, which tells how the map is turned about the Earth's axis. */
  meridian: number;
  /** The angle (degrees, counter-clockwise) the plane is turned by from the map's own position. */
  turn: number;
  /** The angles below 180° the plane can be turned by; a half turn draws the same tiling. */
  turns: readonly number[];
  /** One image of the point at longitude `lon` and latitude `lat` (degrees), or null where it is undefined. */
  project(lon: number, lat: number): Point | null;
  /** Images of a polyline on the sphere, in runs of at least two points. */
  runs(line: readonly LonLat[]): Run[];
  /** The unit cell: the rectangle that fills the plane by translation alone. */
  cell: Rect;
  /** Maps from one image of a point to its images that differ by more than whole cells, itself included. */
  transforms: readonly ((p: Point) => Point)[];
  /** Lines marking one copy of the sphere in the plane. */
  outlines: readonly (readonly Point[])[];
  /** The four points of the sphere where the scale factor is infinite. */
  branchPoints: readonly Vec3[];
  /** The view to open on: its center, and the length in map units that nearly fills the shorter viewport side. */
  home: { center: Point; side: number };
};

/** The point at longitude `lon` and latitude `lat` (degrees) on the unit sphere. */
export function toUnit(lon: number, lat: number): Vec3 {
  const [l, p] = [(lon * Math.PI) / 180, (lat * Math.PI) / 180];
  return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)];
}

/**
 * The natural logarithm of the scale factor at `p` of the projection with these branch points, up to an additive
 * constant. The flat metric of a sphere with four cone points of angle π makes the scale factor proportional to
 * ∏ chord(p, Aᵢ)^(−1/2) over the branch points Aᵢ, so ln k = −¼ Σ ln |p − Aᵢ|² + constant. Infinite at a branch point.
 */
export function logScale(p: Vec3, branchPoints: readonly Vec3[]): number {
  let sum = 0;
  for (const a of branchPoints) sum += Math.log((p[0] - a[0]) ** 2 + (p[1] - a[1]) ** 2 + (p[2] - a[2]) ** 2);
  return -sum / 4;
}

/** The longitude `lon` (degrees) brought into [−180, 180). */
const wrapLon = (lon: number) => ((((lon + 180) % 360) + 360) % 360) - 180;

/**
 * The map turned about the Earth's axis until its `meridian` is the given longitude (degrees); the given map itself
 * when it already is. Only the sphere turns: the tiling of the plane and the view to open on stay as they are.
 */
export function atMeridian(map: Projection, meridian: number): Projection {
  const turn = meridian - map.meridian;
  if (turn === 0) return map;
  const back = (lon: number) => wrapLon(lon - turn);
  const [cos, sin] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
  return {
    ...map,
    meridian,
    project: (lon, lat) => map.project(back(lon), lat),
    runs: (line) => map.runs(line.map(([lon, lat]) => [back(lon), lat])),
    branchPoints: map.branchPoints.map(([x, y, z]) => [x * cos - y * sin, x * sin + y * cos, z]),
  };
}

/** The point `p` turned counter-clockwise about the origin by `degrees`. */
export function turnPoint([x, y]: Point, degrees: number): Point {
  const [cos, sin] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
  return [x * cos - y * sin, x * sin + y * cos];
}

/**
 * The map with its plane turned by one of its `turns` from its own position; the given map itself when it already is.
 * The sphere under it, and so every speed figure, stays as it is. A turned unit cell is no longer a rectangle along the
 * axes, so another is found: its sides are the shortest translations of the tiling along each axis, which exist only at
 * certain angles, and its transforms are the images of a point that differ by more than those translations.
 */
export function turned(map: Projection, turn: number): Projection {
  const by = turn - map.turn;
  if (by === 0) return map;
  if (!map.turns.includes(turn)) throw new RangeError(`${map.name} cannot be turned by ${turn}°.`);
  const r = (p: Point) => turnPoint(p, by);
  const [w, h] = [map.cell.x1 - map.cell.x0, map.cell.y1 - map.cell.y0];
  // Every transform is z ↦ ±z + t. The images near the origin, as the sign and the turned t.
  const steps = [-2, -1, 0, 1, 2];
  const images = map.transforms.flatMap((m) => {
    const [t, u] = [m([0, 0]), m([1, 0])];
    return steps.flatMap((i) =>
      steps.map((j) => ({ sign: u[0] > t[0] ? 1 : -1, t: r([t[0] + i * w, t[1] + j * h]) })),
    );
  });
  const EPS = 1e-9 * Math.max(w, h);
  /** The shortest translation along axis `a`. */
  const period = (a: 0 | 1) =>
    Math.min(...images.filter(({ sign, t }) => sign === 1 && Math.abs(t[1 - a]) < EPS && t[a] > EPS).map(({ t }) => t[a]));
  const [W, H] = [period(0), period(1)];
  const whole = (d: number, side: number) => Math.abs(d - side * Math.round(d / side)) < EPS;
  const kept: typeof images = [];
  // The nearest to the origin first, so the images stay near the cell.
  for (const m of images.sort((a, b) => Math.hypot(...a.t) - Math.hypot(...b.t)))
    if (!kept.some((k) => k.sign === m.sign && whole(k.t[0] - m.t[0], W) && whole(k.t[1] - m.t[1], H))) kept.push(m);
  return {
    ...map,
    turn,
    project: (lon, lat) => {
      const p = map.project(lon, lat);
      return p && r(p);
    },
    runs: (line) => map.runs(line).map(({ points, first }) => ({ points: points.map(r), first })),
    cell: { x0: 0, x1: W, y0: 0, y1: H },
    transforms: kept.map(({ sign, t }) => ([x, y]: Point): Point => [sign * x + t[0], sign * y + t[1]]),
    outlines: map.outlines.map((line) => line.map(r)),
    home: { ...map.home, center: r(map.home.center) },
  };
}

/** The smallest rectangle that reaches `margin` beyond every point; it meets nothing when there are no points. */
export function boundsOf(points: readonly Point[], margin = 0): Rect {
  const r: Rect = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  for (const [x, y] of points) {
    r.x0 = Math.min(r.x0, x - margin);
    r.x1 = Math.max(r.x1, x + margin);
    r.y0 = Math.min(r.y0, y - margin);
    r.y1 = Math.max(r.y1, y + margin);
  }
  return r;
}

/** The translations by whole cells, in map units, that bring `content` to meet `window`. */
export function cellShifts(content: Rect, window: Rect, cell: Rect): Point[] {
  const [w, h] = [cell.x1 - cell.x0, cell.y1 - cell.y0];
  const shifts: Point[] = [];
  for (let i = Math.ceil((window.x0 - content.x1) / w); i * w <= window.x1 - content.x0; i++)
    for (let j = Math.ceil((window.y0 - content.y1) / h); j * h <= window.y1 - content.y0; j++)
      shifts.push([i * w, j * h]);
  return shifts;
}

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest;

  describe("cellShifts", () => {
    const cell: Rect = { x0: 0, x1: 4, y0: 0, y1: 2 };
    // Adding 0 turns a shift of −0 into 0, which toEqual tells apart.
    const shifts = (content: Rect, window = cell) => cellShifts(content, window, cell).map(([x, y]) => [x + 0, y + 0]);

    it("leaves content inside the cell where it is", () => {
      expect(shifts({ x0: 1, x1: 2, y0: 0.5, y1: 1 })).toEqual([[0, 0]]);
    });

    it("repeats content across a cell edge on both sides", () => {
      expect(shifts({ x0: 3, x1: 5, y0: 0.5, y1: 1 })).toEqual([[-4, 0], [0, 0]]);
    });

    it("brings content far from the window into it", () => {
      expect(shifts({ x0: 41, x1: 42, y0: -19.5, y1: -19 })).toEqual([[-40, 20]]);
    });

    it("covers a window of several cells", () => {
      const window: Rect = { x0: 0, x1: 8, y0: 0, y1: 2 };
      expect(shifts({ x0: 1, x1: 2, y0: 0.5, y1: 1 }, window)).toEqual([[0, 0], [4, 0]]);
    });

    it("places nothing for no points", () => {
      expect(shifts(boundsOf([]))).toEqual([]);
    });
  });

  describe("atMeridian", async () => {
    const { MAPS } = await import("./maps");

    describe.each(Object.values(MAPS))("$name", (map) => {
      it("is the map itself at its own meridian", () => {
        expect(atMeridian(map, map.meridian)).toBe(map);
      });

      it("has a branch point on its meridian", () => {
        for (const m of [map.meridian, -180, -72.5, 100, 180]) {
          const [x, y] = toUnit(m, 0);
          // The horizontal part of a point on the meridian points toward (x, y).
          const on = atMeridian(map, m).branchPoints.some((a) => Math.abs(a[0] * x + a[1] * y - Math.hypot(a[0], a[1])) < 1e-12);
          expect(on).toBe(true);
        }
      });

      it.each([-180, -72.5, 100, 180])("draws a point where the map draws the one as far from its meridian, at %d", (m) => {
        const turned = atMeridian(map, m);
        for (const lon of [-180, -91, 10, 179])
          for (const lat of [-50, 20]) {
            const [p, q] = [turned.project(lon, lat)!, map.project(wrapLon(lon - m + map.meridian), lat)!];
            expect(p).toEqual(q);
          }
      });

      it.each([-180, -72.5, 100, 180])("keeps a loop around the globe free of jumps, at %d", (m) => {
        // Half a degree at 20° S, on tracks that pass every longitude and both ends of the longitude range.
        const line = Array.from({ length: 721 }, (_, k): LonLat => [wrapLon(k * 0.5 - 180), -20]);
        const steps = (runs: Run[]) =>
          runs.flatMap(({ points }) => points.slice(1).map((p, k) => Math.hypot(p[0] - points[k][0], p[1] - points[k][1])));
        const [own, turned] = [steps(map.runs(line)), steps(atMeridian(map, m).runs(line))];
        // A segment may end exactly on a cut, so one at each of the four cuts may be counted on either side.
        expect(Math.abs(turned.length - own.length)).toBeLessThanOrEqual(4);
        expect(Math.max(...turned)).toBeLessThan(1.05 * Math.max(...own));
      });

      it("moves the branch points of the scale factor with the map", () => {
        const turned = atMeridian(map, 100);
        const at = (lon: number, m: Projection) => logScale(toUnit(lon, 25), m.branchPoints);
        expect(at(12, turned)).toBeCloseTo(at(12 - 100 + map.meridian, map), 12);
      });
    });
  });

  describe("turned", async () => {
    const { MAPS } = await import("./maps");
    const near = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-9;
    /** The images of the point with image `p`, turned by `by`, that lie within `half` of the origin on both axes. */
    const images = (map: Projection, p: Point, half: number, by = 0) => {
      // The corners of the turned square lie farther out, by less than half.
      const reach = 1.5 * half;
      const window = { x0: -reach, x1: reach, y0: -reach, y1: reach };
      return map.transforms
        .flatMap((m) => {
          const [x, y] = m(p);
          return cellShifts(boundsOf([[x, y]]), window, map.cell).map(([dx, dy]) => turnPoint([x + dx, y + dy], by));
        })
        .filter(([x, y]) => Math.abs(x) <= half && Math.abs(y) <= half);
    };

    describe.each(Object.values(MAPS))("$name", (map) => {
      it("is the map itself when not turned", () => {
        expect(turned(map, 0)).toBe(map);
      });

      it("refuses an angle at which the tiling has no cell along the axes", () => {
        expect(() => turned(map, 10)).toThrow(RangeError);
      });

      it.each(map.turns.filter((t) => t !== 0))("draws the same tiling, turned by %d°, with every image once", (t) => {
        const m = turned(map, t);
        const [lon, lat] = [10, 40];
        const drawn = images(m, m.project(lon, lat)!, 11);
        const expected = images(map, map.project(lon, lat)!, 11, t);
        // The turned square is cut from a larger one, so compare inside the circle both cover.
        const inside = (all: Point[]) => all.filter((p) => Math.hypot(...p) < 10.5);
        expect(inside(drawn).length).toBeGreaterThan(20);
        expect(inside(drawn)).toHaveLength(inside(expected).length);
        for (const p of inside(drawn)) expect(expected.some((q) => near(p, q))).toBe(true);
      });

      it.each(map.turns)("keeps the area each copy of the sphere takes, at %d°", (t) => {
        const area = ({ cell, transforms }: Projection) =>
          ((cell.x1 - cell.x0) * (cell.y1 - cell.y0)) / transforms.length;
        expect(area(turned(map, t))).toBeCloseTo(area(map), 9);
      });
    });
  });

  describe("boundsOf", () => {
    it("reaches the margin beyond the points", () => {
      expect(boundsOf([[1, 5], [3, 2]], 0.5)).toEqual({ x0: 0.5, x1: 3.5, y0: 1.5, y1: 5.5 });
    });
  });
}
