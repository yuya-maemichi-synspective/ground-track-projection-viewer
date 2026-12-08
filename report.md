# Map projections for satellite ground tracks: apparent-speed uniformity as a scale-factor problem

Technical note, 2026-12-03.

## Abstract

A ground track drawn on a world map moves at a speed that depends on the projection. We ask which projection makes that apparent speed most uniform across the orbits of a fleet, while keeping each track visually continuous. For conformal projections the question reduces to one functional: the standard deviation of the log scale factor under a probability measure on the sphere, $σ_μ(k)$. The area measure scores the projection alone, an orbit's occupancy measure scores it for one inclination, and the empirical measure of a sampled track gives the measured log-speed dispersion $σ_{\mathrm{ls}}$ up to a ground-speed term, which stays below 0.005 on the case-study fleet. Conformal maps that tile the plane fall into four signatures of cone points, fixed by a vanishing orbifold Euler characteristic. Under the area measure the dispersion of a configuration is a sum of dilogarithms over pairs of cone points, and the regular tetrahedron (Lee's map) is proved to minimize it over all four signatures, at 0.202; the other three signatures cannot go below 0.265, and their minima are 0.286 (proved), 0.299 and 0.305 (numerical). Under an orbit's occupancy measure the same quadratic form holds with a kernel that a Fourier expansion in longitude reduces to a one-dimensional integral, closed for an equatorial orbit. Lee's tetrahedral in edge-up orientation reaches $σ_{\mathrm{ls}}$ 0.19–0.20 for every inclination from 65° up and Peirce quincuncial 0.23, against 0.36 (Kavrayskiy VII) and 0.59 (Mercator) for sun-synchronous orbits. Tuning a pseudocylindrical projection moves the dispersion between inclinations without lowering its mean, and conformal projections without singular points (August, Lagrange) are worse than those with four. Placing the four branch points to minimize the dispersion for a mixed fleet yields a near-regular tetrahedron with one edge on a meridian and the opposite edge on the equator, which is Lee's map in an oblique aspect; on an eleven-satellite fleet it lowers the mean $σ_{\mathrm{ls}}$ by 18% and the maximum by 14% relative to Peirce quincuncial.

## 1. Research question

Given a set of low-Earth orbits with mixed inclinations, which world-map projection

1. keeps every ground track continuous (a single cut family, as few crossings as possible), and
2. minimizes the fluctuation of apparent speed along the tracks,

and is there a projection-intrinsic quantity that predicts (2) without simulating orbits?

Equal-area and overall shape fidelity are not objectives.

## 2. Setup

### 2.1 Apparent speed and its metrics

