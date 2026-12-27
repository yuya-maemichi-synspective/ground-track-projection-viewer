import coastline from "../data/ne_110m_coastline.json";
import type { LonLat } from "./projection";

/** Natural Earth 110m coastlines as polylines of [lon, lat] in degrees. */
export const COASTLINE: readonly LonLat[][] = coastline.features.map((f) =>
  f.geometry.coordinates.map(([lon, lat]): LonLat => [lon, lat]),
);

if (import.meta.vitest) {
  const { expect, it } = import.meta.vitest;

  it("loads every coastline feature", () => {
    expect(COASTLINE).toHaveLength(134);
  });
}
