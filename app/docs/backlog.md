# Backlog

Work considered and set aside, and known limits of the design in [architecture.md](architecture.md).

## Deferred: a faster geodetic conversion

satellite.js `eciToGeodetic` always runs 20 latitude iterations, 0.56 s of the worker's 1.26 s at 48 h × 1 s (see [measurements.md](measurements.md), 2026-10-22). Stopping at convergence or a closed form would cut most of it, but means replacing a satellite.js function with our own, so it waits until the worker's time matters.

## Deferred: a faster projection

Projecting every sample with d3's `geoPeirceQuincuncial` takes 0.4 s of the worker's 1.26 s at 48 h × 1 s (see [measurements.md](measurements.md), 2026-10-22), and every point must be projected once to be drawn. The options are our own closed-form Peirce projection, which replaces a library function as the geodetic conversion would, or folding the rotation and scale of `peirce` into the d3 projection, which saves little.

## Candidate feature: fleet occupancy heat map

An overlay on the unit cell showing where the fleet spends its time (sample density of all tracks, binned on the sphere, drawn as a translucent raster under the coastline). Together with the four singular points it shows at a glance why a projection behaves as it does for the fleet, and it supports the policy discussion when the fleet mix changes. The data already exists in the worker's output; the cost is one binning pass and one raster layer in the cell.

## Deferred: deployment on GitHub Pages

GitHub Pages is the chosen host: it serves the output of the Vite build, which bundles the worker. The deployment itself is not set up.

## Known limits

- Rebuilding the cell pauses the UI thread for about 105 ms at 48 h × 1 s, on every zoom step and every batch of drops. Rebuilding it off the UI thread removes both; keeping the coastlines in a layer of their own saves little, since the tracks are most of the drawing.
- The cell's side is capped, so at deep zoom it is stretched and lines blur and thicken.
