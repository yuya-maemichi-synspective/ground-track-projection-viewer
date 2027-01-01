import { boundsOf, cellShifts, type Point, type Projection, type Rect } from "../geo/projection";
import { trackStart, type Track, type TrackChunk } from "../track/build";

/** Colors read from the page's CSS custom properties. */
export type Theme = {
  paper: string;
  coast: string;
  frame: string;
  /** The coastlines over a heat map. */
  heatCoast: string;
  /** The singular points, which are marked over a heat map. */
  singular: string;
  /** The heat map's scale, from no density to its top, in equal steps. */
  heat: readonly [string, string, string];
};

/**
 * Device pixels per map unit along each axis. A rendered unit cell is a whole number of pixels on both sides, so
 * unless the cell is a square the two differ, by less than a pixel over the cell.
 */
export type Scale = { x: number; y: number };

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

/** Reads the theme from the custom properties of the root element. */
export function readTheme(): Theme {
  const cs = getComputedStyle(document.documentElement);
  const v = (k: string) => cs.getPropertyValue(`--${k}`).trim();
  return {
    paper: v("paper"),
    coast: v("coast"),
    frame: v("frame"),
    heatCoast: v("heat-coast"),
    singular: v("ink"),
    heat: [v("heat-0"), v("heat-1"), v("heat-2")],
  };
}

/**
 * What to draw of one track onto the unit cell: chunks of it, and whether its start square is still to be drawn,
 * at the first of them that has a start.
 */
export type CellTrack = { color: string; chunks: readonly TrackChunk[]; withStart: boolean };

/**
 * Renders the unit cell of the map into `target` at `scale`: outlines, coastlines, faded tracks and start squares,
 * at every image that reaches the cell. Time marks are left to the trail behind the clock. Pixel (0, 0) of the
 * target is the cell's corner (x0, y1). The background stays transparent, so a heat map can lie under the lines.
 */
export function renderCell(
  target: HTMLCanvasElement,
  map: Projection,
  scale: Scale,
  dpr: number,
  theme: Theme,
  coast: readonly (readonly Point[])[],
  tracks: readonly CellTrack[],
  overHeat: boolean,
): void {
  renderCellBase(target, map, scale, dpr, theme, coast, overHeat);
  appendToCell(target, map, scale, dpr, theme, tracks);
}

/**
 * Renders the unit cell without tracks into `target` at `scale`: outlines and coastlines at every image that reaches
 * the cell and, to lie over a heat map, stronger coastlines and rings at the singular points. The tracks are then
 * drawn with {@link appendToCell}.
 */
export function renderCellBase(
  target: HTMLCanvasElement,
  map: Projection,
  scale: Scale,
  dpr: number,
  theme: Theme,
  coast: readonly (readonly Point[])[],
  overHeat: boolean,
): void {
  const { x0, x1, y0, y1 } = map.cell;
  target.width = Math.round((x1 - x0) * scale.x);
  target.height = Math.round((y1 - y0) * scale.y);
  const b = target.getContext("2d")!;
  b.lineJoin = "round";
  b.strokeStyle = theme.frame;
  b.lineWidth = Math.max(1, dpr);
  for (const m of map.transforms) for (const line of map.outlines) polyline(b, map.cell, scale, line, m);
  b.strokeStyle = overHeat ? theme.heatCoast : theme.coast;
  b.lineWidth = 0.8 * dpr;
  for (const m of map.transforms) for (const line of coast) polyline(b, map.cell, scale, line, m);
  if (!overHeat) return;
  b.strokeStyle = theme.singular;
  b.lineWidth = 2 * dpr;
  for (const [x, y, z] of map.branchPoints) {
    const p = map.project((Math.atan2(y, x) * 180) / Math.PI, (Math.asin(z) * 180) / Math.PI);
    if (!p) continue;
    for (const m of map.transforms) {
      const q = m(p);
      for (const shift of cellShifts(boundsOf([q], (7 * dpr) / Math.min(scale.x, scale.y)), map.cell, map.cell)) {
        const [px, py] = toPixel(map.cell, scale, q, shift);
        b.beginPath();
        b.arc(px, py, 6 * dpr, 0, 2 * Math.PI);
        b.stroke();
      }
    }
  }
}

