"""Pseudocylindrical projection for satellite ground tracks.

Derived from Kavrayskiy VII with the y coordinate re-parameterized so that a
circular orbit at inclination `i_ref` moves uniformly in y with respect to time.

Forward map (angles in radians, lam measured from the central meridian):
    x = (3/2) * lam * sqrt(1/3 - (phi/pi)^2)
    y = asin( sin(phi) / sin(i_eff) ),   i_eff = min(i_ref, pi - i_ref)
Domain: |phi| <= i_eff. Points outside are returned as NaN.
"""
from dataclasses import dataclass
import numpy as np


def _wrap(lam: np.ndarray) -> np.ndarray:
    """Wrap longitude to (-pi, pi]."""
    return -((-lam + np.pi) % (2 * np.pi) - np.pi)


@dataclass(frozen=True)
class Projection:
    i_ref_deg: float = 97.4
    lambda0_deg: float = 0.0
    uniform_y: bool = True  # False gives plain Kavrayskiy VII (y = phi) as a baseline
    uniform_x: bool = False  # True scales x so the reference orbit has constant east-west map speed
    n_ref_rev_per_day: float = 15.0  # mean motion of the reference orbit; only used when uniform_x

    # Derivation (circular orbit, spherical Earth, i = i_eff, u = argument of latitude):
    #   sin(phi) = sin(i) sin(u);  dlam/dt = w cos(i)/cos^2(phi) - W_E  (w orbital rate, W_E Earth rate)
    # With x = g(phi) * lam, choosing g(phi) proportional to 1/|dlam/dt| makes the reference
    # orbit's x-velocity constant.  Together with y = u (uniform_y) its map velocity is constant
    # and the reference track becomes straight line segments.  k = W_E / w = 1 / n_ref (sidereal).
    def _g(self, phi):
        if self.uniform_x:
            k = 1.0027379 / self.n_ref_rev_per_day
            c2 = np.cos(phi) ** 2
            g = c2 / (abs(np.cos(self.i_eff)) + k * c2)
            g0 = 1.0 / (abs(np.cos(self.i_eff)) + k)
            return np.sqrt(1 / 3) * g / g0  # equator length matched to Kavrayskiy VII
        return np.sqrt(1 / 3 - (phi / np.pi) ** 2)

    @property
    def i_eff(self) -> float:
        i = np.deg2rad(self.i_ref_deg)
        return float(min(i, np.pi - i))

    @property
    def i_eff_deg(self) -> float:
        return float(np.rad2deg(self.i_eff))

    def forward(self, lat_deg, lon_deg):
        """Geodetic lat/lon (degrees) -> (x, y). NaN outside the domain."""
        phi = np.deg2rad(np.asarray(lat_deg, dtype=float))
        lam = _wrap(np.deg2rad(np.asarray(lon_deg, dtype=float) - self.lambda0_deg))
        inside = np.abs(phi) <= self.i_eff
        x = 1.5 * lam * self._g(phi)
        with np.errstate(invalid="ignore"):
            y = np.arcsin(np.clip(np.sin(phi) / np.sin(self.i_eff), -1, 1)) if self.uniform_y else phi
        x = np.where(inside, x, np.nan)
        y = np.where(inside, y, np.nan)
        return x, y

    def inverse(self, x, y):
        """(x, y) -> geodetic lat/lon (degrees)."""
        x = np.asarray(x, dtype=float)
        y = np.asarray(y, dtype=float)
        phi = np.arcsin(np.sin(y) * np.sin(self.i_eff)) if self.uniform_y else y
        lam = x / (1.5 * self._g(phi))
        return np.rad2deg(phi), np.rad2deg(_wrap(lam) + np.deg2rad(self.lambda0_deg))

    def frame(self, n: int = 200):
        """Outline of the map domain as (x, y) arrays: parallels at +-i_eff and the cut meridians."""
        i = self.i_eff_deg
        lon = np.linspace(-180, 180, n) + self.lambda0_deg
        top = self.forward(np.full(n, i), lon)
        bot = self.forward(np.full(n, -i), lon[::-1])
        return np.concatenate([top[0], bot[0], top[0][:1]]), np.concatenate([top[1], bot[1], top[1][:1]])


if __name__ == "__main__":
    p = Projection()
    lat = np.random.uniform(-p.i_eff_deg, p.i_eff_deg, 1000)
    lon = np.random.uniform(-180, 180, 1000)
    x, y = p.forward(lat, lon)
    lat2, lon2 = p.inverse(x, y)
    err = max(np.abs(lat - lat2).max(), np.abs(_wrap(np.deg2rad(lon - lon2))).max())
    print(f"round-trip max error: {err:.2e}")
    assert err < 1e-9