Let $P$ be the projection and $v$ the ground velocity of the sub-satellite point. The apparent map velocity is $J·v$ with $J$ the Jacobian of $P$. For a track sampled at uniform $Δt$, the apparent speed over step $j$ is $s_j$ = (linear scale of $P$ along the step, at the step's midpoint $p_j$) × (ground arc length of the step) / $Δt$. Evaluating the scale at the midpoint makes $s_j$ well defined for steps that cross a cut of the map.

**Main metric — log-speed dispersion.** $σ_{\mathrm{ls}} = \operatorname{std}\nolimits_j(\ln s_j)$ over all steps, with no exclusion. It is dimensionless and invariant under a change of speed unit or of overall map scale, since either adds a constant to $\ln s$. $e^{σ_{\mathrm{ls}}}$ is the geometric standard deviation of the apparent speed: $σ_{\mathrm{ls}} = 0.23$ means the speed typically sits within a factor 1.26 of its geometric mean. For small dispersion $σ_{\mathrm{ls}}$ approximates the coefficient of variation.

**Secondary metric — excluded CV.** $\mathrm{CV_ε} = \operatorname{std}(s) / \operatorname{mean}(s)$ over the steps whose midpoint lies farther than ε = 1° from every singular point of the projection (branch points; the poles for Mercator, Lagrange and Kavrayskiy VII). The exclusion removes 0.02–0.07% of the steps of a Peirce track.

The plain coefficient of variation is not used along tracks, because the variance of $k$ diverges at a branch point (§3.2).

### 2.2 Orbits

Circular orbits at 500 km, inclinations 0°–97.4°, six RAAN values each, propagated with SGP4 for 24 h at 10 s steps, sub-satellite points on WGS84. Over 24 h and for inclinations of 15° and above, the standard deviation across RAAN is at most 0.004 in $σ_{\mathrm{ls}}$ and 0.01 in $\mathrm{CV_ε}$ for every projection symmetric about the Earth's axis, and for Lee edge-up; a single number per inclination is meaningful. Lee vertex-up, which is not symmetric about the axis, spreads up to 0.025 and 0.055. $σ_{\mathrm{ls}}$ of a Peirce track changes by at most 0.001 between steps of 30 s, 10 s, 2 s and 1 s. A 3 h window is too short: the result then depends on which passes happen to approach a singular point.

### 2.3 Candidates

- Cylindrical / pseudocylindrical: Mercator (benchmark), Kavrayskiy VII, and one-parameter families around it (mixtures with a speed-equalizing x-scale; $\cos^p φ$ meridian spacing), with and without a y-reparameterization $y = \arcsin(\sin φ / \sin i_{\mathrm{ref}})$ that makes a reference orbit's north–south motion linear in time.
- Conformal with singular points: Peirce quincuncial (square, diamond, horizontal arrangements), Adams world-in-a-square I and II, Adams world in a hexagon and the pole-centered regular n-gon family it belongs to, Lee conformal tetrahedral (two orientations).
- Conformal without singular points: August epicycloidal, Lagrange (poles singular).

## 3. Theory

### 3.1 The limit of tuning a pseudocylindrical projection

For $x = g(φ)\,λ$, $y = f(φ)$:

$$\dot{x} = g(φ)\,\dot{λ} + g'(φ)\,\dot{φ}\,λ.$$

The second term scales with absolute longitude, so apparent speed depends on where on the map the track is, whatever orbit-matched $g$ is chosen. Only $g' = 0$ (cylindrical) removes it, and then the first term grows as $1/\cos^2 φ$ along a near-polar track. The y-reparameterization fixes the north–south component exactly but leaves the dominant east–west component untouched. Exact uniformity for even one reference orbit is unattainable in this family.

### 3.2 Conformality and the dispersion functional

For a conformal $P$, $J = k\,R$ with $R$ a rotation and $k$ the scale factor, a positive function on the sphere away from the singular points. The apparent speed is $\lvert J·v \rvert = k\,\lvert v \rvert$, independent of the track's heading, so

$$\ln s = \ln k + \ln \lvert v \rvert.$$

Along a circular orbit the ground speed is nearly constant, and the fluctuation of apparent speed is the fluctuation of $\ln k$ over the places the track visits. This is captured by one functional of a probability measure $μ$ on the unit sphere $S^2$:

$$\mathbb E_μ[f] = \int_{S^2} f \, dμ, \qquad σ_μ(k) = \sqrt{\operatorname{Var}\nolimits_μ[\ln k]} = \inf_{c ∈ \mathbb R} \lVert \ln k - c \rVert_{L^2(μ)}.$$

The infimum is attained at $c = \mathbb E_μ[\ln k]$: $σ_μ(k)$ is the $L^2(μ)$ distance from the log scale field to the constants. Replacing $k$ by $a\,k$ with $a > 0$ shifts $\ln k$ by a constant and leaves $σ_μ$ unchanged, so the overall size of the map does not matter.

Three measures are used.

- **Area.** $dμ_{\mathrm{area}} = dA / (4π)$. $σ_{μ_{\mathrm{area}}}(k)$ is a property of the projection alone; it is the Airy–Kavrayskiy criterion of cartography (root mean square of the log scale factors) centered on its mean.
- **Occupancy.** $μ_i$ is the law of the point at latitude $φ$ with $\sin φ = \sin i \, \sin u$ and longitude $λ$, where the argument of latitude $u$ and $λ$ are independent and uniform. It is the long-run distribution of the sub-satellite point of a circular orbit of inclination $i$ whose track does not repeat. For $i = 0$ it is carried by the equator and is singular with respect to area.
- **Track.** $μ_{\mathrm{track}} = N^{-1} \sum_{j=1}^{N} δ_{p_j}$, the empirical measure of the $N$ sampled points of one track.

The measured dispersion of §2.1 is the same functional applied to $k\,\lvert v \rvert$ under the track measure:

$$σ_{\mathrm{ls}}^2 = σ_{μ_{\mathrm{track}}}(k)^2 + \operatorname{Var}[\ln \lvert v \rvert] + 2 \operatorname{Cov}[\ln k, \ln \lvert v \rvert].$$

On the tracks of §5 the standard deviation of $\ln \lvert v \rvert$ is 0.003–0.007 and $σ_{\mathrm{ls}}$ differs from $σ_{μ_{\mathrm{track}}}(k)$ by at most 0.005 (§5.2). Over a window long enough for the passes to spread in longitude, $μ_{\mathrm{track}}$ approaches $μ_i$, and for high inclinations the values come close to the area value (§4.4). The scale-factor field therefore predicts the dispersion without propagating an orbit.

**Integrability.** Near a branch point of ramification 2 at distance $r$, $k ≈ C\,r^{-1/2}$ and $\ln k = -\tfrac12 \ln r + O(1)$. The functional needs $\ln k ∈ L^2(μ)$.

- Under the area measure, $\int \ln^2 r \; r \, dr$ converges.
- Under $μ_i$ it converges for every $i$: along a curve through the branch point, $\int \ln^2 s \, ds$ converges, which covers the equatorial orbit on a map with equatorial branch points; and the density of $μ_i$, which grows as the inverse square root of the distance to the turning parallel, remains integrable against $\ln^2 r$.
- Under an empirical measure the value is finite unless a sample lies exactly on a branch point, where $\ln k$ is infinite. A track has probability zero of such a hit, but a regular quadrature grid can produce one, so sample points are kept off the branch points (§5.2).

**Why not the coefficient of variation.** $k^2$ behaves as $1/r$. Under the area measure $\int r^{-1} \, r \, dr$ converges and $\mathrm{CV_{area}}(k) = \mathrm{std_{area}}(k) / \mathrm{mean_{area}}(k)$ exists; it is reported next to $σ_{μ_{\mathrm{area}}}(k)$ in §4. Along a curve through a branch point $\int s^{-1} \, ds$ diverges logarithmically, and for a pass at distance $b$ the integral grows as $\ln(1/b)$, so the sample variance of $k$ along a track is dominated by the closest approach in the window. Under a smooth occupancy density the variance of $k$ exists but $k^2$ has a tail $\Pr(k^2 > t) ∝ t^{-2}$, too heavy for a stable estimate from one window. In a 24 h window, a pass within 0.006° of a Peirce singular point raised the plain CV of an 82.6° track from 0.31 to 0.54 while $σ_{\mathrm{ls}}$ moved by less than 0.01. $\mathrm{CV_ε}$ restores a finite, stable value by excluding the neighbourhood of the singular points.

### 3.3 Where the scale variation must go

Let $g$ be the metric of the unit sphere and $\tilde{g} = k^2 g$ the pullback of the Euclidean metric under a conformal projection. Take the Laplace–Beltrami operator with the sign $Δ_g = \operatorname{div} \operatorname{grad}$, which is $\partial_x^2 + \partial_y^2$ in the plane. Gaussian curvature transforms under a conformal change of metric as

$$\tilde{K} = k^{-2}\,(K - Δ_g \ln k).$$

At a regular point $K = 1$ and $\tilde{K} = 0$, so

$$Δ_g \ln k = 1.$$

The pulled-back metric is flat, and the log scale field is not harmonic. The harmonic function is $\ln \lvert P'(z) \rvert = \ln k + \ln ρ$, in a local conformal coordinate $z$ with $g = ρ^2 \lvert dz \rvert^2$, wherever $P$ is holomorphic in $z$ with non-zero derivative.

The integral of $Δ_g f$ over the closed sphere is zero for every smooth $f$, while the right-hand side integrates to $4π$. So $\ln k$ cannot be smooth on the whole sphere, and the singular points must balance the $4π$; this is the Gauss–Bonnet budget. At a point where the sphere's full angle appears on the map as an angle $θ$, $\ln k = (θ/2π - 1) \ln r + O(1)$ in the distance $r$, and since $Δ \ln r = 2π\,δ_0$ in the plane the point contributes $(θ - 2π)\,δ$, with $δ$ the unit point mass with respect to the area element $dA$. A cone point of order $e$ has $θ = 2π/e$ and contributes $-2π\,(1 - 1/e)$. A branch point of ramification 2 contributes $-π$, and four of them balance the budget:

$$Δ_g \ln k = 1 - π \sum_{j=1}^{4} δ_{A_j}.$$

Mercator has $\ln k = -\ln r + O(1)$ at each pole, a contribution of $-2π$ per pole. This is the case $θ = 0$: a cylindrical end of the map, where $k$ is unbounded, and no cone point of finite angle. A point of angle excess, $θ > 2π$, enters with the opposite sign and has $k = 0$; the corners of the polygons of §4.3 with five or more sides are of this kind.

How the $4π$ is divided is the design freedom: two points of weight $2π$ (Mercator), four of weight $π$ (Peirce, Lee), or more, smaller ones (polyhedral conformal nets: cube, octahedron, icosahedron), which flatten $k$ further but multiply cuts.

### 3.4 Which maps tile the plane

In this note a map tiles the plane when it inverts a quotient: a wallpaper group $Γ$ of orientation-preserving isometries acts on the plane, the quotient of the plane by $Γ$ is the sphere, and the projection identifies the sphere conformally with that quotient. Neighbouring copies of the map are then related by elements of $Γ$, and a track continues across every edge.

The quotient is an orbifold $\mathcal{O}$: the sphere with $n$ cone points of integer orders $e_j ≥ 2$, each locally a disk divided by the rotation group of order $e_j$. In the flat metric the cone angle is $θ_j = 2π/e_j$, so a cone point of order $e$ shows the sphere's full angle as 360°/$e$, with $k \sim r^{1/e - 1}$. The orbifold Euler characteristic is

$$χ_{\mathrm{orb}}(\mathcal{O}) = χ(S^2) - \sum_{j=1}^{n} (1 - 1/e_j) = 2 - \sum_{j=1}^{n} (1 - 1/e_j),$$

and the orbifold Gauss–Bonnet theorem reads $\int_{\mathcal{O}} K \, dA = 2π\,χ_{\mathrm{orb}}(\mathcal{O})$, with $K$ and $dA$ taken away from the cone points. A flat orbifold therefore has $χ_{\mathrm{orb}} = 0$, which is $\sum_j (2π - θ_j) = 4π$, the budget of §3.3. As a condition on the orders it reads

$$\sum_{j=1}^{n} \frac{1}{e_j} = n - 2.$$

Each term is at most $1/2$, so $n ≤ 4$. The left side is positive for $n ≥ 1$, and $n = 0$ gives $χ_{\mathrm{orb}} = 2$, so $n ≥ 3$. For $n = 4$ every order is 2. For $n = 3$ with $a ≤ b ≤ c$, the equation $1/a + 1/b + 1/c = 1$ forces $a ≤ 3$: $a = 3$ gives $(3, 3, 3)$, and $a = 2$ gives $(2, 3, 6)$ or $(2, 4, 4)$. The arithmetic yields the possible signatures; that they are realized by the wallpaper groups p2, p3, p4 and p6 is the classification of Euclidean orbifolds, taken as known here. The translation group p1 is excluded because its quotient is a torus.

| group | cone points | lattice | realizations | σ_area(k) | CV_area(k) | minimum of σ_area(k) |
|---|---|---|---|---|---|---|
| p2 (2222) | 2, 2, 2, 2 | any | Peirce (square), Lee tetrahedral (hexagonal), Guyou | 0.240 / 0.202 | 0.33 / 0.30 | 0.202 |
| p3 (333) | 3, 3, 3 | hexagonal | Dixon-function triangle map | 0.286 | 0.50 | 0.286 |
| p4 (442) | 4, 4, 2 | square | — | 0.373 | 0.64 | 0.299 |
| p6 (632) | 6, 3, 2 | hexagonal | — | 0.380 | 0.75 | 0.305 |

Three roles are distinct. The signature decides admissibility, the positions of the cone points on the sphere are the design variables, and $σ_μ(k)$ is the objective. $χ_{\mathrm{orb}} = 0$ says nothing about which signature or which placement has the lowest dispersion. The columns σ_area(k) and CV_area(k) are computed from the closed-form scale factors for one symmetric placement per signature: Peirce and Lee for p2; three points 120° apart on the equator for p3; the order-4 points at the poles and the order-2 point on the equator for p4; the points of order 6 and 3 at the poles and the order-2 point on the equator for p6. σ_area(k) is $σ_{μ_{\mathrm{area}}}(k)$, the primary functional, from a quadrature of $\ln k$ on an equal-area grid of 2000 by 4000 nodes. CV_area(k) is secondary. At a cone point of order $e$, $k^2 \sim r^{2/e - 2}$ is integrable over area for every finite order, so CV_area(k) exists, but a regular grid converges only as the cell size to the power $2/e$; the moments of $k$ are therefore integrated in polar coordinates adapted to each cone point. Along a track the same moments need not exist (§3.2). The last column is the minimum of σ_area(k) over all placements of the signature (§3.6). It is proved for p2 and p3, where the Lee and the equatorial placements attain it, and numerical for p4 and p6. Under the area measure p2 has the lowest dispersion of the four signatures, which is proved without the numerical values. The signatures were not compared under occupancy measures.

For p2 the torus $T^2$, the plane modulo the translation lattice, is a degree-two orbifold cover of the sphere with signature $(2, 2, 2, 2)$, so $χ(T^2) = 2\,χ_{\mathrm{orb}} = 0$; the underlying branched map satisfies Riemann–Hurwitz as $0 = 2·2 - 4$. Peirce is the square-lattice member of p2 and Lee's tetrahedral map its hexagonal-lattice member.

The classification covers quotients by orientation-preserving wallpaper groups with the sphere as underlying space. It does not cover every picture that repeats: cylindrical projections tile in one axis ($x = λ$), pseudocylindrical ones tile in none, since adjacent copies touch only at the equator, and a map whose outline tiles while its edges do not match as a map, such as Adams's hexagon (§4.3), is outside it.

**Cuts.** A Peirce track crosses the square's edges about 2.5 times per orbit; a single-meridian cut is crossed once. Peirce tiles the plane with 180°-rotated copies of the square, Lee with triangles; in a tiled, scrollable view no splitting is needed and tracks are continuous everywhere. Non-tiling candidates keep a hard boundary.

### 3.5 The four-branch-point family: closed form and objectives

The p2 family is parameterized by the positions of its four branch points $A = (A_1, \ldots, A_4)$ on the sphere. Peirce (four points on the equator, 90° apart) and Lee (the vertices of a regular tetrahedron) are two members. In a stereographic coordinate the derivative of the map is $\prod_j (ζ - a_j)^{-1/2}$, and the stereographic factor cancels against the chordal form of $\lvert ζ - a_j \rvert$, which leaves

$$\ln k_A(p) = -\tfrac14 \sum_{j=1}^{4} \ln(2 - 2\,p·A_j) + C,$$

where $2 - 2\,p·A_j$ is the squared chordal distance from $p$ to $A_j$. The formula is invariant under rotations of the sphere and needs no integral, so $σ_μ(k_A)$ can be minimized directly over the eight coordinates of $A$.

The closed form solves the curvature equation of §3.3. A function $f$ of $t = p·A_j$ alone has $Δ_g f = \frac{d}{dt}\big((1 - t^2)\,f'(t)\big)$, which gives $Δ_g \ln(2 - 2t) = -1$ away from $A_j$. Near $A_j$, $\ln(2 - 2t) ≈ 2 \ln r$, so in the sense of distributions

$$Δ_g \ln(2 - 2\,p·A_j) = -1 + 4π\,δ_{A_j}.$$

Summing the four terms with the factor $-\tfrac14$ returns $Δ_g \ln k_A = 1 - π \sum_j δ_{A_j}$. Equivalently $\ln k_A = -π \sum_j G(\cdot, A_j) + C$, where $G(p, q) = \frac{1}{4π} \ln(2 - 2\,p·q)$ is a Green's function of the sphere, $Δ_g G(\cdot, q) = δ_q - 1/(4π)$. Two solutions with the same singular points differ by a function harmonic on the whole sphere, hence by a constant. The four points therefore determine $k_A$ up to the overall scale, which $σ_μ$ ignores (§3.2).

For a fleet of $n$ satellites with measures $μ_1, \ldots, μ_n$ (occupancy or track), two objectives are used:

$$F_{\mathrm{mean}}(A) = \frac1n \sum_{j=1}^{n} σ_{μ_j}(k_A), \qquad F_{\max}(A) = \max_j \, σ_{μ_j}(k_A).$$

Neither equals the dispersion under the mixture $\bar{μ} = n^{-1} \sum_j μ_j$. The variance under $\bar{μ}$ is the mean of the per-satellite variances plus the variance of the per-satellite means $\mathbb E_{μ_j}[\ln k_A]$, so $σ_{\bar{μ}}$ also penalizes satellites that move at different typical speeds on the map. $F_{\mathrm{mean}}$ and $F_{\max}$ score each satellite's own uniformity.

**Worked case.** On the equator the product of the chordal distances to Peirce's four branch points is $2\,\lvert \sin 2λ \rvert$, so $\ln k = -\tfrac12 \ln \lvert 2 \sin 2λ \rvert + C$ and

$$σ_{μ_0}(k_{\mathrm{Peirce}}) = \frac{π}{4\sqrt{3}} ≈ 0.453,$$

the largest value in Peirce's column of §4.4.

### 3.6 Minimizers under the area measure

For cone points $A_1, \ldots, A_n$ of orders $e_j$ put $α_j = 1 - 1/e_j$, so that $\sum_j α_j = 2$ (§3.4). By superposition of the Poisson equation of §3.3, $\ln k_A = -\sum_j \frac{α_j}{2} \ln(2 - 2\,p·A_j) + C$, which for p2 is the closed form of §3.5. Under the area measure the dispersion is a sum over pairs of cone points:

$$σ_{μ_{\mathrm{area}}}(k_A)^2 = 1 - \frac{π^2}{6} + \frac{π^2}{24} \sum_j α_j^2 + \frac12 \sum_{j<l} α_j α_l\,\mathrm{Li_2}\!\left(\frac{1 + A_j·A_l}{2}\right),$$

with $\mathrm{Li_2}(x) = \sum_{n ≥ 1} x^n / n^2$ the dilogarithm. The companion note `ground-track-area-covariance-kernel.md` derives the formula from the covariance of the Green's function of §3.5 and checks it numerically. Only the pair sum depends on the positions.

**Equal weights.** In p2 and p3 all $α_j$ are equal, and the minimizer follows from Jensen's inequality. Since $\sum_{j<l} A_j·A_l = \frac12\big(\lvert \sum_j A_j \rvert^2 - n\big) ≥ -\frac{n}{2}$, the pair products have mean at least $-\frac{1}{n - 1}$. The function $t \mapsto \mathrm{Li_2}\big(\frac{1 + t}{2}\big)$ is increasing and strictly convex on $[-1, 1]$, because the power series of $\mathrm{Li_2}$ has positive coefficients. The pair sum is therefore smallest exactly when every pair product equals $-\frac{1}{n - 1}$.

- p2, $n = 4$: the regular tetrahedra, in any orientation, are the minimizers and the only ones, with $σ_{μ_{\mathrm{area}}} = \sqrt{1 - \frac{π^2}{8} + \frac34\,\mathrm{Li_2}(\tfrac13)} ≈ 0.2024$. Peirce has $\sqrt{1 - \frac{π^2}{12} - \frac{\ln^2 2}{4}} ≈ 0.2396$.
- p3, $n = 3$: the equilateral triangles on a great circle are the minimizers, with $σ_{μ_{\mathrm{area}}} = \sqrt{1 - \frac{π^2}{9} + \frac23\,\mathrm{Li_2}(\tfrac14)} ≈ 0.2860$.

**Across signatures.** Let $Q = \sum_j α_j^2$. Because $\sum_{j<l} α_j α_l\,A_j·A_l = \frac12\big(\lvert \sum_j α_j A_j \rvert^2 - Q\big) ≥ -\frac{Q}{2}$, $\sum_{j<l} α_j α_l = \frac{4 - Q}{2}$ and $\mathrm{Li_2}(x) ≥ x$ on $[0, 1]$,

$$\frac12 \sum_{j<l} α_j α_l\,\mathrm{Li_2}\!\left(\frac{1 + A_j·A_l}{2}\right) ≥ \frac14 \sum_{j<l} α_j α_l\,(1 + A_j·A_l) ≥ \frac12 - \frac{Q}{4},$$

and therefore

$$σ_{μ_{\mathrm{area}}}(k_A)^2 ≥ \frac32 - \frac{π^2}{6} + \left(\frac{π^2}{24} - \frac14\right) Q.$$

| signature | weights α | Q | lower bound on σ_area(k) | minimum of σ_area(k) |
|---|---|---|---|---|
| p2 (2222) | 1/2, 1/2, 1/2, 1/2 | 1 | not needed | 0.2024 (proved) |
| p3 (333) | 2/3, 2/3, 2/3 | 4/3 | 0.2647 | 0.2860 (proved) |
| p4 (442) | 3/4, 3/4, 1/2 | 11/8 | 0.2771 | 0.2991 (numerical) |
| p6 (632) | 5/6, 2/3, 1/2 | 25/18 | 0.2811 | 0.3047 (numerical) |

Every configuration of p3, p4 or p6 has a dispersion above the p2 minimum. The comparison can be made without evaluating the dilogarithm: $\mathrm{Li_2}(\tfrac13) ≤ \tfrac13 + \tfrac14 \sum_{m ≥ 2} 3^{-m} = \tfrac38$ puts the squared p2 minimum below $\tfrac{41}{32} - \tfrac{π^2}{8}$, and this is smaller than the p3 bound $\tfrac76 - \tfrac{π^2}{9}$ exactly when $π^2 > 8.25$. The regular tetrahedron is therefore the minimizer of $σ_{μ_{\mathrm{area}}}$ over all configurations of all four signatures. Jensen's inequality with the pair weights $α_j α_l$ sharpens the bound to $1 - \frac{π^2}{6} + \frac{π^2}{24} Q + \frac{4 - Q}{4}\,\mathrm{Li_2}\big(\frac{2 - Q}{4 - Q}\big)$, which is the minimum itself for p2 and p3 and gives 0.2953 for p4 and 0.2984 for p6. Both exceed the p3 minimum, so the minima are ordered p2 < p3 < p4, p6; the order of p4 and p6 rests on their numerical minima.

**Unequal weights.** For p4 and p6 the pair sum depends on the three points through their Gram matrix $B_{jl} = A_j·A_l$, which ranges over the positive semidefinite matrices with unit diagonal, a convex compact set. The pair sum is strictly convex in the three off-diagonal entries, so the optimal Gram matrix is unique, and the optimal placement is unique up to rotation and reflection. Three properties of it are proved:

- It is singular. At a positive definite $B$ all three off-diagonal entries can be lowered, and the pair sum falls with them. The three points therefore lie on one great circle.
- The points are distinct. A coincident pair alone contributes $α_j α_l\,π^2/6$ to $\sum_{j<l} α_j α_l\,\mathrm{Li_2}$, at least 0.617 for p4 and 0.548 for p6, more than the whole sum at the configurations below (0.338 and 0.333).
- For p4 the order-2 point is equidistant from the two order-4 points, because exchanging those two leaves the problem unchanged and the optimum is unique.

The minima themselves are numerical. Minimization from 60 random starts, all reaching the same value, gives 0.2991 for p4, with the order-4 points 136.4° apart and each 111.8° from the order-2 point, and 0.3047 for p6, with separations of 136.5° between the points of order 6 and 3, 120.6° between those of order 6 and 2, and 102.9° between those of order 3 and 2. An independent solution of the convex problem in the Gram entries agrees, and the optimality conditions of the convex problem hold at these configurations to a residual of 1e-8. Those conditions were not solved exactly, so the two values are not proved minima.

In summary, under the area measure the regular tetrahedron is the proved minimizer over all four signatures, the p3 minimum is proved and lies below every p4 and p6 configuration, and the p4 and p6 minima are numerical. The arguments rest on the rotation invariance of the area measure. Occupancy measures are invariant only under rotation about the Earth's axis; §3.7 gives their kernel, and the fleet optimum of §5.2 remains a numerical result.

### 3.7 The kernel under an occupancy measure

The dispersion of a configuration is a quadratic form in its cone-point weights under any measure: $σ_μ(k_A)^2 = \frac14 \sum_{j,l} α_j α_l\,K_μ(A_j, A_l)$, where $K_μ(a, b)$ is the covariance under $μ$ of $\ln(2 - 2\,p·a)$ and $\ln(2 - 2\,p·b)$. Under the area measure $K$ depends on $a·b$ alone (§3.6). An occupancy measure is symmetric about the Earth's axis $z$ only, $dμ = dρ(x)\,\frac{dλ}{2π}$ with $x = p·z$, and a Fourier expansion in longitude reduces its kernel to an integral over $x$. For a cone point $a$ of longitude $λ_a$ and $y_a = a·z$, put

$$C_a(x) = 1 - x y_a + \lvert x - y_a \rvert, \qquad r_a(x) = \frac{\sqrt{(1 - x^2)(1 - y_a^2)}}{C_a(x)}.$$

Then $\ln(2 - 2\,p·a) = \ln C_a - 2 \sum_{n ≥ 1} \frac{r_a^n}{n} \cos\big(n\,(λ - λ_a)\big)$, and

$$K_μ(a, b) = \operatorname{Cov}\nolimits_ρ[\ln C_a, \ln C_b] + 2 \int \operatorname{Re} \mathrm{Li_2}\!\big(r_a r_b\,e^{\mathrm{i}(λ_a - λ_b)}\big)\,dρ(x).$$

The first term is the covariance of the means around each parallel, the second the mean of the covariances around each parallel. For a circular orbit of inclination $i$, $x = \sin i\,\sin u$ with $u$ uniform. In the Mercator ordinate $η = \operatorname{artanh} x$, $r_a = e^{-\lvert η - η_a \rvert}$: two cone points interact through their longitude difference mainly on the parallels between them.

For an equatorial orbit $ρ$ is a point mass at $x = 0$ and the kernel is closed:

$$K_{μ_0}(a, b) = 2 \operatorname{Re} \mathrm{Li_2}\!\big(e^{-\lvert η_a \rvert - \lvert η_b \rvert + \mathrm{i}(λ_a - λ_b)}\big).$$

For Peirce it returns $σ^2 = π^2/48$, the worked case of §3.5.

Cone points at the poles give closed forms at every inclination. With $ι = \min(i, 180° - i)$ and $q = \tan(ι/2)$, $K_{μ_i}(z, z) = 2\,\mathrm{Li_2}(q^2)$ and $K_{μ_i}(z, -z) = 2\,\mathrm{Li_2}(-q^2)$. Mercator, whose poles are cylindrical ends of weight $α = 1$ (§3.3), is the quadratic form of these two points, and the duplication identity of the dilogarithm gives

$$σ_{μ_i}(k_{\mathrm{Mercator}}) = \sqrt{\tfrac12\,\mathrm{Li_2}\big(\tan^4\tfrac{ι}{2}\big)},$$

which is $ι^2 / (4\sqrt{2})$ to leading order near the equator and $π / (2\sqrt{3})$ on a polar orbit. Each self-term is of second order in $ι$ and the negative pair term cancels that order: diagonal entries alone do not rank configurations.

Two consequences separate this from the area theory. The diagonal $K_μ(a, a)$, equal to 1 everywhere under the area measure, depends on the latitude of the cone point: under $μ_{82.6°}$ it rises from 0.72 on the equator to 2.04 at the pole, and under $μ_{45°}$ it falls from 1.17 at 30–45° to 0.36 at the pole. Beyond the turning latitude, the highest latitude the track reaches, it decreases toward the pole at every inclination; at the turning latitude it is continuously differentiable with a negative slope and has no second derivative. At the equator its curvature is $-2 + \frac{4}{π s}\big[2 \ln(4s) - \mathbb E \ln(1 + \lvert x \rvert)\big]$ with $s = \sin ι$, which changes sign exactly once, at $ι_\ast ≈ 21.79°$: for flatter orbits the equator is a local maximum of the diagonal, for steeper ones a local minimum flanked by two local maxima that leave it as $\sqrt{ι - ι_\ast}$. As the orbit approaches polar, a local maximum lies just below the turning latitude, at a Mercator distance $π^2/(8β^2)$ to leading order, with $β = \operatorname{artanh} s$. These are the same maximum: for a non-equatorial and non-polar orbit the diagonal has, between the equator and the turning latitude, no stationary point when $ι ≤ ι_\ast$ and exactly one, a nondegenerate maximum, when $ι > ι_\ast$, and none beyond the turning latitude. For $ι ≤ ι_\ast$ the diagonal therefore decreases from the equator to the poles; for $ι > ι_\ast$ its maximum is on the two parallels at that latitude, and at every inclination its minimum is the smaller of its equatorial value and its polar value $2\,\mathrm{Li_2}(\tan^2(ι/2))$. The equatorial value decreases strictly with inclination and the polar value increases, so they cross exactly once, at $ι_{\mathrm g} ≈ 62.61°$, with $ι_\ast < ι_{\mathrm g}$: the minimum of the diagonal is at the poles for flatter orbits and on the equator for steeper ones. The two inclinations mark different things, the first a change in the number of stationary latitudes, the second a crossing of the values at two minima. And the pair term depends on two latitudes and a longitude difference, so the Jensen argument of §3.6 has no counterpart. Its dependence on the longitude difference $θ$ at fixed latitudes is settled: it decreases strictly on $(0, π)$ and is strictly convex in $\cos θ$, though not in $θ$. It follows that for cone points of equal weight on one parallel the optimal longitudes are the regular triangle for three points and the square for four, under every axisymmetric measure. Peirce's four points are therefore optimal among p2 configurations with all cone points on the equator, at every inclination and for every fleet; the gain of the oblique configurations of §5.2 comes from leaving the equator. Against that, the second variation of the configuration variance at Peirce's square is known in closed form. The eigenvalue that decides stability belongs to the direction that moves the four points alternately north and south, and is $\frac14 Λ(s)$ with $Λ(s) = -2 + \frac{2 \ln(16 s) - 4\,\mathbb E \ln(1 + \lvert x \rvert)}{π s} + \frac{2s}{π}$. $Λ$ has exactly two zeros, at effective inclinations (the inclination or its supplement, whichever is smaller) 5.34° and 43.98°: modulo rotation in longitude the square is a strict local minimum between them and a saddle outside. The fourth variation along the same direction is also explicit, negative at the lower zero and positive at the upper one. At 43.98° the square therefore loses stability in a supercritical pitchfork: just above it, configurations with the points alternately at latitudes $\pm 7.67°\,\sqrt{(ι - 43.98°)/1°}$, to leading order, are strict local minima with a smaller variance. At 5.34° the bifurcation is subcritical. Both statements are local. The family through which the square loses stability, two rings of two opposite points at latitudes ±φ on meridians at right angles, runs from Peirce at φ = 0 to Mercator as the rings reach the poles; its variance has a closed form, decreases strictly once the rings are beyond the turning latitude, and tends to that of Mercator. The stationary points of the family with separated rings are counted for every inclination: none below 5.34°; one, a maximum, from 5.34° to 43.98°; two, a minimum followed by a maximum, above 43.98°; and only the minimum for the polar orbit. The count is by hand up to 19.47° and rests on interval arithmetic beyond. Each kind forms one smooth branch. The minima are nondegenerate strict local minima against all perturbations of the four cone points, modulo rotation, at every inclination above 43.98°; this also rests on interval arithmetic. Numerically, on the branch of minima the rings rise to 35.90° for the polar orbit, within 0.64° of Lee edge-up: at 82.6° the dispersion is 0.185 against 0.229 for Peirce. The infimum of the variance over the family is the smaller of the Mercator limit and the variance of one member of the family, the square up to 43.98° and the minimum above. There is exactly one inclination, between 54.58° and 56.10° and numerically 55.99°, below which the infimum is the Mercator limit and is not attained, and from which on it is attained at the minimum; this too rests on interval arithmetic. Between 43.98° and that inclination the minimum is a local minimum of the family whose variance is above that of Mercator. For the mean over a fleet the same holds with $Λ_{\mathrm{fleet}} = \frac{1}{2n} \sum_j Λ(s_j)/σ_j$. Over all p2 configurations for a single inclination, collisions of cone points included, the configurations that minimize the variance are classified: Mercator, as a limit, or p2 configurations with four distinct cone points. Up to 46.05° the infimum of the variance is the Mercator limit and no p2 configuration attains it. From 51.17° on an optimal p2 configuration exists: p2 configurations outside the two-ring family, with two cone points on the equator and two near latitudes ±68° to ±70° on the opposite meridian, have a smaller variance than Mercator from there up to the inclination of the two-ring family named above, where the minimum of the two-ring family takes over the comparison. Such configurations form a two-parameter family whose variance is convex in suitable variables; it has one minimizer at each inclination, a stationary point among all p2 configurations, whose cap points reach the poles at 64.58°. That minimizer is a strict local minimum among all p2 configurations from 21.17° on, where two mirror-image branches of asymmetric local minima split off towards lower inclinations, and its variance is below Mercator's from an inclination between 51.08° and 51.17° up to the polar orbit and below the infimum of the two-ring family up to an inclination between 70.05° and 70.74°, above which the order is reversed. So no member of the two-ring family is optimal below 70.05°. A third family, with one cone point at a pole and three on a parallel on the other side of the equator, 120° apart, has a stationary member among all p2 configurations whose variance is above Mercator's up to 51.44° and below it at 51.73°; numerically it is a strict local minimum, below the minimizer of the second family from 53.71° on and below the minimum of the two-ring family up to 77.17°, so that the smallest variance known belongs to Mercator up to 51.15°, to the second family up to 53.71°, to the third up to 77.17° and to the two-ring family above. Each of the three families contains the regular tetrahedron, in three orientations to the axis of the orbit. A numerical search over p2 configurations between 38.3° and 81.9° finds no further kind of local minimum that could be optimal. Which configuration is optimal at a given inclination is not known. Between 46.05° and 51.15° the existence is open: it holds exactly if some p2 configuration has a variance no larger than Mercator's. The identity of the optimal configuration is open at every inclination; these statements rest on interval arithmetic, except that the first range is proved by hand up to 17.45°. The reduction, the equatorial formula, the polar formulas, the behaviour of the diagonal at and beyond the turning latitude, its local behaviour at the equator, the near-polar maximum, the count of its stationary points and the location of its minimum are proved; for other points and inclinations the kernel is a one-dimensional quadrature. Seven companion notes give the derivations and the validation: `ground-track-occupancy-covariance-kernel.md` for the kernel and the pair terms, `ground-track-kernel-diagonal.md` for the diagonal as a function of latitude, `ground-track-configuration-theory.md` for the arrangements of cone points and the local theory of Peirce's square, `ground-track-two-ring-family.md` for the two-ring family as a whole, `ground-track-coincident-cone-points.md` for configurations with coincident cone points and the existence of an optimum, `ground-track-equatorial-pair-family.md` for the family with two cone points on the equator and two on the opposite meridian, `ground-track-equatorial-pair-symmetry-breaking.md` for the branches of stationary points that leave that family, `ground-track-pole-triangle-family.md` for the family with one cone point at a pole and three on a parallel, `ground-track-fleet-optimum.md` for the two fleet objectives on the family of §5.2, and `ground-track-global-attainment.md` for the range of Mercator up to 46.05° and the state of the range from there to 51.15°, with the search. No global optimum under an occupancy measure is established.

## 4. Results

All numbers in this section are from synthetic circular orbits; §5 applies the same measures to an operational fleet.

### 4.1 Pseudocylindrical tuning

Three orbits (97.4° at 560 km, 51.6° at 420 km, 30° at 500 km), 24 h each, and 94 members of two families $x = \tfrac32\,λ\,g(φ)$ around Kavrayskiy VII: A(a), $g = (1 - a)\,g_K + a\,g_U$, where $g_K$ is Kavrayskiy's meridian spacing and $g_U$ the spacing that equalizes the east–west rate of a 97.4° reference orbit; and B(p), $g = \sqrt{1/3}\,\cos^p φ$. Each member is taken with $y = φ$ and with the y-reparameterization of §2.3. σ_ls / CV over all steps:

| map | 97.4° | 51.6° | 30° | mean |
|---|---|---|---|---|
| Kavrayskiy VII | 0.367 / 0.532 | 0.136 / 0.138 | 0.054 / 0.054 | 0.186 / 0.241 |
| Kavrayskiy VII, y linear in time | 0.371 / 0.538 | 0.134 / 0.136 | 0.053 / 0.053 | 0.186 / 0.243 |
| g_U, y linear in time | 0.333 / 0.340 | 0.379 / 0.371 | 0.230 / 0.221 | 0.314 / 0.311 |
| lowest mean σ_ls: B(0.3), y = φ | 0.358 / 0.511 | 0.137 / 0.139 | 0.053 / 0.053 | 0.183 / 0.234 |
| lowest 97.4° σ_ls: A(0.65), y linear in time | 0.252 / 0.274 | 0.296 / 0.294 | 0.163 / 0.159 | 0.237 / 0.242 |
| lowest maximum σ_ls: A(0.50), y = φ | 0.259 / 0.287 | 0.261 / 0.259 | 0.136 / 0.134 | 0.219 / 0.227 |

Tuning moves the dispersion between inclinations and leaves its mean in place: the lowest mean in either family is 0.183 against 0.186 for Kavrayskiy VII. The SSO track can be brought from 0.37 down to 0.25–0.26 only by raising the 51.6° track from 0.14 to 0.26–0.30 and the 30° track from 0.05 to 0.14–0.16. The y-reparameterization alone changes nothing (0.371 against 0.367), because the dominant term is east–west (§3.1).

### 4.2 Scale-factor statistics (propagation-free)

Numerical Jacobian on a 0.5° grid; σ_area(k) is $σ_{μ_{\mathrm{area}}}(k)$. For Lee and Peirce the values come from the closed form, with the moments of $k$ integrated in polar coordinates adapted to the branch points as in §3.4. The 0.5° grid gives CV_area(k) of 0.29 and 0.32 for them, so grid values of CV_area(k) for the other maps with singular points can run low by as much or more.

| projection | CV_area(k) | σ_area(k) | k / k_p5 at p5 / p50 / p95 |
|---|---|---|---|
| Lee conformal tetrahedral | 0.30 | 0.20 | 1.00 / 1.10 / 2.35 |
| Peirce quincuncial | 0.33 | 0.24 | 1.00 / 1.17 / 1.92 |
| August epicycloidal | 0.49 | 0.44 | 1.07 / 2.12 / 5.50 |
| Lagrange | 0.57 | 0.37 | 0.53 / 0.89 / 4.02 |
| Adams world-in-a-square II | 0.61 | — | 0.53 / 0.92 / 4.01 |
| Adams world-in-a-square I | 0.66 | — | 0.53 / 0.83 / 3.83 |
| Mercator | 1.31 (latitudes below 85°) | 0.42 | 1.00 / 1.41 / 12.75 |

### 4.3 Pole-centered conformal polygons

Mapping the sphere conformally onto a regular n-gon with a pole at the center places $n$ branch points of ramification 2 at the edge midpoints (on the equator) and sends the other pole to the $n$ corners with total angle n·(180° − 360°/n). The corner is regular only for $n = 4$; for $n = 3$ it is a branch point, for $n ≥ 5$ it has angle excess and the scale factor vanishes there. The scale factor has the closed form

$$k ∝ \frac{\lvert 1 - ζ^n \rvert^{-1/2}}{1 + \cos θ},$$

with $ζ$ the stereographic coordinate from the central pole and $θ$ the angular distance from it.

| n | 3 | 4 (Peirce) | 5 | 6 (Adams hexagon) | 8 |
|---|---|---|---|---|---|
| CV_area(k) | 0.36 | **0.33** | 0.42 | 0.51 | 0.63 |
| k_p95 / k_p5 | 3.8 | 1.9 | 6.4 | 22 | 268 |

Peirce is the minimum of this family. A regular hexagon tiles the plane, but Adams's hexagonal map does not tile as a map: its edges are not mirror images of one meridian, and six points of order 2 with a 720° corner are none of the four signatures of §3.4.

### 4.4 Apparent-speed dispersion by inclination (24 h, mean over six RAAN values)

Log-speed dispersion σ_ls:

| i [°] | Lee edge-up | Lee vertex-up | Peirce | August | Lagrange | Kavrayskiy VII | Mercator |
|---|---|---|---|---|---|---|---|
| 0 | 0.03 | 0.13 | 0.45 | 0.41 | 0.20 | 0.00 | 0.00 |
| 2 | 0.03 | 0.13 | 0.38 | 0.41 | 0.20 | 0.00 | 0.00 |
| 5 | 0.04 | 0.14 | 0.33 | 0.41 | 0.20 | 0.00 | 0.00 |
| 15 | 0.08 | 0.20 | 0.23 | 0.41 | 0.20 | 0.01 | 0.01 |
| 30 | 0.19 | 0.23 | 0.20 | 0.40 | 0.20 | 0.05 | 0.05 |
| 45 | 0.25 | 0.18 | 0.21 | 0.40 | 0.22 | 0.11 | 0.12 |
| 55 | 0.21 | 0.17 | 0.22 | 0.41 | 0.25 | 0.15 | 0.19 |
| 65 | 0.20 | 0.16 | 0.23 | 0.42 | 0.30 | 0.21 | 0.29 |
| 75 | 0.19 | 0.18 | 0.23 | 0.44 | 0.39 | 0.28 | 0.43 |
| 82.6 (SSO 97.4) | 0.19 | 0.22 | 0.23 | 0.47 | 0.48 | 0.36 | 0.59 |
| 87 | 0.19 | 0.27 | 0.23 | 0.50 | 0.57 | 0.42 | 0.73 |
| 90 | 0.19 | 0.32 | 0.23 | 0.51 | 0.65 | 0.33 | 0.90 |

Excluded coefficient of variation CV_ε (ε = 1°):

| i [°] | Lee edge-up | Lee vertex-up | Peirce | August | Lagrange | Kavrayskiy VII | Mercator |
|---|---|---|---|---|---|---|---|
| 0 | 0.03 | 0.13 | 0.48 | 0.46 | 0.22 | 0.00 | 0.00 |
| 2 | 0.03 | 0.13 | 0.48 | 0.46 | 0.22 | 0.00 | 0.00 |
| 5 | 0.04 | 0.14 | 0.40 | 0.46 | 0.22 | 0.00 | 0.00 |
| 15 | 0.09 | 0.24 | 0.29 | 0.46 | 0.22 | 0.01 | 0.01 |
| 30 | 0.24 | 0.30 | 0.27 | 0.46 | 0.22 | 0.05 | 0.05 |
| 45 | 0.32 | 0.24 | 0.27 | 0.45 | 0.23 | 0.11 | 0.12 |
| 55 | 0.28 | 0.23 | 0.28 | 0.45 | 0.26 | 0.16 | 0.20 |
| 65 | 0.27 | 0.20 | 0.29 | 0.46 | 0.31 | 0.22 | 0.30 |
| 75 | 0.26 | 0.22 | 0.30 | 0.47 | 0.41 | 0.34 | 0.49 |
| 82.6 (SSO 97.4) | 0.26 | 0.28 | 0.30 | 0.50 | 0.57 | 0.53 | 0.78 |
| 87 | 0.26 | 0.37 | 0.30 | 0.53 | 0.77 | 0.86 | 1.22 |
| 90 | 0.26 | 0.42 | 0.30 | 0.55 | 0.90 | 0.21 | 1.71 |

- Peirce is flat for inclinations of 15° and above ($σ_{\mathrm{ls}}$ 0.20–0.24), the same picture for every such orbit. Its four singular points lie on the equator, so near-equatorial orbits are its worst case: an equatorial track runs through all four every orbit. The measured 0.45 at 0° agrees with the closed form $π / (4\sqrt{3}) ≈ 0.453$ of §3.5; at 5° the value is 0.33.
- Lee edge-up is the best conformal candidate at high inclination (0.19) and at low inclination (0.03 at 0°, where the equator stays 35° away from every vertex); its weak band is 30–55°, where tracks linger at the vertices' latitude (±35.3°). Lee vertex-up is poor for polar orbits, which all pass through the vertex at the pole.
- Cylindrical and pseudocylindrical maps draw the equator as a straight line at constant speed and are exact at 0°. Kavrayskiy VII stays below Peirce up to about 65° and degrades steadily beyond: 0.36 in the SSO band and 0.42 at 87°, where the track turns 3° from the pole and sweeps across longitudes. At 90° the track crosses the pole line, which is a cut of the map (two jumps per orbit); $\mathrm{CV_ε}$ excludes those steps, $σ_{\mathrm{ls}}$ does not.
- Mercator is equally good at low inclination and degrades fastest toward 90°. Its scale factor $k = \sec φ$ is unbounded at the poles, but the dispersion stays finite. On a polar orbit $\ln k = -\ln \lvert \cos u \rvert$ with $u$ uniform, which has standard deviation $π / (2\sqrt{3}) ≈ 0.907$; under the occupancy measure of any inclination the value is $\sqrt{\mathrm{Li_2}(\tan^4(ι/2))/2}$ (§3.7): 0.051, 0.122, 0.437, 0.600 and 0.741 at 30°, 45°, 75°, 82.6° and 87°. The measured 0.05, 0.12, 0.43, 0.59, 0.73 and 0.90 agree with these. The mean of $k$ itself diverges along a track over the pole, so $\mathrm{CV_ε}$ at 90° depends on the exclusion radius.
- The high-inclination rows reproduce the area statistics of §4.2 for the conformal candidates ($σ_{\mathrm{ls}}$ against σ_area(k): Peirce 0.23 vs 0.24, Lee 0.19 vs 0.20, August 0.47–0.51 vs 0.44; $\mathrm{CV_ε}$ against CV_area(k): Peirce 0.30 vs 0.33, Lee 0.26 vs 0.30), as §3.2 predicts. Low-inclination rows deviate because the occupancy measure of such an orbit is concentrated in a latitude band, so the orientation of the singularities relative to the band matters.

A fleet with near-equatorial orbits should use a cylindrical view for them.

## 5. Case study: an operational fleet

### 5.1 Projections compared

Twelve low-Earth-orbit satellites from one operator (orbital elements of 2026-12-07; three at 97.4–97.7° inclination, nine at 37.9–50.3°), 24 h each:

| σ_ls | Peirce | Lee edge-up | Kavrayskiy VII | Mercator | August | Lagrange |
|---|---|---|---|---|---|---|
| mean, all 12 | 0.211 | 0.239 | **0.162** | 0.225 | 0.419 | 0.282 |
| mean, SSO group (3) | 0.233 | **0.186** | 0.364 | 0.592 | 0.473 | 0.482 |
| mean, 38–50° group (9) | 0.204 | 0.257 | **0.095** | 0.102 | 0.401 | 0.215 |
| max over fleet | **0.234** | 0.271 | 0.367 | 0.597 | 0.476 | 0.487 |

| CV_ε (ε = 1°) | Peirce | Lee edge-up | Kavrayskiy VII | Mercator | August | Lagrange |
|---|---|---|---|---|---|---|
| mean, all 12 | 0.279 | 0.325 | **0.202** | 0.269 | 0.462 | 0.312 |
| mean, SSO group (3) | 0.308 | **0.253** | 0.524 | 0.769 | 0.497 | 0.565 |
| mean, 38–50° group (9) | 0.269 | 0.349 | **0.095** | 0.103 | 0.451 | 0.228 |
| max over fleet | **0.314** | 0.386 | 0.532 | 0.778 | 0.501 | 0.571 |

The two natural criteria disagree, and both metrics agree on how: the fleet mean favours Kavrayskiy VII because the majority flies below 50°, where anisotropy is harmless; the worst case favours Peirce, which treats every satellite alike ($σ_{\mathrm{ls}}$ 0.20–0.23, a typical speed factor of 1.26 at worst, against 1.44 for Kavrayskiy VII). Lee's edge-up orientation loses on the mean because its vertices sit at ±35.3°, the latitude band the majority occupies.

### 5.2 Optimizing the four branch points for the fleet

#### Search

The objectives of §3.5 are minimized over the eight coordinates of $A$ with the closed form for $\ln k_A$. The measures are:

- area, on a 2° grid;
- occupancy $μ_i$ for each satellite's inclination, on a quadrature of 96 arguments of latitude by 96 longitudes;
- track, 60 s samples of 24 h of each satellite's SGP4 track.

Nelder–Mead from 23 starts per objective: 20 configurations drawn at random on the sphere, plus Peirce, Lee edge-up and Lee vertex-up. The columns give $σ_{μ_{\mathrm{area}}}$ and the occupancy values of $F_{\mathrm{mean}}$ and $F_{\max}$.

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

- The area search returns the regular tetrahedron, the proved minimizer of §3.6. The area measure fixes the shape and leaves the orientation free: every regular tetrahedron scores 0.202, while the fleet values of the four best area optima range over 0.207–0.239 ($F_{\mathrm{mean}}$) and 0.218–0.267 ($F_{\max}$).
- Three of the four fleet objectives converge on one shape: two points on one meridian at latitudes ±52–59° and two points near the equator, a near-regular tetrahedron with one edge on a meridian and the opposite edge on the equator. The search on the track maximum ends at 0.201, above the 0.197 that M regular below attains under the same measure, so it did not reach the best configuration known.
- The occupancy and track searches for $F_{\mathrm{mean}}$ find the same configuration and agree within 0.003 on it, so the occupancy measure suffices. It is invariant under rotation about the Earth's axis.
- For Peirce, the two Lee orientations, and the configurations M* and M regular introduced below, a quadrature of 720 by 1440 changes the occupancy values by at most 0.003.

#### Peirce is not a local minimum for this fleet

Seven satellites of the fleet, at 37.9° to 43.0°, lie inside the interval of §3.7 in which Peirce's square is locally optimal, and five lie outside: 44.9°, 50.3° and the three sun-synchronous orbits at effective 82.3° to 82.6°. With the occupancy dispersions at the square, $Λ_{\mathrm{fleet}} = -0.032$. Peirce's configuration is therefore a stationary point of $F_{\mathrm{mean}}$ under the occupancy measures and not a local minimum: moving the four points alternately off the equator lowers it to second order. Along the two-ring family of `ground-track-configuration-theory.md` §3, which starts in that direction, with the points at latitudes ±φ on alternate meridians:

| φ [°] | 0 | 5 | 10 | 15 | 20 | 25 | 30 | 35.26 | 40 | 50 |
|---|---|---|---|---|---|---|---|---|---|---|
| $F_{\mathrm{mean}}$ | 0.20942 | 0.20932 | 0.20929 | 0.21004 | 0.21265 | 0.21823 | 0.22742 | 0.23962 | 0.23522 | 0.19158 |
| $F_{\max}$ | 0.22933 | 0.22770 | 0.22297 | 0.21561 | 0.22016 | 0.23444 | 0.25230 | 0.26892 | 0.27133 | 0.27903 |

The decrease near the square is small, 0.0001 at ±10°, and the family then rises to Lee edge-up at ±35.26°. The configurations found by the search are not in this family.

#### A symmetric family and oblique Lee

M(α, β) places the points at (±α, λ₀) and (0°, λ₀ + 180° ± β) in (latitude, longitude). Two parameters reproduce the unconstrained optimum:

| member | α | β | occupancy, F_mean | occupancy, F_max |
|---|---|---|---|---|
| M* | 58.6° | 56.6° | 0.172 | 0.198 |
| minimum of F_mean | 58.5° | 56.6° | 0.171 | 0.198 |
| minimum of F_max | 54.9° | 52.4° | not evaluated | 0.193 |
| regular tetrahedron | 54.74° | 54.74° | 0.175 | 0.194 |

M\* is within 0.001 of the minimum of $F_{\mathrm{mean}}$ in the family and stands for it in the tables below; `ground-track-fleet-optimum.md` §5 locates that minimum at α = 58.47°, β = 57.61°, with the value 0.1724 in an evaluation without quadrature error, and shows that it is a strict local minimum among all configurations. The regular member is the Lee edge-up tetrahedron tilted 45° about an equatorial two-fold axis (the two point sets agree within 0.0004°), so it is Lee's conformal tetrahedral map in an oblique aspect and needs no new projection. A second family through Peirce and Lee edge-up, points at (φ₀, 0°), (φ₀, 180°), (−φ₀, 90°), (−φ₀, 270°), offers nothing comparable: $F_{\mathrm{mean}}$ stays at 0.208–0.211 for φ₀ from 0° to 20° and $F_{\max}$ reaches its minimum of 0.214 at 15°.

#### Fleet metrics along the tracks

With the track pipeline of §2.1 (SGP4, 24 h, 10 s steps):

| configuration | σ_ls mean | σ_ls max | σ_ls SSO group | σ_ls 38–50° group | CV_ε mean | CV_ε max |
|---|---|---|---|---|---|---|
| Peirce | 0.211 | 0.234 | 0.233 | 0.204 | 0.279 | 0.314 |
| Lee edge-up | 0.239 | 0.271 | 0.186 | 0.257 | 0.325 | 0.386 |
| Lee vertex-up | 0.201 | 0.233 | 0.220 | 0.195 | 0.264 | 0.306 |
| M* | **0.172** | 0.201 | 0.197 | **0.164** | **0.227** | **0.272** |
| M regular (oblique Lee) | 0.176 | **0.197** | 0.194 | 0.170 | 0.235 | **0.272** |

Relative to Peirce, M* lowers the fleet mean $σ_{\mathrm{ls}}$ by 18% and the maximum by 14%; the oblique Lee map is within 0.004 of M* on both.

**Ground-speed term.** The objectives score $\ln k$ alone, while $σ_{\mathrm{ls}}$ includes $\ln \lvert v \rvert$ (§3.2). Along these tracks the standard deviation of $\ln \lvert v \rvert$ is 0.003–0.007 per satellite. Per-satellite ranges:

| configuration | σ_ls − σ_μ(k), track measure | correlation of ln k with ln v |
|---|---|---|
| Peirce | +0.0015 to +0.0044 | +0.27 to +0.81 |
| Lee edge-up | −0.0006 to +0.0008 | −0.24 to +0.13 |
| Lee vertex-up | −0.0021 to +0.0015 | −0.33 to +0.34 |
| M* | −0.0006 to +0.0005 | −0.13 to +0.12 |
| M regular | +0.0001 to +0.0005 | 0.00 to +0.12 |

The term is below 0.005 everywhere. On Peirce it is positive for every satellite, because $\ln k$ and $\ln \lvert v \rvert$ are positively correlated there, so the scale-only objectives understate Peirce's dispersion slightly and the comparison above is not weakened by them.

**Aggregation.** Under the track measure, $F_{\mathrm{mean}}$ and the dispersion under the pooled mixture of the twelve tracks are 0.209 and 0.217 for Peirce. For the other four configurations the two differ by 0.001–0.003, and the ranking of the five is the same under both.

**Samples near branch points.** The closest approach of a track sample to a branch point in these 24 h windows is between 0.005° (Lee edge-up) and 0.29° (M regular); no sample lies on a branch point. A quadrature grid can: sampling the equator at 90 equally spaced longitudes that include a Peirce branch point returns 25.4 in place of 0.453, the value being set by the floor applied to the argument of the logarithm. The equatorial values in the next table use 360000 longitudes, none on a branch point.

#### Where the configuration is weak

$σ_{μ_i}(k_A)$ by inclination, occupancy measure on a quadrature of 720 by 2880:

| i [°] | Peirce | Lee edge-up | M* | M regular |
|---|---|---|---|---|
| 0 | 0.45 | 0.03 | 0.41 | 0.40 |
| 15 | 0.23 | 0.08 | 0.24 | 0.23 |
| 30 | 0.20 | 0.19 | 0.18 | 0.17 |
| 38 | 0.20 | 0.27 | 0.16 | 0.16 |
| 45 | 0.21 | 0.25 | 0.16 | 0.17 |
| 55 | 0.21 | 0.22 | 0.20 | 0.23 |
| 65 | 0.22 | 0.20 | 0.23 | 0.22 |
| 82.6 | 0.23 | 0.19 | 0.20 | 0.19 |
| 90 | 0.23 | 0.18 | 0.20 | 0.19 |

The kernel of §3.7 gives the same values to within 0.0005, and the fleet values of $F_{\mathrm{mean}}$ and $F_{\max}$ of a 720 by 1440 quadrature to within 0.0001.

Two of the four points lie on the equator, so equatorial orbits fare nearly as badly as on Peirce. Orbits of 55–65° turn at the latitude of the meridian pair and gain little or nothing over Peirce. The advantage is specific to a fleet concentrated at 38–50° and 97–98°.

#### Keeping the branch points off the land

The rotation about the Earth's axis is free under the occupancy objectives and can be spent on placing the four points at sea. Distances are to the nearest land in the Natural Earth 110m land polygons, which omit small islands:

| configuration | occupancy, F_mean / F_max | smallest distance to land | points (latitude, longitude) |
|---|---|---|---|
| M*, meridian pair at 32°W | 0.172 / 0.198 | 6.0° | (59N, 32W), (0, 91E), (0, 155W), (59S, 32W) |
| Peirce, rotated | 0.209 / 0.229 | 8.6° | equator at 163E, 107W, 17W, 73E |
| four mutually distant points chosen for remoteness alone | 0.253 / 0.272 | 14.8° | (32N, 158E), (26N, 42W), (22S, 80E), (24S, 128W) |
| minimum of F_mean with every point ≥ 12° from land | 0.215 / 0.224 | 12.0° | (25N, 149E), (15N, 30W), (15S, 120W), (27S, 64E) |

Rotation alone puts every point of M* at least 6° (about 670 km) from land at no cost in dispersion. Requiring 12° returns the dispersion to Peirce's level.

## 6. Discussion

- The decisive design choice is where the unavoidable angle defect is placed. Concentrating it in four points of measure zero (Peirce, Lee) leaves $k$ within a factor of about 2 over 90% of the sphere; spreading it as a smooth gradient (August) or leaving it at the poles (Mercator, Lagrange) costs more everywhere.
- Within the four-point family, spreading the points over the sphere (Lee: tetrahedron vertices) is optimal for the area measure (§3.6) and beats placing them on one great circle (Peirce: equator) by about 10% in CV_area(k), and on SSO tracks in the edge-up orientation by about 20% in $σ_{\mathrm{ls}}$ (0.19 vs 0.23). Lee's branch points are not symmetric about the Earth's axis, so its orientation is a design parameter: vertex-up is wrong for polar orbits, edge-up is weak for orbits near 35–45°, and the orientation that suits a mixed fleet is oblique (§5.2).
- Pseudocylindrical maps win decisively below about 65° inclination (Kavrayskiy VII: 0.05 at 30°) because anisotropy is harmless when all tracks have similar headings. They degrade as the turning latitude approaches the pole: a track that stops short of the pole drifts east–west at high latitude, where the map stretches longitude. The SSO band lies in that range.
- One functional with three measures covers every score in this note. The area measure ranks conformal candidates without an orbit, the occupancy measure needs only the inclinations of a fleet, and the track measure checks both against propagated orbits.
- Both metrics are scale-invariant and insensitive to the central meridian over ≥ 24 h, so they can rank projections for an operational fleet from its TLEs directly, weighting §4.4 by inclination mix, as §5 does.

## 7. Limitations

- Synthetic circular orbits and a spherical Earth in the scale-factor analysis; SGP4 and WGS84 sub-points in the track metric.
- The identification of $σ_{\mathrm{ls}}$ with $σ_μ(k)$ assumes constant ground speed. The neglected term was measured on the case-study fleet only (below 0.005); eccentric orbits were not studied.
- $σ_{\mathrm{ls}}$ and $\mathrm{CV_ε}$ weight every time step equally; a perceptual metric for how an operator reads track motion was not studied.
- The oblique Lee configuration of §5.2 is scored from the closed-form scale factor; its forward map, tiling and rendering were not built. A non-regular configuration such as M* needs its own Schwarz–Christoffel integral and period lattice.
- The branch-point search is a local method from 23 starts per objective, on a 96 by 96 occupancy quadrature; the agreement of four objectives and of the two-parameter family M supports the fleet optimum without proving it global. Only the area optimum is proved (§3.6).
- The occupancy kernel of §3.7 is exact for the ideal measure $μ_i$. A finite track is an empirical measure; its convergence to $μ_i$ for a function with logarithmic singularities was not bounded, and optimal configurations under an occupancy measure were not characterized.
- Section 4.1 reports the plain CV next to $σ_{\mathrm{ls}}$; pseudocylindrical maps have no singular point inside the latitudes those tracks reach.
- The tiling signatures are compared under the area measure only (§3.4, §3.6); the minima for p4 and p6 are numerical values whose optimality conditions were checked in floating point only, and CV_area(k) is given for one symmetric placement per signature.
- Cut counts for Peirce depend on the square's orientation and were measured for one central meridian.
- AuthaGraph, the other well-known plane-tiling tetrahedral map, was not measured: its formula is unpublished and it is nearly equal-area, so the scale-factor functional does not apply to it.
- Lee's forward map is numerical quadrature of a Schwarz–Christoffel integral; a Dixon-function closed form exists and was not implemented.

## 8. Conclusion

For a fleet dominated by sun-synchronous orbits, a conformal projection with four branch points is the right family: Peirce quincuncial (PROJ-native, square, axis-symmetric) or Lee's conformal tetrahedral in edge-up orientation (about 20% lower $σ_{\mathrm{ls}}$ on SSO tracks, custom implementation, orientation to decide). The dispersion of $\ln k$ under the area measure, or CV_area(k), screens further conformal candidates without an orbit. It does not rank fleet objectives: every regular tetrahedron has the area value 0.202, while its fleet mean $σ_{\mathrm{ls}}$ ranges from 0.178 to 0.236 over the three orientations evaluated. Seamless plane-filling maps are classified by the four reflection-free wallpaper groups whose orbifold is a sphere. Under the area measure the regular tetrahedron, in any orientation, is the proved minimizer over all configurations of the four signatures. For fleet measures a local search from 23 starts per objective returns a near-regular tetrahedron with one edge on a meridian and the opposite edge on the equator: Lee's map in an oblique aspect, which on the case-study fleet lowers the mean $σ_{\mathrm{ls}}$ by 18% and the maximum by 14% relative to Peirce. It is the best configuration found and is not proved optimal. The remaining routes to lower fluctuation are polyhedral conformal nets with more singularities (losing tiling, adding cuts) and quasi-conformal numerical optimization trading a little anisotropy for a flatter scale field.

## 9. Software

Projections other than Lee's were evaluated through PROJ (≥ 9) via pyproj; Lee's tetrahedral by Gauss–Legendre quadrature of its Schwarz–Christoffel integral in numpy. Orbits were propagated with SGP4 (skyfield) and sub-satellite points taken on WGS84. Scale-factor fields were computed by finite-difference Jacobians on a 0.5° grid; the branch-point search uses Nelder–Mead (scipy) and distances to land use Natural Earth 110m land polygons (shapely); figures use matplotlib with Natural Earth 110m coastlines. The occupancy kernel uses adaptive Gauss–Kronrod quadrature and the complex dilogarithm of scipy.