/**
 * Draws more of the tracks onto a unit cell that {@link renderCell} rendered for the same map and scale: the faded
 * pieces of the given chunks and the start squares still to be drawn, at every image that reaches the cell. Nothing
 * already drawn is redrawn. Overlapping faded lines blend by drawing order, so the chunks are drawn one position at
 * a time across the tracks: the cell then comes out the same however the chunks were split between calls.
 */
export function appendToCell(
  target: HTMLCanvasElement,
  map: Projection,
  scale: Scale,
  dpr: number,
  theme: Theme,
  tracks: readonly CellTrack[],
): void {
  const b = target.getContext("2d")!;
  const { cell } = map;
  b.lineJoin = "round";
  const starts = tracks.map((tr) => (tr.withStart ? tr.chunks.findIndex((c) => c.first) : -1));
  for (let k = 0; k < Math.max(0, ...tracks.map((tr) => tr.chunks.length)); k++)
    for (const m of map.transforms)
      tracks.forEach((tr, i) => {
        const c = tr.chunks[k];
        if (!c) return;
        b.strokeStyle = tr.color;
        b.lineWidth = TRACK_WIDTH * dpr;
        b.globalAlpha = FADED_ALPHA;
        for (const piece of c.pieces) polyline(b, cell, scale, piece.points, m);
        b.globalAlpha = 1;
        if (starts[i] !== k || !c.first) return;
        const start = m(c.first);
        b.fillStyle = tr.color;
        b.strokeStyle = theme.paper;
        b.lineWidth = 1.5 * dpr;
        // The square and its border reach at most 8 px from its center, along the diagonal.
        for (const shift of cellShifts(boundsOf([start], (8 * dpr) / Math.min(scale.x, scale.y)), cell, cell)) {
          const [px, py] = toPixel(cell, scale, start, shift);
          b.beginPath();
          b.rect(px - 4.5 * dpr, py - 4.5 * dpr, 9 * dpr, 9 * dpr);
          b.fill();
          b.stroke();
        }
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

/** The same tracks with only their start squares left to draw. */
export const startsOnly = (tracks: readonly CellTrack[]): CellTrack[] =>
  tracks.map((tr) => ({ ...tr, chunks: tr.chunks.map((c) => ({ ...c, pieces: [] })) }));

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

/** The pixel, in a unit cell rendered at `scale`, of a map point translated by `shift`; (0, 0) is the corner (x0, y1). */
const toPixel = (cell: Rect, scale: Scale, [x, y]: Point, [dx, dy]: Point): Point => [
  (x + dx - cell.x0) * scale.x,
  (cell.y1 - y - dy) * scale.y,
];

/** Strokes the polyline `pts`, transformed by `m`, in the current style wherever it reaches the unit cell. */
function polyline(
  b: CanvasRenderingContext2D,
  cell: Rect,
  scale: Scale,
  pts: readonly Point[],
  m: (p: Point) => Point,
) {
  const line = pts.map(m);
  for (const shift of cellShifts(boundsOf(line, b.lineWidth / Math.min(scale.x, scale.y)), cell, cell)) {
    b.beginPath();
    line.forEach((p, i) => {
      const [px, py] = toPixel(cell, scale, p, shift);
      if (i) b.lineTo(px, py);
      else b.moveTo(px, py);
    });
    b.stroke();
  }
}

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest;
  const chunk = (x: number): TrackChunk => ({
    from: x,
    to: x + 1,
    pieces: [],
    marks: [],
    bins: new Uint16Array(),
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
