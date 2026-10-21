# Handoff: Ground-track map projection

Status: projection decided — Peirce quincuncial. A single-file viewer exists (seamless tiling, playback). Next steps on hold pending direction from Yuya.

## Goal

Render satellite ground tracks on a world map such that:

1. Each track is visually continuous (highest priority).
2. The apparent speed of a point moving along the track is as uniform as possible across all plotted orbits.

Equal-area is out of scope.

## Findings

The analysis — why conformality is the lever, the scale-factor statistic CV_area(k), the inclination sweep, the fleet evaluation and the pole-centered polygon family — is written up in `report.md`. This document does not repeat it; it keeps only what the implementer needs plus the results that live only here.

### 1. Summary of the report

- Apparent speed is |J·v|; a conformal projection makes it k·|v|, independent of heading, so uniformity reduces to the spatial variation of the scale factor k. CV_area(k) ranks conformal candidates without propagating orbits.
- Pseudocylindrical projections cannot be tuned out of their SSO problem (the g′(φ)·φ̇·λ term).
- Conformal maps with four branch points of ramification 2 (Peirce, Lee) have the flattest k. Maps without singular points (August) or with the defect at the poles (Mercator, Lagrange) are worse; so is every pole-centered regular n-gon other than the square (Adams hexagon: 0.51).
- Measured over ≥ 24 h, CV depends on inclination and projection only (spread over RAAN ≤ 0.012).
- Optimizing the four branch points directly (closed-form k ∝ ∏ chord(P, Aᵢ)^(−1/2)) returns Peirce for fleet-weighted objectives and Lee for the area-weighted one; the family has no better member for this fleet. Peirce is therefore optimal within all seamless-tiling conformal maps for the fleet's mean and worst-case criteria.

### 2. Tessellation classification (which maps can scroll seamlessly)

A world map repeats seamlessly in the plane when the sphere is the orbifold of a wallpaper group acting on the plane. Without reflections there are exactly four such groups, each fixing the cone points the map must have:

| group | cone points (order) | lattice | maps | CV_area(k) |
|---|---|---|---|---|
| p2 (2222) | 2, 2, 2, 2 | any | Peirce (square lattice), Lee tetrahedral (hexagonal lattice), Guyou | 0.33 / 0.29 |
| p3 (333) | 3, 3, 3 | hexagonal | Dixon-function triangle map | 0.49 |
| p4 (442) | 4, 4, 2 | square | — | 0.63 |
| p6 (632) | 6, 3, 2 | hexagonal | — | 0.70 |

A cone point of order e has k ~ r^(1/e − 1); higher orders are worse. Consequences:

- Seamless scrolling in both axes is available only for these four families; among them the four-branch-point family (p2) is best, and Peirce (square cell) and Lee (triangular cell, hexagonal arrangement) are its practical members.
- A regular hexagon outline does not imply tiling: Adams's hexagon has six equatorial branch points and a 720° south pole and is not in the table.
- Cylindrical projections (Mercator, equirectangular) tile in one axis only (x = λ) and are the right choice when every orbit stays below ~60° latitude; pseudocylindrical projections (Kavrayskiy VII) tile in no axis — adjacent copies touch only at the equator and leave lens-shaped gaps.

### 3. Candidates ranked for this fleet

| rank | projection | fleet mean CV | fleet max CV | seamless | note |
|---|---|---|---|---|---|
| 1 | Peirce quincuncial | 0.28 | 0.30 | both axes | chosen |
| 2 | Kavrayskiy VII | 0.21 | 0.52 | none | best mean, SSO poor, one cut per orbit |
| 3 (if i ≤ 60° only) | Mercator / equirectangular, horizontal loop | 0.10 (mid-incl. group) | — | east–west | needs a separate Peirce view for SSO |
| — | Lee tetrahedral (edge-up) | 0.32 | 0.37 | both axes | best for SSO (0.26), poor at 38–45° on this fleet |

### 4. Equivalences among candidates

The Peirce square, diamond and horizontal shapes are the same conformal map placed differently; their metrics coincide. Guyou and Adams hemisphere-in-a-square doubled into world maps are again the same map, rotated. The two Adams world-in-a-square maps are different conformal maps and perform worse.

### 5. Cuts and tiling

