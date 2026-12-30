# Ground-track projection viewer

Which world-map projection draws satellite ground tracks as continuous curves that move at a uniform apparent speed, for a fleet of low-Earth-orbit satellites. The analysis is in a separate [monograph](https://github.com/yuya-maemichi-synspective/ground-track-projection/blob/HEAD/report.md); this repository holds the viewer application, two frozen single-file viewers and a Python prototype.

**Live viewer:** <https://yuya-maemichi-synspective.github.io/ground-track-projection-viewer/>

**Status.** The application opens on Lee's conformal tetrahedral map in the oblique aspect, which the monograph recommends for the fleet of the case study among the conformal maps with four cone points (monograph §7.2 and §9.3). Peirce quincuncial stays selectable for comparison.

## Where to start

| to | read |
|---|---|
| see the decision and the rules of rendering | this file |
| read the analysis, the measurements and the comparison of the candidates | the [monograph](https://github.com/yuya-maemichi-synspective/ground-track-projection/blob/HEAD/report.md) |
| find a file | `index.md` |
| run or change the application | `app/README.md`, then `app/docs/architecture.md` |

The monograph is kept in its own [repository](https://github.com/yuya-maemichi-synspective/ground-track-projection), with the supplements and programs it cites. The section numbers cited here are those of the edition of 2026-12-29. `app/docs/measurements.md` calls its earlier editions the technical note.

## Running the viewer

The current `main` is served at <https://yuya-maemichi-synspective.github.io/ground-track-projection-viewer/>. To run it locally, the application needs Node.js and npm:

```sh
cd app
npm install
npm run dev
```

It opens with three synthetic orbits. Paste two-line element sets to draw real satellites.

## Goal

Render satellite ground tracks on a world map such that:

1. Each track is visually continuous.
2. The map is conformal, so that the apparent speed of a track at a point does not depend on its heading.
3. The apparent speed of a point moving along the track is as uniform as possible across all plotted orbits.

The first two are requirements and the third is the objective: a map that cuts the tracks or gives up conformality is not chosen for a more uniform speed (monograph §1). Equal area and fidelity of shape in the large are out of scope.

## Decisions

**Oblique Lee (2026-12-27), the map the application opens on.** It meets both requirements: it is conformal, and it tiles the plane, so no track is ever cut. For the twelve satellites of the case study it lowers σ_ls relative to Peirce quincuncial from 0.211 to 0.175 in the mean and from 0.234 to 0.196 at most, over 24 h from each satellite's own epoch (monograph §7.2). With one common start, as in the application, it lowers them from 0.213 to 0.177 and from 0.234 to 0.200 (`app/docs/measurements.md`). The advantage depends on the inclinations of the fleet, here 38–50° and 97–98°: for a single orbit at an effective inclination of about 53–64°, oblique Lee is the less uniform of the two, by up to 8%.

The orientation it opens in, decided on 2026-12-11, has the meridian edge at 35°W, where every cone point is 7.0° or more from land in Natural Earth 110m, drawn vertical with north up. The panel can turn either map about the Earth's axis: its meridian field sets the longitude of the meridian edge on oblique Lee, and of one of the four cone points on Peirce's map (0° unless changed). Its turn field rotates the drawing in the plane, in steps of 30° on oblique Lee and of 45° on Peirce's map, which moves no cone point on the sphere and changes no speed figure.

**Peirce quincuncial (2026-10-16), selectable.** It was the first map chosen, over Kavrayskiy VII, because continuity comes before uniformity: Kavrayskiy VII cannot tile the plane, so every track is cut about once per orbit. It also reaches σ_ls 0.37 on the SSO group, where Peirce keeps all twelve satellites at 0.20–0.23. A Kavrayskiy VII viewer is kept for comparison.

## Rendering rules

Both maps fill the window with a repeating tiling that pans freely in both axes. The metrics and the protocol of evaluation are in the monograph's §2, and the classification of the maps that tile the plane in §3.2.

### Oblique Lee

- With L the edge of the tetrahedron on the map, the images of a point z are ±z + t, where t runs over the translations of a centred rectangular lattice with cell 2√3 L × 2L. The cell holds four copies of the sphere, two of them turned by 180°.
- No line is cut. A track or coastline is unfolded: each point goes to its image nearest to that of the point before it. The unfolded line is drawn under the four transforms and the translations that reach the cell.

### Peirce quincuncial

- A track on Peirce's map crosses the edges of the square 1.8 to 1.9 times per orbit on prograde orbits at 500 km and 2.1 times on a sun-synchronous one (the edges are the four half-meridians through the cone points, south of the equator); a single-meridian cut is crossed 0.9 and 1.1 times per orbit (monograph §3.2). For rendering, a track is split into polylines at the cuts: a segment that crosses one of the four southern half-meridians through the cone points (longitude 0°, 90°, 180°, 270° unless the map is turned, south of the equator) is dropped, and the track ends and restarts there. The test is exact, does not depend on the step, and works on a single segment.
- Peirce quincuncial tiles the plane. With the base square centered at the origin and half-side L (south pole at the corners), a point (x, y) is placed in tile (a, b) as ((−1)^(a+b)·x + 2La, (−1)^(a+b)·y + 2Lb), i.e. odd tiles are rotated by 180°. Coastlines and tracks continue smoothly across the edges, so a scrollable 2-D view shows no cut. The splitting remains: every track and coastline is split at the cuts into pieces of the base square, and each piece is drawn under the four tile transforms. The tiling repeats by pure translation with period 2 tiles in each axis; a 2×2 block of tiles is its unit cell, and a viewer renders that block once and fills the screen with it. Every single tile already contains the whole sphere once; the 2-tile period concerns orientation only. Implementation note: draw the base-square pieces under each of the four tile transforms. Folding an unwrapped polyline by translations alone leaves each tile with only the pieces of one orientation class, because translations are a proper subgroup of the tiling group.

## Application and prototypes

- **`app/`** — the viewer application (Vite, TypeScript, React). It computes only from pasted TLEs and fetches nothing at run time. Its design is in `app/docs/architecture.md`, dated measurements in `app/docs/measurements.md`, deferred work and known limits in `app/docs/backlog.md`.
- **`proto/viewers/peirce.html`, `proto/viewers/kavrayskiy7.html`** — single-file viewers, frozen. `proto/viewers/peirce.html` draws Peirce quincuncial and is the reference the application was checked against; `proto/viewers/kavrayskiy7.html` is the only viewer on Kavrayskiy VII.
- **`proto/`** — a Python prototype (numpy, pyproj/PROJ, skyfield, matplotlib; Natural Earth 110m coastline) covering the pseudocylindrical family, the conformal candidates, the inclination sweep, the scale-factor statistics, the cone-point search and Peirce rendering. It is exploration code, written so each script reads on its own. It predates the metrics of the monograph's §2.1: its scores are the CV and the max/min ratio of apparent speed, on elements of 2026-10-15 for eleven satellites.

## Data sources

- Coastlines: Natural Earth 110m, in the public domain.
- Orbital elements of the prototype's fleet, in `proto/conformal/fleet.json`: CelesTrak, Orbit Mean-Elements Messages of 2026-10-15. The satellites are identified in the file by name and catalog number; `https://celestrak.org/NORAD/elements/gp.php?NAME=STRIX&FORMAT=JSON` returns their current elements.

## License

Everything here is under the GNU Affero General Public License, version 3 or later; the text is in `LICENSE`.

The monograph is not part of this repository; its own repository states its licenses.

The Natural Earth coastlines stay in the public domain, and the libraries bundled into a build of the application keep their own licenses, which the build lists in `licenses.md`.

## Open items

- Another default for the meridian of either map. On Peirce's map the choice is one of presentation: over 24 h and for inclinations of 15° and above, the standard deviation of σ_ls across nodes is at most 0.004 (monograph §2.2). On oblique Lee it also moves the cone points relative to land.
- AuthaGraph (deferred): a tetrahedral net, so it tiles the plane like Lee, but nearly equal-area rather than conformal, so the dispersion of the scale factor does not apply and apparent speed must be measured by propagation. No published formula of the map itself; only third-party approximations (Kunimune; Narukawa 2022, <https://doi.org/10.11212/jjca.60.1_1>, which is neither conformal nor equal-area). Expected to be no better than Lee because an equal-area map cannot be isotropic; unmeasured.
- Further classes, if any: non-conformal compromise projections, Eisenlohr (conformal, no singular point, lowest scale range among such maps; expected to behave like August).
- A cylindrical map as a third, selectable map, for fleets at low and middle inclinations; oblique Lee stays the default, because a cylindrical map with a uniform apparent speed is not conformal and stops short of the poles. The first candidate is x = λ, y′ = √(sec²φ + κ) with κ = 1.62, on which the nine satellites at 38–50° have a mean σ_ls of 0.010; its value on the sun-synchronous group is not measured (monograph §8.3). The application assumes a conformal map with four branch points that repeats in two axes, so its projection type, speed statistics and drawing would change. Pseudocylindrical maps such as Kavrayskiy VII are not candidates: they do not tile, and a cylindrical map with an axis ratio of at most 2 has a lower mean and a lower maximum on the fleet (0.117 and 0.297 against 0.162 and 0.367).

## Glossary

- **Ground track** — the curve traced on the Earth's surface by the sub-satellite point over time.
- **Sub-satellite point** — the point on the surface directly below the satellite (geodetic nadir).
- **Apparent speed** — speed of the projected sub-satellite point in map coordinates; for the step k of a track, s_k = (linear scale of the map along the step, at its midpoint) × (ground arc length of the step) / Δt (monograph §2.1).
- **Projection Jacobian (J)** — the 2×2 matrix of partial derivatives of map coordinates with respect to surface coordinates; maps ground velocity to map velocity.
- **Conformal projection** — one whose Jacobian is a rotation times a scalar at every point; local angles are preserved and scale is direction-independent.
- **Scale factor (k)** — the scalar part of a conformal Jacobian; how much the map magnifies the surface at a point. The main statistic is the standard deviation of ln k weighted by surface area, the dispersion under the area measure of the monograph's §2; the coefficient of variation of k under the same weight is kept as a secondary check.
- **Pseudocylindrical projection** — parallels are straight horizontal lines, meridians are curves; x = g(φ)·λ, y = f(φ).
- **Kavrayskiy VII** — pseudocylindrical compromise projection, x = (3/2)·λ·√(1/3 − (φ/π)²), y = φ.
- **Lee conformal tetrahedral** — conformal projection of the sphere onto the net of a regular tetrahedron; cone points at the four vertices; tiles the plane with triangles.
- **Peirce quincuncial** — conformal projection of the sphere onto a square; one pole at the center, the other at the four corners; four cone points on the equator at the edge midpoints; tiles the plane.
- **August epicycloidal** — conformal world projection with no singular point; boundary is an epicycloid; scale grows monotonically toward the rim.
- **Lagrange projection** — conformal projection of the world into a circle; poles are singular.
- **Branch point / ramification** — a singular point where the map wraps the sphere's full angle onto a fraction of it (ramification 2: 360° → 180°); the angle defects sum to 4π over the sphere (Gauss–Bonnet).
- **Singular point** — a point where a conformal projection's scale factor is zero or infinite (conformality fails).
- **Cut** — a curve on the sphere along which the map is discontinuous; tracks crossing it are split.
- **Tessellation / tiling** — repeating the map image across the plane without gaps.
- **Wallpaper group / orbifold** — a wallpaper group is a discrete symmetry group of the plane with two independent translations; its orbifold is the plane folded by the group. A world map tiles the plane seamlessly exactly when that orbifold is a sphere with cone points.
- **Cone point (order e)** — a point where the sphere's full angle appears as 360°/e on the map; k ~ r^(1/e − 1) nearby. Order 2 is a branch point of ramification 2.
- **Unit cell** — term borrowed from crystallography; here, the smallest region that fills the plane by translation alone: the 2×2 block of tiles for Peirce, a rectangle holding four copies of the sphere for oblique Lee. It holds more than one copy because neighbouring copies differ in orientation.
- **Inclination (i)** — angle between the orbital plane and the equator; i > 90° is retrograde. i_eff = min(i, 180° − i) is the maximum latitude reached.
- **RAAN** — right ascension of the ascending node; sets where the orbit plane crosses the equator.
- **Argument of latitude (u)** — angle along the orbit from the ascending node; linear in time for a circular orbit.
- **Mean motion (n)** — orbital revolutions per day.
- **Circular orbit relations** — sin φ = sin i · sin u; dλ/dt = ω·cos i / cos²φ − Ω_E.
- **Axis ratio** — at a point of a map, the larger principal scale over the smaller, the ratio of the axes of Tissot's indicatrix; 1 everywhere for a conformal map. The maximal angular deformation ω has sin(ω/2) = (ratio − 1)/(ratio + 1).
- **Log-speed dispersion (σ_ls)** — standard deviation of the natural logarithm of apparent speed over uniform time steps; dimensionless, invariant to speed unit and map scale; e^(σ_ls) is the geometric standard deviation. For a conformal map it is, up to the small variation of the ground speed, the Airy–Kavrayskiy criterion centered on its mean and weighted by track occupancy.
- **Excluded CV (CV_ε)** — coefficient of variation of apparent speed over steps farther than ε = 1° from every singular point of the map.

### Terms in the application's code

| term here | in `app/src` |
|---|---|
| sub-satellite point | `subpoint` |
| map | `Projection`, `MAPS` |
| apparent speed s_k, σ_ls, CV_ε | `speedMoments`, `speedStats` (`sigmaLs`, `cvEps`) |
| density of the fleet's time on the sphere | `densityOf` (*Fleet density* in the panel) |
| cone point | `branchPoints` of a `Projection` |
| cut (Peirce) | `crossesCut` |
| a track between two cuts | piece: `Piece`, `splitAtCuts` |
| unfolding (oblique Lee) | `unfold` in `geo/lee.ts` |
| unit cell, tile transforms | `cell`, `transforms` of a `Projection` |

The code adds: chunk, 30 minutes of a track; time mark, a point at an exact multiple of the mark interval; retention, dropping chunks behind the clock; extension, computing ahead of the clock.

## Abbreviations

- **CV** — coefficient of variation (std / mean)
- **PROJ** — the open-source cartographic projection library (used via `pyproj`)
- **RAAN** — right ascension of the ascending node
- **SGP4** — simplified general perturbations model used to propagate TLEs
- **SSO** — sun-synchronous orbit (≈ 97–98° inclination for ~500–800 km altitude)
- **TLE** — two-line element set
- **Ω_E** — Earth's sidereal rotation rate
- **ω** — orbital angular rate
