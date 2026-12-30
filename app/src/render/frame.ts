import { boundsOf, cellShifts, type Point, type Projection, type Rect } from "../geo/projection";
import { MARK_RADIUS, TRACK_WIDTH, type Scale, type Theme } from "./cell";

/** The viewport: (x, y) is the map point at the viewport center, px the CSS pixels per map unit. */
export type View = { x: number; y: number; px: number };

/**
 * Most unit cells the viewport can show along either side at the lowest zoom. Further out the view only repeats the
 * same cell smaller, while the copies to draw every frame grow with the square of the count.
 */
export const MAX_CELLS_ACROSS = 4;

/** Lower bound on the zoom, in CSS pixels per map unit, for a viewport of `width` × `height` CSS px. */
export const minPx = (width: number, height: number, { cell }: Projection): number =>
  Math.max(width / (cell.x1 - cell.x0), height / (cell.y1 - cell.y0)) / MAX_CELLS_ACROSS;

/** The length, in CSS pixels, of the map's home side at the highest zoom. */
export const MAX_SIDE_PX = 3000;

/**
 * Upper bound on the longer side of the rendered unit cell, in device pixels. It keeps the offscreen canvas at
 * 16.7 MP (about 67 MB) at most, well under WebKit's area limit (8192² on iOS, 16384² elsewhere, per
 * `maxCanvasArea` in WebKit's Source/WebCore/html/CanvasBase.cpp as of 2026-10); beyond it the cell is stretched,
 * so lines blur and thicken at deep zoom.
 */
export const MAX_CELL_SIDE = 4096;

/**
 * The scale to render the unit cell at for a view scale `s` (device pixels per map unit), capped by MAX_CELL_SIDE.
 * It is rounded down so both sides of the cell are a whole number of device pixels: the pattern then repeats at
 * exactly one cell, and copies far from the origin stay aligned with what is drawn over them at exact positions.
 */
export const cellScale = (s: number, { cell }: Projection): Scale => {
  const [w, h] = [cell.x1 - cell.x0, cell.y1 - cell.y0];
  const capped = Math.min(s, MAX_CELL_SIDE / Math.max(w, h));
  return { x: Math.floor(w * capped) / w, y: Math.floor(h * capped) / h };
};

/** Initial zoom: the map's home side fits the shorter viewport side with margin. */
export const initialPx = (shorterSide: number, { home }: Projection): number => shorterSide / (1.3 * home.side);

/** Clamps a zoom between `min`, the floor from {@link minPx}, and the highest zoom of the map. */
export const clampPx = (px: number, min: number, { home }: Projection): number =>
  Math.max(min, Math.min(MAX_SIDE_PX / home.side, px));

/** The center of the pointers holding the map, and their mean distance from it, 0 for a single pointer. */
const gripOf = (pointers: readonly Point[]): { x: number; y: number; spread: number } => {
  const n = pointers.length;
  const x = pointers.reduce((sum, p) => sum + p[0], 0) / n;
  const y = pointers.reduce((sum, p) => sum + p[1], 0) / n;
  return { x, y, spread: pointers.reduce((sum, p) => sum + Math.hypot(p[0] - x, p[1] - y), 0) / n };
};

/**
 * The view after the pointers holding the map move from `from` to `to`, the same pointers in the same order, in CSS
 * pixels from the viewport center with y down. The map point under their center follows it, and the zoom, limited by
 * `clamp`, follows their spread; a single pointer only pans.
 */
export function moveView(
  view: View,
  from: readonly Point[],
  to: readonly Point[],
  clamp: (px: number) => number,
): View {
  const [a, b] = [gripOf(from), gripOf(to)];
  const px = a.spread > 0 && b.spread > 0 ? clamp((view.px * b.spread) / a.spread) : view.px;
  return { x: view.x + a.x / view.px - b.x / px, y: view.y - a.y / view.px + b.y / px, px };
}

