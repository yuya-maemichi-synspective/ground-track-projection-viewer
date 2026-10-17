// RFC 3339 section 5.6 date-time: full-date "T" full-time, where the offset ("Z" or ±hh:mm) is required. The
// letters are case-insensitive there; the space that its note allows in place of "T" is not accepted.
const DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})[Tt](\d{2}):(\d{2}):(\d{2})(\.\d+)?(?:[Zz]|([+-])(\d{2}):(\d{2}))$/;

/**
 * Reads an RFC 3339 date-time as Unix ms, or returns null if the text is not one. Fractional seconds are kept to
 * the millisecond. A leap second (second 60) is rejected, since Unix time cannot name it.
 */
export function parseRfc3339(text: string): number | null {
  const m = DATE_TIME.exec(text);
  if (!m) return null;
  const [y, mo, d, h, mi, s] = m.slice(1, 7).map(Number);
  // Date.UTC reads years 0-99 as 1900-1999, so the year is set on its own. It also rolls over out-of-range fields
  // (February 30 becomes March 2), so the fields must read back unchanged.
  const t = new Date(Date.UTC(2000, mo - 1, d, h, mi, s));
  t.setUTCFullYear(y);
  const ms = t.getTime();
  const fields = [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCHours(), t.getUTCMinutes(), t.getUTCSeconds()];
  if (fields.some((f, i) => f !== [y, mo, d, h, mi, s][i])) return null;
  const [sign, oh, om] = [m[8], Number(m[9] ?? 0), Number(m[10] ?? 0)];
  if (oh > 23 || om > 59) return null;
  const offsetMin = (sign === "-" ? -1 : 1) * (oh * 60 + om);
  // Truncated to the millisecond by its digits; as a float a long fraction can round up (".0299999999999999999"
  // would read as 30 ms).
  const fracMs = Number((m[7] ?? ".").slice(1, 4).padEnd(3, "0"));
  return ms + fracMs - offsetMin * 60000;
}

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest;
  const utc = (iso: string) => new Date(iso).getTime();

  describe("parseRfc3339", () => {
    it.each([
      ["2026-10-15T00:00:00Z", utc("2026-10-15T00:00:00.000Z")],
      ["2026-10-15t00:00:00z", utc("2026-10-15T00:00:00.000Z")],
      ["2026-10-15T09:00:00+09:00", utc("2026-10-15T00:00:00.000Z")],
      ["2026-10-14T19:30:00-04:30", utc("2026-10-15T00:00:00.000Z")],
      ["2026-10-15T00:00:00.25Z", utc("2026-10-15T00:00:00.250Z")],
      ["2026-10-15T00:00:00.123456Z", utc("2026-10-15T00:00:00.123Z")],
      ["2026-10-15T00:00:00.0299999999999999999Z", utc("2026-10-15T00:00:00.029Z")],
      ["2024-02-29T12:00:00Z", utc("2024-02-29T12:00:00.000Z")],
      ["0050-01-01T00:00:00Z", utc("0050-01-01T00:00:00.000Z")],
    ])("reads %s", (text, ms) => {
      expect(parseRfc3339(text)).toBe(ms);
    });

    it.each([
      ["a date only", "2026-10-15"],
      ["no offset", "2026-10-15T00:00:00"],
      ["no seconds", "2026-10-15T00:00Z"],
      ["a space before the time", "2026-10-15 00:00:00Z"],
      ["a free-form date", "Oct 15 2026"],
      ["surrounding text", " 2026-10-15T00:00:00Z"],
      ["a day the month lacks", "2026-02-29T00:00:00Z"],
      ["month 13", "2026-13-01T00:00:00Z"],
      ["hour 24", "2026-10-15T24:00:00Z"],
      ["an offset hour past 23", "2026-10-15T00:00:00+24:00"],
      ["an offset minute past 59", "2026-10-15T00:00:00+09:60"],
      ["an empty fraction", "2026-10-15T00:00:00.Z"],
      ["a leap second", "2016-12-31T23:59:60Z"],
    ])("rejects %s", (_, text) => {
      expect(parseRfc3339(text)).toBeNull();
    });
  });
}
