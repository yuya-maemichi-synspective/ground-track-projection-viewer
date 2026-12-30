# Backlog

Work considered and set aside, and known limits of the design in [architecture.md](architecture.md).

## Deferred: a faster geodetic conversion

satellite.js `eciToGeodetic` always runs 20 latitude iterations, 0.56 s of the worker's 1.26 s at 48 h × 1 s (see [measurements.md](measurements.md), 2026-10-22). Stopping at convergence or a closed form would cut most of it, but means replacing a satellite.js function with our own, so it waits until the worker's time matters.

## Known limits

- Zooming without a pause restarts the rebuild of the cell at every step that changes its scale, so the old cell, stretched and blurred when zooming in, stays until zooming stops. On a page the browser throttles, a rebuild takes as many of the throttled frames.
- The cell's side is capped, so at deep zoom it is stretched and lines blur and thicken.
