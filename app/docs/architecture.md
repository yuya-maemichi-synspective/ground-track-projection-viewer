# Architecture

The viewer draws satellite ground tracks on the Peirce quincuncial tiling (see `../../handoff.md`), as a port of `../../viewer.html`. This document describes the design as built; the work planned next is in `../../app-roadmap.md`.

## Rendering

- **Unit cell:** the 2×2 block of tiles that fills the plane by translation. It is rendered offscreen with tile outlines, coastlines, the tracks with their time marks and the start squares, each under the four tile transforms, and rendered again once per zoom, theme or set of tracks. Panning is one pattern fill of it.
- **Current positions:** one SGP4 evaluation per satellite per redraw, drawn on top.

## React boundary

- The map lives in a `Scene` (`render/scene.ts`) outside React: the canvas, the view, the unit cell and pointer input. `MapCanvas` hands it the tracks and passes the time through an imperative handle.

## Source layout

| path | what |
|---|---|
| `geo/` | Peirce projection, tile transforms and cut detection (`peirce.ts`), splitting polylines at cuts (`pieces.ts`), coastlines (`coast.ts`, from `data/`). DOM-free. |
| `orbit/` | TLE parsing and SGP4 propagation to sub-satellite points. `sgp4-parity.test.ts` checks it against satellite.js 5. DOM-free. |
| `track/` | Track assembly (`build.ts`), time marks and apparent-speed statistics. DOM-free. |
| `render/cell.ts` | Rendering the unit cell. |
| `render/frame.ts` | Zoom bounds and the per-frame drawing: pattern fill and current positions. |
| `render/scene.ts` | The imperative map: canvas, view, cell cache, pointer input. |
| `*.tsx`, `index.css` | The React app and the map canvas component; `main.tsx` mounts the app. |
| `types/` | Type declarations for d3-geo-projection and for the satellite.js 5 copy used by the parity test. |
