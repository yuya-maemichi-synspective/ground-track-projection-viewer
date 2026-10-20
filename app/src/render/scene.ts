import { COAST_PIECES } from "../geo/coast";
import { peirce, type Point } from "../geo/peirce";
import { periodMs, subpoint } from "../orbit/propagate";
import { spanOf } from "../track/span";
import { appendToCell, cellAdditions, readTheme, renderCell, type DrawnTrack, type Theme } from "./cell";
import { cellScale, clampPx, drawEmphasis, drawMap, drawPositions, initialPx, minPx, type View } from "./frame";

/** The imperative map: owns the canvas, the view, the rendered unit cell and the pointer interaction. */
export type Scene = {
  /**
   * Replaces the drawn tracks. When they only gain chunks, those are drawn onto the rendered unit cell; otherwise
   * the cell is rendered again.
   */
  setTracks(tracks: readonly DrawnTrack[]): void;
  /** Sets the time (Unix ms) of the current-position markers, or hides them with null. */
  setTime(ms: number | null): void;
  /** Removes every listener the scene registered. */
  dispose(): void;
};

/**
 * Attaches the map to a full-window canvas. The unit cell is rendered once per zoom, theme or new set of tracks,
 * and grows as the tracks gain chunks; panning is a single pattern fill; the trail behind the clock is drawn over
 * it every frame, and current positions take one SGP4 evaluation per satellite per frame.
 */
export function createScene(canvas: HTMLCanvasElement): Scene {
  const ctx = canvas.getContext("2d")!;
  const cell = document.createElement("canvas");
  const view: View = { x: 0, y: 0, px: 0 };
  let tracks: readonly DrawnTrack[] = [];
  let timeMs: number | null = null;
  let pattern: CanvasPattern | null = null;
  let patternScale = 0;
  // The device-pixel ratio the pattern was rendered at; the pattern's period is in device pixels, so a pattern
  // from another ratio repeats at the wrong spacing, not only at the wrong sharpness.
  let patternDpr = 0;
  let theme: Theme = readTheme();
  const dpr = () => window.devicePixelRatio || 1;
  const floor = () => minPx(Math.max(innerWidth, innerHeight));

  const draw = () => {
    if (!pattern || patternDpr !== dpr()) {
      theme = readTheme();
      patternDpr = dpr();
      patternScale = cellScale(view.px * patternDpr);
      renderCell(cell, patternScale, patternDpr, theme, COAST_PIECES, tracks);
      pattern = ctx.createPattern(cell, "repeat")!;
    }
    drawMap(ctx, pattern, patternScale, view, dpr(), theme);
    if (timeMs === null) return;
    const t = timeMs;
    const spans = tracks.map((tr) => {
      const from = t - periodMs(tr.rec);
      return { ...spanOf(tr.chunks, from, t), color: tr.color };
    });
    drawEmphasis(ctx, spans, view, dpr());
    const positions: { p: Point; color: string }[] = [];
    for (const tr of tracks) {
      const sp = subpoint(tr.rec, timeMs);
      const p = sp && peirce(sp[0], sp[1]);
      if (p) positions.push({ p, color: tr.color });
    }
    drawPositions(ctx, positions, view, dpr(), theme);
  };
  let raf = 0;
  const drawSoon = () => {
    if (!raf)
      raf = requestAnimationFrame(() => {
        raf = 0;
        draw();
      });
  };

  const resize = () => {
    canvas.width = innerWidth * dpr();
    canvas.height = innerHeight * dpr();
    canvas.style.width = `${innerWidth}px`;
    canvas.style.height = `${innerHeight}px`;
    // A larger window raises the zoom floor, so the zoom is clamped again.
    const px = clampPx(view.px || initialPx(Math.min(innerWidth, innerHeight)), floor());
    if (px !== view.px) pattern = null;
    view.px = px;
    draw();
  };

  let drag: { x: number; y: number; vx: number; vy: number } | null = null;
  const onPointerDown = (e: PointerEvent) => {
    drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add("dragging");
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!drag) return;
    view.x = drag.vx - (e.clientX - drag.x) / view.px;
    view.y = drag.vy + (e.clientY - drag.y) / view.px;
    drawSoon();
  };
  const onPointerEnd = () => {
    drag = null;
    canvas.classList.remove("dragging");
  };
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    view.px = clampPx(view.px * Math.exp(-e.deltaY * 0.0015), floor());
    pattern = null;
    draw();
  };
  // Moving the window to a display of another ratio need not fire resize, so the ratio is watched directly; the
  // query matches only the current ratio and is re-armed on every change.
  let resolution: MediaQueryList | null = null;
  const watchResolution = () => {
    resolution?.removeEventListener("change", onResolution);
    resolution = matchMedia(`(resolution: ${dpr()}dppx)`);
    resolution.addEventListener("change", onResolution);
  };
  const onResolution = () => {
    watchResolution();
    resize();
  };
  const scheme = matchMedia("(prefers-color-scheme: dark)");
  const onScheme = () => {
    pattern = null;
    draw();
  };

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerEnd);
  // A drag also ends when the browser takes the pointer over (a touch scroll, a system gesture) or loses capture.
  canvas.addEventListener("pointercancel", onPointerEnd);
  canvas.addEventListener("lostpointercapture", onPointerEnd);
  // Not passive: the page itself must not scroll or zoom on the wheel.
  canvas.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("resize", resize);
  scheme.addEventListener("change", onScheme);
  watchResolution();
  resize();

  return {
    setTracks(next) {
      const added = pattern && patternDpr === dpr() ? cellAdditions(tracks, next) : null;
      tracks = next;
      if (added) {
        appendToCell(cell, patternScale, patternDpr, theme, added);
        // A pattern holds a copy of the cell as it was, so it is made again.
        pattern = ctx.createPattern(cell, "repeat")!;
      } else pattern = null;
      draw();
    },
    setTime(ms) {
      timeMs = ms;
      draw();
    },
    dispose() {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerEnd);
      canvas.removeEventListener("pointercancel", onPointerEnd);
      canvas.removeEventListener("lostpointercapture", onPointerEnd);
      canvas.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", resize);
      scheme.removeEventListener("change", onScheme);
      resolution?.removeEventListener("change", onResolution);
    },
  };
}
