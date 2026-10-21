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