- A Peirce track crosses the square's edges about 2.5 times per orbit (the edges are the equatorial segments between singular points); a single-meridian cut is crossed once per orbit. For rendering, a track is split into polylines at cuts, detected as projected segments far longer than the median.
- Peirce quincuncial tiles the plane. With the base square centered at the origin and half-side L (south pole at the corners), a point (x, y) is placed in tile (a, b) as ((−1)^(a+b)·x + 2La, (−1)^(a+b)·y + 2Lb), i.e. odd tiles are rotated by 180°. Coastlines and tracks continue smoothly across the edges, so a scrollable 2-D view needs no cut splitting at all. The tiling repeats by pure translation with period 2 tiles in each axis; a 2×2 block of tiles is its unit cell, and a viewer renders that block once and fills the screen with it. Every single tile already contains the whole sphere once; the 2-tile period concerns orientation only. Implementation note: draw the base-square pieces under each of the four tile transforms. Folding an unwrapped polyline by translations alone leaves each tile with only the pieces of one orientation class (verified: 14–36% of a track per tile), because translations are a proper subgroup of the tiling group.

## Selection rule and fleet result

Fleet evaluation (CelesTrak OMM of 2026-10-15; 11 satellites: 3 at 97.4–97.7°, 8 at 37.9–50.3°; 24 h) is tabulated in the report. Minimizing the fleet mean favours Kavrayskiy VII; minimizing the worst case favours Peirce.

Decision (2026-10-16): **Peirce quincuncial.** The priority set at the start — continuity first, scale uniformity second — is kept. Kavrayskiy VII cannot tile the plane (adjacent copies touch only at the equator and leave lens-shaped gaps at high latitude), so it must be shown as one map with every track cut once per orbit; choosing it would have reversed the priority. Peirce keeps all 11 satellites at CV 0.26–0.30 with no cuts. A Kavrayskiy VII viewer is kept as a separate file for comparison.

## Evaluation protocol

- Input: TLE (CelesTrak / Space-Track). Without network access, circular orbits from altitude and inclination are built as SGP4 records.
- Propagation with SGP4 (skyfield) to geodetic sub-satellite points, uniform 10 s steps, ≥ 24 h per orbit.
- Apparent speed s_k = |p_{k+1} − p_k| / Δt in map units; pairs straddling a cut are excluded.
- Metrics: ratio = max(s)/min(s) (worst case) and CV = std(s)/mean(s) (overall uniformity). Aggregate over the fleet by weighted mean CV.
- For conformal candidates, CV_area(k) by numerical Jacobian is a propagation-free pre-screen.

## Prototype

`proto/` holds a Python prototype (numpy, pyproj/PROJ, skyfield, matplotlib; Natural Earth 110m coastline) covering the pseudocylindrical family, the conformal candidates, the inclination sweep, the scale-factor statistics, and Peirce rendering with time ticks and 2×2 tiling. It is exploration code, written so each script reads on its own.

## Open items (decisions belong to Yuya)

- Peirce quincuncial vs Kavrayskiy VII, given the fleet's inclination mix (run the protocol on the operational TLEs).
- Whether the ~12% gain of Lee over Peirce justifies a custom implementation.
- AuthaGraph (deferred): a tetrahedral net, so it tiles the plane like Lee, but nearly equal-area rather than conformal, so CV_area(k) does not apply and apparent speed must be measured by propagation. No published formula; only third-party approximations (Kunimune). Expected to be no better than Lee because an equal-area map cannot be isotropic; unmeasured.
- Further classes, if any: oblique Peirce (orientation of the four branch points), non-conformal compromise projections, Eisenlohr (conformal, no singular point, lowest scale range among such maps; expected to behave like August).
- Central meridian default (presentation choice only; metrics are insensitive over ≥ 24 h).
- GUI tiling design.
- Horizontal scrolling for the Kavrayskiy VII viewer: an east–west repeating view (pattern `repeat-x`, tracks continuing into the adjacent copy) is implemented in its rendering path but switched off, because following a track across copies reads as a leap. If it returns, the candidates are a wrap that keeps one copy visible and re-centers when the user drags past half a map width, or a continuous repeat with a stronger visual boundary between copies.

## Working conventions for the implementing agent

- The math above is the single source of truth; code must read independently of this document.
- Ask before guessing on any unspecified behavior.
- Prior implementation effort is not a reason to keep a design.
- Do not start the next step until Yuya confirms.