/** The part of the map in view, on a canvas of `width` × `height` device pixels at `s` of them per map unit. */
const viewRect = ({ x, y }: View, { width, height }: HTMLCanvasElement, s: number): Rect => ({
  x0: x - width / 2 / s,
  x1: x + width / 2 / s,
  y0: y - height / 2 / s,
  y1: y + height / 2 / s,
});

/**
 * Fills the canvas with the pattern of the map's unit cell rendered at `patternScale`, positioned and stretched for
 * the view, over the paper or a heat map. The heat map is a unit cell too, on a grid of its own.
 */
export function drawMap(
  ctx: CanvasRenderingContext2D,
  { cell }: Projection,
  pattern: CanvasPattern,
  patternScale: Scale,
  view: View,
  dpr: number,
  theme: Theme,
  heat: { pattern: CanvasPattern; scale: Scale } | null,
) {
  const s = view.px * dpr;
  const { width: W, height: H } = ctx.canvas;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = theme.paper;
  ctx.fillRect(0, 0, W, H);
  // Pattern pixel (0, 0) is map point (x0, y1).
  const tx = W / 2 + (cell.x0 - view.x) * s;
  const ty = H / 2 - (cell.y1 - view.y) * s;
  ctx.setTransform(1, 0, 0, 1, tx, ty);
  for (const layer of [heat, { pattern, scale: patternScale }]) {
    if (!layer) continue;
    layer.pattern.setTransform(new DOMMatrix().scaleSelf(s / layer.scale.x, s / layer.scale.y));
    ctx.fillStyle = layer.pattern;
    ctx.fillRect(-tx, -ty, W, H);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

/** The trail of a track behind the clock, one period long, in map units, with the track's color. */
export type Emphasis = { pieces: readonly (readonly Point[])[]; marks: readonly Point[]; color: string };

/**
 * Draws each track's trail behind the clock at full strength over the map, with its time marks, at every image that
 * reaches the view. The span is built as a path in map units once per transform of the map and stroked under the
 * translation of each copy.
 */
export function drawEmphasis(
  ctx: CanvasRenderingContext2D,
  map: Projection,
  spans: readonly Emphasis[],
  view: View,
  dpr: number,
) {
  const s = view.px * dpr;
  const { width: W, height: H } = ctx.canvas;
  const window = viewRect(view, ctx.canvas, s);
  const r = (MARK_RADIUS * dpr) / s;
  // How far a line or mark reaches beyond the points that define it, in map units.
  const reach = Math.max(r, (TRACK_WIDTH * dpr) / s);
  ctx.lineJoin = "round";
  for (const { pieces, marks, color } of spans)
    for (const m of map.transforms) {
      const line = new Path2D();
      const dots = new Path2D();
      const drawn: Point[] = [];
      for (const piece of pieces)
        piece.forEach((p, k) => {
          const q = m(p);
          drawn.push(q);
          if (k) line.lineTo(q[0], q[1]);
          else line.moveTo(q[0], q[1]);
        });
      for (const p of marks) {
        const q = m(p);
        drawn.push(q);
        dots.moveTo(q[0] + r, q[1]);
        dots.arc(q[0], q[1], r, 0, 2 * Math.PI);
      }
      for (const [dx, dy] of cellShifts(boundsOf(drawn, reach), window, map.cell)) {
        ctx.setTransform(s, 0, 0, -s, W / 2 + (dx - view.x) * s, H / 2 - (dy - view.y) * s);
        ctx.lineWidth = (TRACK_WIDTH * dpr) / s;
        ctx.strokeStyle = color;
        ctx.stroke(line);
        ctx.fillStyle = color;
        ctx.fill(dots);
      }
    }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

/** Draws each current position (map point and color) at every image visible in the view. */
export function drawPositions(
  ctx: CanvasRenderingContext2D,
  map: Projection,
  positions: readonly { p: Point; color: string }[],
  view: View,
  dpr: number,
  theme: Theme,
) {
  const s = view.px * dpr;
  const { width: W, height: H } = ctx.canvas;
  const window = viewRect(view, ctx.canvas, s);
  ctx.lineWidth = 2 * dpr;
  ctx.strokeStyle = theme.paper;
  for (const { p, color } of positions) {
    ctx.fillStyle = color;
    for (const m of map.transforms) {
      const q = m(p);
      // The dot has a radius of 6 px and a border 1 px beyond it.
      for (const [dx, dy] of cellShifts(boundsOf([q], (7 * dpr) / s), window, map.cell)) {
        ctx.beginPath();
        ctx.arc(W / 2 + (q[0] + dx - view.x) * s, H / 2 - (q[1] + dy - view.y) * s, 6 * dpr, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
      }
    }
  }
}

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest;
  const { PEIRCE } = await import("../geo/peirce");
  // A cell whose sides have no common measure.
  const oblong: Projection = { ...PEIRCE, cell: { x0: 0, x1: 2 * Math.sqrt(3), y0: 0, y1: 2 } };

  describe("cellScale", () => {
    it("keeps scales whose cell fits the side limit", () => {
      expect(cellScale(500, PEIRCE)).toEqual({ x: 500, y: 500 });
    });

    it("makes the cell a whole number of device pixels, so the pattern repeats at exactly one cell", () => {
      for (const map of [PEIRCE, oblong])
        for (const s of [333.3, 590.77, 1234.5]) {
          const { x, y } = cellScale(s, map);
          for (const side of [(map.cell.x1 - map.cell.x0) * x, (map.cell.y1 - map.cell.y0) * y])
            expect(side).toBeCloseTo(Math.round(side), 9);
        }
    });

    it("caps the scale so the cell's longer side is MAX_CELL_SIDE", () => {
      expect(cellScale(3000, PEIRCE).x * 4).toBe(MAX_CELL_SIDE);
      expect(cellScale(3000, oblong).x * 2 * Math.sqrt(3)).toBeCloseTo(MAX_CELL_SIDE, 9);
    });
  });

  describe("minPx", () => {
    it("fits at most MAX_CELLS_ACROSS cells along either viewport side", () => {
      expect(minPx(1600, 900, PEIRCE)).toBe(100);
      expect(minPx(100, 1600, oblong)).toBe(200);
    });
  });

  describe("moveView", () => {
    const view: View = { x: 1, y: 2, px: 100 };
    const free = (px: number) => px;
    /** The map point at (sx, sy) CSS pixels from the viewport center. */
    const under = (v: View, [sx, sy]: Point): Point => [v.x + sx / v.px, v.y - sy / v.px];

    it("pans with a single pointer", () => {
      const next = moveView(view, [[10, 10]], [[60, -40]], free);
      expect(next.x).toBeCloseTo(0.5, 9);
      expect(next.y).toBeCloseTo(1.5, 9);
      expect(next.px).toBe(100);
    });

    it("keeps the map points under two fingers that spread and move", () => {
      const from: Point[] = [[-50, 20], [50, 20]];
      const to: Point[] = [[-80, 70], [120, 70]];
      const next = moveView(view, from, to, free);
      expect(next.px).toBeCloseTo(200, 9);
      from.forEach((p, i) => {
        const [x, y] = under(view, p);
        const [nx, ny] = under(next, to[i]);
        expect(nx).toBeCloseTo(x, 9);
        expect(ny).toBeCloseTo(y, 9);
      });
    });

    it("keeps the map point under the fingers' center when the zoom is clamped", () => {
      const next = moveView(view, [[0, 0], [100, 0]], [[-100, 0], [200, 0]], (px) => Math.min(px, 150));
      expect(next.px).toBe(150);
      expect(under(next, [50, 0])[0]).toBeCloseTo(under(view, [50, 0])[0], 9);
    });

    it("keeps the zoom when the fingers coincide", () => {
      expect(moveView(view, [[0, 0], [0, 0]], [[-10, 0], [10, 0]], free).px).toBe(100);
    });
  });

  describe("clampPx", () => {
    it("clamps to the zoom range", () => {
      expect([1, 500, 1e6].map((px) => clampPx(px, 100, PEIRCE))).toEqual([100, 500, 1500]);
    });
  });
}
