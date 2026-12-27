# Uniform apparent speed of satellite ground tracks: the dispersion of the log scale factor of a conformal world map

Technical note, 2026-12-11.

## Abstract

A satellite's ground track, drawn on a world map, moves at an apparent speed that depends on the projection. This monograph asks which conformal projection keeps every track continuous and makes that speed most uniform across a fleet of low-Earth orbits with mixed inclinations. On a conformal map the fluctuation of apparent speed is one functional, the standard deviation of the log scale factor under a probability measure on the sphere: the area for the map alone, the occupancy measure for an orbit, a track for a propagated fleet. The conformal maps that tile the plane have one of four signatures of cone points, and the squared functional is a quadratic form in the weights of the cone points with a kernel in their positions. Under the area measure the kernel is a dilogarithm, and the regular tetrahedron, Lee's map, is proved to be the minimizer over all four signatures. For one orbit the answer depends on the inclination: below an effective inclination of about 51° no configuration of four cone points attains Mercator's value, which is the infimum, and from there on an optimal configuration exists, identified by computer-assisted proofs in two ranges of inclination. No single map is therefore best for every orbit. For a case-study fleet of twelve satellites the map recommended among the conformal maps with four cone points is Lee's map in an oblique aspect, which lowers the mean dispersion by 17% and the maximum by 16% relative to Peirce's quincuncial map; a nearby configuration is proved to be a strict local minimum of the fleet mean, and global optimality is open. Cylindrical maps with an optimized ordinate, which give up conformality, scroll in one axis and stop short of the poles, reach lower values.

## 1. The question

Given a set of low-Earth orbits with mixed inclinations, which world-map projection

1. keeps every ground track continuous (a single cut family, as few crossings as possible),
2. is conformal, so that the apparent speed of a track at a point is independent of its heading, and
3. minimizes the fluctuation of apparent speed along the tracks,

and is there a projection-intrinsic quantity that predicts (3) without simulating orbits?

The first two are requirements and the third is the objective: a map that cuts the tracks or gives up conformality is not chosen for a lower fluctuation. With conformality the scale $k$ is the same in every direction at a point, and one scalar field decides (3) for every orbit (§2.3). Equal area and fidelity of shape in the large are not objectives: a conformal map preserves shape locally, the shape of a large region can change much, and no map of the sphere to the plane preserves distances.

Two routes are followed. Conformal maps that tile the plane repeat in two directions and cover the sphere (§2 to §7). Cylindrical maps scroll in one axis and cover a band short of the poles; apart from Mercator's they are not conformal, and they measure how low the dispersion falls when conformality is given up (§8).

### 1.1 The fleet of the case study

The case study of §7 is the running example: twelve low-Earth-orbit satellites from one operator (orbital elements of 2026-12-07 from CelesTrak, as Orbit Mean-Elements Messages, in `numerics/conformal/STRIX_2026-12-07.json`), three at 97.4–97.7° inclination and nine at 37.9–50.3°.

### 1.2 Candidates

- Cylindrical / pseudocylindrical: Mercator (benchmark), with plate carrée and Lambert's cylindrical equal-area map beside it in §8.1; Kavrayskiy VII, and one-parameter families around it (mixtures with a speed-equalizing x-scale; $\cos^p φ$ meridian spacing), with and without a y-reparameterization $y = \arcsin(\sin φ / \sin i_{\mathrm{ref}})$ that makes a reference orbit's north–south motion linear in time; for the fleet of §7, cylindrical maps $x = λ$ with a free $y(φ)$, without and with a cap on the axis ratio of Tissot's indicatrix (§8.3).
- Conformal with singular points, the points at which a map fails to be conformal; among them the cone points of §3.1, around which the full angle of the sphere is drawn as a smaller one: Peirce quincuncial (square, diamond, horizontal arrangements), Adams world-in-a-square I and II, Adams world-in-a-hexagon and the pole-centered regular n-gon family it belongs to, Lee conformal tetrahedral in two orientations: edge-up, with two cone points at latitude 35.26° and two at −35.26° on meridians at right angles, and vertex-up, with one cone point at a pole and three at latitude $\arcsin\frac{1}{3} ≈ 19.47°$ in the other hemisphere.
- Conformal, with a cut along the meridian opposite the central one: August epicycloidal, regular at every point off the cut; Lagrange, with a cone point of angle $π$ at each pole.

## 2. Apparent speed and its measures

### 2.1 Apparent speed and its metrics

