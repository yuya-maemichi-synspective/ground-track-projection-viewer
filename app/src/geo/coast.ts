import coastline from "../data/ne_110m_coastline.json";
import type { Point } from "./peirce";
import { splitAtCuts, type LonLat } from "./pieces";

/** Natural Earth 110m coastlines as polylines of [lon, lat] in degrees. */
export const COASTLINE: readonly LonLat[][] = coastline.features.map((f) =>
  f.geometry.coordinates.map(([lon, lat]): LonLat => [lon, lat]),
);

/** The coastlines projected into the base square and split at its cuts. */
export const COAST_PIECES: readonly Point[][] = COASTLINE.flatMap((line) => splitAtCuts(line));

if (import.meta.vitest) {
  const { expect, it } = import.meta.vitest;

  it("loads every coastline feature", () => {
    expect(COASTLINE).toHaveLength(134);
  });

  it("splits coastlines into pieces inside the base square", () => {
    expect(COAST_PIECES.length).toBeGreaterThan(COASTLINE.length);
    for (const piece of COAST_PIECES)
      for (const [x, y] of piece) expect(Math.max(Math.abs(x), Math.abs(y))).toBeLessThanOrEqual(1 + 1e-4);
  });
}
