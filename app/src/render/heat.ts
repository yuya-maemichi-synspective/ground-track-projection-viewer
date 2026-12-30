import { texelAt } from "../geo/inverse";
import type { Point, Projection } from "../geo/projection";
import type { Heat } from "../heat";
import type { Theme } from "./cell";

/** The density drawn in the darkest color of the scale (the lightest on a dark page), and so is anything above it. */
export const HEAT_TOP = 2;

/** What a heat map says at a point: its longitude and latitude (degrees) and the density there. */
export type HeatReading = { lon: number; lat: number; density: number };

/** Steps of the color scale; more would not differ in 8 bits per channel. */
const STEPS = 512;

/** The scale as RGBA bytes, from no density to HEAT_TOP, linear between the theme's colors, which are `#rrggbb`. */
export function heatScale(colors: readonly string[]): Uint8ClampedArray {
  const stops = colors.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
  const scale = new Uint8ClampedArray(4 * STEPS);
  for (let s = 0; s < STEPS; s++) {
    const u = (s / (STEPS - 1)) * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(u));
    stops[i].forEach((a, channel) => (scale[4 * s + channel] = a + (stops[i + 1][channel] - a) * (u - i)));
    scale[4 * s + 3] = 255;
  }
  return scale;
}

/** Paints a heat map in the theme's colors, a pixel per texel. */
export function paintHeat({ raster: { width, height }, density }: Heat, theme: Theme): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(width, height);
  const scale = heatScale(theme.heat);
  density.forEach((d, k) => {
    const s = 4 * Math.round(Math.min(1, d / HEAT_TOP) * (STEPS - 1));
    for (let channel = 0; channel < 4; channel++) image.data[4 * k + channel] = scale[s + channel];
  });
  ctx.putImageData(image, 0, 0);
  return canvas;
}

/** What the heat map says at a map point. */
export function readHeat({ raster, density }: Heat, map: Projection, p: Point): HeatReading {
  const k = texelAt(raster, map, p);
  return { lon: raster.lon[k], lat: raster.lat[k], density: density[k] };
}

if (import.meta.vitest) {
  const { expect, it } = import.meta.vitest;

  it("runs the scale linearly through the theme's colors", () => {
    const scale = heatScale(["#000000", "#ff0000", "#ff00ff"]);
    const at = (part: number) => [...scale.slice(4 * Math.round(part * (STEPS - 1))).slice(0, 4)];
    expect(at(0)).toEqual([0, 0, 0, 255]);
    expect(at(1)).toEqual([255, 0, 255, 255]);
    expect(at(0.25)[0]).toBeCloseTo(128, -1);
    expect(at(0.75)[2]).toBeCloseTo(128, -1);
  });
}
