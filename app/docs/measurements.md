# Measurements

Dated measurements that the design in [architecture.md](architecture.md) rests on, oldest first. A change made for speed records its figures here and in its commit message.

The worker increment at 48 h × 1 s for the three sample satellites (518 400 points), 2026-10-17, dev and production builds, with the browser page in the background:

- The drawing arrived about 2.0 s after the request, and the UI thread had no pause over 50 ms in that time. Typing in the TLE field committed within 4 ms.
- Receiving the drawing and rendering the unit cell paused the UI thread once, for 106 ms (production) to 130 ms (dev).
- A second request 0.5 s into the first ended it; the drawing arrived 2.05 s after the second request.

The emphasis increment at the same 48 h × 1 s, 2026-10-19, dev build, on a 2048 × 1536 device-pixel canvas (device-pixel ratio 2). The browser throttled timers and animation frames even with the page shown, so each figure below is main-thread CPU time of the step itself, not wall-clock time:

- One redraw on a time change took 2.7 ms at the median and 3.9 ms at the 90th percentile, against 0.1 and 0.4 ms without the emphasized span. Playback looked smooth, so the span is not thinned.
- Copying the drawing (structured clone, both directions in one thread) took 130 ms with the time of every point, against 109 ms without it.
- Rendering the unit cell (2431 × 2431 pixels) took 105 ms.

The first chunk increment at the same 48 h × 1 s, 2026-10-20, dev build, device-pixel ratio 2:

- The map showed the first chunk within 0.45 s of the input, 0.3 s of which is the redraw delay, and grew until the last chunk about 2 s later.
- No task on the UI thread ran over 50 ms, against the single 106–130 ms pause when the whole drawing arrived at once.
- The cell grown chunk by chunk and the cell rendered again differed by at most 10 levels per channel; two renderings of the same tracks in a row already differed by up to 7, so the comparison cannot show more than that.

Retention at the same 48 h × 1 s, 2026-10-21, dev build, device-pixel ratio 2, playing at 600× past 54 h:

- Chunks were dropped twice in 85 s of playback, 38 s apart, and each drop paused the UI thread once, for 132 and 138 ms; no other task ran over 50 ms.

The worker's time at the same 48 h × 1 s, 2026-10-22, in Node 26 rather than the browser, over the 96 chunks of the three satellites. `npm run bench` in `app/` measures `propagate`, `splitAtCutsIndexed`, `buildChunk` and the structured clone of the chunks; the split inside `buildChunk` and inside `propagate` came from a one-off script that timed each stage:

- `buildChunk` took 1.7 s for all chunks, and the structured clone of them 0.1 s, so 1.8 s in all, against the 2.0 s from request to drawing measured in the browser on 2026-10-17.
- Of the 1.7 s, SGP4 took 0.24 s, `gstime` 0.06 s and `eciToGeodetic` 0.56 s (0.87 s for `propagate` as a whole), the projection inside `splitAtCutsIndexed` 0.4 s, the projection again over every point to find the chunk's `first` 0.4 s, and the cut test, times, time marks and speed moments 0.05 s together.
- Stopping the search for `first` at the first sample that projects brought `buildChunk` to 1.26 s the same day.
- The WASM bulk propagator of satellite.js could replace at most `propagate`, half of the worker's time; it does not touch the pauses on the UI thread.

Rebuilding the cell over frames at the same 48 h × 1 s, 2026-10-22, dev build, device-pixel ratio 2, a 120 Hz display:

- Drawing the background, tiles and coastlines of the cell took 2–4 ms; the tracks took the rest of the 105 ms.
- Five zoom steps 0.7 s apart ran no task over 50 ms; the longest frame took 17.6 ms, against a pause of about 105 ms per step before.
- Playing at 600× through two batches of drops ran no task over 50 ms; the longest frame took 41.7 ms, against 132 and 138 ms per drop before.
- The cell drawn in slices and the cell drawn at once were identical, pixel for pixel, at 12 h × 1 s.

The speed measures of the technical note of 2026-12-03 (σ_ls and CV_ε) in place of the CV and max/min ratio of the projected pieces, 2026-12-08, `npm run bench` in Node 26 at the same 48 h × 1 s, against the commit before on the same day:

- `buildChunk` took 1.34 s for all chunks, against 1.22 s before: the scale factor and arc of every step cost 0.12 s. `propagate`, the split and the structured clone changed by less than 4%.
- Over 24 h at 10 s steps, the three sample satellites scored σ_ls 0.232 (97.4°), 0.215 (51.6°) and 0.198 (30.0°), against 0.23 at 82.6° effective inclination, 0.21–0.22 between 45° and 55°, and 0.20 at 30° for Peirce in the note's §4.4.

The oblique Lee map beside Peirce, 2026-12-27, `npm run bench` in Node 26 at the same 48 h × 1 s:

- Projecting and unfolding every sample on the oblique Lee map took 0.14 s, against 0.37 s for projecting and splitting on Peirce with d3.
- The projection agreed with the note's Python module within 3e-13 at 20 000 random points and within 7e-13 along an unfolded track of 24 h at 10 s steps.
- For the twelve satellites of the note (elements of 2026-12-07), over 24 h at 10 s steps from each satellite's epoch, σ_ls was 0.175 in the mean and 0.196 at most on oblique Lee, and 0.211 and 0.234 on Peirce: the note's §7.2 has the same values. The app starts every satellite at the newest epoch instead, which gives 0.177 and 0.200, and 0.213 and 0.234.

Peirce computed directly, as oblique Lee is, in place of d3's `geoPeirceQuincuncial`, 2026-12-30, `npm run bench` in Node 22 at the same 48 h × 1 s, against the commit before on the same machine:

- Projecting and splitting every sample took 0.19 s, against 0.48 s, and `buildChunk` 1.32 s for all chunks, against 1.56 s. Oblique Lee took 0.22–0.23 s in the same runs.
- The projection agreed with the hypergeometric closed form in 25-digit arithmetic within 2e-15 at 400 random points. The d3 projection, calibrated from a point near the south pole, differed from it by 3.5e-6 in the mean and 6.6e-6 at most over 200 000 random points, in units of half the side of the square.
- Without d3-geo-projection and d3-geo the worker's bundle is 27 kB, against 45 kB, and the page's 400 kB, against 418 kB, before compression.

The heat map of the fleet's time, 2026-12-30, `npm run bench` in Node 22 at the same 48 h × 1 s, with a raster of 900 texels along the longer side:

- In its worker, inverting a map took 0.33 s for oblique Lee and 0.36 s for Peirce, once per map and orientation; the density then took 0.05, 0.10 and 0.25 s at 2°, 4° and 8° of smoothing. Summing the bins of all chunks, on the UI thread, took 2.4 ms.
- In headless Chromium at device-pixel ratio 1, production build, playing twelve satellites at 600× past a window of 24 h × 10 s for 9 s ran no task over 50 ms on the UI thread, with the heat map renewed at every chunk or without one. A prototype that computed it on the UI thread paused for 0.25–0.3 s each time.
- With the heat map off, the map differed from the build before by at most 5 levels per channel in the light theme and 3 in the dark one, from blending the faded lines onto a transparent cell.
