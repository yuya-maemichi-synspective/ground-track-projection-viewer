import { COASTLINE } from "../geo/coast";
import type { Point, Projection } from "../geo/projection";
import type { Heat } from "../heat";
import { periodMs, subpoint } from "../orbit/propagate";
import { spanOf } from "../track/span";
import {
  appendToCell,
  cellAdditions,
  positionsOf,
  readTheme,
  renderCell,
  renderCellBase,
  startsOnly,
  type CellTrack,
  type DrawnTrack,
  type Scale,
  type Theme,
} from "./cell";
import { cellScale, clampPx, drawEmphasis, drawMap, drawPositions, initialPx, minPx, moveView, type View } from "./frame";
import { paintHeat, readHeat, type HeatReading } from "./heat";

/** The imperative map: owns the canvas, the view, the rendered unit cell and the pointer interaction. */
export type Scene = {
  /**
   * Replaces the drawn tracks, which must have been built for the scene's map. When they only gain chunks, those are
   * drawn onto the rendered unit cell; otherwise the cell is rendered again.
   */
  setTracks(tracks: readonly DrawnTrack[]): void;
  /** Sets the time (Unix ms) of the current-position markers, or hides them with null. */
  setTime(ms: number | null): void;
  /**
   * Draws a heat map made for the scene's map under the lines, or none. While there is one, the coastlines are drawn
   * stronger and the singular points marked.
   */
  setHeat(heat: Heat | null): void;
  /** Shows or hides the whole window's faded tracks; the start squares and the trail behind the clock stay. */
  setFadedTracks(shown: boolean): void;
  /** Removes every listener the scene registered, and returns the view it was left at. */
  dispose(): View;
};

/** Longest time (ms) a frame spends rebuilding the unit cell, so the rebuild never holds the UI thread long. */
const REBUILD_SLICE_MS = 8;

/**
 * Attaches the map, at `from` or else in its home view, to a full-window canvas. The unit cell is rendered again once per zoom, theme,
 * device-pixel ratio or new set of tracks, and grows as the tracks gain chunks; panning is a single pattern fill; the
 * trail behind the clock is drawn over it every frame, and current positions take one SGP4 evaluation per satellite per
 * frame. A rebuild runs on a spare cell a few chunk positions per frame, while the old cell, stretched to the view,
 * stands in until the new one is done. `onReading` gets what the heat map says under the pointer at every redraw, or
 * null without either.
 */
