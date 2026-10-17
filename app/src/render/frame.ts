import { CELL, TILE_TRANSFORMS, type Point } from "../geo/peirce";
import type { Theme } from "./cell";

/** The viewport: (x, y) is the map point at the viewport center, px the CSS pixels per map unit. */
export type View = { x: number; y: number; px: number };

/** Lower bound on the zoom, in CSS pixels per map unit. */
export const MIN_PX = 40;

/** Upper bound on the zoom, in CSS pixels per map unit. */
export const MAX_PX = 1500;

/**
 * Upper bound on the longer side of the rendered unit cell, in device pixels. It keeps the offscreen canvas at
 * 16.7 MP (about 67 MB) at most, well under WebKit's area limit (8192² on iOS, 16384² elsewhere, per
 * `maxCanvasArea` in WebKit's Source/WebCore/html/CanvasBase.cpp as of 2026-10); beyond it the cell is stretched,
 * so lines blur and thicken at deep zoom.
 */
export const MAX_CELL_SIDE = 4096;

/** The scale (device pixels per map unit) to render the unit cell at for a view scale `s`, capped by MAX_CELL_SIDE. */
export const cellScale = (s: number): number =>
  Math.min(s, MAX_CELL_SIDE / Math.max(CELL.x1 - CELL.x0, CELL.y1 - CELL.y0));

/** Initial zoom: the base square fits the shorter viewport side with margin. */
export const initialPx = (shorterSide: number): number => shorterSide / 2.6;

/** Clamps a zoom to [MIN_PX, MAX_PX]. */
export const clampPx = (px: number): number => Math.max(MIN_PX, Math.min(MAX_PX, px));

/**
 * The range of unit-cell translations (i, j), in cell periods, whose copies can intersect a viewport of halfW ×
 * halfH map units around (cx, cy).
 */
export function visibleCells(cx: number, cy: number, halfW: number, halfH: number) {
  const { x0, x1, y0, y1 } = CELL;
  const cw = x1 - x0;
  const ch = y1 - y0;
  return {
    i0: Math.floor((cx - halfW - x1) / cw),
    i1: Math.ceil((cx + halfW - x0) / cw),
    j0: Math.floor((cy - halfH - y1) / ch),
    j1: Math.ceil((cy + halfH - y0) / ch),
  };
}

/**
 * Fills the canvas with the pattern of the unit cell rendered at `patternScale` device pixels per map unit,
 * positioned and stretched for the view.
 */
export function drawMap(
  ctx: CanvasRenderingContext2D,
  pattern: CanvasPattern,
  patternScale: number,
  view: View,
  dpr: number,
  theme: Theme,
) {
  const s = view.px * dpr;
  const { width: W, height: H } = ctx.canvas;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, W, H);
  // Pattern pixel (0, 0) is map point (x0, y1).
  const tx = W / 2 + (CELL.x0 - view.x) * s;
  const ty = H / 2 - (CELL.y1 - view.y) * s;
  ctx.setTransform(1, 0, 0, 1, tx, ty);
  pattern.setTransform(new DOMMatrix().scaleSelf(s / patternScale));
  ctx.fillStyle = pattern;
  ctx.fillRect(-tx, -ty, W, H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

/** Draws each current position (base-square point and color) once per tile copy visible in the view. */
export function drawPositions(
  ctx: CanvasRenderingContext2D,
  positions: readonly { p: Point; color: string }[],
  view: View,
  dpr: number,
  theme: Theme,
) {
  const s = view.px * dpr;
  const { width: W, height: H } = ctx.canvas;
  const { i0, i1, j0, j1 } = visibleCells(view.x, view.y, W / 2 / s, H / 2 / s);
  const cw = CELL.x1 - CELL.x0;
  const ch = CELL.y1 - CELL.y0;
  ctx.lineWidth = 2 * dpr;
  ctx.strokeStyle = theme.paper;
  for (const { p, color } of positions) {
    ctx.fillStyle = color;
    for (const m of TILE_TRANSFORMS) {
      const [cx, cy] = m(p);
      for (let i = i0; i <= i1; i++)
        for (let j = j0; j <= j1; j++) {
          ctx.beginPath();
          ctx.arc(W / 2 + (cx + i * cw - view.x) * s, H / 2 - (cy + j * ch - view.y) * s, 6 * dpr, 0, 2 * Math.PI);
          ctx.fill();
          ctx.stroke();
        }
    }
  }
}

if (import.meta.vitest) {
  const { describe, expect, it } = import.meta.vitest;

  describe("visibleCells", () => {
    it("covers one cell around the origin for a small view", () => {
      expect(visibleCells(1, 1, 0.5, 0.5)).toEqual({ i0: -1, i1: 1, j0: -1, j1: 1 });
    });

    it("grows with the view", () => {
      const r = visibleCells(0, 0, 10, 2);
      expect(r.i1 - r.i0).toBeGreaterThan(r.j1 - r.j0);
    });
  });

  describe("cellScale", () => {
    it("keeps scales whose cell fits the side limit", () => {
      expect(cellScale(500)).toBe(500);
    });

    it("caps the scale so the cell's longer side is MAX_CELL_SIDE", () => {
      const s = cellScale(3000);
      expect(Math.max(CELL.x1 - CELL.x0, CELL.y1 - CELL.y0) * s).toBe(MAX_CELL_SIDE);
    });
  });

  describe("clampPx", () => {
    it("clamps to the zoom range", () => {
      expect([clampPx(1), clampPx(500), clampPx(1e6)]).toEqual([MIN_PX, 500, MAX_PX]);
    });
  });
}
