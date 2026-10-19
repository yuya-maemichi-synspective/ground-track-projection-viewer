import { CELL, TILE_OUTLINES, TILE_TRANSFORMS, type Point } from "../geo/peirce";
import type { Track } from "../track/build";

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
  const { x0, x1, y0, y1 } = CELL;
  const w = Math.round((x1 - x0) * scale);
  const h = Math.round((y1 - y0) * scale);
  target.width = w;
  target.height = h;
  const b = target.getContext("2d")!;
  const toPx = ([x, y]: Point): Point => [(x - x0) * scale, (y1 - y) * scale];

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

  const polyline = (pts: readonly Point[], m: (p: Point) => Point) => {
    b.beginPath();
    pts.forEach((p, i) => {
      const [px, py] = toPx(m(p));
      if (i) b.lineTo(px, py);
      else b.moveTo(px, py);
    });
    b.stroke();
  };
  b.lineJoin = "round";
  for (const m of TILE_TRANSFORMS) {
    b.strokeStyle = theme.coast;
    b.lineWidth = 0.8 * dpr;
    for (const piece of coast) polyline(piece, m);
    for (const tr of tracks) {
      b.strokeStyle = tr.color;
      b.lineWidth = TRACK_WIDTH * dpr;
      b.globalAlpha = FADED_ALPHA;
      for (const piece of tr.pieces) polyline(piece.points, m);
      b.globalAlpha = 1;
      b.fillStyle = tr.color;
      if (tr.start) {
        const [px, py] = toPx(m(tr.start));
        b.strokeStyle = theme.paper;
        b.lineWidth = 1.5 * dpr;
        b.beginPath();
        b.rect(px - 4.5 * dpr, py - 4.5 * dpr, 9 * dpr, 9 * dpr);
        b.fill();
        b.stroke();
      }
    }
  }
}