## Glossary

- **Ground track** — the curve traced on the Earth's surface by the sub-satellite point over time.
- **Sub-satellite point** — the point on the surface directly below the satellite (geodetic nadir).
- **Apparent speed** — speed of the projected sub-satellite point in map coordinates, s_k above.
- **Projection Jacobian (J)** — the 2×2 matrix of partial derivatives of map coordinates with respect to surface coordinates; maps ground velocity to map velocity.
- **Conformal projection** — one whose Jacobian is a rotation times a scalar at every point; local angles are preserved and scale is direction-independent.
- **Scale factor (k)** — the scalar part of a conformal Jacobian; how much the map magnifies the surface at a point. CV_area(k) is its coefficient of variation weighted by surface area.
- **Pseudocylindrical projection** — parallels are straight horizontal lines, meridians are curves; x = g(φ)·λ, y = f(φ).
- **Kavrayskiy VII** — pseudocylindrical compromise projection, x = (3/2)·λ·√(1/3 − (φ/π)²), y = φ.
- **Lee conformal tetrahedral** — conformal projection of the sphere onto the net of a regular tetrahedron; branch points at the four vertices; tiles the plane with triangles.
- **Peirce quincuncial** — conformal projection of the sphere onto a square; one pole at the center, the other at the four corners; four singular points on the equator at the edge midpoints; tiles the plane.
- **August epicycloidal** — conformal world projection with no singular point; boundary is an epicycloid; scale grows monotonically toward the rim.
- **Lagrange projection** — conformal projection of the world into a circle; poles are singular.
- **Branch point / ramification** — a singular point where the map wraps the sphere's full angle onto a fraction of it (ramification 2: 360° → 180°); the angle defects sum to 4π over the sphere (Gauss–Bonnet).
- **Singular point** — a point where a conformal projection's scale factor is zero or infinite (conformality fails).
- **Cut** — a curve on the sphere along which the map is discontinuous; tracks crossing it are split.
- **Tessellation / tiling** — repeating the map image across the plane without gaps.
- **Wallpaper group / orbifold** — a wallpaper group is a discrete symmetry group of the plane with two independent translations; its orbifold is the plane folded by the group. A world map tiles the plane seamlessly exactly when that orbifold is a sphere with cone points.
- **Cone point (order e)** — a point where the sphere's full angle appears as 360°/e on the map; k ~ r^(1/e − 1) nearby. Order 2 is a branch point of ramification 2.
- **Unit cell** — term borrowed from crystallography; here, the smallest block of tiles (2×2 for Peirce) that fills the plane by translation alone. Each tile holds the whole sphere once; the cell is larger than a tile only because adjacent tiles differ in orientation.
- **Inclination (i)** — angle between the orbital plane and the equator; i > 90° is retrograde. i_eff = min(i, 180° − i) is the maximum latitude reached.
- **RAAN** — right ascension of the ascending node; sets where the orbit plane crosses the equator.
- **Argument of latitude (u)** — angle along the orbit from the ascending node; linear in time for a circular orbit.
- **Mean motion (n)** — orbital revolutions per day.
- **Circular orbit relations** — sin φ = sin i · sin u; dλ/dt = ω·cos i / cos²φ − Ω_E.
- **Ratio / CV** — the two uniformity metrics defined above.

## Abbreviations

- **AOI** — area of interest
- **CV** — coefficient of variation (std / mean)
- **ECEF** — Earth-centered, Earth-fixed coordinate frame
- **ECI** — Earth-centered inertial coordinate frame
- **GMST** — Greenwich mean sidereal time
- **GUI** — graphical user interface
- **LEO** — low Earth orbit
- **PROJ** — the open-source cartographic projection library (used via `pyproj`)
- **RAAN** — right ascension of the ascending node
- **SGP4** — simplified general perturbations model used to propagate TLEs
- **SSO** — sun-synchronous orbit (≈ 97–98° inclination for ~500–800 km altitude)
- **TEME** — true equator, mean equinox frame (SGP4 output frame)
- **TLE** — two-line element set
- **WGS84** — World Geodetic System 1984 reference ellipsoid
- **Ω_E** — Earth's sidereal rotation rate
- **ω** — orbital angular rate
