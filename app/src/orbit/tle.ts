/** One satellite's two-line element set, with a display name. */
export type Tle = { name: string; line1: string; line2: string };

/**
 * Parses pasted TLE text. Each satellite is a line starting with "1 " directly followed by a line starting with
 * "2 "; a preceding line, if any, is its name, otherwise the catalog number from line 1 is used. Blank lines and
 * trailing whitespace are ignored.
 */
export function parseTle(text: string): Tle[] {
  const lines = text
    .split(/\r?\n/)
    .map((s) => s.trimEnd())
    .filter((s) => s.trim().length);
  const sats: Tle[] = [];
  let name: string | null = null;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (l.startsWith("1 ") && i + 1 < lines.length && lines[i + 1].startsWith("2 ")) {
      sats.push({ name: name || l.slice(2, 7).trim(), line1: l, line2: lines[i + 1] });
      name = null;
      i++;
    } else name = l.trim();
  }
  return sats;
}

/** Three synthetic circular orbits (sun-synchronous, ISS-like and low-inclination) shown on first load. */
export const SAMPLE_TLE = `SYN-SSO-97
1 00000U          25325.00000000  .00000000  00000-0  00000+0 0    09
2 00000  97.4000 100.0000 0000000   0.0000   0.0000 15.02237003    06
SYN-LEO-51
1 00000U          25325.00000000  .00000000  00000-0  00000+0 0    09
2 00000  51.6000  30.0000 0000000   0.0000   0.0000 15.48880433    01
SYN-LEO-30
1 00000U          25325.00000000  .00000000  00000-0  00000+0 0    09
2 00000  30.0000 200.0000 0000000   0.0000   0.0000 15.21936487    03`;

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest;
  const L1 = "1 25544U 98067A   26288.50000000  .00010000  00000-0  18000-3 0  9990";
  const L2 = "2 25544  51.6400 100.0000 0005000  90.0000 270.0000 15.50000000    01";

  describe("parseTle", () => {
    it("reads the three-line form", () => {
      expect(parseTle(`ISS\n${L1}\n${L2}`)).toEqual([{ name: "ISS", line1: L1, line2: L2 }]);
    });

    it("falls back to the catalog number without a name line", () => {
      expect(parseTle(`${L1}\n${L2}`)[0].name).toBe("25544");
    });

    it("tolerates CRLF, blank lines and trailing spaces", () => {
      expect(parseTle(`\r\n  ISS  \r\n${L1}   \r\n\r\n${L2}\r\n`)).toEqual([{ name: "ISS", line1: L1, line2: L2 }]);
    });

    it("skips a line 1 without its line 2", () => {
      expect(parseTle(`${L1}\nnot a tle`)).toEqual([]);
    });

    it("reads the sample", () => {
      expect(parseTle(SAMPLE_TLE).map((t) => t.name)).toEqual(["SYN-SSO-97", "SYN-LEO-51", "SYN-LEO-30"]);
    });
  });
}
