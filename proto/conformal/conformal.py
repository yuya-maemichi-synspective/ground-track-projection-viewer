"""Conformal, bounded-scale projection candidates wrapped behind forward/inverse,
with cut detection and polyline splitting generalized to arbitrary singular points."""
from dataclasses import dataclass
import numpy as np
import pyproj


CANDIDATES = {
    # name: PROJ string template; {lon0} is substituted with lambda0_deg
    "mercator":             "+proj=merc +lon_0={lon0} +R=1",              # benchmark, unbounded scale
    "peirce_q_square":      "+proj=peirce_q +shape=square +lon_0={lon0} +R=1",
    "peirce_q_diamond":     "+proj=peirce_q +shape=diamond +lon_0={lon0} +R=1",
    "peirce_q_horizontal":  "+proj=peirce_q +shape=horizontal +lon_0={lon0} +R=1",
    # guyou and adams_hemi in PROJ cover one hemisphere only; their doubled world
    # arrangements coincide with the peirce_q shapes above (same conformal map, rotated).
    "august":               "+proj=august +lon_0={lon0} +R=1",     # conformal, no singular point, 1 cut
    "lagrange":             "+proj=lagrng +lon_0={lon0} +R=1",     # conformal, world in a circle, poles singular
    "adams_ws1":            "+proj=adams_ws1 +lon_0={lon0} +R=1",
    "adams_ws2":            "+proj=adams_ws2 +lon_0={lon0} +R=1",
}


@dataclass(frozen=True)
class Conformal:
    name: str
    lambda0_deg: float = 0.0

    def _proj(self):
        return pyproj.Proj(CANDIDATES[self.name].format(lon0=self.lambda0_deg))

    def forward(self, lat_deg, lon_deg):
        x, y = self._proj()(np.asarray(lon_deg, float), np.asarray(lat_deg, float))
        x, y = np.asarray(x, float), np.asarray(y, float)
        bad = ~np.isfinite(x) | ~np.isfinite(y) | (np.abs(x) > 1e20) | (np.abs(y) > 1e20)
        return np.where(bad, np.nan, x), np.where(bad, np.nan, y)

    def inverse(self, x, y):
        lon, lat = self._proj()(np.asarray(x, float), np.asarray(y, float), inverse=True)
        return np.asarray(lat, float), np.asarray(lon, float)


def cut_mask(x, y, factor=5.0, lon_deg=None, lambda0_deg=0.0):
    """True for consecutive pairs that cross a cut.
    Default: projected segment length far above the median (edge of the square, ...).
    With lon_deg given: antimeridian crossing only (for cylindrical projections, whose
    polar stretch must count as speed fluctuation, not as a cut)."""
    d = np.hypot(np.diff(x), np.diff(y))
    if lon_deg is not None:
        lam = np.deg2rad(np.asarray(lon_deg, float) - lambda0_deg)
        lam = -((-lam + np.pi) % (2 * np.pi) - np.pi)
        return ~np.isfinite(d) | (np.abs(np.diff(lam)) > np.pi)
    if not np.isfinite(d).any():
        return np.ones_like(d, dtype=bool)
    return ~np.isfinite(d) | (d > factor * np.nanmedian(d))


def segments(x, y, mask):
    breaks = np.flatnonzero(mask) + 1
    for seg in np.split(np.arange(len(x)), breaks):
        if len(seg) > 1:
            yield x[seg], y[seg]


def boundary(proj: Conformal, n=721):
    """Approximate outline: project a dense set of parallels/meridians and take the convex hull.
    Adequate for the square/diamond/rectangular candidates."""
    from scipy.spatial import ConvexHull
    lat = np.linspace(-89.9, 89.9, n)
    lon = np.linspace(-180, 180, n)
    LAT, LON = np.meshgrid(lat, lon)
    x, y = proj.forward(LAT.ravel(), LON.ravel())
    pts = np.c_[x, y][np.isfinite(x) & np.isfinite(y)]
    h = ConvexHull(pts)
    v = pts[h.vertices]
    return np.r_[v[:, 0], v[0, 0]], np.r_[v[:, 1], v[0, 1]]
