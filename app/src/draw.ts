import type { SatRec } from "satellite.js";
import { MAPS, orientedMap, type MapId, type Orientation } from "./geo/maps";
import { periodMs, toSatRec } from "./orbit/propagate";
import { parseTle, SAMPLE_TLE, type Tle } from "./orbit/tle";
import { parseRfc3339 } from "./rfc3339";
import { TRACK_COLORS, type DrawnTrack } from "./render/cell";
import {
  buildChunk,
  CHUNK_SEC,
  chunkRanges,
  newestEpochMs,
  trackHead,
  type TrackChunk,
  type TrackHead,
  type Window,
} from "./track/build";

/** The panel's inputs, as typed, and the map chosen. Each map keeps its own orientation, so switching maps loses none. */
export type DrawForm = {
  map: MapId;
  meridians: Record<MapId, string>;
  turns: Record<MapId, number>;
  tle: string;
  start: string;
  hours: string;
  dt: string;
  markMinutes: string;
};

/**
 * A validated drawing request: the map to draw on and its orientation, readable element sets, the window start (Unix ms), its length
 * (hours), the step (seconds) and the mark interval (seconds). It holds only plain data so it can be posted to a
 * worker.
 */
export type DrawRequest = {
  map: MapId;
  orientation: Orientation;
  sats: Tle[];
  t0ms: number;
  hours: number;
  dt: number;
  markInterval: number;
};

/** What reading the panel's inputs produced: a request, or a message saying why the input could not be read. */
export type ReadResult = { ok: true; request: DrawRequest } | { ok: false; status: string };

/**
 * The tracks drawn for a request, every satellite of it included, with the chunks held: they cover the range from
 * `fromMs` to `untilMs` (Unix ms).
 */
export type Drawing = { tracks: DrawnTrack[]; fromMs: number; untilMs: number };

/** Opens a computation: one head per satellite of the request, with its color, before any chunk. */
export type DrawStart = { kind: "start"; heads: (TrackHead & { color: string })[]; t0ms: number };

/** One chunk of the computed range: each satellite's part of it, in the order of the heads. */
export type DrawChunk = { kind: "chunk"; parts: TrackChunk[] };

/** Closes the computation of the window, with the status message to show; chunks past the window may follow. */
export type DrawEnd = { kind: "end"; status: string };

/** What a computation posts, in order: one start, the window's chunks in time order, one end, then extensions. */
export type DrawMessage = DrawStart | DrawChunk | DrawEnd;

/** What the UI posts to a worker: a request to draw, then requests to extend its computed range up to a time. */
export type DrawCommand = { kind: "draw"; request: DrawRequest } | { kind: "ensure"; untilMs: number };

/**
 * A request's computation, continuing past the window when asked. It remembers only the step where its computed
 * range ends.
 */
export type Computation = {
  /** Yields the start, the window's chunks and the end. */
  window(): Generator<DrawMessage>;
  /** Yields the chunks that extend the computed range until it reaches `untilMs` (Unix ms); none if it does. */
  ensure(untilMs: number): Generator<DrawChunk>;
};

/**
 * The range, both ends included, of each numeric input of the panel, in the unit the panel shows: hours, seconds
 * and minutes.
 */
export const INPUT_RANGES = { hours: [0.5, 48], dt: [1, 300], markMinutes: [1, 120] } as const;

/** The range, both ends included, of a map's meridian, in degrees east. */
export const MERIDIAN_RANGE = [-180, 180] as const;

/**
 * The window, in hours, over which the monograph scores apparent-speed uniformity; the panel's
 * speed figures are comparable with the monograph's only over a held range at least this long.
 */
export const MONOGRAPH_WINDOW_HOURS = 24;

/** The panel's initial inputs. */
export const INITIAL_FORM: DrawForm = {
  map: "lee",
  meridians: { lee: String(MAPS.lee.meridian), peirce: String(MAPS.peirce.meridian) },
  turns: { lee: 0, peirce: 0 },
  tle: SAMPLE_TLE,
  start: "",
  hours: String(MONOGRAPH_WINDOW_HOURS),
  dt: "10",
  markMinutes: "10",
};

/** Formats Unix ms as an RFC 3339 date-time in UTC, without milliseconds when they are zero. */
export const formatUtc = (ms: number): string => new Date(ms).toISOString().replace(".000Z", "Z");

