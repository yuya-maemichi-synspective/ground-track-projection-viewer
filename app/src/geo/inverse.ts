import { boundsOf, cellShifts, toUnit, type Point, type Projection, type Vec3 } from "./projection";

/**
 * The point of the sphere shown at the middle of each texel of a unit cell, as its longitude and latitude (degrees).
 * Texels run row by row from the cell's corner (x0, y1).
 */
export type InverseRaster = { width: number; height: number; lon: Float32Array; lat: Float32Array };

const DEG = 180 / Math.PI;

/**
 * How near a branch point, in degrees, the mesh is left out: two images of a vertex are there about equally near those of
 * the others, so the nearest may be the wrong one. The map is taken there as the square root it is in the limit.
 */
const BESIDE_DEG = 1.5;

type Vertex = { image: Point; at: Vec3 };

/**
 * Inverts the map over its unit cell, `side` texels along the longer side. It projects a 1° mesh of the sphere and
 * interpolates in its triangles at every image that reaches the cell, so it needs nothing of a map but its forward
 * projection, its branch points and its tiling.
 */
export function inverseRaster(map: Projection, side: number): InverseRaster {
  const { cell, transforms } = map;
  const [cw, ch] = [cell.x1 - cell.x0, cell.y1 - cell.y0];
  const width = Math.round((side * cw) / Math.max(cw, ch));
  const height = Math.round((side * ch) / Math.max(cw, ch));
  const [sx, sy] = [width / cw, height / ch];
  const lon = new Float32Array(width * height).fill(NaN);
  const lat = new Float32Array(width * height).fill(NaN);

  /** The image nearest to `to` of the point with image `p`. */
  const nearest = (p: Point, to: Point): Point => {
    let best = p;
    let least = Infinity;
    for (const m of transforms) {
      const [x, y] = m(p);
      const q: Point = [x + cw * Math.round((to[0] - x) / cw), y + ch * Math.round((to[1] - y) / ch)];
      const d = (q[0] - to[0]) ** 2 + (q[1] - to[1]) ** 2;
      if (d < least) [best, least] = [q, d];
    }
    return best;
  };

  const fill = (a: Vertex, b: Vertex, c: Vertex) => {
    const [imageB, imageC] = [nearest(b.image, a.image), nearest(c.image, a.image)];
    for (const m of transforms) {
      const [A, B, C] = [m(a.image), m(imageB), m(imageC)];
      const [bx, by, cx, cy] = [B[0] - A[0], B[1] - A[1], C[0] - A[0], C[1] - A[1]];
      const den = bx * cy - cx * by;
      if (!den) continue;
      const box = boundsOf([A, B, C]);
      for (const [dx, dy] of cellShifts(box, cell, cell)) {
        const left = Math.max(0, Math.floor((box.x0 + dx - cell.x0) * sx));
        const right = Math.min(width - 1, Math.floor((box.x1 + dx - cell.x0) * sx));
        const top = Math.max(0, Math.floor((cell.y1 - box.y1 - dy) * sy));
        const bottom = Math.min(height - 1, Math.floor((cell.y1 - box.y0 - dy) * sy));
        for (let j = top; j <= bottom; j++)
          for (let i = left; i <= right; i++) {
            const x = cell.x0 + (i + 0.5) / sx - dx - A[0];
            const y = cell.y1 - (j + 0.5) / sy - dy - A[1];
            const s = (x * cy - cx * y) / den;
            const t = (bx * y - x * by) / den;
            // A texel on an edge belongs to the triangles on both sides, so rounding leaves none out.
            if (s < -1e-6 || t < -1e-6 || s + t > 1 + 1e-6) continue;
            const r = 1 - s - t;
            const X = r * a.at[0] + s * b.at[0] + t * c.at[0];
            const Y = r * a.at[1] + s * b.at[1] + t * c.at[1];
            const Z = r * a.at[2] + s * b.at[2] + t * c.at[2];
            lon[j * width + i] = Math.atan2(Y, X) * DEG;
            lat[j * width + i] = Math.atan2(Z, Math.hypot(X, Y)) * DEG;
          }
      }
    }
  };

  const cosBeside = Math.cos(BESIDE_DEG / DEG);
  const vertex = (i: number, j: number): Vertex | null => {
    const at = toUnit(i - 180, j - 90);
    if (map.branchPoints.some((b) => at[0] * b[0] + at[1] * b[1] + at[2] * b[2] > cosBeside)) return null;
    const image = map.project(i - 180, j - 90);
    return image && { image, at };
  };
  let west = Array.from({ length: 181 }, (_, j) => vertex(0, j));
  for (let i = 1; i <= 360; i++) {
    const east = Array.from({ length: 181 }, (_, j) => vertex(i, j));
    for (let j = 0; j < 180; j++) {
      const [a, b, c, d] = [west[j], east[j], east[j + 1], west[j + 1]];
      if (a && b && c) fill(a, b, c);
      if (a && c && d) fill(a, c, d);
    }
    west = east;
  }

  // Beside a branch point the offset z of an image from that of the branch point squares to the offset of the point on
  // the sphere, as complex numbers and up to a factor, which one point north of the branch point gives.
  const branches = map.branchPoints.flatMap((b) => {
    const [l, p] = [Math.atan2(b[1], b[0]), Math.asin(b[2])];
    const image = map.project(l * DEG, p * DEG);
    const beside = map.project(l * DEG, p * DEG + BESIDE_DEG);
    if (!image || !beside) return [];
    const east: Vec3 = [-Math.sin(l), Math.cos(l), 0];
    const north: Vec3 = [-Math.sin(p) * Math.cos(l), -Math.sin(p) * Math.sin(l), Math.cos(p)];
    const at = nearest(beside, image);
    const [zx, zy] = [at[0] - image[0], at[1] - image[1]];
    // i tan(1.5°) / z²
    const [qx, qy] = [zx * zx - zy * zy, 2 * zx * zy];
    const f = Math.tan(BESIDE_DEG / DEG) / (qx * qx + qy * qy);
    return [{ b, image, east, north, factor: [f * qy, f * qx] }];
  });
  for (let k = 0; k < lat.length; k++) {
    if (!Number.isNaN(lat[k])) continue;
    const texel: Point = [cell.x0 + ((k % width) + 0.5) / sx, cell.y1 - (Math.floor(k / width) + 0.5) / sy];
    let least = Infinity;
    for (const { b, image, east, north, factor } of branches) {
      const near = nearest(image, texel);
      const [zx, zy] = [texel[0] - near[0], texel[1] - near[1]];
      const d = Math.hypot(zx, zy);
      if (d >= least) continue;
      least = d;
      // A half turn between the images of the branch point leaves the square as it is.
      const [qx, qy] = [zx * zx - zy * zy, 2 * zx * zy];
      const [e, n] = [factor[0] * qx - factor[1] * qy, factor[0] * qy + factor[1] * qx];
      const [X, Y, Z] = [0, 1, 2].map((i) => b[i] + e * east[i] + n * north[i]);
      lon[k] = Math.atan2(Y, X) * DEG;
      lat[k] = Math.atan2(Z, Math.hypot(X, Y)) * DEG;
    }
  }
  return { width, height, lon, lat };
}

