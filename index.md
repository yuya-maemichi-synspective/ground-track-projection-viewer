# Ground-track projection viewer: index

Exploration of map projections for drawing satellite ground tracks with continuous, uniformly moving tracks. Start with `README.md`.

| path | what |
|---|---|
| `README.md` | The decisions and their grounds, the rules by which the maps are drawn and tiled, open items, glossary. |
| `LICENSE` | GNU Affero General Public License, version 3, for everything except `report.md`. |
| `report.md` | Self-contained technical note: theory (conformality, dispersion of the log scale factor, maps that tile the plane), synthetic-orbit results, fleet case study, cone-point optimization, the oblique Lee map, maps that scroll in one axis. |
| `app/` | The viewer as a single-page application (Vite, TypeScript, React), ported from `proto/viewers/peirce.html`: Lee's oblique tetrahedral map of `report.md` §7.2, with Peirce selectable; its design is in `app/docs/`. See `app/README.md`. |
| `proto/` | Python exploration code and figures. Shared modules at the root: `tracks.py` (TLE/elements → sub-satellite points), `metrics.py` (ratio, CV), `ne_110m_coastline.geojson`. Run scripts from `proto/` with `PYTHONPATH=.:pseudocylindrical:conformal`. Dependencies: numpy, scipy, pyproj (PROJ ≥ 9), skyfield, sgp4, matplotlib. |
| `proto/pseudocylindrical/` | Kavrayskiy VII and its variants (`projection.py`, `render.py`, `demo.py`), parametric family search and first Peirce comparison (`explore.py`), figures. |
| `proto/conformal/` | PROJ-backed conformal candidates (`conformal.py`, `compare.py`), Lee tetrahedral (`lee.py`), inclination sweep (`sweep_inc.py`), scale-factor statistics (`scale_stats.py`), fleet evaluation (`fleet_eval.py`, `fleet_result.md`, `fleet.json`), branch-point optimization (`branch4.py`, `branch4.log`), Peirce renders (`render_peirce.py`), figures. |
| `proto/viewers/peirce.html` | Single-file viewer, Peirce quincuncial: TLE input, seamless tiling, time marks, playback. Loads d3, d3-geo-projection and satellite.js from jsDelivr. |
| `proto/viewers/kavrayskiy7.html` | Same viewer on Kavrayskiy VII (single map), for comparison. |