Let $P$ be the projection and $v$ the ground velocity of the sub-satellite point. The apparent map velocity is $J·v$ with $J$ the Jacobian of $P$. For a track sampled at uniform $Δt$, the apparent speed over step $j$ is $s_j$ = (linear scale of $P$ along the step, at the step's midpoint $p_j$) × (ground arc length of the step) / $Δt$. Evaluating the scale at the midpoint makes $s_j$ well defined for steps that cross a cut of the map.

**Main metric — log-speed dispersion.** $σ_{\mathrm{ls}} = \operatorname{std}\nolimits_j(\ln s_j)$ over all steps. It is dimensionless and invariant under a change of speed unit or of overall map scale, since either adds a constant to $\ln s$. $e^{σ_{\mathrm{ls}}}$ is the geometric standard deviation of the apparent speed: $σ_{\mathrm{ls}} = 0.23$ means the speed typically sits within a factor 1.26 of its geometric mean. For small dispersion $σ_{\mathrm{ls}}$ approximates the coefficient of variation.

**Secondary metric — excluded CV.** $\mathrm{CV_ε} = \operatorname{std}(s) / \operatorname{mean}(s)$ over the steps whose midpoint lies farther than $ε = 1°$ from every singular point of the projection (cone points; the poles for Mercator, Lagrange and Kavrayskiy VII). The exclusion removes 0.02–0.07% of the steps of a Peirce track.

The plain coefficient of variation is not used along tracks, because the variance of $k$ diverges at a cone point (§2.3).

### 2.2 Orbits

Circular orbits at 500 km, inclinations 0°–97.4°, six values of the right ascension of the ascending node (RAAN) each, propagated with the SGP4 model for 24 h at 10 s steps, sub-satellite points on WGS84. Over 24 h and for inclinations of 15° and above, the standard deviation across RAAN is at most 0.004 in $σ_{\mathrm{ls}}$ and 0.01 in $\mathrm{CV_ε}$ for every projection of §6.3 but Lee vertex-up, and a single number per inclination is meaningful for them. Lee vertex-up spreads up to 0.025 and 0.055. $σ_{\mathrm{ls}}$ of a Peirce track changes by at most 0.001 between steps of 30 s, 10 s, 2 s and 1 s. A 3 h window is too short: over the eight 3 h windows of one day $σ_{\mathrm{ls}}$ of a track on Peirce's map ranges from 0.11 to 0.30, against 0.20 to 0.24 for the day, because the result depends on which passes happen to approach a singular point (`numerics/conformal/checks/window_and_edge_crossing_check.py`).

### 2.3 Conformality and the dispersion functional

For a conformal $P$, $J = k\,R$ with $R$ a rotation and $k$ the scale factor, a positive function on the sphere away from the singular points. The apparent speed is $\lvert J·v \rvert = k\,\lvert v \rvert$, independent of the track's heading, so

$$\ln s = \ln k + \ln \lvert v \rvert.$$

Along a circular orbit the ground speed is nearly constant, and the fluctuation of apparent speed is the fluctuation of $\ln k$ over the places the track visits. This is captured by one functional of a probability measure $μ$ on the unit sphere $S^2$:

$$\mathbb{E}_μ[f] = \int_{S^2} f \, dμ, \qquad σ_μ(k) = \sqrt{\operatorname{Var}\nolimits_μ[\ln k]} = \inf_{c ∈ \mathbb{R}} \lVert \ln k - c \rVert_{L^2(μ)}.$$

The infimum is attained at $c = \mathbb{E}_μ[\ln k]$: $σ_μ(k)$ is the $L^2(μ)$ distance from the log scale field to the constants. Replacing $k$ by $a\,k$ with $a > 0$ shifts $\ln k$ by a constant and leaves $σ_μ$ unchanged, so the overall size of the map does not matter.

Three measures are used.

- **Area.** $dμ_{\mathrm{area}} = dA / (4π)$. $σ_{μ_{\mathrm{area}}}(k)$ is a property of the projection alone, and a centered form of a classical criterion. With $a$ and $b$ the principal scale factors, the Airy–Kavrayskiy criterion is the area mean of $\ln^2 a + \ln^2 b$, up to a factor that varies between authors (Kerkovits 2021, Eq. (27)). For a conformal map $a = b = k$ and $\mathbb{E}[\ln^2 k] = σ_{μ_{\mathrm{area}}}(k)^2 + \mathbb{E}[\ln k]^2$, so $σ_{μ_{\mathrm{area}}}(k)$ is the least value of the root mean square of $\ln k$ over the overall size of the map. The area error of Goldberg and Gott (2007, Eq. 54), the root mean square of $\ln ab$ about its mean, is $2\,σ_{μ_{\mathrm{area}}}(k)$ for a conformal map.
- **Occupancy.** $μ_i$ is the law of the point at latitude $φ$ with $\sin φ = \sin i \, \sin u$ and longitude $λ$, where the argument of latitude $u$ and $λ$ are independent and uniform. It is the long-run distribution of the sub-satellite point of a circular orbit of inclination $i$ whose track does not repeat. For $i ≤ 90°$ the latitude has the density $\frac{\cos φ}{π \sqrt{\sin^2 i - \sin^2 φ}}$ on $\lvert φ \rvert < i$, the formula of coverage analysis (Washburn, Eq. (5)); Graven, Barr and Lo (2021) compute long-run averages of functions of a satellite's position in this way, without propagating the orbit, for elliptical orbits under $J_2$. For $i = 0$ it is carried by the equator and is singular with respect to area.
- **Track.** $μ_{\mathrm{track}} = N^{-1} \sum_{j=1}^{N} δ_{p_j}$, the empirical measure of the $N$ sampled points of one track.

The measured dispersion of §2.1 is the same functional applied to $k\,\lvert v \rvert$ under the track measure:

$$σ_{\mathrm{ls}}^2 = σ_{μ_{\mathrm{track}}}(k)^2 + \operatorname{Var}[\ln \lvert v \rvert] + 2 \operatorname{Cov}[\ln k, \ln \lvert v \rvert].$$

On the tracks of §7 the standard deviation of $\ln \lvert v \rvert$ is 0.003–0.007 and $σ_{\mathrm{ls}}$ differs from $σ_{μ_{\mathrm{track}}}(k)$ by at most 0.005 (§7.2). Over a window long enough for the passes to spread in longitude, $μ_{\mathrm{track}}$ approaches $μ_i$, and for high inclinations the values come close to the area value on the maps without a singular point at a pole (§6.3). The scale-factor field therefore predicts the dispersion without propagating an orbit.

**Integrability.** Near a cone point of order 2 at distance $r$, $k ≈ C\,r^{-1/2}$ and $\ln k = -\tfrac{1}{2} \ln r + O(1)$. The functional needs $\ln k ∈ L^2(μ)$.

- Under the area measure, $\int \ln^2 r \; r \, dr$ converges.
- Under $μ_i$ it converges for every $i$: along a curve through the cone point, $\int \ln^2 \ell \, d\ell$ converges, which covers the equatorial orbit on a map with equatorial cone points; and the density of $μ_i$, which grows as the inverse square root of the distance to the turning parallel, remains integrable against $\ln^2 r$.
- Under an empirical measure the value is finite unless a sample lies exactly on a cone point, where $\ln k$ is infinite. A track has probability zero of such a hit, but a regular quadrature grid can produce one, so sample points are kept off the cone points (§7.2).

**Why not the coefficient of variation.** $k^2$ behaves as $1/r$. Under the area measure $\int r^{-1} \, r \, dr$ converges and $\mathrm{CV_{area}}(k) = \mathrm{std_{area}}(k) / \mathrm{mean_{area}}(k)$ exists; it is reported next to $σ_{μ_{\mathrm{area}}}(k)$ in §6. Along a curve through a cone point $\int \ell^{-1} \, d\ell$ diverges logarithmically, and for a pass at distance $b$ the integral grows as $\ln(1/b)$, so the sample variance of $k$ along a track is dominated by the closest approach in the window. Under a smooth occupancy density the variance of $k$ exists but $k^2$ has a tail $\Pr(k^2 > t) ∝ t^{-2}$, too heavy for a stable estimate from one window. On a synthetic track at 97.4°, which reaches the latitudes of an orbit at 82.6°, the plain CV of a 24 h window on Peirce's map is 0.29 to 0.33 while every step stays farther than 0.3° from the singular points, and rises to 0.53 when the midpoint of one step comes within 0.02° of one, to 0.86 at 0.006° and to 1.42 at 0.002°; over the same windows $σ_{\mathrm{ls}}$ stays between 0.228 and 0.238 and $\mathrm{CV_ε}$ between 0.290 and 0.295 (`numerics/conformal/checks/plain_cv_close_pass_check.py`). $\mathrm{CV_ε}$ restores a finite, stable value by excluding the neighbourhood of the singular points.

**Classical optimal conformal maps.** For a region of the sphere, two criteria for the best conformal map are classical. Chebyshev's minimizes the oscillation of $\ln k$ over the region; for a simply connected region the optimal map has constant scale on the boundary and is unique up to similarity (Milnor 1969, Appendix B, p. 1111; Miyachi, Ohshika and Papadopoulos 2026, Theorem 2.2). Helfenstein (1955) minimizes the mean square deviation of the log scale from a constant, taken over the parameter disk of a simply connected region; for a spherical cap the optimum is the stereographic projection. The functional $σ_μ$ is of the second kind. The setting here differs in three respects: the map covers the whole sphere, which forces cone points (§3.1); the candidates are the maps that tile the plane (§3.2); and the measure is that of an orbit as well as the area.

## 3. Geometry of the scale field

### 3.1 Where the scale variation must go

Let $g$ be the metric of the unit sphere and $\tilde{g} = k^2 g$ the pullback of the Euclidean metric under a conformal projection. Take the Laplace–Beltrami operator with the sign $Δ_g = \operatorname{div} \operatorname{grad}$, which is $\partial_x^2 + \partial_y^2$ in the plane. Gaussian curvature transforms under a conformal change of metric as

$$\tilde{K} = k^{-2}\,(K - Δ_g \ln k).$$

At a regular point $K = 1$ and $\tilde{K} = 0$, so

$$Δ_g \ln k = 1.$$

The pulled-back metric is flat, and the log scale field is not harmonic. The harmonic function is $\ln \lvert P'(z) \rvert = \ln k + \ln ρ$, in a local conformal coordinate $z$ with $g = ρ^2 \lvert dz \rvert^2$, wherever $P$ is holomorphic in $z$ with non-zero derivative.

The integral of $Δ_g f$ over the closed sphere is zero for every smooth $f$, while the right-hand side integrates to $4π$. So $\ln k$ cannot be smooth on the whole sphere, and the singular points must balance the $4π$; this is the Gauss–Bonnet budget. For a map with a cut the count includes the cut: its two sides are drawn apart, and the turning of the boundary of the map carries part of the $4π$. In Lagrange's map each pole is a cone point of angle $π$ and the boundary circle carries the other $2π$. August's map is the polynomial $3w + w^3$ of half of Lagrange's map $w$; its derivative vanishes at the images $\pm i$ of the poles and cancels the singularity of $w$ there, so the poles are regular and the boundary, a two-cusped epicycloid with its cusps at the poles, carries all of the $4π$. At a point where the sphere's full angle appears on the map as an angle $θ$, $\ln k = (θ/2π - 1) \ln r + O(1)$ in the distance $r$, and since $Δ \ln r = 2π\,δ_0$ in the plane the point contributes $(θ - 2π)\,δ$, with $δ$ the unit point mass with respect to the area element $dA$. A cone point of order $e$ has $θ = 2π/e$ and contributes $-2π\,(1 - 1/e)$; seen from the map it is a branch point of ramification $e$, around which the map takes $e$ values. A cone point of order 2 contributes $-π$, and four of them balance the budget:

$$Δ_g \ln k = 1 - π \sum_{j=1}^{4} δ_{A_j}.$$

Mercator has $\ln k = -\ln r + O(1)$ at each pole, a contribution of $-2π$ per pole. This is the case $θ = 0$: a cylindrical end of the map, where $k$ is unbounded, and no cone point of finite angle. A point of angle excess, $θ > 2π$, enters with the opposite sign and has $k = 0$; the corners of the polygons of §6.2 with five or more sides are of this kind.

How the $4π$ is divided is the design freedom: two points of weight $2π$ (Mercator), four of weight $π$ (Peirce, Lee), or more, smaller ones (polyhedral conformal nets: cube, octahedron, icosahedron), which multiply the cuts; their dispersion is not studied here.

**Known theory and a close precedent.** On a closed Riemann surface a flat metric in the conformal class with prescribed positive cone angles exists whenever the angles satisfy the Gauss–Bonnet condition, and it is unique up to scale (Troyanov 1986, p. 90); the positions and the angles of the cone points therefore determine $k$ up to a constant factor. Mercator's two ends, of angle 0, lie outside this theorem; its scale is written down directly. In geometry processing, Soliman, Slepčev and Crane (2018) minimize the area integral of the squared log conformal factor of a triangulated surface, a function that solves a Poisson equation with the curvature and point masses at the cones on its right side (their Eq. 1), as $\ln k$ does here. They optimize over the number, the positions and the angles of the cones under a penalty on the total cone angle, allow a weight on the surface, and leave cone angles of integer order open. Here the orders are fixed by the tiling (§3.2), the surface is the round sphere, where minimizers are found in closed form (§4, §5), and the weight is the occupancy measure of an orbit.

### 3.2 Which maps tile the plane

Here a map tiles the plane when it inverts a quotient: a wallpaper group $Γ$ of orientation-preserving isometries acts on the plane, the quotient of the plane by $Γ$ is the sphere, and the projection identifies the sphere conformally with that quotient. Neighbouring copies of the map are then related by elements of $Γ$, and a track continues across every edge.

The quotient is an orbifold $\mathcal{O}$: the sphere with $n$ cone points of integer orders $e_j ≥ 2$, each locally a disk divided by the rotation group of order $e_j$. In the flat metric the cone angle is $θ_j = 2π/e_j$, so a cone point of order $e$ shows the sphere's full angle as 360°/$e$, with $k \sim r^{1/e - 1}$. The orbifold Euler characteristic is

$$χ_{\mathrm{orb}}(\mathcal{O}) = χ(S^2) - \sum_{j=1}^{n} (1 - 1/e_j) = 2 - \sum_{j=1}^{n} (1 - 1/e_j),$$

and the orbifold Gauss–Bonnet theorem reads $\int_{\mathcal{O}} K \, dA = 2π\,χ_{\mathrm{orb}}(\mathcal{O})$, with $K$ and $dA$ taken away from the cone points. A flat orbifold therefore has $χ_{\mathrm{orb}} = 0$, which is $\sum_j (2π - θ_j) = 4π$, the budget of §3.1. As a condition on the orders it reads

$$\sum_{j=1}^{n} \frac{1}{e_j} = n - 2.$$

Each term is at most $1/2$, so $n ≤ 4$. The left side is positive for $n ≥ 1$, and $n = 0$ gives $χ_{\mathrm{orb}} = 2$, so $n ≥ 3$. For $n = 4$ every order is 2. For $n = 3$ with $a ≤ b ≤ c$, the equation $1/a + 1/b + 1/c = 1$ forces $a ≤ 3$: $a = 3$ gives $(3, 3, 3)$, and $a = 2$ gives $(2, 3, 6)$ or $(2, 4, 4)$. The arithmetic yields the possible signatures; that they are realized by the wallpaper groups p2, p3, p4 and p6 is the classification of Euclidean orbifolds, taken as known here. The translation group p1 is excluded because its quotient is a torus.

| group | cone points | lattice | realizations | $σ_{μ_{\mathrm{area}}}(k)$ | $\mathrm{CV_{area}}(k)$ | minimum of $σ_{μ_{\mathrm{area}}}(k)$ |
|---|---|---|---|---|---|---|
| p2 (2222) | 2, 2, 2, 2 | any | Peirce (square), Lee tetrahedral (hexagonal), Guyou, Adams world-in-a-square I | 0.240 / 0.202 | 0.33 / 0.30 | 0.202 |
| p3 (333) | 3, 3, 3 | hexagonal | Dixon-function triangle map | 0.286 | 0.50 | 0.286 |
| p4 (442) | 4, 4, 2 | square | Adams world-in-a-square II | 0.373 | 0.64 | 0.299 |
| p6 (632) | 6, 3, 2 | hexagonal | Lee's world in a triangle, with another placement | 0.380 | 0.75 | 0.305 |

Three roles are distinct. The signature decides admissibility, the positions of the cone points on the sphere are the design variables, and $σ_μ(k)$ is the objective. $χ_{\mathrm{orb}} = 0$ says nothing about which signature or which placement has the lowest dispersion. The columns $σ_{μ_{\mathrm{area}}}(k)$ and $\mathrm{CV_{area}}(k)$ are computed from the closed-form scale factors for one symmetric placement per signature: Peirce and Lee for p2; three points 120° apart on the equator for p3; the order-4 points at the poles and the order-2 point on the equator for p4; the points of order 6 and 3 at the poles and the order-2 point on the equator for p6. Lee's conformal map of the world in a triangle has the signature 632 with the cone point of order 6 at one pole, that of order 2 at the other and that of order 3 on the meridian opposite the central one, between 45°S and 60°S in the figure of Snyder and Voxland (1989, Figure 84); the values of the table are those of the placement above and not of this map. $σ_{μ_{\mathrm{area}}}(k)$, the primary functional, is from a quadrature of $\ln k$ on an equal-area grid of 2000 by 4000 nodes. $\mathrm{CV_{area}}(k)$ is secondary. At a cone point of order $e$, $k^2 \sim r^{2/e - 2}$ is integrable over area for every finite order, so $\mathrm{CV_{area}}(k)$ exists, but a regular grid converges only as the cell size to the power $2/e$; the moments of $k$ are therefore integrated in polar coordinates adapted to each cone point. Along a track the same moments need not exist (§2.3). The last column is the minimum of $σ_{μ_{\mathrm{area}}}(k)$ over all placements of the signature (§4). It is proved for p2 and p3, where the Lee and the equatorial placements attain it, and numerical for p4 and p6. Under the area measure p2 has the lowest dispersion of the four signatures, which is proved without the numerical values. The signatures were not compared under occupancy measures.

For p2 the torus $T^2$, the plane modulo the translation lattice, is a degree-two orbifold cover of the sphere with signature $(2, 2, 2, 2)$, so $χ(T^2) = 2\,χ_{\mathrm{orb}} = 0$; the underlying branched map satisfies Riemann–Hurwitz as $0 = 2·2 - 4$. Peirce is the square-lattice member of p2 and Lee's tetrahedral map its hexagonal-lattice member.

The classification covers quotients by orientation-preserving wallpaper groups with the sphere as underlying space. It does not cover every picture that repeats: cylindrical projections tile in one axis ($x = λ$), pseudocylindrical ones tile in none, since adjacent copies touch only at the equator, and a map whose outline tiles while its edges do not match as a map, such as Adams's hexagon (§6.2), is outside it. A map that tiles the plane in two directions need not be conformal: Petroff (2020) gives an equal-area map of the sphere onto a square, in a quincuncial arrangement, that tiles seamlessly. Such maps lie outside the requirement of §1 and are not studied here.

McIlroy (2012) calls a conformal projection of the sphere onto regular polygons that tile the plane a wallpaper map, and derives the complete set of them under symmetry requirements: the branch points sit at symmetric positions, and some maps extend to one-parameter families by a conformal automorphism of the sphere. No measure of distortion enters there. Here the signature alone restricts the map, and the positions of the cone points are free.

**Cuts.** A track on Peirce's map crosses the edges of the square 1.8 times per orbit on a prograde orbit at 500 km and 2.1 times on a sun-synchronous (SSO) one; a single-meridian cut is crossed 0.9 and 1.1 times (`numerics/conformal/checks/window_and_edge_crossing_check.py`). Peirce tiles the plane with 180°-rotated copies of the square, Lee with triangles; in a tiled, scrollable view no splitting is needed and tracks are continuous everywhere. Non-tiling candidates keep a hard boundary.

### 3.3 The four-cone-point family: closed form and objectives

The p2 family is parameterized by the positions of its four cone points $A = (A_1, \ldots, A_4)$ on the sphere. Peirce (four points on the equator, 90° apart) and Lee (the vertices of a regular tetrahedron) are two members. In a stereographic coordinate the derivative of the map is $\prod_j (ζ - a_j)^{-1/2}$, and the stereographic factor cancels against the chordal form of $\lvert ζ - a_j \rvert$, which leaves

$$\ln k_A(p) = -\tfrac{1}{4} \sum_{j=1}^{4} \ln(2 - 2\,p·A_j) + C,$$

where $2 - 2\,p·A_j$ is the squared chordal distance from $p$ to $A_j$. The formula is invariant under rotations of the sphere and needs no integral, so $σ_μ(k_A)$ can be minimized directly over the eight coordinates of $A$.

For the regular tetrahedron and for Guyou's four points the product form is in Markley (2020): with $d_j$ the arc distance from $p$ to $A_j$, the ratio of the area magnification to its smallest value on the map is $4 / \sqrt{27 \prod_j (1 - \cos d_j)}$ for the tetrahedron and $1 / \sqrt{\prod_j (1 - \cos d_j)}$ for Guyou's map. These are $k_A^2$ of the formula above, divided by its minimum; the product is largest opposite a vertex of the tetrahedron, where it is $\frac{16}{27}$, and at the pole of the great circle of Guyou's points, where it is 1.

The closed form solves the curvature equation of §3.1. A function $f$ of $t = p·A_j$ alone has $Δ_g f = \frac{d}{dt}\big((1 - t^2)\,f'(t)\big)$, which gives $Δ_g \ln(2 - 2t) = -1$ away from $A_j$. Near $A_j$, $\ln(2 - 2t) ≈ 2 \ln r$, so in the sense of distributions

$$Δ_g \ln(2 - 2\,p·A_j) = -1 + 4π\,δ_{A_j}.$$

Summing the four terms with the factor $-\tfrac{1}{4}$ returns $Δ_g \ln k_A = 1 - π \sum_j δ_{A_j}$. Equivalently $\ln k_A = -π \sum_j G(\cdot, A_j) + C$, where $G(p, q) = \frac{1}{4π} \ln(2 - 2\,p·q)$ is a Green's function of the sphere, $Δ_g G(\cdot, q) = δ_q - 1/(4π)$. Two solutions with the same cone points differ by a function harmonic on the whole sphere, hence by a constant. The four points therefore determine $k_A$ up to the overall scale, which $σ_μ$ ignores (§2.3).

For a fleet of $n$ satellites with measures $μ_1, \ldots, μ_n$ (occupancy or track), two objectives are used:

$$F_{\mathrm{mean}}(A) = \frac{1}{n} \sum_{j=1}^{n} σ_{μ_j}(k_A), \qquad F_{\max}(A) = \max_j \, σ_{μ_j}(k_A).$$

Neither equals the dispersion under the mixture $\bar{μ} = n^{-1} \sum_j μ_j$. The variance under $\bar{μ}$ is the mean of the per-satellite variances plus the variance of the per-satellite means $\mathbb{E}_{μ_j}[\ln k_A]$, so $σ_{\bar{μ}}$ also penalizes satellites that move at different typical speeds on the map. $F_{\mathrm{mean}}$ and $F_{\max}$ score each satellite's own uniformity.

**Worked case.** On the equator the product of the chordal distances to Peirce's four cone points is $2\,\lvert \sin 2λ \rvert$, so $\ln k = -\tfrac{1}{2} \ln \lvert 2 \sin 2λ \rvert + C$ and

$$σ_{μ_0}(k_{\mathrm{Peirce}}) = \frac{π}{4\sqrt{3}} ≈ 0.453,$$

the largest value in Peirce's row of §6.3.

## 4. The area measure

For cone points $A_1, \ldots, A_n$ of orders $e_j$ put $α_j = 1 - 1/e_j$, so that $\sum_j α_j = 2$ (§3.2). By superposition of the Poisson equation of §3.1, $\ln k_A = -\sum_j \frac{α_j}{2} \ln(2 - 2\,p·A_j) + C$, which for p2 is the closed form of §3.3. Under the area measure the dispersion is a sum over pairs of cone points:

$$σ_{μ_{\mathrm{area}}}(k_A)^2 = 1 - \frac{π^2}{6} + \frac{π^2}{24} \sum_j α_j^2 + \frac{1}{2} \sum_{j<l} α_j α_l\,\mathrm{Li_2}\!\left(\frac{1 + A_j·A_l}{2}\right),$$

with $\mathrm{Li_2}(x) = \sum_{n ≥ 1} x^n / n^2$ the dilogarithm. The companion note `area-covariance-kernel.md` (the supplements are in the directories of `notes/`, in the order given by `index.md`) derives the formula from the covariance of the Green's function of §3.3 and checks it numerically. Only the pair sum depends on the positions.

The kernel is known. The covariance of $\ln(2 - 2\,p·a)$ and $\ln(2 - 2\,p·b)$ under the area measure, $\mathrm{Li_2}\big(\frac{1 + a·b}{2}\big) + 1 - \frac{π^2}{6} = \sum_{n ≥ 1} \frac{2n + 1}{n^2 (n + 1)^2}\,P_n(a·b)$ with $P_n$ the Legendre polynomials, is the reproducing kernel of the thin-plate spline of order 2 on the sphere (Beatson and zu Castell 2018, Eq. (3.11) and Section 6.2). Wahba (1984) reports a closed form in dilogarithms found by Wendelberger.

**Equal weights.** In p2 and p3 all $α_j$ are equal, and the minimizer follows from Jensen's inequality. Since $\sum_{j<l} A_j·A_l = \frac{1}{2}\big(\lvert \sum_j A_j \rvert^2 - n\big) ≥ -\frac{n}{2}$, the pair products have mean at least $-\frac{1}{n - 1}$. The function $t \mapsto \mathrm{Li_2}\big(\frac{1 + t}{2}\big)$ is increasing and strictly convex on $[-1, 1]$, because the power series of $\mathrm{Li_2}$ has positive coefficients. The pair sum is therefore smallest exactly when every pair product equals $-\frac{1}{n - 1}$.

This is a known result with a known proof. As a function of the squared chordal distance $2 - 2t$, $\mathrm{Li_2}\big(\frac{1 + t}{2}\big) = \sum_{n ≥ 1} \big(\frac{1 + t}{2}\big)^n / n^2$ is completely monotonic on $(0, 4]$, and Theorem 1.2 of Cohn and Kumar (2007) gives the regular simplex as a minimizer of every such potential, for up to $d + 1$ points on the unit sphere of $\mathbb{R}^d$, and as the only one when the potential is strictly completely monotonic, as this one is. The argument above is the one they give after that theorem for decreasing convex potentials.

- p2, $n = 4$: the regular tetrahedra, in any orientation, are the minimizers and the only ones, with $σ_{μ_{\mathrm{area}}} = \sqrt{1 - \frac{π^2}{8} + \frac{3}{4}\,\mathrm{Li_2}(\tfrac{1}{3})} ≈ 0.2024$. Peirce has $\sqrt{1 - \frac{π^2}{12} - \frac{\ln^2 2}{4}} ≈ 0.2396$.
- p3, $n = 3$: the equilateral triangles on a great circle are the minimizers, with $σ_{μ_{\mathrm{area}}} = \sqrt{1 - \frac{π^2}{9} + \frac{2}{3}\,\mathrm{Li_2}(\tfrac{1}{4})} ≈ 0.2860$.

**Across signatures.** Let $Q = \sum_j α_j^2$. Because $\sum_{j<l} α_j α_l\,A_j·A_l = \frac{1}{2}\big(\lvert \sum_j α_j A_j \rvert^2 - Q\big) ≥ -\frac{Q}{2}$, $\sum_{j<l} α_j α_l = \frac{4 - Q}{2}$ and $\mathrm{Li_2}(x) ≥ x$ on $[0, 1]$,

$$\frac{1}{2} \sum_{j<l} α_j α_l\,\mathrm{Li_2}\!\left(\frac{1 + A_j·A_l}{2}\right) ≥ \frac{1}{4} \sum_{j<l} α_j α_l\,(1 + A_j·A_l) ≥ \frac{1}{2} - \frac{Q}{4},$$

and therefore

$$σ_{μ_{\mathrm{area}}}(k_A)^2 ≥ \frac{3}{2} - \frac{π^2}{6} + \left(\frac{π^2}{24} - \frac{1}{4}\right) Q.$$

| signature | weights α | Q | lower bound on $σ_{μ_{\mathrm{area}}}(k)$ | minimum of $σ_{μ_{\mathrm{area}}}(k)$ |
|---|---|---|---|---|
| p2 (2222) | 1/2, 1/2, 1/2, 1/2 | 1 | not needed | 0.2024 (proved) |
| p3 (333) | 2/3, 2/3, 2/3 | 4/3 | 0.2647 | 0.2860 (proved) |
| p4 (442) | 3/4, 3/4, 1/2 | 11/8 | 0.2771 | 0.2991 (numerical) |
| p6 (632) | 5/6, 2/3, 1/2 | 25/18 | 0.2811 | 0.3047 (numerical) |

Every configuration of p3, p4 or p6 has a dispersion above the p2 minimum. The comparison can be made without evaluating the dilogarithm: $\mathrm{Li_2}(\tfrac{1}{3}) ≤ \tfrac{1}{3} + \tfrac{1}{4} \sum_{m ≥ 2} 3^{-m} = \tfrac{3}{8}$ puts the squared p2 minimum below $\tfrac{41}{32} - \tfrac{π^2}{8}$, and this is smaller than the p3 bound $\tfrac{7}{6} - \tfrac{π^2}{9}$ exactly when $π^2 > 8.25$; the bounds of p4 and p6 in the table are larger than that of p3. The regular tetrahedron is therefore the minimizer of $σ_{μ_{\mathrm{area}}}$ over all configurations of all four signatures. Jensen's inequality with the pair weights $α_j α_l$ sharpens the bound to $1 - \frac{π^2}{6} + \frac{π^2}{24} Q + \frac{4 - Q}{4}\,\mathrm{Li_2}\big(\frac{2 - Q}{4 - Q}\big)$, which is the minimum itself for p2 and p3 and gives 0.2953 for p4 and 0.2984 for p6. Both exceed the p3 minimum, by a comparison checked in exact rational arithmetic (`area-covariance-kernel.md` §9), so the minima are ordered p2 < p3 < p4, p6; the order of p4 and p6 rests on their numerical minima.

**Unequal weights.** For p4 and p6 the pair sum depends on the three points through their Gram matrix $B_{jl} = A_j·A_l$, which ranges over the positive semidefinite matrices with unit diagonal, a convex compact set. The pair sum is strictly convex in the three off-diagonal entries, so the optimal Gram matrix is unique, and the optimal placement is unique up to rotation and reflection. Three properties of it are proved:

- It is singular. At a positive definite $B$ all three off-diagonal entries can be lowered, and the pair sum falls with them. The three points therefore lie on one great circle.
- The points are distinct. A coincident pair alone contributes $α_j α_l\,π^2/6$ to $\sum_{j<l} α_j α_l\,\mathrm{Li_2}$, at least 0.617 for p4 and 0.548 for p6, more than the whole sum at the configurations below (0.338 and 0.333).
- For p4 the order-2 point is equidistant from the two order-4 points, because exchanging those two leaves the problem unchanged and the optimum is unique.

The minima themselves are numerical. Minimization from 60 random starts, all reaching the same value, gives 0.2991 for p4, with the order-4 points 136.4° apart and each 111.8° from the order-2 point, and 0.3047 for p6, with separations of 136.5° between the points of order 6 and 3, 120.6° between those of order 6 and 2, and 102.9° between those of order 3 and 2. An independent solution of the convex problem in the Gram entries agrees, and the optimality conditions of the convex problem hold at these configurations to a residual of 1e-8. Those conditions were not solved exactly, so the two values are not proved minima.

In summary, under the area measure the regular tetrahedron is the minimizer over all four signatures: within p2 by the known theorem, against the other three signatures by the bound of this section. The p3 minimum, known as well, lies below every p4 and p6 configuration, and the p4 and p6 minima are numerical. The arguments rest on the rotation invariance of the area measure. Occupancy measures are invariant only under rotation about the Earth's axis; §5 gives their kernel, and the fleet optimum of §7.2 is a strict local minimum, computer-assisted; whether it is the global optimum is open.

## 5. The occupancy measure of one orbit

### 5.1 The kernel and its closed forms

The occupancy measure $μ_i$ depends on the inclination through the effective inclination $ι = \min(i, 180° - i)$ alone, since an orbit and its retrograde counterpart visit the same latitudes with the same density. Write $s = \sin ι$.

The dispersion of a configuration is a quadratic form in its cone-point weights under any measure: $σ_μ(k_A)^2 = \frac{1}{4} \sum_{j,l} α_j α_l\,K_μ(A_j, A_l)$, where $K_μ(a, b)$ is the covariance under $μ$ of $\ln(2 - 2\,p·a)$ and $\ln(2 - 2\,p·b)$. Under the area measure $K$ depends on $a·b$ alone (§4). An occupancy measure is symmetric about the Earth's axis $z$ only, $dμ = dρ(x)\,\frac{dλ}{2π}$ with $x = p·z$, and a Fourier expansion in longitude reduces its kernel to an integral over $x$. For a cone point $a$ of longitude $λ_a$ and $y_a = a·z$, put

$$C_a(x) = 1 - x y_a + \lvert x - y_a \rvert, \qquad r_a(x) = \frac{\sqrt{(1 - x^2)(1 - y_a^2)}}{C_a(x)}.$$

Then $\ln(2 - 2\,p·a) = \ln C_a - 2 \sum_{n ≥ 1} \frac{r_a^n}{n} \cos\big(n\,(λ - λ_a)\big)$, and

$$K_μ(a, b) = \operatorname{Cov}\nolimits_ρ[\ln C_a, \ln C_b] + 2 \int \operatorname{Re} \mathrm{Li_2}\!\big(r_a r_b\,e^{\mathrm{i}(λ_a - λ_b)}\big)\,dρ(x).$$

The first term is the covariance of the means around each parallel, the second the mean of the covariances around each parallel. For a circular orbit of inclination $i$, $x = \sin i\,\sin u$ with $u$ uniform; $μ_i$ is its occupancy measure, which is the same for $i$ and $180° - i$. In the Mercator ordinate $η = \operatorname{artanh} x$, $r_a = e^{-\lvert η - η_a \rvert}$: two cone points interact through their longitude difference mainly on the parallels between them.

For an equatorial orbit $ρ$ is a point mass at $x = 0$ and the kernel is closed:

$$K_{μ_0}(a, b) = 2 \operatorname{Re} \mathrm{Li_2}\!\big(e^{-\lvert η_a \rvert - \lvert η_b \rvert + \mathrm{i}(λ_a - λ_b)}\big).$$

For Peirce it returns $σ^2 = π^2/48$, the worked case of §3.3.

Cone points at the poles give closed forms at every inclination. With $ι = \min(i, 180° - i)$ and $q = \tan(ι/2)$, $K_{μ_i}(z, z) = 2\,\mathrm{Li_2}(q^2)$ and $K_{μ_i}(z, -z) = 2\,\mathrm{Li_2}(-q^2)$. Mercator, whose poles are cylindrical ends of weight $α = 1$ (§3.1), is the quadratic form of these two points, and the duplication identity of the dilogarithm gives

$$σ_{μ_i}(k_{\mathrm{Mercator}}) = \sqrt{\tfrac{1}{2}\,\mathrm{Li_2}\big(\tan^4\tfrac{ι}{2}\big)},$$

which is $ι^2 / (4\sqrt{2})$ to leading order near the equator and $π / (2\sqrt{3})$ on a polar orbit. Each self-term is of second order in $ι$ and the negative pair term cancels that order: diagonal entries alone do not rank configurations.

Two things separate this from the area theory. The diagonal $K_μ(a, a)$, equal to 1 everywhere under the area measure, depends on the latitude of the cone point: under $μ_{82.6°}$, the measure of a sun-synchronous orbit at 97.4°, it rises from 0.72 on the equator to 2.04 at the pole, and under $μ_{45°}$ it falls from 1.17 at 30–45° to 0.36 at the pole. And the pair term depends on two latitudes and a longitude difference, so the Jensen argument of §4 has no counterpart. The reduction, the equatorial formula and the polar formulas are proved (`occupancy-covariance-kernel.md` §3, §4, §6, §8); for other points and inclinations the kernel is a one-dimensional quadrature.

### 5.2 Peirce's square

The second variation of the variance at Peirce's square is known in closed form (`configuration-theory.md` §3, §4, §6). The eigenvalue that decides stability belongs to the direction that moves the four points alternately north and south, and is $\frac{1}{4} Λ(ι)$ with

$$Λ(ι) = -2 + \frac{2 \ln(16 \sin ι) - 4\,\mathbb{E} \ln(1 + \lvert x \rvert)}{π \sin ι} + \frac{2 \sin ι}{π}.$$

$Λ$ has exactly two zeros, at effective inclinations (the inclination or its supplement, whichever is smaller) 5.34° and 43.98°: modulo rotation in longitude the square is a strict local minimum between them and a saddle outside. For the mean over a fleet the same holds with $Λ_{\mathrm{fleet}} = \frac{1}{2n} \sum_j Λ(ι_j)/σ_j$, where $σ_j$ is the dispersion of orbit $j$ at the square.

### 5.3 What the supplements establish

Each row is a statement for one orbit of effective inclination $ι$; the derivations, the status of each step and the validation are in the sections named. A p2 configuration is a set of four distinct cone points of weight ½, a member of the family of §3.3. Cone points that coincide are a collision; Mercator is the limit with two cone points at each pole (§5.1).

| subject | result | status | supplement |
|---|---|---|---|
| the diagonal $K_μ(a, a)$ by latitude | it decreases beyond the turning latitude, the highest latitude the track reaches; between the equator and the turning latitude it has no stationary point for $ι ≤ 21.79°$ and exactly one, a maximum, above; its minimum is at the poles below 62.61° and on the equator above | proved | `kernel-diagonal.md` §3, §7, §8 |
| the pair term in the longitude difference $λ_{ab}$ | strictly decreasing on $(0, π)$ and strictly convex in $\cos λ_{ab}$; on one parallel the regular triangle and the square are the optimal longitudes under every axisymmetric measure, so Peirce is optimal among p2 configurations with all cone points on the equator, at every inclination and for every fleet | proved | `occupancy-covariance-kernel.md` §9, `configuration-theory.md` §2 |
| the two ends of the interval of the square | at 43.98° a supercritical pitchfork: just above, configurations with the points alternately at latitudes $\pm 7.67°\,\sqrt{(ι - 43.98°)/1°}$ are strict local minima with a smaller variance; at 5.34° the bifurcation is subcritical | computer-assisted, local | `configuration-theory.md` §5, §6 |
| the two-ring family: two rings of two opposite points at latitudes ±φ on meridians at right angles, from Peirce at φ = 0 to Mercator as the rings reach the poles | the variance in closed form; the stationary points counted at every inclination: none below 5.34°, one maximum up to 43.98°, a minimum and a maximum above; the minimum is a strict local minimum among all p2 configurations; the infimum of the family is attained exactly from one inclination between 54.58° and 56.10°, and is the Mercator limit below it | by hand up to 19.47°, computer-assisted beyond | `two-ring-family.md` §2, §6, §7, §8 |
| the equatorial-pair family: two cone points on the equator and two on the opposite meridian at opposite latitudes beyond the turning latitude (±70.12° at 53.13° and ±78.03° at 60° for the minimizer, the poles from 64.58° on) | the variance is convex in suitable variables, with one minimizer at each inclination, a stationary point among all p2 configurations and a strict local minimum from 21.17° on, the polar orbit excepted; its variance is below Mercator's from an inclination between 51.08° and 51.17°, and below the infimum of the two-ring family up to one between 70.05° and 70.74°; its two points off the equator reach the poles at 64.58° | proved; the signs and the comparisons computer-assisted | `equatorial-pair-family.md` §3 to §8 |
| the pole–triangle family: one cone point at a pole and three on a parallel on the other side of the equator, 120° apart | a minimizing member is stationary among all p2 configurations; its variance is above Mercator's up to 51.44° and below it at 51.73°; the unique global minimum up to symmetry on an open interval containing $s=23/25$ and a strict local minimum at every inclination computed | proved; comparisons and identification at $23/25$ computer-assisted, persistence proved analytically, numerical tests elsewhere | `pole-triangle-family.md` §2 to §7, `minimizers-at-23-25.md` §2.1 and §2.3 |
| all configurations of four cone points of weight ½, collisions included | a minimizer is Mercator, as a limit, or a p2 configuration with four distinct cone points; below 51.15°, the critical inclination of the equatorial-pair family, Mercator is the only one, so the infimum of the variance is the Mercator limit and no p2 configuration attains it; from 51.15° on an optimal p2 configuration exists, and up to 51.17° it is the minimizer of the equatorial-pair family. On an open interval containing $s=23/25$ it is the pole–triangle minimum | by hand up to 17.45°, computer-assisted beyond | `classification.md` §4, `mercator-limit.md` §2 to §6, `identification.md` §3, `equatorial-pair-family.md` §5, `minimizers-at-23-25.md` §2.1 and §2.3 |
| the derivatives of the variance in the positions of the cone points | smoothness off the turning latitudes, first and second variations | proved | `configuration-variations.md` §2 to §4 |
| the two fleet objectives on the family of §7.2 | for the twelve orbits of §7, the minimum of $F_{\mathrm{mean}}$ within the family is a strict local minimum among all p2 configurations, and the minimum of $F_{\max}$ within the family is not a local minimum among them | computer-assisted | `fleet-optimum.md` §4 to §6 |

The statement on the longitudes of one parallel is a case of a known theorem as well. Every derivative of positive order of the pair term in $\cos λ_{ab}$ is positive, so the pair term is, up to a constant, a completely monotonic function of the squared chord $2 - 2\cos λ_{ab}$ of the unit circle; the regular polygons are sharp configurations of the circle, and Theorem 1.2 of Cohn and Kumar (2007) gives the regular polygon as the optimal arrangement of any number of points of equal weight on one parallel.

### 5.4 The smallest variance known

The smallest variance known, by inclination. The value 51.15° is the floating-point evaluation of the inclination at which the minimum of the equatorial-pair family falls below Mercator's value; what is proved of that inclination is that it lies between 51.08° and 51.17° (§5.3). The values 53.71° and 77.17° are numerical.

| effective inclination | configuration | what is known |
|---|---|---|
| below 51.15° | Mercator, as a limit | the infimum, attained by no p2 configuration; Mercator is the only minimizer |
| 51.15° to 53.71° | the minimizer of the equatorial-pair family | the only minimizer up to 51.17°; in the rest of this range an optimal p2 configuration exists and which one is open |
| 53.71° to 77.17° | the minimum of the pole–triangle family | the two ends are numerical. The minimum is unique up to symmetry on an open interval containing $s=23/25$ (about 66.93°). The width of the proved interval is unknown, and elsewhere in the range optimality is open |
| above 77.17° | the minimum of the two-ring family, with rings at 35.90° for the polar orbit, within 0.64° of Lee edge-up | optimality open; at 82.6° its dispersion is 0.185 against 0.229 for Peirce |

Each of the three families contains the regular tetrahedron, in three orientations to the axis of the orbit. A numerical search over p2 configurations between 38.3° and 81.9° finds no further kind of local minimum that could be optimal.

Inside the range 53.71° to 77.17° of the table the minimizer is identified at one inclination, $s = 23/25$ (about 66.93°), a rational value of $s$. There one cone point is at a pole and the other three are 120° apart at latitude 19.7737° in the opposite hemisphere, and the minimum variance is about 0.0271, a dispersion of 0.165. The proof sorts the configurations by the number of cone points in the closed band of latitudes that the orbit sweeps; the two regions beyond the band are the caps. Lower bounds of the variance, from finitely many terms of the expansion in longitude of §5.1, exclude four points in the band, and two points in the band with one in each cap; the second class has two independent proofs (`two-cap-projection.md` §1 and §4). The same bounds confine three points in the band and one in a cap to a neighbourhood of the triangle above. In that neighbourhood the variance is compared with its value at the triangle: the difference is bounded below by a quantity that vanishes only for the stated parallel, equal angles and the cap point at the pole (`minimizers-at-23-25.md` §2.1; a second proof of the central inequality is in `minimizers-at-23-25.md` §3.7).

The pole–triangle minimum remains the only minimizer up to symmetry on an open interval of inclinations containing this one. Near the minimizing configurations the increase in variance has a positive quadratic lower bound once a common rotation is removed, so the minimizing parallel varies smoothly with $s$ and is locally unique; away from them the variance exceeds the minimum by a positive gap at $23/25$, and the gap persists for nearby $s$ by compactness (`minimizers-at-23-25.md` §2.3). The width of the interval is not known. At an end of the largest such interval, either a second minimizing configuration appears or the minimum becomes degenerate; whether the numerical crossings at 53.71° and 77.17° are such ends is open.

## 6. Synthetic orbits

This part scores the candidates of §1.2 one map at a time, under the area measure (§6.1, §6.2) and along propagated tracks by inclination (§6.3). All its numbers are from synthetic circular orbits; §7 applies the same measures to an operational fleet.

Some of the named maps are one map. The square, diamond and horizontal arrangements of Peirce's map place the same pieces differently in the plane: the scale factor is the same function on the sphere, every measure used here has the same value for the three, and Peirce's map stands for them. Guyou's map and Adams's hemisphere-in-a-square, doubled into world maps, are Peirce's map after a rotation of the sphere: the cone points of Guyou's map lie at latitudes ±45° on the two meridians 90° from the central one, and those of Adams's map are the poles and the two points of the equator 90° from the central meridian. As PROJ evaluates the three maps, $\ln k$ agrees with the closed form of §3.3 for these cone points within $4·10^{-7}$ in standard deviation, on the hemisphere that each of the two covers (`numerics/conformal/checks/guyou_adams_rotation_check.py`, numerical). The area measure is invariant under rotations of the sphere, so $σ_{μ_{\mathrm{area}}}(k)$ and $\mathrm{CV_{area}}(k)$ of both are those of Peirce's map. The measures along tracks are invariant under rotations about the Earth's axis alone; for them the two maps are two further configurations of the family of §3.3. On the fleet of §1.1 the largest $σ_{\mathrm{ls}}$ is 0.297 on Guyou's map and 0.272 on Adams's, against 0.234 on Peirce's, and it moves by at most 0.004 with the central meridian (`numerics/conformal/checks/guyou_adams_fleet_check.py`, measured). The configuration of Adams's map is the pole configuration of the equatorial-pair family, the minimizer of that family from 64.58° on (`equatorial-pair-family.md` §4); its variance under the occupancy measure is given at four inclinations from 60.00° to 81.89° in `local-minima-survey.md` §1 and §4. Adams's two world-in-a-square maps tile the plane as well. The first has the scale factor of the p2 configuration with cone points at the poles and at latitudes $\pm\arccos\frac{1}{3} ≈ \pm 70.53°$ on the meridian opposite the central one. The second has that of the configuration of signature 442 with the cone points of order 4 at the poles and the one of order 2 on the equator opposite the central meridian, the placement of the table of §3.2 (`numerics/conformal/checks/adams_world_in_a_square_check.py`, numerical). Their $σ_{μ_{\mathrm{area}}}(k)$ are 0.41 and 0.37 against 0.24 (§6.1); they are not scored on tracks.

### 6.1 Scale-factor statistics (propagation-free)

$σ_{μ_{\mathrm{area}}}(k)$ is the standard deviation of $\ln k$ under the area measure, and $\mathrm{CV_{area}}(k)$ the coefficient of variation of $k$ under it. The last column gives the 5%, 50% and 95% quantiles of $k$ under the area measure, divided by the 5% quantile, so its last entry is the range of $k$ over the central 90% of the sphere. For Lee, Peirce and Mercator the values come from the closed forms of $k$; for the other maps $k$ is a numerical derivative of PROJ's forward map on a 0.25° grid. Rows are in the order of $σ_{μ_{\mathrm{area}}}(k)$.

| projection | $σ_{μ_{\mathrm{area}}}(k)$ | $\mathrm{CV_{area}}(k)$ | k / k_p5 at p5 / p50 / p95 |
|---|---|---|---|
| Lee conformal tetrahedral | 0.20 | 0.30 | 1.00 / 1.09 / 1.77 |
| Peirce quincuncial | 0.24 | 0.33 | 1.00 / 1.28 / 2.08 |
| Adams world-in-a-square II | 0.37 | 0.63 | 1.00 / 1.47 / 3.04 |
| Lagrange | 0.37 | 0.57 | 1.00 / 1.43 / 3.15 |
| Adams world-in-a-square I | 0.41 | 0.66 | 1.00 / 1.36 / 3.62 |
| Mercator | 0.42 | 0.65 for latitudes below 85°; unbounded on the sphere | 1.00 / 1.15 / 3.20 |
| August epicycloidal | 0.44 | 0.49 | 1.00 / 1.65 / 3.91 |

$\mathrm{CV_{area}}(k)$ is the less stable of the two columns: the second moment of $k$ diverges for Mercator on the whole sphere, and at a cone point it converges slowly on a grid, so the values for the two maps of Adams can run low in the second decimal (0.62 for Adams II on a 0.5° grid). $σ_{μ_{\mathrm{area}}}(k)$ and the quantiles do not change in the digits given between grids of 0.5° and 0.25°.

### 6.2 Pole-centered conformal polygons

Mapping the sphere conformally onto a regular n-gon with a pole at the center places $n$ cone points of order 2 at the edge midpoints (on the equator) and sends the other pole to the $n$ corners with total angle n·(180° − 360°/n). The corner is regular only for $n = 4$; for $n = 3$ it is a cone point, for $n ≥ 5$ it has angle excess and the scale factor vanishes there. The scale factor has the closed form

$$k ∝ \frac{\lvert 1 - ζ^n \rvert^{-1/2}}{1 + \cos θ},$$

with $ζ$ the stereographic coordinate from the central pole and $θ$ the angular distance from it.

| n | $σ_{μ_{\mathrm{area}}}(k)$ | $\mathrm{CV_{area}}(k)$ | k_p95 / k_p5 |
|---|---|---|---|
| 3 | 0.29 | 0.36 | 2.5 |
| 4 (Peirce) | **0.24** | **0.33** | **2.1** |
| 5 | 0.42 | 0.42 | 4.0 |
| 6 (Adams hexagon) | 0.67 | 0.51 | 8.1 |
| 8 | 1.19 | 0.63 | 34 |

The quantiles are under the area measure, as in §6.1. Peirce is the minimum of this family in each column. A regular hexagon tiles the plane, but Adams's hexagonal map does not tile as a map: its edges are not mirror images of one meridian, and six points of order 2 with a 720° corner are none of the four signatures of §3.2.

### 6.3 Apparent-speed dispersion by inclination (24 h, mean over six RAAN values)

Log-speed dispersion $σ_{\mathrm{ls}}$:

| projection | 0° | 2° | 5° | 15° | 30° | 45° | 55° | 65° | 75° | 82.6° (SSO 97.4°) | 87° | 90° |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Lee edge-up | 0.03 | 0.03 | 0.04 | 0.08 | 0.19 | 0.25 | 0.21 | 0.20 | 0.19 | 0.19 | 0.19 | 0.19 |
| Lee vertex-up | 0.13 | 0.13 | 0.14 | 0.20 | 0.23 | 0.18 | 0.17 | 0.16 | 0.18 | 0.22 | 0.27 | 0.32 |
| Peirce | 0.45 | 0.38 | 0.33 | 0.23 | 0.20 | 0.21 | 0.22 | 0.23 | 0.23 | 0.23 | 0.23 | 0.23 |
| August | 0.41 | 0.41 | 0.41 | 0.41 | 0.40 | 0.40 | 0.41 | 0.42 | 0.44 | 0.47 | 0.50 | 0.51 |
| Lagrange | 0.20 | 0.20 | 0.20 | 0.20 | 0.20 | 0.22 | 0.25 | 0.30 | 0.39 | 0.48 | 0.57 | 0.65 |
| Kavrayskiy VII | 0.00 | 0.00 | 0.00 | 0.01 | 0.05 | 0.11 | 0.15 | 0.21 | 0.28 | 0.36 | 0.42 | 0.33 |
| Mercator | 0.00 | 0.00 | 0.00 | 0.01 | 0.05 | 0.12 | 0.19 | 0.29 | 0.43 | 0.59 | 0.73 | 0.90 |

Excluded coefficient of variation $\mathrm{CV_ε}$ ($ε = 1°$):

| projection | 0° | 2° | 5° | 15° | 30° | 45° | 55° | 65° | 75° | 82.6° (SSO 97.4°) | 87° | 90° |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Lee edge-up | 0.03 | 0.03 | 0.04 | 0.09 | 0.24 | 0.32 | 0.28 | 0.27 | 0.26 | 0.26 | 0.26 | 0.26 |
| Lee vertex-up | 0.13 | 0.13 | 0.14 | 0.24 | 0.30 | 0.24 | 0.23 | 0.20 | 0.22 | 0.28 | 0.37 | 0.42 |
| Peirce | 0.48 | 0.48 | 0.40 | 0.29 | 0.27 | 0.27 | 0.28 | 0.29 | 0.30 | 0.30 | 0.30 | 0.30 |
| August | 0.46 | 0.46 | 0.46 | 0.46 | 0.46 | 0.45 | 0.45 | 0.46 | 0.47 | 0.50 | 0.53 | 0.55 |
| Lagrange | 0.22 | 0.22 | 0.22 | 0.22 | 0.22 | 0.23 | 0.26 | 0.31 | 0.41 | 0.57 | 0.77 | 0.90 |
| Kavrayskiy VII | 0.00 | 0.00 | 0.00 | 0.01 | 0.05 | 0.11 | 0.16 | 0.22 | 0.34 | 0.53 | 0.86 | 0.21 |
| Mercator | 0.00 | 0.00 | 0.00 | 0.01 | 0.05 | 0.12 | 0.20 | 0.30 | 0.49 | 0.78 | 1.22 | 1.71 |

- Peirce is flat for inclinations of 15° and above ($σ_{\mathrm{ls}}$ 0.20–0.24), the same picture for every such orbit. Its four cone points lie on the equator, so near-equatorial orbits are its worst case: an equatorial track runs through all four every orbit. The measured 0.45 at 0° agrees with the closed form $π / (4\sqrt{3}) ≈ 0.453$ of §3.3; at 5° the value is 0.33.
- Among the three conformal maps of the table that tile the plane, Lee edge-up has the lowest value from 82.6° on (0.19) and up to 30° (0.03 at 0°, where the equator stays 35° away from every vertex); from 45° to 75° Lee vertex-up is lower. The weak band of Lee edge-up is 30–55°, where tracks linger at the vertices' latitude (±35.3°). Lee vertex-up is poor for polar orbits, which all pass through the vertex at the pole.
- Cylindrical and pseudocylindrical maps draw the equator as a straight line at constant speed and are exact at 0°. Kavrayskiy VII stays below Peirce up to about 65° and degrades steadily beyond: 0.36 in the SSO band and 0.42 at 87°, where the track turns 3° from the pole and sweeps across longitudes. At 90° the track crosses the pole line, which is a cut of the map (two jumps per orbit); $\mathrm{CV_ε}$ excludes those steps, $σ_{\mathrm{ls}}$ does not.
- Mercator is equally good at low inclination and degrades fastest toward 90°. Against Peirce it is the smaller in both measures in every column up to 55° (there 0.19 against 0.22 in $σ_{\mathrm{ls}}$ and 0.20 against 0.28 in $\mathrm{CV_ε}$) and the larger in every column from 65° (there 0.29 against 0.23 and 0.30 against 0.29); the tables have no row between the two. Its scale factor $k = \sec φ$ is unbounded at the poles, but the dispersion stays finite. On a polar orbit $\ln k = -\ln \lvert \cos u \rvert$ with $u$ uniform, which has standard deviation $π / (2\sqrt{3}) ≈ 0.907$; under the occupancy measure of any inclination the value is $\sqrt{\mathrm{Li_2}(\tan^4(ι/2))/2}$ (§5): 0.051, 0.122, 0.437, 0.600 and 0.741 at 30°, 45°, 75°, 82.6° and 87°. The measured 0.05, 0.12, 0.43, 0.59, 0.73 and 0.90 agree with these. The mean of $k$ itself diverges along a track over the pole, so $\mathrm{CV_ε}$ at 90° depends on the exclusion radius.
- The columns from 82.6° on reproduce the area statistics of §6.1 for Peirce, Lee edge-up and August ($σ_{\mathrm{ls}}$ against $σ_{μ_{\mathrm{area}}}(k)$: Peirce 0.23 vs 0.24, Lee edge-up 0.19 vs 0.20, August 0.47–0.51 vs 0.44; $\mathrm{CV_ε}$ against $\mathrm{CV_{area}}(k)$: Peirce 0.30 vs 0.33, Lee edge-up 0.26 vs 0.30), as §2.3 predicts. They do not for the three maps with a singular point at a pole, where the occupancy measure of such an orbit is densest: Mercator has 0.59–0.90 against 0.42, Lagrange 0.48–0.65 against 0.37 and Lee vertex-up 0.22–0.32 against 0.20. Low-inclination rows deviate because the occupancy measure of such an orbit is concentrated in a latitude band, so the orientation of the cone points relative to the band matters.

A fleet with near-equatorial orbits should use a cylindrical view for them.

## 7. The fleet

### 7.1 Projections compared

For the twelve satellites of §1.1, 24 h each:

| $σ_{\mathrm{ls}}$ | mean | max | SSO (3) | 38–50° (9) |
|---|---|---|---|---|
| Peirce | 0.211 | **0.234** | 0.233 | 0.204 |
| Lee edge-up | 0.239 | 0.271 | **0.186** | 0.257 |
| Kavrayskiy VII | **0.162** | 0.367 | 0.364 | **0.095** |
| Mercator | 0.225 | 0.597 | 0.592 | 0.102 |
| August | 0.419 | 0.476 | 0.473 | 0.401 |
| Lagrange | 0.282 | 0.487 | 0.482 | 0.215 |

| CV_ε (ε = 1°) | mean | max | SSO (3) | 38–50° (9) |
|---|---|---|---|---|
| Peirce | 0.279 | **0.314** | 0.308 | 0.269 |
| Lee edge-up | 0.325 | 0.386 | **0.253** | 0.349 |
| Kavrayskiy VII | **0.202** | 0.532 | 0.524 | **0.095** |
| Mercator | 0.269 | 0.778 | 0.769 | 0.103 |
| August | 0.462 | 0.501 | 0.497 | 0.451 |
| Lagrange | 0.312 | 0.571 | 0.565 | 0.228 |

The two natural criteria disagree, and both metrics agree on how: the fleet mean favours Kavrayskiy VII because the majority flies below 50°, where anisotropy is harmless; the worst case favours Peirce, which treats every satellite alike ($σ_{\mathrm{ls}}$ 0.20–0.23, a typical speed factor of 1.26 at worst, against 1.44 for Kavrayskiy VII). Lee's edge-up orientation loses on the mean because its vertices sit at ±35.3°, the latitude band the majority occupies.

### 7.2 Optimizing the four cone points for the fleet

#### Search

The objectives of §3.3 are minimized over the eight coordinates of $A$ with the closed form for $\ln k_A$. The measures are:

- area, on a 2° grid;
- occupancy $μ_i$ for each satellite's inclination, on a quadrature of 96 arguments of latitude by 96 longitudes;
- track, 60 s samples of 24 h of each satellite's SGP4 track.

Nelder–Mead from 23 starts per objective: 20 configurations drawn at random on the sphere, plus Peirce, Lee edge-up and Lee vertex-up. The columns give $σ_{μ_{\mathrm{area}}}$ and the occupancy values of $F_{\mathrm{mean}}$ and $F_{\max}$. On the 2° grid Peirce's map has the area value 0.239; its exact value rounds to 0.240 (§4).

| objective minimized | configuration found (latitudes of the four points) | area | occupancy, F_mean | occupancy, F_max |
|---|---|---|---|---|
| (reference) Peirce | 0°, 0°, 0°, 0° | 0.239 | 0.208 | 0.228 |
| (reference) Lee edge-up | +35°, +35°, −35°, −35° | 0.202 | 0.238 | 0.266 |
| (reference) Lee vertex-up | +90°, −19°, −19°, −19° | 0.202 | 0.200 | 0.222 |
| area | regular tetrahedron, orientation arbitrary | 0.202 | 0.207–0.239 | 0.218–0.267 |
| occupancy, F_mean | +59°, +4°, −3°, −59° | 0.204 | **0.172** | 0.198 |
| occupancy, F_max | +58°, +1°, −5°, −52° | 0.205 | 0.176 | **0.194** |
| track, F_mean | +58°, +1°, −2°, −57° | 0.203 | 0.173 | 0.198 |
| track, F_max | +64°, −5°, −7°, −45° | 0.209 | 0.194 | 0.204 |

- The area search returns the regular tetrahedron, the proved minimizer of §4. The area measure fixes the shape and leaves the orientation free: every regular tetrahedron scores 0.202, while the fleet values of the four best area optima range over 0.207–0.239 ($F_{\mathrm{mean}}$) and 0.218–0.267 ($F_{\max}$).
- Three of the four fleet objectives converge on one shape: two points on one meridian at latitudes ±52–59° and two points near the equator, a near-regular tetrahedron with one edge on a meridian and the opposite edge on the equator. The search on the track maximum ends at 0.201, above the 0.197 that M regular below attains under the same measure, so it did not reach the best configuration known.
- The occupancy and track searches for $F_{\mathrm{mean}}$ find the same configuration and agree within 0.003 on it, so the occupancy measure suffices. It is invariant under rotation about the Earth's axis.

#### Peirce is not a local minimum for this fleet

Seven satellites of the fleet, at 37.9° to 43.0°, lie inside the interval of §5 in which Peirce's square is locally optimal, and five lie outside: 44.9°, 50.3° and the three sun-synchronous orbits at effective 82.3° to 82.6°. With the occupancy dispersions at the square, $Λ_{\mathrm{fleet}} = -0.032$. Peirce's configuration is therefore a stationary point of $F_{\mathrm{mean}}$ under the occupancy measures and not a local minimum: moving the four points alternately off the equator lowers it to second order.

The gain in that direction is small. Along the two-ring family of `configuration-theory.md` §3, with the points at latitudes $\pm φ$ on alternate meridians, $F_{\mathrm{mean}}$ falls from 0.20942 at the square to 0.20929 at ±10° and then rises to 0.23962 at Lee edge-up, ±35.26°. Beyond Lee edge-up it falls again and comes within 0.0006 of the best value found, with rings at ±59.73°, but there $F_{\max}$ is 0.303 (`fleet-optimum.md` §7). On the quadrature of the search $F_{\max}$ is smallest along the family at ±15°, where it is 0.214 (`numerics/conformal/opt4_round2.log`). The configurations found by the search are not in this family.

#### A symmetric family and oblique Lee

$M(α, β)$ places the points at $(\pm α, λ_0)$ and $(0°, λ_0 + 180° \pm β)$ in (latitude, longitude); these two angles are unrelated to the weights $α_j$ of §4. Two parameters reproduce the unconstrained optimum. M\* denotes the member $M(58.6°, 56.6°)$; a search for the minimum of $F_{\mathrm{mean}}$ within the family on the quadrature of the search ends at 58.5°, 56.6° (`numerics/conformal/opt4_round2.log`). M regular denotes the regular member, $α = β = \arctan\sqrt{2} ≈ 54.74°$.

| member | α | β | occupancy, F_mean | occupancy, F_max |
|---|---|---|---|---|
| M* | 58.6° | 56.6° | 0.1725 | 0.1993 |
| minimum of F_mean | 58.47° | 57.61° | 0.1724 | 0.1996 |
| minimum of F_max | 54.61° | 52.31° | 0.1761 | 0.1938 |
| regular tetrahedron | 54.74° | 54.74° | 0.1748 | 0.1945 |

The values are those of `fleet-optimum.md` §7, without quadrature error; for M\* and the regular member the quadrature of the search is within 0.002 of them.

M\* is within 0.0002 of the minimum of $F_{\mathrm{mean}}$ in the family and stands for it in the tables below. That minimum is a strict local minimum among all configurations (`fleet-optimum.md` §5); the minimum of $F_{\max}$ in the family is not one (`fleet-optimum.md` §6).

The regular member is the Lee edge-up tetrahedron tilted 45° about an equatorial two-fold axis (the two point sets agree within 0.0004°), so it is Lee's conformal tetrahedral map in an oblique aspect and needs no new projection. Equivalently, up to the choice of $λ_0$, it is Lee edge-up turned by 90° about the equatorial axis normal to the meridian plane of its north-polar edge: that edge comes to lie along the meridian $λ_0$ and the south-polar edge along the equator. With edge-up vertices $(\pm\sqrt{2}, 0, 1)/\sqrt{3}$ and $(0, \pm\sqrt{2}, -1)/\sqrt{3}$, the turn $(x, y, z) \mapsto (z, y, -x)$ gives $(1, 0, \mp\sqrt{2})/\sqrt{3}$ and $(-1, \pm\sqrt{2}, 0)/\sqrt{3}$, which is $M(α, α)$ with $\tan α = \sqrt{2}$.

#### Fleet metrics along the tracks

With the track pipeline of §2.1 (SGP4, 24 h, 10 s steps):

| configuration | σ_ls mean | σ_ls max | σ_ls SSO group | σ_ls 38–50° group | CV_ε mean | CV_ε max |
|---|---|---|---|---|---|---|
| Peirce | 0.211 | 0.234 | 0.233 | 0.204 | 0.279 | 0.314 |
| Lee edge-up | 0.239 | 0.271 | 0.186 | 0.257 | 0.325 | 0.386 |
| Lee vertex-up | 0.201 | 0.233 | 0.220 | 0.195 | 0.264 | 0.306 |
| M* | **0.172** | 0.201 | 0.197 | **0.164** | **0.227** | **0.272** |
| M regular (oblique Lee) | 0.176 | **0.197** | 0.194 | 0.170 | 0.235 | **0.272** |

Relative to Peirce, M* lowers the fleet mean $σ_{\mathrm{ls}}$ by 18% and the maximum by 14%; the oblique Lee map is within 0.004 of M* on both. The rows of M* and M regular have the meridian pair at 32°W; a rotation about the Earth's axis moves the values of one 24 h window in the third decimal.

#### The oblique Lee map, built

The regular member is built as a map (`numerics/conformal/oblique_lee.py`, class `ObliqueLee`), with the meridian pair at $λ_0$ = 35°W, where the cone points are farthest from land: 7.00° in the Natural Earth 110m polygons, with the points at (54.74°N, 35°W), (54.74°S, 35°W), (0°, 90.26°E) and (0°, 160.26°W).

- **Forward map.** One chart per cone point: in the stereographic coordinate $ζ$ centred on the cone point and scaled so that the three others lie at the cube roots of unity, $w = 2\sqrt{ζ} \sum_{n ≥ 0} \binom{2n}{n} \frac{ζ^{3n}}{4^n (6n + 1)}$, the Schwarz–Christoffel integral $\int_0^ζ t^{-1/2} (1 - t^3)^{-1/2}\,dt$. A point is evaluated in the chart of the nearest cone point, where $\lvert ζ \rvert ≤ \frac{1}{2}$, and moved to the common plane by an isometry. A quadrature in one chart for the whole sphere, as in `numerics/conformal/lee.py`, loses accuracy near the three arcs on which its integrand is singular: 1.1% of the sphere has a relative error of the scale above $10^{-6}$.
- **The plane.** With $L = \frac{1}{3} B(\frac{1}{6}, \frac{1}{2}) = 2.428651$ the cone points go to $0$, $L$, $L e^{\pm \mathrm{i}π/3}$; the six edges of the tetrahedron go to segments of length $L$ and the faces to equilateral triangles. The map is defined modulo the group generated by the half-turns about the four images, whose translations form the hexagonal lattice generated by $2L$ and $2L e^{\mathrm{i}π/3}$. One copy of the sphere has the area $\sqrt{3}\,L^2$, and a rectangle of $2\sqrt{3}L$ by $2L$ holds four copies, two of them turned by 180°.
- **Scale.** $k = K_0 \prod_j \mathrm{chord}(P, A_j)^{-1/2}$ with $K_0 = 2\sqrt{2}/3^{3/4}$.
- **Tracks.** A track is unfolded by taking, for each sample, the copy nearest to the sample before it. The plane is turned so that the meridian edge is vertical with north up; the equator on the side of $λ_0$ is then horizontal with east to the right.

On the 24 h tracks, from the lengths of the steps in the plane, the fleet has $σ_{\mathrm{ls}}$ 0.175 (mean), 0.196 (max), 0.192 (SSO group) and 0.170 (38–50° group) at 35°W. `numerics/conformal/oblique_lee_check.py` checks the map against the closed-form scale, the agreement of the charts, the continuity of the unfolded tracks and the area; `numerics/conformal/checks/oblique_lee_forward_check.py` compares the forward map with the integral evaluated by mpmath in one chart, modulo the group. `numerics/conformal/oblique_lee_render.py` draws the tiling with the twelve tracks, and `viewers/oblique-lee.html` is a viewer with panning in both axes.

#### Where the configuration is weak

$σ_{μ_i}(k_A)$ by inclination, occupancy measure on a quadrature of 720 by 2880:

| configuration | 0° | 15° | 30° | 38° | 45° | 55° | 65° | 82.6° | 90° |
|---|---|---|---|---|---|---|---|---|---|
| Peirce | 0.45 | 0.23 | 0.20 | 0.20 | 0.21 | 0.21 | 0.22 | 0.23 | 0.23 |
| Lee edge-up | 0.03 | 0.08 | 0.19 | 0.27 | 0.25 | 0.22 | 0.20 | 0.19 | 0.18 |
| M* | 0.41 | 0.24 | 0.18 | 0.16 | 0.16 | 0.20 | 0.23 | 0.20 | 0.20 |
| M regular | 0.40 | 0.23 | 0.17 | 0.16 | 0.17 | 0.23 | 0.22 | 0.19 | 0.19 |

Two of the four points lie on the equator, so equatorial orbits fare nearly as badly as on Peirce. Orbits of 55–65° turn at the latitude of the meridian pair and gain little or nothing over Peirce. The advantage is specific to a fleet concentrated at 38–50° and 97–98°.

#### Checks on the measures

**Quadrature.** For Peirce, the two Lee orientations, M\* and M regular, a quadrature of 720 by 1440 changes the occupancy values of the search by at most 0.003. Peirce's map has 0.208 and 0.228 in the table of the search, on its 96 by 96 quadrature; the kernel of §5 gives 0.2094 for its $F_{\mathrm{mean}}$ (§7.2), and the table of the distances to land has 0.209 and 0.229. The kernel of §5 reproduces the table by inclination to within 0.0005, and the fleet values of $F_{\mathrm{mean}}$ and $F_{\max}$ of the 720 by 1440 quadrature to within 0.0001.

**Ground-speed term.** The objectives score $\ln k$ alone, while $σ_{\mathrm{ls}}$ includes $\ln \lvert v \rvert$ (§2.3). Along these tracks the standard deviation of $\ln \lvert v \rvert$ is 0.003–0.007 per satellite. Per-satellite ranges:

| configuration | σ_ls − σ_μ(k), track measure | correlation of ln k with ln v |
|---|---|---|
| Peirce | +0.0015 to +0.0044 | +0.27 to +0.81 |
| Lee edge-up | −0.0006 to +0.0008 | −0.24 to +0.13 |
| Lee vertex-up | −0.0021 to +0.0015 | −0.33 to +0.34 |
| M* | −0.0006 to +0.0005 | −0.13 to +0.12 |
| M regular | +0.0001 to +0.0005 | 0.00 to +0.12 |

The term is below 0.005 everywhere. On Peirce it is positive for every satellite, because $\ln k$ and $\ln \lvert v \rvert$ are positively correlated there, so the scale-only objectives understate Peirce's dispersion slightly and the comparison above is not weakened by them.

**Aggregation.** Under the track measure, $F_{\mathrm{mean}}$ and the dispersion under the pooled mixture of the twelve tracks are 0.209 and 0.217 for Peirce. For the other four configurations the two differ by 0.001–0.003, and the ranking of the five is the same under both.

**Samples near cone points.** The closest approach of a track sample to a cone point in these 24 h windows is between 0.005° (Lee edge-up) and 0.29° (M regular); no sample lies on a cone point. A quadrature grid can: sampling the equator at 90 equally spaced longitudes that include a Peirce cone point returns 25.4 in place of 0.453, the value being set by the floor applied to the argument of the logarithm. The equatorial values of the table by inclination use 360000 longitudes, none on a cone point.

#### Keeping the cone points off the land

The rotation about the Earth's axis is free under the occupancy objectives and can be spent on placing the four points at sea. Distances are to the nearest land in the Natural Earth 110m land polygons, which omit small islands:

| configuration | occupancy, F_mean / F_max | smallest distance to land | points (latitude, longitude) |
|---|---|---|---|
| M*, meridian pair at 32°W | 0.172 / 0.198 | 6.0° | (59N, 32W), (0, 91E), (0, 155W), (59S, 32W) |
| Peirce, rotated | 0.209 / 0.229 | 8.6° | equator at 163E, 107W, 17W, 73E |
| four mutually distant points chosen for remoteness alone | 0.253 / 0.272 | 14.8° | (32N, 158E), (26N, 42W), (22S, 80E), (24S, 128W) |
| minimum of F_mean with every point ≥ 12° from land | 0.215 / 0.224 | 12.0° | (25N, 149E), (15N, 30W), (15S, 120W), (27S, 64E) |

Rotation alone puts every point of M* at least 6° (about 670 km) from land at no cost in dispersion. Requiring 12° returns the dispersion to Peirce's level.

**The choice for this fleet.** Among the conformal maps with four cone points, the map recommended for the fleet of the case study is Lee's map in the oblique aspect. This is the signature evaluated on the fleet; for the other three nothing is computed under an occupancy measure (`open-questions.md`). It is the regular member of the family M and lies within 0.004 of the best configuration found, M\*, on the fleet mean and on the maximum (0.176 and 0.197 against 0.172 and 0.201). M\* is not built as a map; the oblique Lee map is a classical projection in an oblique aspect, with a forward map on the whole sphere, a lattice of translations and a viewer. Against Peirce's map it lowers the mean and the maximum by 17% and 16%. Conformality is the requirement of §1 that decides between this map and the cylindrical maps of §8.3, which give it up: with an axis ratio of at most 3, the cylindrical map chosen for the maximum has 0.173 and 0.183. Peirce's map is the one deployed in the viewer application, which is kept outside this archive; whether the oblique map succeeds it there is a decision outside this text.

## 8. Maps that scroll in one axis

### 8.1 Cylindrical maps: the ordinate as the design freedom

On the unit sphere, a cylindrical map in normal aspect is $x = λ$, $y = f(φ)$ with $f$ increasing. Its parallel scale is $\sec φ$ whatever $f$ is, its meridian scale is $f'$, and the classical members differ in the ordinate alone:

| map | $f(φ)$ | meridian scale | axis ratio | preserves | fleet $σ_{\mathrm{ls}}$: mean / max |
|---|---|---|---|---|---|
| plate carrée | $φ$ | 1 | $\sec φ$ | distances along meridians | 0.209 / 0.533 |
| Lambert cylindrical equal-area | $\sin φ$ | $\cos φ$ | $\sec^2 φ$ | area | 0.227 / 0.601 |
| Mercator | $\operatorname{artanh}(\sin φ)$ | $\sec φ$ | 1 | angles | 0.225 / 0.597 |

The formulas hold away from the poles, Lambert's map has the equator as its standard parallel, and the axis ratio is that of Tissot's indicatrix, the larger principal scale over the smaller. The last column is measured on the 24 h tracks of the fleet of §7 (`numerics/conformal/checks/cylindrical_classical_check.py`, 2026-12-11). Each ordinate answers a classical criterion, and none of the criteria is the speed of a track: on the fleet the three maps lie within 0.02 of one another in the mean and within 0.07 in the maximum. The rest of this section asks which ordinate the apparent speed itself selects.

**One orbit.** Take the mean motion as the unit of rate, $a = \cos i$, $h = f'$ the meridian scale, and $Ω_{\mathrm{E}}$ the eastward rotation rate of the Earth relative to the orbit's node, in the same unit, with $0 ≤ Ω_{\mathrm{E}} < 1$. On a circular orbit $\dot{λ} = a \sec^2 φ - Ω_{\mathrm{E}}$ and $\dot{φ}^2 = 1 - a^2 \sec^2 φ$, so the squared apparent speed is

$$(a \sec^2 φ - Ω_{\mathrm{E}})^2 + h(φ)^2\,(1 - a^2 \sec^2 φ),$$

on ascending and descending passes alike. Let $0 < \lvert a \rvert < 1$ and let the speed be constant on the band the orbit visits, with $f'$ bounded there. At the turning latitude $\sec^2 φ = a^{-2}$ and the second term vanishes, so the constant is $(\sec i - Ω_{\mathrm{E}})^2$. Since $(\sec i - Ω_{\mathrm{E}})^2 - (a \sec^2 φ - Ω_{\mathrm{E}})^2 = (\sec i - a \sec^2 φ)(\sec i + a \sec^2 φ - 2\,Ω_{\mathrm{E}})$ and $\sec i - a \sec^2 φ = \frac{1 - a^2 \sec^2 φ}{a}$, the equation gives, at every latitude inside the band,

$$h^2 = \sec^2 φ + κ, \qquad κ = \sec^2 i - 2\,Ω_{\mathrm{E}} \sec i,$$

that is, $f' = \sqrt{\sec^2 φ + κ}$. This ordinate is admissible, since $h^2 ≥ 1 + κ = (\sec i - Ω_{\mathrm{E}})^2 + 1 - Ω_{\mathrm{E}}^2 > 0$, and it is the only one with constant speed on the open band; outside the band the orbit leaves $f$ free. A polar orbit has the squared speed $Ω_{\mathrm{E}}^2 + h^2$ and is served by every constant $h$; an equatorial orbit visits one latitude.

**Straight tracks.** Snyder (1981) constructs the cylindrical map on which the ground tracks of one circular orbit are straight lines. Its meridian scale is infinite at the turning latitude (his Eq. 25), and the speed of a track on the map is not treated there. The two aims are opposed. On a straight track the speed is proportional to $\lvert \dot{λ} \rvert = \lvert a \sec^2 φ - Ω_{\mathrm{E}} \rvert$, which changes between the equator and the turning latitude by the factor $\lvert \sec i - Ω_{\mathrm{E}} \rvert / \lvert \cos i - Ω_{\mathrm{E}} \rvert$: 2.1 at an inclination of 45° and 40 at 97.4°, for $Ω_{\mathrm{E}} = 0.0677$. The ordinate above bends the track and keeps the speed constant with a finite meridian scale.

**Several orbits.** The bands of two orbits share an open band around the equator, where $h^2 = \sec^2 φ + κ$ cannot hold for two values of $κ$: orbits with different $κ$ have no common cylindrical map of constant speed. For a fleet with several inclinations the ordinate is a compromise, and the east–west term $a \sec^2 φ - Ω_{\mathrm{E}}$ of the steepest orbit limits what one ordinate can do (§8.3).

**Pseudocylindrical maps.** For $x = g(φ)\,λ$, $y = f(φ)$:

$$\dot{x} = g(φ)\,\dot{λ} + g'(φ)\,\dot{φ}\,λ.$$

The second term scales with absolute longitude, so the apparent speed depends on where on the map the track is, whatever orbit-matched $g$ is chosen; a reparameterization of $y$ leaves it untouched. Only $g' = 0$, the cylindrical case, removes it. The tuning of §8.2 moves the dispersion between inclinations within the two families tried there; that is a measurement on those families.

**No map symmetric about the axis for all inclinations.** The obstruction for several orbits holds for every map whose metric is symmetric about the Earth's axis. Let the metric that such a map gives the sphere be $E\,dλ^2 + 2F\,dλ\,dφ + G\,dφ^2$ with $E$, $F$ and $G$ functions of $φ$, and let every circular orbit with one $Ω_{\mathrm{E}} > 0$ have a constant speed in it. An orbit crosses a latitude northward and southward at the same speed, so $F = 0$. The squared speed is then a quadratic in $a$,

$$(E \sec^4 φ - G \sec^2 φ)\,a^2 - 2\,Ω_{\mathrm{E}}\,E \sec^2 φ\,a + Ω_{\mathrm{E}}^2\,E + G,$$

and the orbits that reach two given latitudes fill an interval of $a$, so the three coefficients are the same at all latitudes. The coefficient of $a$ gives $E = e \cos^2 φ$, that of $a^2$ gives $G = e - α \cos^2 φ$, and the constant term gives $α = e\,Ω_{\mathrm{E}}^2$, with constants $e$ and $α$. The metric is therefore a multiple of $\cos^2 φ\,dλ^2 + (1 - Ω_{\mathrm{E}}^2 \cos^2 φ)\,dφ^2$, that of an oblate spheroid with the axis ratio $\sqrt{1 - Ω_{\mathrm{E}}^2}$ in its parametric latitude. On it the squared speed is $(1 - a Ω_{\mathrm{E}})^2$, so every circular orbit with this $Ω_{\mathrm{E}}$ has the constant speed $1 - Ω_{\mathrm{E}} \cos i$ whatever its inclination. The metric has positive curvature, and no map to the plane carries it. The argument does not cover a map whose metric is not symmetric about the axis.

### 8.2 Pseudocylindrical tuning

In two one-parameter families around Kavrayskiy VII, A(a), which mixes its meridian spacing with the spacing that equalizes the east–west rate of a 97.4° orbit, and B(p), whose meridian spacing is proportional to $\cos^p φ$, tuning moves the dispersion between inclinations and leaves its mean in place: over 94 members and three orbits the lowest mean $σ_{\mathrm{ls}}$ is 0.183 against 0.186 for Kavrayskiy VII, and the sun-synchronous track comes down from 0.37 to 0.25–0.26 only by raising the tracks at 51.6° and 30° (`tuning.md`). The supplement `tuning.md` reports the plain CV next to $σ_{\mathrm{ls}}$; pseudocylindrical maps have no singular point inside the latitudes those tracks reach.

### 8.3 Cylindrical maps under a cap on the axis ratio

A cylindrical map $x = λ$, $y = \int \sqrt{G(φ)}\,dφ$ (§8.1) tiles east–west, and a track that stays away from the poles is continuous in a horizontally scrolling view of it. This section measures how low such a map brings the dispersion of the fleet, as a reference beside the conformal maps; the choice of §7.2 rests on conformality, the requirement of §1, which these maps give up.

**The rule.** A map is admitted for a bound $R ≥ 1$ if, on the band it displays and away from finitely many points, it is a diffeomorphism whose indicatrix of Tissot has an axis ratio (larger principal scale over smaller) of at most $R$, that is, $R$-quasiconformal away from those points, the bound written $K$ in the literature on quasiconformal maps; the supremum is taken over the whole band, places no track visits included. The maximal angular deformation is $ω = 2 \arcsin\frac{R - 1}{R + 1}$, so $R$ = 1, 1.5, 2, 3 are $ω$ = 0°, 23.1°, 38.9°, 60°, and a conformal map has $R = 1$. For the cylindrical map the parallel scale is $\sec φ$ and the meridian scale $h$, so the rule is $\lvert \ln h^2 - \ln \sec^2 φ \rvert ≤ 2 \ln R$. The band displayed is ±85°; $\ln h^2 - \ln \sec^2 φ$ is piecewise linear on a 0.25° grid up to 82.75° and constant above it, where no track of the fleet passes (the highest latitude of a track is 82.61°). For $R = 1$ the map is Mercator's. For each $R$ two maps are chosen on circular orbits with the fleet's inclinations and node rates: one for the fleet mean of $σ_{\mathrm{ls}}$ and one for the fleet maximum.

**The fleet.** 24 h SGP4 tracks, elements of 2026-12-07, computed 2026-12-10. Peirce's map is not a local diffeomorphism at its four cone points and keeps every track continuous at every inclination, polar orbits included; the cylindrical maps and Kavrayskiy VII are diffeomorphisms on the band; the cylindrical maps keep every track of this fleet continuous in a horizontally scrolling view, and Kavrayskiy VII cuts every track once per revolution. The other conformal candidates are in §7.1.

| map | axis ratio | $ω$ | $σ_{\mathrm{ls}}$: mean | max | SSO (3) | 38–50° (9) |
|---|---|---|---|---|---|---|
| Peirce | 1 | 0° | 0.211 | 0.234 | 0.233 | 0.204 |
| cylindrical, $R = 1$ (Mercator) | 1 | 0° | 0.225 | 0.597 | 0.592 | 0.102 |
| cylindrical, $R = 1.5$, for the mean | 1.5 | 23.1° | 0.114 | 0.408 | 0.404 | 0.017 |
| cylindrical, $R = 1.5$, for the maximum | 1.5 | 23.1° | 0.116 | 0.398 | 0.393 | 0.024 |
| cylindrical, $R = 2$, for the mean | 2 | 38.9° | 0.099 | 0.366 | 0.361 | 0.012 |
| cylindrical, $R = 2$, for the maximum | 2 | 38.9° | 0.117 | 0.297 | 0.293 | 0.058 |
| cylindrical, $R = 3$, for the mean | 3 | 60° | 0.097 | 0.356 | 0.352 | 0.011 |
| cylindrical, $R = 3$, for the maximum | 3 | 60° | 0.173 | 0.183 | 0.179 | 0.172 |
| Kavrayskiy VII | 6.5 | 94° | 0.162 | 0.367 | 0.364 | 0.095 |
| cylindrical, no cap, for the mean | above $10^3$ | above 174° | 0.095 | 0.349 | 0.345 | 0.011 |
| cylindrical, no cap, for the maximum | above $10^3$ | above 174° | 0.173 | 0.176 | 0.172 | 0.173 |

With $\mathrm{CV_ε}$ the comparisons of the capped maps with Peirce's map come out the same way: fleet means of 0.14 to 0.18 for $R$ from 1.5 to 3 against 0.279, and a fleet maximum below Peirce's 0.314 only for $R = 3$ (0.240) and without a cap (0.224). The order among the other rows differs in places; the values are in the log of the check named below.

- **The mean.** At $R = 1.5$ the cylindrical map has about half the fleet mean of Peirce or of Mercator, 0.114, and a larger $R$ adds little: 0.099, 0.097, and 0.095 without a cap. The gain is the group at 38–50°, 0.017 to 0.011 against 0.102 on Mercator.
- **The maximum.** The fleet maximum is the sun-synchronous group, whose east–west rate at high latitude a capped meridian scale cannot offset: 0.398, 0.297 and 0.183 at $R$ = 1.5, 2 and 3, against 0.234 for Peirce. A cylindrical map goes below Peirce's maximum only between $R = 2$ and $R = 3$, and the value 0.176 without a cap needs more than $R = 3$.
- **Kavrayskiy VII** has the axis ratio 1.15 at the equator, 2.5 on the band ±60° and 6.5 on ±85°, at the far meridian; it is outside every $R$ of the table.
- **Without a cap** both optima make $h^2$ negligible in a band of high latitude, from 75.5° and from 79.25° to 82.5°, where the east–west rate of the sun-synchronous orbits alone exceeds the common speed: with the search bounded to $-14 ≤ \ln h^2 ≤ 14$, $\ln h^2$ is at most $-9.7$ there, the meridian scale is below 0.008, and the parallels of the band fall on one line of the map. The map for the maximum has a meridian scale 3.1 times its parallel scale at the equator, the map for the mean 1.6 times. The fleet values are the same to four decimals on grids of 0.25°, 0.125° and 0.0625°, also at $R = 2$; without a cap the value of $\ln h^2$ at the last node, next to the highest latitude of the tracks, varies from $-3.4$ to $+4.1$ with the grid and is not determined by the objective.

**What the cap does.** With $x = λ$ fixed, the rule holds the meridian scale between $\sec φ / R$ and $R \sec φ$ on the whole band displayed, so $f' ≥ \frac{1}{R}$: the spacing of the parallels cannot collapse, and both principal scales are bounded above and away from zero on ±85°. The cap is a hard constraint on the distortion and regularizes the speed objective geometrically; it does not by itself make the optimum unique or bound the derivatives of the scales. The squared speed of §8.1 shows where the objective goes without it: where the east–west term $(a \sec^2 φ - Ω_{\mathrm{E}})^2$ of an orbit alone exceeds the common squared speed sought, a smaller $h$ reduces the excess and cannot remove it, and at the turning latitude the north–south term vanishes whatever $h$ is. The maps without a cap are consistent with this mechanism, which is an explanation of them and is not proved of an optimum; each has a finite positive $h$ and is invertible, close to a degenerate limit. On this fleet the cap at $R = 3$ costs 0.007 in the maximum (0.183 against 0.176) and 0.002 in the mean (0.097 against 0.095), each a difference between two separately optimized maps. The values of the table are numerical results; none is certified as a minimum.

**One map per inclination group.** The map $y' = \sqrt{\sec^2 φ + κ}$ of §8.1 has its largest axis ratio, $\sqrt{1 + κ}$, at the equator. For the nine satellites at 38–50°, $κ = 1.62$ has the ratio 1.62 and a mean of 0.010 on the SGP4 tracks (0.0084 on the circular orbits, for which $κ$ is chosen). For the three sun-synchronous satellites, $κ = 57.4$ has the ratio 7.6 and a mean of 0.0055 (0.0024).

**One inclination alone.** The smallest $σ_{\mathrm{ls}}$ of a cylindrical map under the rule, for one circular orbit with $Ω_{\mathrm{E}} = 0.0677$; 97.5° is retrograde. A polar orbit leaves the band at each pole and has no value.

| $R$ | 0.5° | 5° | 15° | 30° | 38° | 45° | 55° | 65° | 75° | 82.6° | 97.5° |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0.000 | 0.001 | 0.012 | 0.051 | 0.084 | 0.121 | 0.193 | 0.293 | 0.437 | 0.600 | 0.597 |
| 1.5 | 0.000 | 0.000 | 0.000 | 0.000 | 0.005 | 0.020 | 0.061 | 0.133 | 0.253 | 0.396 | 0.398 |
| 2 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.047 | 0.156 | 0.294 | 0.297 |
| 3 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.048 | 0.181 | 0.183 |

The map of constant speed of §8.1 satisfies the rule when $\sqrt{1 + κ} ≤ R$: up to the inclination 32.6°, 56.2° and 69.8° for $R$ = 1.5, 2 and 3, and there the entry is zero. Peirce's map has 0.20 to 0.23 from 15° to 90° (§6.3), so for one inclination the cylindrical maps with $R = 2$ are below it up to 75° and above it at 82.6° and 97.5°. The fleet maximum of the table above is the entry at 97.5° of this one: for the maximum, the fleet's cylindrical map can do no better than the best map for its steepest orbit.

**Not measured here.** A re-spacing of Peirce's map in its two square coordinates is admitted by the same rule and keeps what the cylindrical maps give up, the tiling in both axes and the continuity for every inclination; its dispersion under a bound $R$, and whether the dispersion of a conformal optimum falls to first order in $ω$ under such a deformation, are open.

`numerics/conformal/checks/cylindrical_axis_ratio_check.py` computes the capped maps and both tables and stores the maps; `numerics/conformal/checks/cylindrical_classical_check.py` scores the three classical maps of §8.1; `numerics/cylindrical/` holds the programs for the maps without a cap, `numerics/cylindrical/grid_sensitivity/` the comparison of grids, and `numerics/conformal/checks/cylindrical_fleet_check.py` scores the maps without a cap on the same tracks.

## 9. Discussion, limits, conclusion

### 9.1 Discussion

- The decisive design choice is where the unavoidable angle defect is placed. Concentrating it in four points of measure zero (Peirce, Lee) leaves $k$ within a factor of about 2 over 90% of the sphere; carrying it on a cut (August), at the poles (Mercator), or at the poles and a cut (Lagrange) widens that range to a factor of 3.15 to 3.91 and raises $σ_{μ_{\mathrm{area}}}(k)$ from 0.20 and 0.24 to between 0.37 and 0.44 (§6.1).
- Within the four-point family, spreading the points over the sphere (Lee: tetrahedron vertices) is optimal for the area measure (§4) and beats placing them on one great circle (Peirce: equator), 0.20 against 0.24 in $σ_{μ_{\mathrm{area}}}(k)$, and on SSO tracks in the edge-up orientation by about 20% in $σ_{\mathrm{ls}}$ (0.19 vs 0.23). Lee's cone points are not symmetric about the Earth's axis, so its orientation is a design parameter: vertex-up is wrong for polar orbits, edge-up is weak for orbits of 30–55°, and the orientation that suits a mixed fleet is oblique (§7.2).
- Up to 55° inclination Kavrayskiy VII has a lower $σ_{\mathrm{ls}}$ than every conformal map of §6.3 that tiles the plane (0.05 at 30°; 0.15 against 0.17 at 55°), because anisotropy is harmless when all tracks have similar headings; at 65° Lee vertex-up and Lee edge-up are below it (0.16 and 0.20 against 0.21). Kavrayskiy VII and the cylindrical maps degrade as the turning latitude approaches the pole: a track that stops short of the pole drifts east–west at high latitude, where the map stretches longitude. The SSO band lies in that range.
- Conformality makes the speed independent of heading. A cylindrical map has the same speed on the ascending and the descending pass of an orbit by symmetry, and with a free $y$ it is exact for one inclination (§8.1). For the mixed fleet, a cylindrical map without a cap on its axis ratio reaches a fleet mean of 0.095 or a fleet maximum of 0.176 (§8.3), each with a meridian scale that is negligible in a band of high latitude; with the axis ratio at most 2 the values are 0.099 and 0.297, and at most 3, 0.097 and 0.183. The cylindrical map and the conformal tiling are different admissible geometries, neither containing the other: the first scrolls in one axis, covers a band short of the poles and has a bounded anisotropy; the second repeats in two directions, covers the sphere and has a scale independent of heading away from its singular points. Low dispersion does not require conformality, and a result on ±85° says nothing about the poles.
- One functional with three measures covers every score used here. The area measure ranks conformal candidates without an orbit, the occupancy measure needs only the inclinations of a fleet, and the track measure checks both against propagated orbits.
- Both metrics are scale-invariant, and over 24 h, for inclinations of 15° and above, they change little with the node of the orbit for every map of §6.3 but Lee vertex-up (at most 0.004 in $σ_{\mathrm{ls}}$ and 0.01 in $\mathrm{CV_ε}$ across six nodes; up to 0.025 and 0.055 for Lee vertex-up, §2.2), so they can rank projections for an operational fleet from its two-line element sets directly, weighting §6.3 by inclination mix, as §7 does.

### 9.2 Limitations

- Synthetic circular orbits and a spherical Earth in the scale-factor analysis; SGP4 and WGS84 sub-points in the track metric.
- The identification of $σ_{\mathrm{ls}}$ with $σ_μ(k)$ assumes constant ground speed. The neglected term was measured on the case-study fleet only (below 0.005); eccentric orbits were not studied.
- $σ_{\mathrm{ls}}$ and $\mathrm{CV_ε}$ weight every time step equally; a perceptual metric for how an operator reads track motion was not studied.
- The oblique Lee map of §7.2 has a forward map, a tiling and a viewer; it has no inverse map and no module in the application. A non-regular configuration such as M* needs its own Schwarz–Christoffel integral and period lattice, and has none of these.
- The cone-point search is a local method from 23 starts per objective, on a 96 by 96 occupancy quadrature; the agreement of three of the four objectives and of the two-parameter family M supports the fleet optimum without proving it global. Of the optima of this search only the one under the area measure is proved (§4).
- The occupancy kernel of §5 is exact for the ideal measure $μ_i$. A finite track is an empirical measure. Its convergence to $μ_i$ for a function with logarithmic singularities was not bounded. The open interval about $s=23/25$ in §5 has no proved width, and the three sun-synchronous orbits of the fleet still lack identified optima.
- The tiling signatures are compared under the area measure only (§3.2, §4); the minima for p4 and p6 are numerical values whose optimality conditions were checked in floating point only, and $\mathrm{CV_{area}}(k)$ is given for one symmetric placement per signature.
- Cut counts for Peirce depend on the square's orientation and were measured for one central meridian.
- AuthaGraph, the other well-known plane-tiling tetrahedral map, was not measured: its formula is unpublished and it is nearly equal-area, so the scale-factor functional does not apply to it.
- Lee's forward map is numerical quadrature of a Schwarz–Christoffel integral; a Dixon-function closed form exists and was not implemented.

The questions left open are in `open-questions.md`.

### 9.3 Conclusion

The fluctuation of apparent speed on a conformal map is the dispersion of $\ln k$ under a measure: the area for the map alone, the occupancy measure for an orbit, the track for a propagated fleet (§2). A flat map of the whole sphere concentrates an angle defect of $4π$, and the conformal maps that tile the plane seamlessly have one of four signatures of cone points (§3). Under the area measure the regular tetrahedron, Lee's map in any orientation, minimizes the dispersion over all configurations of the four signatures (§4). The area value does not rank fleet objectives: every regular tetrahedron has 0.202, while its fleet mean $σ_{\mathrm{ls}}$ ranges from 0.176 to 0.239 over the three orientations evaluated. For one orbit the answer depends on the inclination (§5): below an effective inclination of 51.15° Mercator's value is the infimum over configurations of four cone points and no such configuration attains it; from there on an optimal configuration exists, identified up to 51.17° and on an open interval about 66.93° by computer-assisted proofs, and open elsewhere. On synthetic orbits the ranking of the named maps changes with the inclination (§6). For the fleet of the case study (§7) the best configuration found is a near-regular tetrahedron with one edge on a meridian and the opposite edge on the equator, which lowers the mean $σ_{\mathrm{ls}}$ by 18% and the maximum by 14% relative to Peirce quincuncial; the minimum of the fleet mean in its two-parameter family is a strict local minimum among all configurations of four cone points, by a computer-assisted proof, and global optimality is not proved. Its regular counterpart, Lee's map in an oblique aspect, is the map recommended among the conformal maps with four cone points (§7.2): it is built, with a forward map on the whole sphere, a hexagonal lattice of translations, the unfolding of tracks and a viewer that pans in both axes, and it lowers the mean and the maximum by 17% and 16% relative to Peirce quincuncial, the map deployed. It has no inverse map and no module in the application, and the near-regular configuration is not built as a map. Where scrolling in one axis, a band short of the poles and a bounded anisotropy are acceptable, a cylindrical map with an optimized ordinate scores lower (§8): with the axis ratio at most 3 it reaches a fleet mean of 0.097 or a fleet maximum of 0.183, on two different maps. Polyhedral conformal nets with more cone points, which lose the tiling and add cuts, and general quasiconformal numerical optimization are not studied here.

## 10. Software

Projections other than Lee's were evaluated through PROJ (≥ 9) via pyproj; Lee's tetrahedral by Gauss–Legendre quadrature of its Schwarz–Christoffel integral in numpy, and in the oblique aspect by the power series of the integral in one chart per vertex. Orbits were propagated with SGP4 (skyfield) and sub-satellite points taken on WGS84. Scale-factor statistics use the closed forms of $k$ where they exist and finite differences of PROJ's forward maps on a 0.25° grid otherwise; the cylindrical maps of §8.3 are found with L-BFGS-B (scipy); the cone-point search uses Nelder–Mead (scipy) and distances to land use Natural Earth 110m land polygons (shapely); figures use matplotlib with Natural Earth 110m coastlines. The occupancy kernel uses adaptive Gauss–Kronrod quadrature and the complex dilogarithm of scipy.

## 11. References

- R. K. Beatson and W. zu Castell (2018). Thinplate splines on the sphere. *SIGMA* 14, 083. https://doi.org/10.3842/SIGMA.2018.083
- H. Cohn and A. Kumar (2007). Universally optimal distribution of points on spheres. *Journal of the American Mathematical Society* 20, 99–148. https://doi.org/10.1090/S0894-0347-06-00546-7
- D. M. Goldberg and J. R. Gott III (2007). Flexion and skewness in map projections of the Earth. *Cartographica* 42 (4), 297–318. https://doi.org/10.3138/carto.42.4.297
- A. J. Graven, A. H. Barr and M. W. Lo (2021). A rapid method for orbital coverage statistics with J2 using ergodic theory. arXiv:2102.03459.
- H. G. Helfenstein (1955). Conformal maps with least distortion. *Canadian Journal of Mathematics* 7, 306–313. https://doi.org/10.4153/CJM-1955-033-9
- K. Kerkovits (2021). Best cylindrical map projections according to the undesirability of angular and areal distortions. *Advances in Cartography and GIScience of the ICA* 3, 8. https://doi.org/10.5194/ica-adv-3-8-2021
- F. L. Markley (2020). Tetrahedral map projection. Note of 24 October 2020. https://fil.github.io/pangea/_file/projections/Tetrahedral-map-projection-with-appendix.5e874c75.pdf
- M. D. McIlroy (2012). Wallpaper maps. Dartmouth College Computer Science Technical Report TR2012-712, revised 2021. https://digitalcommons.dartmouth.edu/cs_tr/353
- J. Milnor (1969). A problem in cartography. *American Mathematical Monthly* 76, 1101–1112.
- H. Miyachi, K. Ohshika and A. Papadopoulos (2026). On the construction of geographical maps: Lagrange, Chebyshev, Darboux and Milnor. arXiv:2607.29263.
- M. A. Petroff (2020). A square equal-area map projection with low angular distortion, minimal cusps, and closed-form solutions. arXiv:2008.13670. https://doi.org/10.1145/3460521
- J. P. Snyder (1981). Map projections for satellite tracking. *Photogrammetric Engineering and Remote Sensing* 47 (2), 205–213.
- J. P. Snyder and P. M. Voxland (1989). An album of map projections. U.S. Geological Survey Professional Paper 1453.
- Y. Soliman, D. Slepčev and K. Crane (2018). Optimal cone singularities for conformal flattening. *ACM Transactions on Graphics* 37 (4), Article 105. https://doi.org/10.1145/3197517.3201367
- M. Troyanov (1986). Les surfaces euclidiennes à singularités coniques. *L'Enseignement Mathématique* 32; the theorem cited is on p. 90.
- G. Wahba (1984). Surface fitting with scattered noisy data on Euclidean d-space and on the sphere. *Rocky Mountain Journal of Mathematics* 14, 281–299.
- A. R. Washburn (undated). Earth coverage by satellites in circular orbit. Lecture notes, Department of Operations Research, Naval Postgraduate School. https://faculty.nps.edu/awashburn/Files/Notes/EARTHCOV.pdf
