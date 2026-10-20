# Ground-track viewer: scope for incremental propagation and a React port

Status: scoping only. Not scheduled.

## Motivation

The viewer propagates every satellite over a fixed window when "Draw tracks" is pressed, renders the unit cell once, and animates current positions with one SGP4 evaluation per satellite per frame. Two limits follow:

- The window is fixed at draw time. Extending the view in time means redrawing everything.
- Propagation and unit-cell rendering run synchronously on the UI thread. For a few satellites over a few hours this is tens of milliseconds; for a fleet over days it blocks input.

The target is a viewer whose tracks grow over time without blocking interaction, with a clear split between computation and rendering.

## Architecture

### Incremental propagation

- Time is divided into chunks of 30 minutes, rounded to a whole number of steps (round(1800 / dt), at least one), counted from the start time. The worker produces chunks in order from the start time and continues past the initial window automatically, whenever the UI asks for the range up to a time.

### Rendering

- Zoom, a theme change and a dropped chunk rebuild the cell from the chunks held.

## Deferred: horizontal scrolling for Kavrayskiy VII

The viewer shows Kavrayskiy VII as a single map with tracks split at the antimeridian. An east–west repeating view (pattern `repeat-x`, tracks continuing into the adjacent copy) is implemented in the rendering path but switched off, because following a track across copies reads as a leap. If it returns, the candidate designs are: a wrap that keeps one copy visible and re-centers when the user drags past half a map width; or a continuous repeat with a stronger visual boundary between copies.

## Candidate feature: fleet occupancy heat map

An overlay on the unit cell showing where the fleet spends its time (sample density of all tracks, binned on the sphere, drawn as a translucent raster under the coastline). Together with the four singular points it shows at a glance why a projection behaves as it does for the fleet, and it supports the policy discussion when the fleet mix changes. The data already exists in the worker's output; the cost is one binning pass and one raster layer in the cell.

## Scope

In:

- Worker with a message protocol: `propagate(request) → chunk*` and `ensure(untilMs) → chunk*`; a superseded request ends by terminating the worker.
- Chunked data model with running statistics.
- Unit cell with append-only track drawing.
- React panel with transitions; canvas and loop outside React.
- Auto-extend (keep the computed range one period of the slowest satellite plus one chunk ahead of the clock) and retention (drop chunks more than 48 h behind the clock).

Out:

- Any change to the projection or the tiling.
- Labels, AOI, ground stations.
- Server components or persistence.

## Decided

- The app is a Vite build in TypeScript, which bundles the worker; GitHub Pages serves the build output.
- Chunks come in three increments, each working on its own: (1) the worker posts the initial window as chunks and the map and the speed table grow as they arrive; (2) automatic extension and the right end of the slider following the computed range; (3) retention, the left end of the slider following it, and the cell rebuilt on a drop.
- Extension is automatic only, with no panel control; the window field sets the initial range. The UI asks the worker with `ensure(untilMs)`, which is idempotent, so the UI decides how far ahead to compute and the worker remembers only where its computed range ends. The range is kept one period of the slowest satellite plus one chunk ahead of the clock, so the faint track one revolution ahead is drawn even with the slider at its right end.
- Chunks more than 48 h behind the clock, the panel's longest window, are dropped. The slider spans the chunks held: extension widens it to the right, a drop narrows it from the left, and dropped time cannot be returned to. A start square disappears with its chunk.
- A drop rebuilds the cell's tracks from the chunks held, as a zoom does, so the faint tracks match the slider's range; appending cannot erase.
- The speed table covers the chunks held.

## Risks

- Rebuilding the cell on every drop pauses the UI thread for about 105 ms (measured at 48 h × 1 s), and at the fastest speed, 600×, a chunk passes in 3 s. To decide before retention: dropping in batches (for example once 6 h are past the limit) or rebuilding off the UI thread. Keeping the coastlines in a layer of their own saves little, since the tracks are most of the drawing.
- Pattern fill size grows with zoom; the cap on pixels per half side stays.
- Two sources of truth for playback state (React state and the loop's ref) must be kept in sync in one place.
