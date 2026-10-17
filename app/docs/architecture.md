# Architecture

The viewer draws satellite ground tracks on the Peirce quincuncial tiling (see `../../handoff.md`), as a port of `../../viewer.html`. This document describes the design as built; the work planned next is in `../../app-roadmap.md`.

## Source layout

| path | what |
|---|---|
| `geo/` | Peirce projection, tile transforms and cut detection (`peirce.ts`), splitting polylines at cuts (`pieces.ts`), coastlines (`coast.ts`, from `data/`). DOM-free. |
| `orbit/` | TLE parsing and SGP4 propagation to sub-satellite points. `sgp4-parity.test.ts` checks it against satellite.js 5. DOM-free. |
| `track/` | Track assembly (`build.ts`), time marks and apparent-speed statistics. DOM-free. |
| `*.tsx`, `index.css` | The React app; `main.tsx` mounts it. |
| `types/` | Type declarations for d3-geo-projection and for the satellite.js 5 copy used by the parity test. |