/**
 * Reads and validates the panel's inputs. This is cheap, so it runs where the input is typed and an error is
 * reported without starting any computation; on an error the previous tracks should stay.
 */
export function readForm(form: DrawForm): ReadResult {
  const sats = parseTle(form.tle);
  if (!sats.length)
    return {
      ok: false,
      status: 'No TLE found. Each satellite needs a line starting with "1 " followed by a line starting with "2 ".',
    };
  // A blank field reads as the number 0, which is a longitude.
  const meridian = form.meridians[form.map].trim() ? Number(form.meridians[form.map]) : NaN;
  if (!(meridian >= MERIDIAN_RANGE[0] && meridian <= MERIDIAN_RANGE[1]))
    return { ok: false, status: `Meridian must be ${MERIDIAN_RANGE[0]} to ${MERIDIAN_RANGE[1]}°, east positive.` };
  const inRange = (key: keyof typeof INPUT_RANGES) => {
    const v = Number(form[key]);
    return v >= INPUT_RANGES[key][0] && v <= INPUT_RANGES[key][1];
  };
  if (!(inRange("hours") && inRange("dt") && inRange("markMinutes"))) {
    const { hours: h, dt: s, markMinutes: m } = INPUT_RANGES;
    return {
      ok: false,
      status: `Window must be ${h[0]}–${h[1]} h, step ${s[0]}–${s[1]} s and marks every ${m[0]}–${m[1]} min.`,
    };
  }
  const hours = Number(form.hours);
  const dt = Number(form.dt);
  const markInterval = Number(form.markMinutes) * 60;
  const recs: SatRec[] = [];
  for (const sat of sats) {
    const rec = toSatRec(sat);
    if (typeof rec === "string") return { ok: false, status: rec };
    recs.push(rec);
  }
  const startText = form.start.trim();
  const t0ms = startText ? parseRfc3339(startText) : newestEpochMs(recs);
  if (t0ms === null)
    return { ok: false, status: "Start time not understood. Use an RFC 3339 date-time, e.g. 2026-10-15T00:00:00Z." };
  const orientation = { meridian, turn: form.turns[form.map] };
  return { ok: true, request: { map: form.map, orientation, sats, t0ms, hours, dt, markInterval } };
}

/**
 * Propagates every satellite of a validated request chunk by chunk, yielding the messages a worker posts. A
 * satellite with no point that propagated and projected over the window is named in the status.
 */
export function createComputation({ map: id, orientation, sats, t0ms, hours, dt, markInterval }: DrawRequest): Computation {
  const w: Window = { t0ms, dt, markInterval };
  const map = orientedMap(id, orientation);
  const recs = sats.map((sat) => toSatRec(sat) as SatRec);
  // The step where the computed range ends.
  let end = 0;
  const chunk = (range: [number, number]): DrawChunk => {
    end = range[1];
    return { kind: "chunk", parts: recs.map((rec) => buildChunk(rec, map, w, range)) };
  };
  return {
    *window() {
      const heads = sats.map((sat, i) => ({
        ...trackHead(sat.name, recs[i]),
        color: TRACK_COLORS[i % TRACK_COLORS.length],
      }));
      yield { kind: "start", heads, t0ms };
      const drawn = sats.map(() => false);
      // The window is [t0, t0 + hours], computed up to the first chunk boundary at or past its end.
      for (const range of chunkRanges(w, 0, t0ms + hours * 3600_000)) {
        const c = chunk(range);
        c.parts.forEach((part, i) => (drawn[i] ||= part.first !== null));
        yield c;
      }
      const n = drawn.filter(Boolean).length;
      const status = n
        ? `${n} track${n > 1 ? "s" : ""} from ${formatUtc(t0ms)}, ${hours} h at ${dt} s steps. Squares mark start points; the map repeats, so each start appears once per period.`
        : `${sats[drawn.lastIndexOf(false)].name}: propagation produced no points.`;
      yield { kind: "end", status };
    },
    *ensure(untilMs) {
      for (const range of chunkRanges(w, end, untilMs)) yield chunk(range);
    },
  };
}

/** The drawing a computation opens, with no chunk yet. */
export const startDrawing = ({ heads, t0ms }: DrawStart): Drawing => ({
  tracks: heads.map((h) => ({ ...h, chunks: [], trimmed: false })),
  fromMs: t0ms,
  untilMs: t0ms,
});

