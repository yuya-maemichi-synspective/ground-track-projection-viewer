# Map projections for satellite ground tracks: apparent-speed uniformity as a scale-factor problem

Technical note, 2026-10-14.

## Abstract

A ground track drawn on a world map moves at a speed that depends on the projection. We ask which projection makes that apparent speed most uniform across the orbits of a fleet, while keeping each track visually continuous. We show that the question reduces, for conformal projections, to the area-weighted coefficient of variation of the scale factor, CV_area(k), which can be computed without propagating any orbit. Among projections that tile the plane, the four-branch-point conformal family (Peirce quincuncial, Lee tetrahedral) minimizes this quantity; Lee's tetrahedral in edge-up orientation reaches CV ≈ 0.26 for every inclination above 65°, Peirce quincuncial 0.29–0.30, against 0.49 (Kavrayskiy VII) and 0.78 (Mercator) for sun-synchronous orbits. Pseudocylindrical projections cannot be tuned out of this gap, and conformal projections without singular points (August, Lagrange) are worse than those with four.

## 1. Research question

Given a set of low-Earth orbits with mixed inclinations, which world-map projection

1. keeps every ground track continuous (a single cut family, as few crossings as possible), and
2. minimizes the fluctuation of apparent speed along the tracks,

and is there a projection-intrinsic quantity that predicts (2) without simulating orbits?

Equal-area and overall shape fidelity are not objectives.

## 2. Setup

### 2.1 Apparent speed and its metric

Let P be the projection and v the sub-satellite point's ground velocity. The apparent map velocity is J·v with J the Jacobian of P. For a track sampled at uniform Δt with projected points p_k, define s_k = |p_{k+1} − p_k| / Δt. The fluctuation metric is CV = std(s)/mean(s); the worst case is ratio = max(s)/min(s). Pairs straddling a cut are excluded. A track covering the sphere evenly (any inclination high enough to spread passes over all longitudes within the window) makes CV a property of the projection and the inclination alone.

### 2.2 Orbits

Circular orbits at 500 km (560 km for the SSO case), inclinations 5°–97.4°, six RAAN values each, propagated with SGP4 for 24 h at 10 s steps, sub-satellite points on WGS84. Over 24 h the metric's spread across RAAN is ≤ 0.012 for axis-symmetric projections, so a single number per inclination is meaningful. Over 3 h it is not: Peirce's CV varied from 0.15 to 0.34 with the central meridian, driven by which passes happened to approach a singular point.

### 2.3 Candidates

- Cylindrical / pseudocylindrical: Mercator (benchmark), Kavrayskiy VII, and one-parameter families around it (mixtures with a speed-equalizing x-scale; cos^p meridian spacing), with and without a y-reparameterization y = asin(sin φ / sin i_ref) that makes a reference orbit's north–south motion linear in time.
- Conformal with singular points: Peirce quincuncial (square, diamond, horizontal arrangements), Adams world-in-a-square I and II, Adams world in a hexagon and the pole-centered regular n-gon family it belongs to, Lee conformal tetrahedral (two orientations).
- Conformal without singular points: August epicycloidal, Lagrange (poles singular).

## 3. Theory

### 3.1 Why pseudocylindrical projections cannot be tuned

For x = g(φ)·λ, y = f(φ): dx/dt = g(φ)·λ̇ + g′(φ)·φ̇·λ. The second term scales with absolute longitude, so apparent speed depends on where on the map the track is, independent of any orbit-matched choice of g. Only g′ ≡ 0 (cylindrical) removes it, and then the first term grows as 1/cos²φ along a near-polar track. The y-reparameterization fixes the north–south component exactly but leaves the dominant east–west component untouched. Exact uniformity for even one reference orbit is unattainable in this family.

### 3.2 Why conformality is the right lever

For a conformal P, J = k(φ,λ)·R with R a rotation, so |J·v| = k·|v|. Along a circular orbit |v| is constant; the apparent speed is the scale factor sampled along the track. A track covering the sphere evenly therefore has

CV(apparent speed) ≈ CV_area(k) = std_area(k) / mean_area(k),

