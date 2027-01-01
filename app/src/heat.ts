import { inverseRaster, type InverseRaster } from "./geo/inverse";
import { orientedMap, type MapId, type Orientation } from "./geo/maps";
import { densityAt, densityOf } from "./track/occupancy";

/**
 * What a heat map is computed from: the map and its orientation, how many samples lie in each bin of the sphere, and
 * the smoothing radius (degrees). Plain data, so it can be posted to a worker.
 */
export type HeatRequest = { map: MapId; orientation: Orientation; counts: Float32Array; sigma: number };

/**
 * A heat map over a unit cell: the point of the sphere each texel shows, and the density of the fleet's time there, as
 * a multiple of the same time spread evenly over the sphere.
 */
export type Heat = { raster: InverseRaster; density: Float32Array };

/** The longer side of a heat map, in texels. The density is smoothed over degrees, so a finer one shows no more. */
export const HEAT_SIDE = 900;

/** Makes a function that computes heat maps and keeps the inverse of the last map, which costs more than the density. */
export function createHeatComputation(side = HEAT_SIDE): (request: HeatRequest) => Heat {
  let held: { key: string; raster: InverseRaster } | null = null;
  return ({ map, orientation, counts, sigma }) => {
    const key = `${map} ${orientation.meridian} ${orientation.turn}`;
    if (held?.key !== key) held = { key, raster: inverseRaster(orientedMap(map, orientation), side) };
    const { raster } = held;
    const onSphere = densityOf(counts, sigma);
    return { raster, density: raster.lon.map((lon, k) => densityAt(onSphere, lon, raster.lat[k])) };
  };
}

if (import.meta.vitest) {
  const { expect, it } = import.meta.vitest;
  const { MAPS } = await import("./geo/maps");
  const { texelAt } = await import("./geo/inverse");
  const { binsOf, countBins } = await import("./track/occupancy");

  it("shows the density of a point at its image, on either map, and keeps the inverse of the same map", () => {
    const compute = createHeatComputation(200);
    const counts = countBins([{ bins: binsOf([[139.5, 35.5]]) }]);
    for (const map of ["lee", "peirce"] as const) {
      const request: HeatRequest = { map, orientation: { meridian: MAPS[map].meridian, turn: 0 }, counts, sigma: 8 };
      const { raster, density } = compute(request);
      const at = (lon: number, lat: number) => density[texelAt(raster, MAPS[map], MAPS[map].project(lon, lat)!)];
      expect(at(139.5, 35.5) / Math.max(...density)).toBeGreaterThan(0.95);
      expect(at(-40, -35)).toBe(0);
      expect(compute({ ...request, sigma: 4 }).raster).toBe(raster);
    }
  });
}