/** The index of the texel at a map point, at whichever of its images. */
export function texelAt({ width, height }: InverseRaster, { cell }: Projection, [x, y]: Point): number {
  const part = (d: number, side: number) => d / side - Math.floor(d / side);
  const i = Math.min(width - 1, Math.floor(part(x - cell.x0, cell.x1 - cell.x0) * width));
  const j = Math.min(height - 1, Math.floor(part(cell.y1 - y, cell.y1 - cell.y0) * height));
  return j * width + i;
}

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest;
  const { orientedMap } = await import("./maps");

  describe("inverseRaster", () => {
    for (const [id, meridian, turn] of [["lee", -35, 0], ["lee", 20, 30], ["peirce", 0, 0], ["peirce", 17, 45]] as const)
      it(`finds the point shown at every image, on ${id} at ${meridian}° turned by ${turn}°`, () => {
        const map = orientedMap(id, { meridian, turn });
        const raster = inverseRaster(map, 300);
        expect(raster.lat.some(Number.isNaN)).toBe(false);
        const { cell, transforms } = map;
        const [cw, ch] = [cell.x1 - cell.x0, cell.y1 - cell.y0];
        // An image of the point found is the middle of the texel, to a fraction of a texel, beside branch points too.
        let worst = 0;
        for (let k = 0; k < raster.lat.length; k++) {
          const [lon, lat] = [raster.lon[k], raster.lat[k]];
          const x = cell.x0 + (((k % raster.width) + 0.5) * cw) / raster.width;
          const y = cell.y1 - ((Math.floor(k / raster.width) + 0.5) * ch) / raster.height;
          const off = transforms.map((m) => {
            const q = m(map.project(lon, lat)!);
            const [dx, dy] = [q[0] - x, q[1] - y];
            return Math.hypot(dx - cw * Math.round(dx / cw), dy - ch * Math.round(dy / ch));
          });
          worst = Math.max(worst, (Math.min(...off) * raster.width) / cw);
        }
        expect(worst).toBeLessThan(0.25);
      });
  });
}
