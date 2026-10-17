# Architecture

The viewer draws satellite ground tracks on the Peirce quincuncial tiling (see `../../handoff.md`), as a port of `../../viewer.html`. This document describes the design as built; the work planned next is in `../../app-roadmap.md`.

## Source layout

| path | what |
|---|---|
| `*.tsx`, `index.css` | The React app; `main.tsx` mounts it. |
