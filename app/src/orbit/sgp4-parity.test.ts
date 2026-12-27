// The SPA uses satellite.js 7 while the frozen reference viewer (proto/viewers/peirce.html) uses satellite.js 5; this pins that
// the upgrade does not move the sub-satellite points.
import * as v5 from "satellite5";
import { describe, expect, it } from "vitest";
import { epochMs, subpoint, toSatRec } from "./propagate";
import { parseTle, SAMPLE_TLE } from "./tle";

// Beyond the circular, drag-free sample: drag with an eccentric orbit and a fractional-day epoch (near-earth), and
// two deep-space orbits (period over 225 min), one of them highly eccentric.
const EXTRA_TLE = `LEO-DRAG
1 25544U 98067A   26288.53472222  .00010000  00000-0  18000-3 0  9990
2 25544  51.6400 100.0000 0005000  90.0000 270.0000 15.50000000    01
GPS-LIKE
1 99998U 26001A   26288.25000000  .00000000  00000-0  00000+0 0  9990
2 99998  55.0000  45.0000 0100000 120.0000 240.0000  2.00561000    01
MOLNIYA
1 99999U 26001B   26288.75000000  .00000100  00000-0  10000-3 0  9990
2 99999  63.4000 300.0000 7000000 270.0000  30.0000  2.00600000    01`;

const v5Subpoint = (line1: string, line2: string, ms: number): [number, number] => {
  const rec = v5.twoline2satrec(line1, line2);
  const d = new Date(ms);
  const pv = v5.propagate(rec, d);
  const g = v5.eciToGeodetic(pv.position as v5.EciVec3<number>, v5.gstime(d));
  return [(g.longitude * 180) / Math.PI, (g.latitude * 180) / Math.PI];
};

describe("satellite.js 7 against 5", () => {
  for (const tle of parseTle(`${SAMPLE_TLE}\n${EXTRA_TLE}`))
    it(`gives the same sub-satellite points for ${tle.name}`, () => {
      const rec = toSatRec(tle);
      if (typeof rec === "string") throw new Error(rec);
      expect(epochMs(rec)).toBeCloseTo(((v5.twoline2satrec(tle.line1, tle.line2) as { jdsatepoch: number }).jdsatepoch - 2440587.5) * 86400000, 0);
      for (let h = 0; h <= 48; h += 1.7) {
        const ms = epochMs(rec) + h * 3600e3;
        const [lon, lat] = subpoint(rec, ms)!;
        const [lon5, lat5] = v5Subpoint(tle.line1, tle.line2, ms);
        expect(lon).toBeCloseTo(lon5, 9);
        expect(lat).toBeCloseTo(lat5, 9);
      }
    });
});
