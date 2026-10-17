# Ground-track projection archive

Exploration of map projections for drawing satellite ground tracks with continuous, uniformly moving tracks. Decision: Peirce quincuncial. Start with `handoff.md`.

| path | what |
|---|---|
| `handoff.md` | Implementer's brief: decision and rationale, tessellation classification, tile rules, evaluation protocol, open items, glossary. Serves as the README. |
| `report.md` | Self-contained technical note: theory (conformality, scale-factor statistic), synthetic-orbit results, fleet case study, branch-point optimization. |
| `app-roadmap.md` | Viewer development scope: worker/UI split, incremental propagation, React boundary, deferred features. |
| `viewer.html` | Single-file viewer, Peirce quincuncial: TLE input, seamless tiling, time marks, playback. Loads d3, d3-geo-projection and satellite.js from jsDelivr. |
| `app/` | The viewer as a single-page application (Vite, TypeScript, React), ported from `viewer.html`; the base for the work scoped in `app-roadmap.md`. See `app/README.md`. |
| `viewer-kavrayskiy7.html` | Same viewer on Kavrayskiy VII (single map), for comparison. |
| `proto/` | Python exploration code and figures. Shared modules at the root: `tracks.py` (TLE/elements → sub-satellite points), `metrics.py` (ratio, CV), `ne_110m_coastline.geojson`. Run scripts from `proto/` with `PYTHONPATH=.:pseudocylindrical:conformal`. Dependencies: numpy, scipy, pyproj (PROJ ≥ 9), skyfield, sgp4, matplotlib. |
| `proto/pseudocylindrical/` | Kavrayskiy VII and its variants (`projection.py`, `render.py`, `demo.py`), parametric family search and first Peirce comparison (`explore.py`), figures. |
| `proto/conformal/` | PROJ-backed conformal candidates (`conformal.py`, `compare.py`), Lee tetrahedral (`lee.py`), inclination sweep (`sweep_inc.py`), scale-factor statistics (`scale_stats.py`), fleet evaluation (`fleet_eval.py`, `fleet_result.md`, `STRIX_2026-10-15.json`), branch-point optimization (`branch4.py`, `branch4.log`), Peirce renders (`render_peirce.py`), figures. |
