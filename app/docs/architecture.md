# Architecture

The viewer draws satellite ground tracks on the Peirce quincuncial tiling (see `../../handoff.md`), as a port of `../../viewer.html`. This document describes the design as built; the work planned next is in `../../app-roadmap.md`.

## Source layout

| path | what |
|---|---|
| `geo/` | Peirce projection, tile transforms and cut detection (`peirce.ts`), splitting polylines at cuts (`pieces.ts`), coastlines (`coast.ts`, from `data/`). DOM-free. |
| `*.tsx`, `index.css` | The React app; `main.tsx` mounts it. |
| `types/` | Type declarations for d3-geo-projection. |