the area-weighted coefficient of variation of the scale factor. This is a property of the projection alone.

### 3.3 Where the scale variation must go

log k is harmonic away from singularities and cannot be constant on the sphere; by Gauss–Bonnet the map must absorb a total angle defect of 4π at singular points. Mercator places 2π at each pole (k unbounded there). A branch point of ramification 2 absorbs π; four of them absorb everything, and the map can be flat elsewhere. More, smaller singularities (polyhedral conformal nets: cube, octahedron, icosahedron) flatten k further but multiply cuts. Doubly periodic (plane-tiling) conformal maps of the sphere are branched double covers of a torus and have exactly four branch points, so Peirce and Lee are the extreme of the tiling family.

## 4. Results

All numbers in this section are from synthetic circular orbits; §5 applies the same measures to an operational fleet.

### 4.1 Scale-factor statistics (propagation-free)

Numerical Jacobian on a 0.5° grid; Lee and Peirce also by closed form (agreement within 0.003).

| projection | CV_area(k) | k / k_p5 at p5 / p50 / p95 |
|---|---|---|
| Lee conformal tetrahedral | 0.29 | 1.00 / 1.10 / 2.35 |
| Peirce quincuncial | 0.32 | 1.00 / 1.17 / 1.92 |
| August epicycloidal | 0.49 | 1.07 / 2.12 / 5.50 |
| Lagrange | 0.57 | 0.53 / 0.89 / 4.02 |
| Adams world-in-a-square II | 0.61 | 0.53 / 0.92 / 4.01 |
| Adams world-in-a-square I | 0.66 | 0.53 / 0.83 / 3.83 |
| Mercator, latitudes below 85° | 1.31 | 1.00 / 1.41 / 12.75 |

### 4.2 Pole-centered conformal polygons

Mapping the sphere conformally onto a regular n-gon with a pole at the center places n branch points of ramification 2 at the edge midpoints (on the equator) and sends the other pole to the n corners with total angle n·(180° − 360°/n). The corner is regular only for n = 4; for n = 3 it is a branch point, for n ≥ 5 it has angle excess and the scale factor vanishes there (k → 0). Closed-form scale factor k ∝ |1 − ζⁿ|^(−1/2) / (1 + cos θ), with ζ the stereographic coordinate from the central pole:

| n | 3 | 4 (Peirce) | 5 | 6 (Adams hexagon) | 8 |
|---|---|---|---|---|---|
| CV_area(k) | 0.36 | **0.33** | 0.42 | 0.51 | 0.63 |
| k_p95 / k_p5 | 3.8 | 1.9 | 6.4 | 22 | 268 |

Peirce is the minimum of this family. A regular hexagon tiles the plane, but Adams's hexagonal map does not tile as a map: its edges are not mirror images of one meridian and the 720° corner cannot be matched across copies; periodic tiling requires exactly four branch points (§3.3).

### 4.3 Apparent-speed CV by inclination (24 h, mean over six RAAN values)

| i [°] | Lee edge-up | Lee vertex-up | Peirce | August | Lagrange | Kavrayskiy VII | Mercator |
|---|---|---|---|---|---|---|---|
| 5 | 0.07 | 0.14 | 0.40 | 0.46 | 0.22 | 0.00 | 0.00 |
| 15 | 0.10 | 0.24 | 0.29 | 0.46 | 0.22 | 0.01 | 0.01 |
| 30 | 0.24 | 0.29 | 0.26 | 0.45 | 0.22 | 0.05 | 0.05 |
| 45 | 0.32 | 0.24 | 0.27 | 0.45 | 0.23 | 0.11 | 0.12 |
| 55 | 0.29 | 0.23 | 0.28 | 0.45 | 0.26 | 0.16 | 0.20 |
| 65 | 0.26 | 0.21 | 0.29 | 0.45 | 0.31 | 0.22 | 0.31 |
| 75 | 0.26 | 0.23 | 0.30 | 0.47 | 0.41 | 0.34 | 0.49 |
| 82.6 (SSO 97.4) | 0.26 | 0.29 | 0.30 | 0.50 | 0.57 | 0.49 | 0.78 |
| 87 | 0.26 | 0.37 | 0.29 | 0.52 | 0.76 | 0.22 | 1.22 |
| 90 | 0.26 | 0.39 | 0.29 | 0.55 | 1.33 | 0.16 | 4.16 |