export function createScene(
  canvas: HTMLCanvasElement,
  map: Projection,
  from?: View,
  onReading?: (reading: HeatReading | null) => void,
): Scene {
  const ctx = canvas.getContext("2d")!;
  const coast = COASTLINE.flatMap((line) => map.runs(line).map((r) => r.points));
  let cell = document.createElement("canvas");
  let spare = document.createElement("canvas");
  const view: View = from ? { ...from } : { x: map.home.center[0], y: map.home.center[1], px: 0 };
  let tracks: readonly DrawnTrack[] = [];
  let timeMs: number | null = null;
  let pattern: CanvasPattern | null = null;
  let patternScale: Scale = { x: 0, y: 0 };
  // The device-pixel ratio the pattern was rendered at; the pattern's period is in device pixels, so a pattern
  // from another ratio repeats at the wrong spacing, not only at the wrong sharpness.
  let patternDpr = 0;
  let theme: Theme = readTheme();
  // The rebuild in progress on the spare cell: its scale, ratio and theme, and the chunk positions drawn so far.
  let rebuilding: { scale: Scale; dpr: number; theme: Theme; drawn: number } | null = null;
  let rebuildRaf = 0;
  let heat: Heat | null = null;
  let heatLayer: { pattern: CanvasPattern; scale: Scale } | null = null;
  let fadedTracks = true;
  // Where the pointer last was, for the reading of the heat map.
  let hovered: Point | null = null;
  const shown = (part: CellTrack[]) => (fadedTracks ? part : startsOnly(part));
  // The heat map is a pattern of its own rather than a part of the cell, so a new one redraws no line.
  const paint = () => {
    heatLayer = heat && {
      pattern: ctx.createPattern(paintHeat(heat, readTheme()), "repeat")!,
      scale: {
        x: heat.raster.width / (map.cell.x1 - map.cell.x0),
        y: heat.raster.height / (map.cell.y1 - map.cell.y0),
      },
    };
  };
  const dpr = () => window.devicePixelRatio || 1;
  const floor = () => minPx(innerWidth, innerHeight, map);

  // Starts rendering the cell again for the current view, tracks and theme, abandoning a rebuild in progress.
  // Without a cell to stand in, draw() renders it at once instead.
  const rebuild = () => {
    cancelAnimationFrame(rebuildRaf);
    rebuildRaf = 0;
    rebuilding = null;
    if (!pattern) return;
    const r = { dpr: dpr(), theme: readTheme(), drawn: 0, scale: cellScale(view.px * dpr(), map) };
    renderCellBase(spare, map, r.scale, r.dpr, r.theme, coast, heat !== null);
    rebuilding = r;
    rebuildRaf = requestAnimationFrame(continueRebuild);
  };
  // Rebuilds the cell after a zoom, unless the zoom leaves the cell's scale as it is (at the cap on its size, or
  // with the zoom clamped), so a long zoom gesture there does not keep restarting it.
  const rescale = () => {
    const next = cellScale(view.px * dpr(), map);
    const held = rebuilding?.scale ?? patternScale;
    if (next.x !== held.x || next.y !== held.y) rebuild();
  };
  // Draws chunk positions onto the spare cell for up to a slice of a frame, and swaps it in once it holds them all.
  const continueRebuild = () => {
    rebuildRaf = 0;
    const r = rebuilding;
    if (!r) return;
    const start = performance.now();
    const positions = Math.max(0, ...tracks.map((tr) => tr.chunks.length));
    while (r.drawn < positions && performance.now() - start < REBUILD_SLICE_MS) {
      appendToCell(spare, map, r.scale, r.dpr, r.theme, shown(positionsOf(tracks, r.drawn, r.drawn + 1)));
      r.drawn++;
    }
    if (r.drawn < positions) {
      rebuildRaf = requestAnimationFrame(continueRebuild);
      return;
    }
    [cell, spare] = [spare, cell];
    ({ scale: patternScale, dpr: patternDpr, theme } = r);
    pattern = ctx.createPattern(cell, "repeat")!;
    // The old cell is drawn again from scratch by the next rebuild, so its pixels need not be kept until then.
    spare.width = spare.height = 0;
    rebuilding = null;
    draw();
  };

  const draw = () => {
    if (!pattern) {
      theme = readTheme();
      patternDpr = dpr();
      patternScale = cellScale(view.px * patternDpr, map);
      renderCell(cell, map, patternScale, patternDpr, theme, coast, shown(positionsOf(tracks, 0, Infinity)), heat !== null);
      pattern = ctx.createPattern(cell, "repeat")!;
    } else if ((rebuilding?.dpr ?? patternDpr) !== dpr()) rebuild();
    drawMap(ctx, map, pattern, patternScale, view, dpr(), theme, heatLayer);
    onReading?.(heat && hovered && readHeat(heat, map, [view.x + hovered[0] / view.px, view.y - hovered[1] / view.px]));
    if (timeMs === null) return;
    const t = timeMs;
    const spans = tracks.map((tr) => {
      const from = t - periodMs(tr.rec);
      return { ...spanOf(tr.chunks, from, t), color: tr.color };
    });
    drawEmphasis(ctx, map, spans, view, dpr());
    const positions: { p: Point; color: string }[] = [];
    for (const tr of tracks) {
      const sp = subpoint(tr.rec, timeMs);
      const p = sp && map.project(sp[0], sp[1]);
      if (p) positions.push({ p, color: tr.color });
    }
    drawPositions(ctx, map, positions, view, dpr(), theme);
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
    view.px = clampPx(view.px || initialPx(Math.min(innerWidth, innerHeight), map), floor(), map);
    rescale();
    draw();
  };

  // The pointers holding the map, by id, in CSS pixels from the viewport center: one drags it, two or more pinch it.
  // The view moves by the step since the last event, so a finger can join or leave without a jump.
  const pointers = new Map<number, Point>();
  const pointOf = (e: PointerEvent): Point => [e.clientX - innerWidth / 2, e.clientY - innerHeight / 2];
  const hover = (p: Point | null) => {
    hovered = p;
    if (heat) drawSoon();
  };
  // A finger leaves the map whenever it is lifted, so what it tapped stays read.
  const onPointerLeave = (e: PointerEvent) => {
    if (e.pointerType !== "touch") hover(null);
  };
  const onPointerDown = (e: PointerEvent) => {
    pointers.set(e.pointerId, pointOf(e));
    hover(pointOf(e));
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add("dragging");
  };
  const onPointerMove = (e: PointerEvent) => {
    hover(pointOf(e));
    if (!pointers.has(e.pointerId)) return;
    const from = [...pointers.values()];
    pointers.set(e.pointerId, pointOf(e));
    Object.assign(view, moveView(view, from, [...pointers.values()], (px) => clampPx(px, floor(), map)));
    drawSoon();
  };
  const onPointerEnd = (e: PointerEvent) => {
    if (!pointers.delete(e.pointerId)) return;
    if (!pointers.size) canvas.classList.remove("dragging");
    // A pinch changes the zoom at every event, which would keep restarting the rebuild, so it waits for a finger to
    // lift; until then the old cell is stretched.
    rescale();
  };
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    view.px = clampPx(view.px * Math.exp(-e.deltaY * 0.0015), floor(), map);
    rescale();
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
    paint();
    rebuild();
    draw();
  };

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerleave", onPointerLeave);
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
      const added = cellAdditions(tracks, next);
      // A rebuild in progress reads the tracks as it goes, so it draws the new chunks itself unless a track gains
      // some at positions it has passed; the cell standing in is left as it is.
      const passed = (r: { drawn: number }) =>
        added?.some((a, i) => a.chunks.length && tracks[i].chunks.length < r.drawn) ?? true;
      tracks = next;
      if (rebuilding) {
        if (passed(rebuilding)) rebuild();
      } else if (added && pattern && patternDpr === dpr()) {
        appendToCell(cell, map, patternScale, patternDpr, theme, shown(added));
        // A pattern holds a copy of the cell as it was, so it is made again.
        pattern = ctx.createPattern(cell, "repeat")!;
      } else rebuild();
      draw();
    },
    setHeat(next) {
      if (next === heat) return;
      const switched = (next === null) !== (heat === null);
      heat = next;
      paint();
      if (switched) rebuild();
      draw();
    },
    setFadedTracks(next) {
      if (next === fadedTracks) return;
      fadedTracks = next;
      rebuild();
      draw();
    },
    setTime(ms) {
      timeMs = ms;
      draw();
    },
    dispose() {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(rebuildRaf);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("pointerup", onPointerEnd);
      canvas.removeEventListener("pointercancel", onPointerEnd);
      canvas.removeEventListener("lostpointercapture", onPointerEnd);
      canvas.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", resize);
      scheme.removeEventListener("change", onScheme);
      resolution?.removeEventListener("change", onResolution);
      return view;
    },
  };
}