/** The drawing with one more chunk; the given drawing is left as it was. */
export const appendChunk = (d: Drawing, { parts }: DrawChunk): Drawing => ({
  ...d,
  tracks: d.tracks.map((tr, i) => ({ ...tr, chunks: [...tr.chunks, parts[i]] })),
  untilMs: parts[0].to,
});

/** How long chunks are held behind the clock: the panel's longest window. */
export const RETAIN_MS = 48 * 3600_000;

/**
 * How far past RETAIN_MS the oldest chunk may fall before chunks are dropped, so that the unit cell is rendered
 * again once for many chunks rather than once for each.
 */
export const DROP_BATCH_MS = 6 * 3600_000;

/**
 * The drawing with the chunks the clock at `clockMs` has left behind dropped: once the oldest chunk starts more
 * than RETAIN_MS + DROP_BATCH_MS behind the clock, every chunk that ends more than RETAIN_MS behind it goes, at
 * once. A track is trimmed once a dropped chunk held its start. The given drawing itself when nothing is dropped;
 * otherwise it is left as it was.
 */
export function retain<D extends Drawing>(d: D, clockMs: number): D {
  if (d.fromMs >= clockMs - RETAIN_MS - DROP_BATCH_MS) return d;
  const kept = (c: TrackChunk) => c.to >= clockMs - RETAIN_MS;
  const tracks = d.tracks.map((tr) => ({
    ...tr,
    chunks: tr.chunks.filter(kept),
    trimmed: tr.trimmed || tr.chunks.some((c) => c.first && !kept(c)),
  }));
  return { ...d, tracks, fromMs: tracks[0]?.chunks[0]?.from ?? d.untilMs };
}

/**
 * The time (Unix ms) to extend the computed range to when the clock is at `clockMs`, or null when the range
 * already asked for, up to `askedMs`, is enough. The range is kept `aheadMs` ahead of the clock; it is asked one
 * chunk further, so the request goes out about once per chunk of clock time rather than every frame.
 */
export function extensionTarget(clockMs: number, aheadMs: number, askedMs: number): number | null {
  return clockMs + aheadMs > askedMs ? clockMs + aheadMs + CHUNK_SEC * 1000 : null;
}