The high-inclination rows reproduce CV_area(k) for every conformal candidate (Lee 0.26 vs 0.29, Peirce 0.30 vs 0.32, August 0.50 vs 0.49), confirming §3.2. Low-inclination rows deviate because those tracks sample only a latitude band, so orientation of the singularities relative to the band matters.


### 4.4 Pseudocylindrical tuning

Over a 3-orbit test set (97.4°, 51.6°, 30°), the best member of either parametric family lowered mean CV from 0.234 (Kavrayskiy VII) to 0.225; the speed-equalizing x-scale alone reached 0.414 for SSO at the cost of 0.336 for 51.6°. The landscape is flat and the SSO row cannot be fixed, as §3.1 predicts.

### 4.5 Which maps tile the plane

A world map repeats seamlessly in the plane exactly when the sphere is the orbifold of a wallpaper group acting on the plane. Without reflections there are four such groups, and each fixes the cone points the map must carry (a cone point of order e shows the sphere's full angle as 360°/e, with k ~ r^(1/e − 1)):

| group | cone points | lattice | realizations | CV_area(k) |
|---|---|---|---|---|
| p2 (2222) | 2, 2, 2, 2 | any | Peirce (square), Lee tetrahedral (hexagonal), Guyou | 0.33 / 0.29 |
| p3 (333) | 3, 3, 3 | hexagonal | Dixon-function triangle map | 0.49 |
| p4 (442) | 4, 4, 2 | square | — | 0.63 |
| p6 (632) | 6, 3, 2 | hexagonal | — | 0.70 |

The four-branch-point family is therefore not only the best tiling family but the only one worth considering; its hexagonal-lattice member is Lee's tetrahedral map. Cylindrical projections tile in one axis (x = λ); pseudocylindrical ones tile in none, since adjacent copies touch only at the equator.


### 4.6 Cuts and tiling

A Peirce track crosses the square's edges about 2.5 times per orbit; a single-meridian cut once. Peirce tiles the plane with 180°-rotated copies of the square, Lee with triangles; in a tiled, scrollable view no splitting is needed and tracks are continuous everywhere. Non-tiling candidates keep a hard boundary.

## 5. Case study: an operational fleet

### 5.1 Projections compared

Eleven low-Earth-orbit satellites from one operator (orbital elements of 2026-10-15; three at 97.4–97.7° inclination, eight at 37.9–50.3°), 24 h each:

| | Peirce | Lee edge-up | Kavrayskiy VII | Mercator | August | Lagrange |
|---|---|---|---|---|---|---|
| mean CV, all 11 | 0.276 | 0.318 | **0.212** | 0.286 | 0.462 | 0.319 |
| mean CV, SSO group (3) | 0.295 | **0.258** | 0.518 | 0.768 | 0.496 | 0.563 |
| mean CV, 38–50° group (8) | 0.269 | 0.340 | **0.097** | 0.105 | 0.449 | 0.228 |
| max CV over fleet | **0.300** | 0.369 | 0.521 | 0.776 | 0.500 | 0.569 |

The two natural criteria disagree: the fleet mean favours Kavrayskiy VII because the majority flies below 50°, where anisotropy is harmless; the worst case favours Peirce, which treats every satellite alike. Lee's edge-up orientation loses here because its vertices sit at ±35.3°, the latitude band these orbits occupy.
### 5.2 Optimizing the four branch points for the fleet

The p2 family is parameterized by the positions of its four branch points; Peirce (four points on one great circle, 90° apart) and Lee (tetrahedron vertices) are two members. For any configuration A₁..A₄ the scale factor has the closed form k ∝ ∏ d(P, Aᵢ)^(−1/2) with d the chordal distance (the stereographic factor cancels), so any objective built from k can be optimized directly. Nelder–Mead over the eight coordinates from several starts, for this fleet (k sampled along 24 h of each track, which equals the track's apparent-speed CV up to cut handling):

| objective | optimum found | CV_area(k) | fleet mean CV | fleet max CV |
|---|---|---|---|---|
| minimize CV_area(k) | tetrahedral (Lee) | 0.286 | 0.359 | 0.439 |
| minimize fleet mean CV | Peirce, points jittered < 3° | 0.323 | 0.273 | 0.328 |
| minimize fleet max CV | Peirce | 0.319 | 0.290 | 0.304 |
| minimize SSO-group CV | near-tetrahedral, tilted | 0.296 | 0.331 | 0.401 |

Peirce and Lee are the two optima of the family under the two natural weightings, and nothing between them does better by more than a few percent. The reason is visible in the fleet's latitude occupancy: 74% of all track time lies below 40° latitude, 25% in the 30–40° band alone. Peirce's k rises toward the equator (band means 1.47 at 0–10° down to 0.77 at the poles) but is nearly flat from 20° to 90°; Lee edge-up peaks exactly in the 30–40° band (1.30), where this fleet spends most of its time.
## 6. Discussion

- The decisive design choice is not the shape of the map but where the unavoidable angle defect is placed. Concentrating it in four points of measure zero (Peirce, Lee) leaves k within a factor of ~2 over 90% of the sphere; spreading it as a smooth gradient (August) or leaving it at the poles (Mercator, Lagrange) costs more everywhere.
- Within the four-point family, spreading the points over the sphere (Lee: tetrahedron vertices) beats placing them on one great circle (Peirce: equator) by ~10% in CV_area(k), and by ~12% on SSO tracks in the edge-up orientation. Lee's branch points are not symmetric about the Earth's axis, so its orientation is a design parameter; vertex-up is wrong for polar orbits.
- Pseudocylindrical maps win decisively below ~70° inclination (Kavrayskiy VII: 0.05 at 30°) because anisotropy is harmless when all tracks have similar headings. SSO is their worst case: a track that never reaches the pole and drifts east–west at high latitude.
- The metric is scale-invariant and insensitive to the central meridian over ≥ 24 h, so it can rank projections for an operational fleet from its TLEs directly, weighting §4.3 by inclination mix, as §5 does.

## 7. Conclusion

For a fleet dominated by sun-synchronous orbits, a conformal projection with four branch points is the right family: Peirce quincuncial (PROJ-native, square, axis-symmetric) or Lee's conformal tetrahedral in edge-up orientation (≈12% lower CV, custom implementation, orientation to decide). CV_area(k) is a sufficient pre-screen for any further conformal candidate. Seamless plane-filling maps are classified by the four reflection-free wallpaper groups whose orbifold is a sphere; the four-branch-point family is the best of them, and direct optimization of the four branch points returns Peirce (fleet-weighted objectives) or Lee (area-weighted objective), so no tiling projection will improve on them by more than a few percent. The remaining routes to lower fluctuation are polyhedral conformal nets with more singularities (losing tiling, adding cuts) and quasi-conformal numerical optimization trading a little anisotropy for a flatter scale field.

## 8. Limitations

- Synthetic circular orbits and a spherical Earth in the scale-factor analysis; SGP4 and WGS84 sub-points in the track metric.
- CV weights every sample equally; a perceptual metric for how an operator reads track motion was not studied.
- Cut counts for Peirce depend on the square's orientation and were measured for one central meridian.
- AuthaGraph, the other well-known plane-tiling tetrahedral map, was not measured: its formula is unpublished and it is nearly equal-area, so the scale-factor statistic does not apply to it.
- Lee's forward map is numerical quadrature of a Schwarz–Christoffel integral; a Dixon-function closed form exists and was not implemented.

## 9. Software

Projections other than Lee's were evaluated through PROJ (≥ 9) via pyproj; Lee's tetrahedral by Gauss–Legendre quadrature of its Schwarz–Christoffel integral in numpy. Orbits were propagated with SGP4 (skyfield) and sub-satellite points taken on WGS84. Scale-factor fields were computed by finite-difference Jacobians on a 0.5° grid; figures use matplotlib with Natural Earth 110m coastlines.
