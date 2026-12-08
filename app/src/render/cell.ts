import { CELL, TILE_OUTLINES, TILE_TRANSFORMS, type Point } from "../geo/peirce";
import { trackStart, type Track, type TrackChunk } from "../track/build";

/** Colors read from the page's CSS custom properties. */
export type Theme = { bg: string; paper: string; coast: string; frame: string };

/** A track with the color it is drawn in. */
export type DrawnTrack = Track & { color: string };

/** Width of a track line, in CSS pixels. */
export const TRACK_WIDTH = 1.6;

/** Radius of a time mark, in CSS pixels. */
export const MARK_RADIUS = 2.6;

/**
 * Opacity of the whole window's tracks in the unit cell. They show the repeat pattern; the trail behind the clock
 * is drawn over them at full strength.
 */
export const FADED_ALPHA = 0.25;

/** Track colors, assigned in input order and repeated. */
export const TRACK_COLORS = ["#D5461F", "#1F6FD5", "#2A9D4A", "#8E44AD", "#E0A800", "#0E9AA7", "#C2185B", "#6D4C41"];

/** Reads the theme from the custom properties --bg, --paper, --coast and --frame of the root element. */
export function readTheme(): Theme {
  const cs = getComputedStyle(document.documentElement);
  const v = (k: string) => cs.getPropertyValue(`--${k}`).trim();
  return { bg: v("bg"), paper: v("paper"), coast: v("coast"), frame: v("frame") };
}

/**
 * What to draw of one track onto the unit cell: chunks of it, and whether its start square is still to be drawn,
 * at the first of them that has a start.
 */
export type CellTrack = { color: string; chunks: readonly TrackChunk[]; withStart: boolean };

/**
 * Renders the unit cell (the 2×2 block of tiles) into `target` at `scale` device pixels per map unit: tile
 * outlines, coastlines, faded tracks and start squares, each drawn under the four tile transforms. Time marks are
 * left to the trail behind the clock. Pixel (0, 0) of the target is map point (CELL.x0, CELL.y1).
 */
export function renderCell(
  target: HTMLCanvasElement,
  scale: number,
  dpr: number,
  theme: Theme,
  coast: readonly (readonly Point[])[],
  tracks: readonly DrawnTrack[],
): void {
  renderCellBase(target, scale, dpr, theme, coast);
  appendToCell(target, scale, dpr, theme, positionsOf(tracks, 0, Infinity));
}

/**
 * Renders the unit cell without tracks into `target` at `scale` device pixels per map unit: tile outlines and
 * coastlines under the four tile transforms. The tracks are then drawn with {@link appendToCell}.
 */
export function renderCellBase(
  target: HTMLCanvasElement,
  scale: number,
  dpr: number,
  theme: Theme,
  coast: readonly (readonly Point[])[],
): void {
  const { x0, x1, y0, y1 } = CELL;
  const w = Math.round((x1 - x0) * scale);
  const h = Math.round((y1 - y0) * scale);
  target.width = w;
  target.height = h;
  const b = target.getContext("2d")!;
  const toPx = pixelsOf(scale);

  b.fillStyle = theme.bg;
  b.fillRect(0, 0, w, h);
  b.strokeStyle = theme.frame;
  b.lineWidth = Math.max(1, dpr);
  b.fillStyle = theme.paper;
  for (const o of TILE_OUTLINES) {
    b.beginPath();
    o.forEach((q, i) => {
      const [px, py] = toPx(q);
      if (i) b.lineTo(px, py);
      else b.moveTo(px, py);
    });
    b.closePath();
    b.fill();
    b.stroke();
  }

  b.lineJoin = "round";
  b.strokeStyle = theme.coast;
  b.lineWidth = 0.8 * dpr;
  for (const m of TILE_TRANSFORMS) for (const piece of coast) polyline(b, toPx, piece, m);
}

/**
 * Draws more of the tracks onto a unit cell that {@link renderCell} rendered at the same scale: the faded pieces
 * of the given chunks and the start squares still to be drawn, under the four tile transforms. Nothing already
 * drawn is redrawn. Overlapping faded lines blend by drawing order, so the chunks are drawn one position at a time
 * across the tracks: the cell then comes out the same however the chunks were split between calls.
 */
export function appendToCell(
  target: HTMLCanvasElement,
  scale: number,
  dpr: number,
  theme: Theme,
  tracks: readonly CellTrack[],
): void {
  const b = target.getContext("2d")!;
  const toPx = pixelsOf(scale);
  b.lineJoin = "round";
  const starts = tracks.map((tr) => (tr.withStart ? tr.chunks.findIndex((c) => c.first) : -1));
  for (let k = 0; k < Math.max(0, ...tracks.map((tr) => tr.chunks.length)); k++)
    for (const m of TILE_TRANSFORMS)
      tracks.forEach((tr, i) => {
        const c = tr.chunks[k];
        if (!c) return;
        b.strokeStyle = tr.color;
        b.lineWidth = TRACK_WIDTH * dpr;
        b.globalAlpha = FADED_ALPHA;
        for (const piece of c.pieces) polyline(b, toPx, piece.points, m);
        b.globalAlpha = 1;
        if (starts[i] !== k || !c.first) return;
        const [px, py] = toPx(m(c.first));
        b.fillStyle = tr.color;
        b.strokeStyle = theme.paper;
        b.lineWidth = 1.5 * dpr;
        b.beginPath();
        b.rect(px - 4.5 * dpr, py - 4.5 * dpr, 9 * dpr, 9 * dpr);
        b.fill();
        b.stroke();
      });
}

