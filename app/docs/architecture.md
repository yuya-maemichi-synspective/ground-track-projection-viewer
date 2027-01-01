# Architecture

The viewer draws satellite ground tracks on a conformal map that tiles the plane: Lee's tetrahedral map in an oblique aspect ([monograph](https://github.com/yuya-maemichi-synspective/ground-track-projection/blob/HEAD/report.md) §7.2) or Peirce quincuncial (see `../../README.md`). A worker computes the tracks in chunks of time and keeps computing ahead of the clock. The UI thread draws them onto a cached unit cell and animates the current positions. The design choices below rest on the measurements in [measurements.md](measurements.md); open work and known limits are in [backlog.md](backlog.md).

## Threads

- **Worker (computation):** SGP4 propagation, sub-satellite points, the images of the track on the map, time marks and speed statistics. It owns the chunk computation; the UI thread keeps a copy of each element set only for the periods and the current positions.
- **Heat map worker (computation):** the density of the fleet's time over the unit cell, started when the heat map is first shown.
- **UI thread (rendering and input):** the panel, the unit cell and its pattern fill, the trail behind the clock and the current positions. It holds the chunks it has received as immutable data, and propagates one point per satellite per redraw, for the current positions.

## Requests and messages

- The panel's inputs are read and validated on the UI thread (`readForm`). An input error is shown at once and starts no computation; the previous tracks stay. Only a validated request (the map's key and orientation, TLE lines, start, window, step, mark interval) reaches the worker.
- The tracks redraw 300 ms after input pauses; the initial form is drawn at once. Input that cannot be read at that point stops a computation whose window is still running, since its drawing would no longer match the panel; a drawing past its window keeps extending.
- The start time is an RFC 3339 date-time with a required offset, so no text is read as local time.
- The UI posts two commands (`DrawCommand`): `draw` opens a computation for a request, and `ensure(untilMs)` extends its computed range until it reaches a time. `ensure` is idempotent, so the UI decides how far ahead to compute and the worker remembers only where its range ends.
- The worker answers in order (`DrawMessage`): one `start` with the satellites' heads, the window's chunks in time order, one `end` with the status line, then the chunks of extensions.
- Every request starts a fresh worker, and a superseded one is terminated rather than told to stop: a computation cannot be interrupted from outside, and a worker past its window may still hold `ensure` requests whose chunks would otherwise arrive for the new drawing. The previous tracks stay on the map until the new computation's first chunk arrives.
- A failure while computing the window shows its message in the status line. A failure while extending ends the worker; the drawing keeps what arrived and is not extended again.
- Messages are posted as plain objects (structured clone). A chunk holds up to a few thousand points per satellite, far below the size where typed arrays with transfer would pay off.

## Chunks