/** How far ahead of the clock the computed range is kept: one period of the slowest satellite plus one chunk. */
export const aheadMs = (tracks: readonly TrackHead[]): number =>
  Math.max(0, ...tracks.map((t) => periodMs(t.rec))) + CHUNK_SEC * 1000;

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest;
  const { subpoint } = await import("./orbit/propagate");
  const { hasPoints } = await import("./track/build");
  const { NO_SPEEDS } = await import("./track/stats");
  // The sample cut to 3 h, which keeps the chunk counts small.
  const sample = { ...(readForm(INITIAL_FORM) as { request: DrawRequest }).request, hours: 3 };
  // Receives every message of the computation for the form, as the UI does.
  const draw = (form: DrawForm) => {
    const r = readForm(form);
    if (!r.ok) return null;
    let d: Drawing | null = null;
    let status = "";
    for (const m of createComputation(r.request).window())
      if (m.kind === "start") d = startDrawing(m);
      else if (m.kind === "chunk") d = appendChunk(d!, m);
      else status = m.status;
    return { ...d!, status };
  };

  describe("readForm", () => {
    it("starts the sample at the newest epoch", () => {
      const r = readForm(INITIAL_FORM);
      expect(r.ok && formatUtc(r.request.t0ms)).toBe("2025-11-21T00:00:00Z");
      expect(r.ok && [r.request.hours, r.request.dt, r.request.markInterval]).toEqual([24, 10, 600]);
    });

    it("uses an explicit start time", () => {
      const r = readForm({ ...INITIAL_FORM, start: "2026-10-15T00:00:00Z" });
      expect(r.ok && r.request.t0ms).toBe(Date.parse("2026-10-15T00:00:00Z"));
    });

    it.each([
      { hours: "0.5", dt: "1" },
      { hours: "48", dt: "300" },
      { markMinutes: "1" },
      { markMinutes: "120" },
    ])("accepts %o, at the ends of the ranges", (patch) => {
      expect(readForm({ ...INITIAL_FORM, ...patch }).ok).toBe(true);
    });

    it("reads the meridian of the chosen map only", () => {
      const meridians = { lee: "x", peirce: "-17.5" };
      const r = readForm({ ...INITIAL_FORM, map: "peirce", meridians });
      expect(r.ok && r.request.orientation.meridian).toBe(-17.5);
    });

    it("starts each map in its own orientation", () => {
      for (const map of ["lee", "peirce"] as const) {
        const r = readForm({ ...INITIAL_FORM, map });
        expect(r.ok && orientedMap(map, r.request.orientation)).toBe(MAPS[map]);
      }
    });

    it.each([
      [{ tle: "nothing here" }, /^No TLE found/],
      [{ start: "yesterday" }, /^Start time not understood/],
      [{ start: "2026-10-15" }, /^Start time not understood/],
      [{ meridians: { lee: "", peirce: "0" } }, /^Meridian must be -180 to 180°/],
      [{ meridians: { lee: "181", peirce: "0" } }, /^Meridian must be/],
      [{ hours: "" }, /^Window must be 0\.5–48 h/],
      [{ hours: "0.4" }, /^Window must be 0\.5–48 h/],
      [{ hours: "48.5" }, /^Window must be 0\.5–48 h/],
      [{ dt: "0.5" }, /step 1–300 s/],
      [{ dt: "301" }, /step 1–300 s/],
      [{ markMinutes: "0.5" }, /marks every 1–120 min\.$/],
      [{ markMinutes: "121" }, /marks every 1–120 min\.$/],
    ])("reports %o", (patch, message) => {
      const r = readForm({ ...INITIAL_FORM, ...patch });
      expect(r.ok).toBe(false);
      expect(!r.ok && r.status).toMatch(message);
    });
  });

  describe("createComputation", () => {
    it("posts a start, the window's chunks in time order, then an end", () => {
      const kinds = [...createComputation(sample).window()].map((m) => m.kind);
      expect(kinds).toEqual(["start", ...Array(6).fill("chunk"), "end"]);
    });

    it("draws the sample", () => {
      const d = draw(INITIAL_FORM)!;
      expect(d.tracks.map((t) => t.color)).toEqual(TRACK_COLORS.slice(0, 3));
      expect(d.untilMs - d.fromMs).toBe(86400_000);
      expect(d.status).toMatch(/^3 tracks from 2025-11-21T00:00:00Z, 24 h at 10 s steps\./);
    });

    it("draws on the map the form names", () => {
      const first = (map: MapId) => draw({ ...INITIAL_FORM, map, hours: "0.5" })!.tracks[0].chunks[0].first;
      const [lon, lat] = subpoint(toSatRec(sample.sats[0]) as SatRec, sample.t0ms)!;
      expect(first("peirce")).toEqual(MAPS.peirce.project(lon, lat));
      expect(first("lee")).toEqual(MAPS.lee.project(lon, lat));
    });

    it("draws on the map in the form's orientation", () => {
      const d = draw({ ...INITIAL_FORM, meridians: { lee: "100", peirce: "0" }, turns: { lee: 30, peirce: 0 }, hours: "0.5" })!;
      const [lon, lat] = subpoint(toSatRec(sample.sats[0]) as SatRec, sample.t0ms)!;
      expect(d.tracks[0].chunks[0].first).toEqual(orientedMap("lee", { meridian: 100, turn: 30 }).project(lon, lat));
    });

    it("draws nothing, rather than failing, when no satellite propagates", () => {
      // A drag term of 0.1 brings the orbit down within days, so SGP4 fails a month after the epoch.
      const tle = `SYN-DECAYED
1 00000U          25325.00000000  .00000000  00000-0  10000-0 0    09
2 00000  30.0000 200.0000 0000000   0.0000   0.0000 16.00000000    03`;
      const d = draw({ ...INITIAL_FORM, tle, start: "2025-12-21T00:00:00Z" })!;
      expect(d.tracks.filter(hasPoints)).toEqual([]);
      expect(d.status).toBe("SYN-DECAYED: propagation produced no points.");
    });

    it("computes a window of one step as one chunk", () => {
      const chunks = [...createComputation({ ...sample, hours: 0.5, dt: 3600 }).window()].flatMap((m) =>
        m.kind === "chunk" ? [m] : [],
      );
      expect(chunks).toHaveLength(1);
      expect(chunks[0].parts[0].to - sample.t0ms).toBe(3600_000);
    });
  });

  describe("ensure", () => {
    const extended = () => {
      const c = createComputation(sample);
      const window = [...c.window()].filter((m) => m.kind === "chunk");
      return { c, window, more: [...c.ensure(sample.t0ms + 4 * 3600_000)] };
    };

    it("continues the computed range from the window's end until it reaches the time", () => {
      const { window, more } = extended();
      expect(more[0].parts[0].from).toBe(window.at(-1)!.parts[0].to);
      expect(more.at(-1)!.parts[0].to).toBeGreaterThanOrEqual(sample.t0ms + 4 * 3600_000);
      expect(more.at(-2)!.parts[0].to).toBeLessThan(sample.t0ms + 4 * 3600_000);
    });

    it("adds nothing when asked for a time already reached", () => {
      const { c } = extended();
      expect([...c.ensure(sample.t0ms + 4 * 3600_000)]).toEqual([]);
    });

    it("keeps the marks at multiples of the interval across the window's end", () => {
      const { window, more } = extended();
      const t = [...window, ...more].flatMap((m) => m.parts[0].marks.map((k) => k.t - sample.t0ms));
      expect(t).toEqual(t.map((_, i) => i * 600_000));
    });
  });

  describe("extensionTarget", () => {
    it("asks one chunk beyond the lead once the clock eats into it", () => {
      expect(extensionTarget(1000, 500, 1600)).toBeNull();
      expect(extensionTarget(1200, 500, 1600)).toBe(1700 + CHUNK_SEC * 1000);
    });
  });

  describe("retain", () => {
    const H = 3600_000;
    // Two tracks with a chunk every 30 minutes over `hours` hours from time 0.
    const held = (hours: number): Drawing => {
      const chunks = Array.from({ length: hours * 2 }, (_, i) => ({
        from: (i * H) / 2,
        to: ((i + 1) * H) / 2,
        pieces: [],
        marks: [],
        first: [0, 0] as [number, number],
        speeds: NO_SPEEDS,
        bins: new Uint16Array(),
      }));
      const track = (color: string) => ({ name: color, rec: {} as SatRec, inclination: 0, color, chunks, trimmed: false });
      return { tracks: [track("red"), track("blue")], fromMs: 0, untilMs: hours * H };
    };

    it("keeps every chunk while the oldest starts no more than 54 h behind the clock", () => {
      const d = held(56);
      expect(retain(d, 54 * H)).toBe(d);
    });

    it("then drops every chunk that ends more than 48 h behind the clock, at once", () => {
      const d = retain(held(56), 54 * H + 1);
      expect(d.fromMs).toBe(6 * H);
      for (const tr of d.tracks) {
        expect(tr.chunks[0].from).toBe(6 * H);
        expect(tr.chunks).toHaveLength(100);
        expect(tr.trimmed).toBe(true);
      }
      expect(d.untilMs).toBe(56 * H);
    });

    it("keeps the start of a track whose start is in a chunk still held", () => {
      const d = held(56);
      const late = { ...d.tracks[1], chunks: d.tracks[1].chunks.map((c, i) => (i < 20 ? { ...c, first: null } : c)) };
      expect(retain({ ...d, tracks: [d.tracks[0], late] }, 55 * H).tracks.map((t) => t.trimmed)).toEqual([true, false]);
    });

    it("leaves the drawing it drops from as it was", () => {
      const d = held(56);
      retain(d, 55 * H);
      expect([d.fromMs, d.tracks[0].chunks.length, d.tracks[0].trimmed]).toEqual([0, 112, false]);
    });
  });

  describe("appendChunk", () => {
    it("leaves the drawing it extends as it was", () => {
      const [start, chunk] = createComputation(sample).window();
      const before = startDrawing(start as DrawStart);
      const after = appendChunk(before, chunk as DrawChunk);
      expect(before.tracks.map((t) => t.chunks.length)).toEqual([0, 0, 0]);
      expect(after.tracks.map((t) => t.chunks.length)).toEqual([1, 1, 1]);
      expect(after.untilMs - after.fromMs).toBe(1800_000);
    });
  });
}
