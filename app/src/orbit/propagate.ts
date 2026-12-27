import { eciToGeodetic, gstime, propagate as sgp4, twoline2satrec, type SatRec } from "satellite.js";
import type { LonLat } from "../geo/projection";
import { parseTle, SAMPLE_TLE, type Tle } from "./tle";

/** Sub-satellite points sampled at uniform steps; t is seconds from the start of the window. */
export type Samples = { points: LonLat[]; t: number[] };

/**
 * Builds the SGP4 record for a TLE, or returns an error message if the elements cannot be read.
 */
export function toSatRec(tle: Tle): SatRec | string {
  const rec = twoline2satrec(tle.line1, tle.line2);
  if (rec.error !== 0 || !Number.isFinite(rec.jdsatepoch)) return `${tle.name}: TLE could not be read.`;
  return rec;
}

/** Epoch of the element set as Unix milliseconds. */
export const epochMs = (rec: SatRec): number => (rec.jdsatepoch - 2440587.5) * 86400000;

/** Inclination of the element set in degrees. */
export const inclinationDeg = (rec: SatRec): number => (rec.inclo * 180) / Math.PI;

/** Orbital period of the element set in ms, from its mean motion as given in the TLE (`nokozai`, rad/min). */
export const periodMs = (rec: SatRec): number => ((2 * Math.PI) / rec.nokozai) * 60000;

/** Geodetic sub-satellite point at Unix time ms, or null where SGP4 fails. */
export function subpoint(rec: SatRec, ms: number): LonLat | null {
  const d = new Date(ms);
  const pv = sgp4(rec, d);
  if (!pv || typeof pv.position !== "object") return null;
  const g = eciToGeodetic(pv.position, gstime(d));
  return [(g.longitude * 180) / Math.PI, (g.latitude * 180) / Math.PI];
}

/**
 * Samples the sub-satellite point at steps `from` to `to`, both included, of dt seconds from t0ms. Steps where
 * SGP4 fails are omitted, so t may have gaps.
 */
export function propagate(rec: SatRec, t0ms: number, dt: number, from: number, to: number): Samples {
  const points: LonLat[] = [];
  const t: number[] = [];
  for (let k = from; k <= to; k++) {
    const s = subpoint(rec, t0ms + k * dt * 1000);
    if (!s) continue;
    points.push(s);
    t.push(k * dt);
  }
  return { points, t };
}

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest;
  const [sso] = parseTle(SAMPLE_TLE);
  const rec = toSatRec(sso) as SatRec;

  describe("toSatRec", () => {
    it("reads epoch and inclination", () => {
      expect(new Date(epochMs(rec)).toISOString()).toBe("2025-11-21T00:00:00.000Z");
      expect(inclinationDeg(rec)).toBeCloseTo(97.4, 6);
    });

    it("reads the orbital period from the mean motion", () => {
      // 15.02237003 revolutions per day in the sample's line 2.
      expect(periodMs(rec) / 60000).toBeCloseTo(1440 / 15.02237003, 1);
    });

    it("rejects unreadable elements", () => {
      expect(toSatRec({ name: "X", line1: "1 garbage", line2: "2 garbage" })).toBe("X: TLE could not be read.");
    });
  });

  describe("propagate", () => {
    it("samples every step from `from` to `to`", () => {
      const s = propagate(rec, epochMs(rec), 60, 0, 59);
      expect(s.points).toHaveLength(60);
      expect(s.t.slice(0, 3)).toEqual([0, 60, 120]);
    });

    it("times a later range of steps from t0ms, not from its first step", () => {
      const s = propagate(rec, epochMs(rec), 60, 10, 12);
      expect(s.t).toEqual([600, 660, 720]);
      expect(s.points[0]).toEqual(propagate(rec, epochMs(rec), 60, 0, 10).points[10]);
    });

    it("stays within the inclination in latitude", () => {
      const s = propagate(rec, epochMs(rec), 30, 0, 239);
      for (const [lon, lat] of s.points) {
        expect(Math.abs(lat)).toBeLessThanOrEqual(180 - 97.4 + 0.5);
        expect(Math.abs(lon)).toBeLessThanOrEqual(180);
      }
    });
  });
}
