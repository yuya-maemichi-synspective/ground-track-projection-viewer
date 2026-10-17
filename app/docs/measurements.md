# Measurements

Dated measurements that the design in [architecture.md](architecture.md) rests on, oldest first. A change made for speed records its figures here and in its commit message.

The worker increment at 48 h × 1 s for the three sample satellites (518 400 points), 2026-10-17, dev and production builds, with the browser page in the background:

- The drawing arrived about 2.0 s after the request, and the UI thread had no pause over 50 ms in that time. Typing in the TLE field committed within 4 ms.
- Receiving the drawing and rendering the unit cell paused the UI thread once, for 106 ms (production) to 130 ms (dev).
- A second request 0.5 s into the first ended it; the drawing arrived 2.05 s after the second request.