- Time is cut on one grid from the start time t0: a chunk spans round(1800 / dt) steps, at least one (`chunkRanges`). Consecutive chunks share their boundary step, so the last piece of a chunk and the first of the next meet without a gap, and no piece spans two chunks.
- The window is the closed interval [t0, t0 + hours], computed up to the first chunk boundary at or past its end; extensions continue on the same grid. A window that is not a whole number of chunks therefore overshoots by less than one chunk. Cutting the window's last chunk at its final step would keep the initial range equal to the input, but extension gives that up anyway, and it would need a second grid.
- A chunk (`TrackChunk`) holds, per satellite, its pieces with the time of every point, its time marks, the position of its first sample that projects (where the track's start square goes), a summary of its apparent speeds and the bins of its samples on the sphere (see *Heat map*).
- A time mark belongs to the chunk whose span holds it, start included and end excluded, so both samples around it are in that chunk.
- The speed table shows the two measures of the monograph's §2.1: σ_ls, the standard deviation of ln s over every step, and CV_ε, the coefficient of variation of s over the steps whose midpoint lies more than 1° from every branch point. The plain CV is not used along tracks, because the variance of the scale factor along a curve through a branch point diverges. A step's speed s is the scale factor at its midpoint on the sphere times its great-circle arc, so a step that crosses a cut counts like any other; only steps between consecutive samples count. The scale factor comes from its closed form, k ∝ ∏ chord(p, Aᵢ)^(−1/2) over the four branch points, which tests check against both projections; both measures ignore a constant factor, so no projection is needed. The monograph scores a 24 h window, so that is the default window, and checks its values at steps up to 30 s; the panel says under the table that the figures are not comparable with the monograph while the held range is shorter than 24 h or the step is longer than 30 s.
- The statistics are kept per chunk as count, mean and sum of squared deviations, of ln s and of s away from the branch points, and merged pairwise (Chan, Golub and LeVeque) over the chunks held. The speed table then needs no pass over the samples and keeps the precision that Σs² − n·mean² would lose.

## Heat map

- The heat map (*Fleet density* in the panel, off at first) shows where the satellites spend their time: the density of all their samples on the sphere, as a multiple of the same samples spread evenly over it. With the singular points marked, it shows whether a map puts them where the fleet seldom is.
- **Counting:** the draw worker notes the bin of 1° × 1° under every sample of a chunk (`bins`), since a chunk otherwise holds only images in the plane. A step on the boundary of two chunks is counted in the later one. Counts add up, so the UI thread sums those of the chunks held and needs no computation of the tracks when the heat map is switched on.
- **Smoothing:** a Gaussian on the sphere, whose radius the panel sets (`densityOf`). It is normalized for each row of bins, so the mean density over the sphere is 1 at any radius. Bins of longitude and latitude shrink toward the poles, which the division by their area allows for.
- **From sphere to map:** the raster needs the point of the sphere under each of its texels, but a map gives only its forward projection. `inverseRaster` projects a 1° mesh of the sphere and interpolates in its triangles, so it works for any map and orientation. Within 1.5° of a branch point it uses the square root that every such map is there in the limit. The point it finds projects back to within a quarter of a texel. The inverse is kept until the map or its orientation changes.
- **When it is computed:** once the window is, since the density of a part of it would mislead, and again whenever the held range changes. A request waits while another is computed, and only the newest waits (`createHeatClient`). A heat map is drawn only over the drawing it was computed for.
- **Reading it:** over a day the density depends mostly on latitude: for the twelve satellites of the monograph's case study, at 4° of smoothing, latitude alone accounts for 98% of its variance over the sphere.

## Maps

- A map is a value of type `Projection` (`geo/projection.ts`): the forward map of a point and of a polyline, the unit cell that fills the plane by translation, the transforms between the copies of the sphere inside it, outlines, branch points and the view to open on. The computation and the rendering take it as an argument and hold no constant of a particular map.
- Every point has many images in the plane, and what is drawn at one is drawn at all: under each transform, at every translation by whole cells that brings it into the cell or the view (`cellShifts`). A map may therefore return any image of a point, inside the unit cell or not.
- Both projections are computed directly, from the power series of a Schwarz–Christoffel integral in a stereographic coordinate around a nearby point: a branch point on oblique Lee, a branch point or the pole on Peirce.
- **Peirce** cuts every line into pieces of the base square, dropping the segment that crosses a cut. Its unit cell is the 2×2 block of tiles.
- **Oblique Lee** cuts nothing: each point of a line goes to its image nearest to the point before it, so a line is one piece, which may leave the cell. Each chunk is unfolded on its own, starting from whichever image its first sample gets; consecutive chunks share that sample, so they meet in the tiling. The unit cell is a rectangle of 2√3 L × 2L with four copies of the sphere, where L is the length of an edge of the tetrahedron. The map opens as the monograph chooses: north up along the vertical edge, and that edge on the meridian 35°W, which keeps every branch point at least 7° from land in Natural Earth 110m; that coastline omits small islands.
- **Turning a map** about the Earth's axis (`atMeridian`) wraps it in another `Projection` that shifts longitudes before the map sees them and turns its branch points the same way, so neither map knows of it and the tiling and the home view stay. The panel's meridian is the longitude of a branch point: on oblique Lee that of the vertical edge, on Peirce that of the branch point to the right of the north pole, both before any turn of the plane.
- **Turning the plane** (`turned`) wraps a map likewise, turning its images, outlines and home view. The rendering needs a unit cell with sides along the axes, and a turned tiling has one only at certain angles, which each map lists (`turns`): multiples of 30° for oblique Lee and of 45° for Peirce, below 180° because a half turn draws the same tiling. The cell and its transforms are found from the turned translations, so their number can differ: Peirce at 45° has a cell of two tiles. Any other angle would need the pattern fill and the view to turn instead.
- Each map keeps its own orientation (meridian and turn) while the other is shown.
- The request names the map and its orientation, and changing either computes the tracks again, since a chunk holds images in one map's plane. The drawing remembers both, so the previous tracks stay on their own map until the first chunk on the new one arrives. The canvas then gets a new `Scene`, which opens on that map's home view, or on the same part of the map when only the orientation changed.
- Oblique Lee is the map drawn on load, as the monograph recommends for its case-study fleet. Peirce stays selectable, for comparison.

## The range held

- **Extension:** the computed range is kept one period of the slowest satellite plus one chunk ahead of the clock (`aheadMs`, `extensionTarget`), so the faint track one revolution ahead is drawn even with the slider at its right end. Extension is automatic and follows the clock: the playback clock asks for it when it moves, so a paused clock asks for nothing, and playback stops at the end of the range held if the extension falls behind. The window field sets only the initial range.
- **Retention:** chunks more than 48 h behind the clock, the panel's longest window, are dropped (`retain`). Drops come in batches: once the oldest chunk starts more than 54 h behind the clock, every chunk that ends more than 48 h behind it goes at once, so each drop rebuilds the unit cell once for many chunks. A start square goes with its chunk, and dropped time cannot be returned to.
- The slider and the speed table cover the chunks held. The status line keeps describing the request as read (start, window, step).

## Rendering

- **Unit cell:** the rectangle that fills the plane by translation. It is rendered offscreen with the map's outlines, coastlines, the whole held range of tracks faded and the start squares, each at every image that reaches it. Panning is one pattern fill of it.
- **Heat map layer:** the cell has a transparent background, and the heat map, or else the paper color, is filled under it. The heat map is a pattern of its own with the period of the cell, so a new one redraws no line. The faded tracks hide its colors, so while it is shown they are left out unless the panel asks for them; the start squares and the trail stay.
- Both sides of the cell are a whole number of device pixels, so its scale differs slightly between the axes when the sides have no common measure, and the pattern repeats at exactly one cell and far copies stay aligned with what is drawn over them. Its longer side is capped (`MAX_CELL_SIDE`) to stay within canvas limits, so the cell is stretched at deep zoom. It is rendered for the current device-pixel ratio, which is watched directly because a move to another display need not fire `resize`.
- The lowest zoom shows at most four unit cells along either viewport side (`MAX_CELLS_ACROSS`): further out the view only repeats the same cell smaller, while the copies drawn every frame grow with the square of the count.
- **Appending:** an arriving chunk is drawn onto the cell, only its pieces, and nothing is redrawn. Overlapping faded lines blend by drawing order, so chunks are drawn one position at a time across the tracks, and the cell comes out the same however they were batched.
- **Rebuilding:** a zoom, a theme change, a change of device-pixel ratio, a drop, a new set of tracks or switching the heat map renders the cell again from the chunks held. The rebuild draws the tiles and coastlines onto a spare cell at once, then the chunk positions a few at a time, until a frame has spent 8 ms on them, while the old cell, stretched to the view, stands in until the new one is swapped in. A zoom rebuilds only when it changes the scale the cell is rendered at, so zooming at the cap on its size does not. A pinch rebuilds once, when a finger lifts. A zoom, a drop or a new set of tracks during a rebuild starts it again; chunks that only extend the tracks are drawn by the rebuild as it goes. Rendering the cell in a worker with an OffscreenCanvas was not taken up, since the tracks and coastlines would have to reach that worker too. Showing the new cell as it grows was not taken up either, since the tracks would vanish and regrow on every zoom step.
- **Trail behind the clock:** a long window fills the map with passes too dense to follow, so the whole range is drawn faint in the cell, and the revolution up to the clock in each satellite's own period is drawn over it at full strength every frame, with its time marks. The trail is found by picking the chunks that overlap it and searching each (`spanOf`); nothing is carried between frames, so the search stays a pure function and is correct after a jump of the slider.
- **Current positions:** one SGP4 evaluation per satellite per redraw, drawn on top.

## React boundary

- React owns the panel: the map and its orientation, the TLE text, start time, window, step and mark interval, the per-satellite table, playback state and the slider.
- The heat map's settings are apart from the form, since changing them computes no tracks. The legend's reading under the pointer is written imperatively, as the clock is.
- The map lives in a `Scene` (`render/scene.ts`) outside React: the canvas, the view, the unit cell and pointer input. `MapCanvas` creates it for a map, hands it the tracks and passes the time through an imperative handle.
- `Playback` keeps the current time in a ref and writes the slider, the clock text and the map's time imperatively each frame; React state holds only whether it plays. It remounts for each drawing.
- On a phone (a viewport at most 640 px wide or 480 px high) the panel is a sheet at the bottom edge that opens collapsed and leaves the map in view; the playback controls stay at its foot whether it is collapsed or not. This is CSS over the same elements, so rotating the phone keeps the playback time.
- A computation runs in a transition, so its "computing" state drives the status. Chunk arrivals update the drawing with plain state updates: an update started inside the pending action would be committed with it, at its end, so no chunk would show before the last.

## Source layout

| path | what |
|---|---|
| `geo/` | What a map is to the rest of the app and the closed-form scale factor, turning a map about the Earth's axis or in the plane (`projection.ts`), the Peirce projection with its tile transforms and cut detection (`peirce.ts`), splitting polylines at cuts (`pieces.ts`), the oblique Lee projection and its unfolding (`lee.ts`), the maps the panel offers and their orientation (`maps.ts`), the inverse of a map over its unit cell (`inverse.ts`), coastlines (`coast.ts`, from `data/`). DOM-free. |
| `orbit/` | TLE parsing and SGP4 propagation to sub-satellite points. `sgp4-parity.test.ts` checks it against satellite.js 5. DOM-free. |
| `track/` | Chunk assembly (`build.ts`), time marks, mergeable speed statistics, the bins and density of the samples on the sphere (`occupancy.ts`), and the span of a track between two times. `build.bench.ts` times the worker's stages. DOM-free. |
| `render/cell.ts` | Rendering the unit cell and appending chunks to it. |
| `render/frame.ts` | Zoom bounds, the cell's scale, and the per-frame drawing: pattern fill, trail and current positions. |
| `render/heat.ts` | Coloring a heat map and reading it at a point. |
| `render/scene.ts` | The imperative map: canvas, view, cell cache and its rebuild over frames, pointer input. |
| `draw.ts` | Reading the panel into a request, the computation the worker runs, and the drawing held on the UI thread (appending, retention, extension targets). DOM-free. |
| `draw.worker.ts`, `drawClient.ts` | The worker, and the client that posts commands to it and terminates a superseded one. |
| `heat.ts`, `heat.worker.ts`, `heatClient.ts` | The computation of a heat map (DOM-free), its worker, and the client that keeps only the newest request waiting. |
| `rfc3339.ts` | Reading RFC 3339 date-times. DOM-free. |
| `*.tsx`, `index.css` | The React panel, playback and the map canvas component; `main.tsx` mounts the app. |
| `types/` | Type declarations for the satellite.js 5 copy used by the parity test. |
