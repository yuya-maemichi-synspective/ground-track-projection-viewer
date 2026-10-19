# Ground-track viewer: scope for incremental propagation and a React port

Status: scoping only. Not scheduled.

## Motivation

The viewer propagates every satellite over a fixed window when "Draw tracks" is pressed, renders the unit cell once, and animates current positions with one SGP4 evaluation per satellite per frame. Two limits follow:

- The window is fixed at draw time. Extending the view in time means redrawing everything.
- Propagation and unit-cell rendering run synchronously on the UI thread. For a few satellites over a few hours this is tens of milliseconds; for a fleet over days it blocks input.

The target is a viewer whose tracks grow over time without blocking interaction, with a clear split between computation and rendering.

## Architecture

### Incremental propagation

- Time is divided into chunks (for example 30 minutes). The worker produces chunks in order from the start time and continues past the initial window on request ("extend by N hours") or automatically while playback approaches the end of the computed range.
- Each chunk carries its own pieces (split at cuts) so that chunks are independent; a piece never spans two chunks. The last piece of a chunk and the first of the next share their boundary sample so there is no visual gap.
- Speed statistics are maintained as running sums (count, Σs, Σs², min, max) so CV and ratio update without recomputation.

### Rendering

- The unit cell is layered: coastline layer (static, redrawn only on zoom or theme change) and track layer (appended to as chunks arrive). Appending draws only the new chunk's pieces under the four tile transforms; nothing is redrawn.
- Pattern fill from the composed cell, as today. Live positions drawn on top from a single SGP4 evaluation per satellite per frame, still on the UI thread (microseconds).
- Zoom invalidates both layers; the track layer is rebuilt from the retained chunks, in a transition.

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

## Decided

- A window of many orbits (48 h is about 30 revolutions in low Earth orbit) shows the repeat pattern but fills the map with lines too dense to follow one pass. The increment after the worker, still before chunks, draws the whole window faint and, on top of it at full strength, the revolution up to the clock in each satellite's own period, trailing the satellite and following the clock every frame. Time marks are drawn only inside that span; the start squares stay at full strength. It applies to every window, playing or paused, with no panel control, and the speed table still covers the whole window.
- That increment is accepted when one pass can be followed by eye at 48 h × 1 s for the three sample satellites. The drawing cost per frame during playback is measured and recorded, not bounded; the emphasized span is thinned if it proves heavy.

## Risks

- Time marks at exact intervals need the sample on both sides of the mark time; a mark on a chunk boundary must be computed by whichever chunk holds the later sample.
- Pattern fill size grows with zoom; the cap on pixels per half side stays.
- Two sources of truth for playback state (React state and the loop's ref) must be kept in sync in one place.
