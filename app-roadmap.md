# Ground-track viewer: scope for incremental propagation and a React port

Status: scoping only. Not scheduled.

## Motivation

The viewer propagates every satellite over a fixed window when "Draw tracks" is pressed, renders the unit cell once, and animates current positions with one SGP4 evaluation per satellite per frame. Two limits follow:

- The window is fixed at draw time. Extending the view in time means redrawing everything.
- Propagation and unit-cell rendering run synchronously on the UI thread. For a few satellites over a few hours this is tens of milliseconds; for a fleet over days it blocks input.

The target is a viewer whose tracks grow over time without blocking interaction, with a clear split between computation and rendering.

## Architecture

### Threads

- **Worker (computation):** SGP4 propagation, sub-satellite points, cut detection, splitting into base-square pieces, time marks, speed statistics. Input: TLEs, absolute start time, time range, step. Output: pieces and marks in base-square coordinates, per satellite, per time chunk.
- **UI thread (rendering):** unit-cell cache, pattern fill, live positions, controls. Never propagates more than one point per satellite per frame.

The worker is the only owner of propagation state. The UI thread holds immutable chunks it has received.

### Incremental propagation

- Time is divided into chunks (for example 30 minutes). The worker produces chunks in order from the start time and continues past the initial window on request ("extend by N hours") or automatically while playback approaches the end of the computed range.
- Each chunk carries its own pieces (split at cuts) so that chunks are independent; a piece never spans two chunks. The last piece of a chunk and the first of the next share their boundary sample so there is no visual gap.
- Speed statistics are maintained as running sums (count, Σs, Σs², min, max) so CV and ratio update without recomputation.

### Rendering

- The unit cell is layered: coastline layer (static, redrawn only on zoom or theme change) and track layer (appended to as chunks arrive). Appending draws only the new chunk's pieces under the four tile transforms; nothing is redrawn.
- Pattern fill from the composed cell, as today. Live positions drawn on top from a single SGP4 evaluation per satellite per frame, still on the UI thread (microseconds).
- Zoom invalidates both layers; the track layer is rebuilt from the retained chunks, in a transition.

### React boundary

React owns the panel: TLE text, start time, window, step, mark interval, the per-satellite table, playback state (playing, speed) and the slider. The canvas and the animation loop stay outside React state:

- The canvas element is held by a ref; the render loop starts in an effect and reads playback state from a ref updated by React, not from props captured in closures.
- The clock display updates through a deferred value or a throttled state update; per-frame state updates are avoided.

Transitions apply where React re-renders in response to computation:

```js
const [isPending, start] = useTransition();
function draw() {
  start(async () => {
    const first = await worker.propagate({ tles, t0, hours, dt });   // off-thread
    setTracks(first);                                                // non-urgent update
  });
}
```

`isPending` drives the "computing" state of the button; the table and status update when the chunk arrives, without blocking typing in the TLE field or dragging the slider. Chunk arrivals for extensions are delivered the same way.

## Deferred: horizontal scrolling for Kavrayskiy VII

The viewer shows Kavrayskiy VII as a single map with tracks split at the antimeridian. An east–west repeating view (pattern `repeat-x`, tracks continuing into the adjacent copy) is implemented in the rendering path but switched off, because following a track across copies reads as a leap. If it returns, the candidate designs are: a wrap that keeps one copy visible and re-centers when the user drags past half a map width; or a continuous repeat with a stronger visual boundary between copies.

## Candidate feature: fleet occupancy heat map

An overlay on the unit cell showing where the fleet spends its time (sample density of all tracks, binned on the sphere, drawn as a translucent raster under the coastline). Together with the four singular points it shows at a glance why a projection behaves as it does for the fleet, and it supports the policy discussion when the fleet mix changes. The data already exists in the worker's output; the cost is one binning pass and one raster layer in the cell.

## Scope

In:

- Worker with a message protocol: `propagate(request) → chunk*`, `extend(hours)`, `cancel()`.
- Chunked data model with running statistics.
- Layered unit cell with append-only track drawing.
- React panel with transitions; canvas and loop outside React.
- Auto-extend during playback (keep at least one chunk ahead of the clock).

Out:

- Any change to the projection or the tiling.
- Labels, AOI, ground stations, trails.
- Server components or persistence.

## Decisions to make before starting

- Chunk length and the retention limit (drop chunks older than N hours behind the clock, or keep all).
- Whether extension is manual, automatic during playback, or both.
- Transfer format between worker and UI: plain arrays (structured clone) or typed arrays with transfer (zero-copy). Typed arrays matter only beyond ~10⁵ points.

## Decided

- The first increment only moves the current one-shot computation (`drawTracks`: propagation, marks, statistics) into a worker, with output and drawing unchanged; chunks and extension come after it. It is the smallest slice that removes the UI block (computing 48 h at 1 s steps for the three sample satellites took 1.9 s on the UI thread in the dev build, measured 2026-10-17).
- A new "Draw tracks" request while one is computing replaces it: the worker is terminated and recreated, so no stale result arrives. The previous tracks stay on the map until the new result arrives.
- Input is validated on the UI thread; an input error is shown at once and starts no worker. The worker receives only a validated request (TLE lines, start, window, step, mark interval) and computes.
- The worker posts tracks in their current shape (structured clone). The cost of receiving them is measured at 48 h × 1 s; typed arrays with transfer follow only if that cost is noticeable.
- The increment is accepted when pan, zoom, typing in the TLE field and the slider stay responsive while 48 h × 1 s computes, and a new request cuts the running one off. The stall after a result arrives (receiving it and rendering the unit cell) is measured and recorded, not bounded; the layered cell and typed arrays address it later.
- Progress is shown only as the "computing" state of the button; chunk arrivals will show progress once chunks exist.

## Risks

- Time marks at exact intervals need the sample on both sides of the mark time; a mark on a chunk boundary must be computed by whichever chunk holds the later sample.
- Pattern fill size grows with zoom; the cap on pixels per half side stays.
- Two sources of truth for playback state (React state and the loop's ref) must be kept in sync in one place.
