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
- Each chunk carries its own pieces (split at cuts) so that chunks are independent; a piece never spans two chunks. Chunk boundaries fall on samples, and the last piece of a chunk and the first of the next share their boundary sample so there is no visual gap.
- A time mark belongs to the chunk whose span holds it, start included and end excluded, so both samples around it are in that chunk.
- Speed statistics are kept per chunk as count, mean, sum of squared deviations, min and max, and merged pairwise (Chan et al.) for the chunks held, so CV and ratio need no pass over the samples and do not lose precision the way Σs² − n·mean² does.

### Rendering

- An arriving chunk is drawn onto the rendered unit cell: only its pieces, under the four tile transforms; nothing is redrawn. A coastline layer kept apart from the tracks follows only if rebuilding the whole cell proves heavy.
- Pattern fill from the cell, as today. Live positions drawn on top from a single SGP4 evaluation per satellite per frame, still on the UI thread (microseconds).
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
- The trail behind the clock is found by picking the chunks that overlap it and searching each; positions found in one frame are not carried to the next, which keeps the search a pure function and correct after a jump of the slider. Carrying them follows only if the search proves heavy.
- Chunks are posted in their current shape (structured clone): a 30-minute chunk at 1 s steps is 1800 points per satellite, far below the ~10⁵ points where typed arrays with transfer would matter.

## Risks

- Pattern fill size grows with zoom; the cap on pixels per half side stays.
- Two sources of truth for playback state (React state and the loop's ref) must be kept in sync in one place.