/**
 * Chunk positions `from` (included) to `to` (excluded) of every track, to draw onto a unit cell that already
 * holds the positions before `from`: a track's start square is still to be drawn unless it lies before `from`
 * or has been dropped.
 */
export const positionsOf = (tracks: readonly DrawnTrack[], from: number, to: number): CellTrack[] =>
  tracks.map((tr) => ({
    color: tr.color,
    chunks: tr.chunks.slice(from, to),
    withStart: !tr.trimmed && !tr.chunks.slice(0, from).some((c) => c.first),
  }));

/**
 * What a unit cell rendered for `prev` lacks to show `next`: for each track, the chunks it has gained and
 * whether its start square is yet to be drawn. Null when `next` does not extend `prev` chunk by chunk, track by track,
 * so the cell must be rendered again.
 */
export function cellAdditions(prev: readonly DrawnTrack[], next: readonly DrawnTrack[]): CellTrack[] | null {
  if (prev.length !== next.length) return null;
  const added: CellTrack[] = [];
  for (let i = 0; i < next.length; i++) {
    const [p, n] = [prev[i], next[i]];
    const k = p.chunks.length;
    if (p.rec !== n.rec || p.color !== n.color || n.chunks.length < k || (k && n.chunks[k - 1] !== p.chunks[k - 1]))
      return null;
    added.push({ color: n.color, chunks: n.chunks.slice(k), withStart: !n.trimmed && !trackStart(p) });
  }
  return added;
}

/** Map point to pixel of a unit cell rendered at `scale`; pixel (0, 0) is map point (CELL.x0, CELL.y1). */
const pixelsOf =
  (scale: number) =>
  ([x, y]: Point): Point => [(x - CELL.x0) * scale, (CELL.y1 - y) * scale];

/** Strokes the polyline `pts`, transformed by `m`, in the current style. */
function polyline(
  b: CanvasRenderingContext2D,
  toPx: (p: Point) => Point,
  pts: readonly Point[],
  m: (p: Point) => Point,
) {
  b.beginPath();
  pts.forEach((p, i) => {
    const [px, py] = toPx(m(p));
    if (i) b.lineTo(px, py);
    else b.moveTo(px, py);
  });
  b.stroke();
}

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest;
  const chunk = (x: number): TrackChunk => ({
    from: x,
    to: x + 1,
    pieces: [],
    marks: [],
    first: x ? [x, 0] : null,
    speeds: { logs: { n: 0, mean: 0, m2: 0 }, far: { n: 0, mean: 0, m2: 0 } },
  });
  const rec = {} as DrawnTrack["rec"];
  const track = (...chunks: TrackChunk[]): DrawnTrack => ({
    name: "x",
    rec,
    inclination: 0,
    color: "red",
    chunks,
    trimmed: false,
  });
  const [c0, c1, c2] = [chunk(0), chunk(1), chunk(2)];

  describe("positionsOf", () => {
    it("gives each slice of positions its chunks, with the start square only in the slice that first has one", () => {
      const tr = track(c0, c1, c2);
      expect([0, 1, 2].map((k) => positionsOf([tr], k, k + 1)[0])).toEqual([
        { color: "red", chunks: [c0], withStart: true },
        { color: "red", chunks: [c1], withStart: true },
        { color: "red", chunks: [c2], withStart: false },
      ]);
    });

    it("gives all positions at once as the whole track", () => {
      expect(positionsOf([track(c0, c1)], 0, Infinity)).toEqual([{ color: "red", chunks: [c0, c1], withStart: true }]);
    });

    it("gives no start square to a track whose start has been dropped", () => {
      expect(positionsOf([{ ...track(c1, c2), trimmed: true }], 0, 1)[0].withStart).toBe(false);
    });
  });

  describe("cellAdditions", () => {
    it("adds the new chunks, and the start square while the track has none", () => {
      expect(cellAdditions([track(c0)], [track(c0, c1, c2)])).toEqual([
        { color: "red", chunks: [c1, c2], withStart: true },
      ]);
    });

    it("does not add a start square again", () => {
      expect(cellAdditions([track(c0, c1)], [track(c0, c1, c2)])![0].withStart).toBe(false);
    });

    it("adds no start square to a track whose start has been dropped", () => {
      const trimmed = (...chunks: TrackChunk[]) => ({ ...track(...chunks), trimmed: true });
      expect(cellAdditions([trimmed(c0)], [trimmed(c0, c1)])![0].withStart).toBe(false);
    });

    it("renders again when the tracks are not an extension", () => {
      const other = { ...track(c0), rec: {} as DrawnTrack["rec"] };
      expect([
        cellAdditions([track(c0)], [track(c0), track(c0)]),
        cellAdditions([track(c0)], [other]),
        cellAdditions([track(c0, c1)], [track(c0)]),
        cellAdditions([track(c0, c1)], [track(c0, c2)]),
      ]).toEqual([null, null, null, null]);
    });
  });
}
