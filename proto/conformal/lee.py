"""Lee's conformal projection of the sphere onto a regular tetrahedron's net.

Construction: stereographic coordinate zeta from the vertex V (V at the origin, the three
other vertices at the cube roots of unity after scaling by 1/sqrt(2)), then
    w(zeta) = int_0^zeta t^(-1/2) (1 - t^3)^(-1/2) dt = 2 sqrt(zeta) int_0^1 (1 - zeta^3 u^6)^(-1/2) du
Each of the four vertices is a branch point of ramification 2 (full angle -> 180 degrees);
face centers and edge midpoints are regular. Principal branches place the cuts on the rays
from the three far vertices to the center of the far face.

Scale factor (R = 1):  k = |dw/dzeta| * |dzeta/dsigma| = |zeta|^(-1/2) |1 - zeta^3|^(-1/2) / (sqrt(2) (1 + cos theta))
where theta is the angular distance from V. k needs no integral, so CV_area(k) is cheap.
"""
import numpy as np

# Gauss-Legendre on v in [0, 1] with u = 1 - v^2, which removes the square-root singularity of
# the integrand at u = 1 when zeta^3 is near 1 (the far vertices).
_V, _WV = np.polynomial.legendre.leggauss(300)
_V = 0.5 * (_V + 1.0); _WV = 0.5 * _WV
_U = 1.0 - _V ** 2; _W = _WV * 2.0 * _V


def _zeta(lat_deg, lon_deg, v_lat_deg=90.0, v_lon_deg=0.0, az0_deg=0.0):
    """Stereographic coordinate centered on vertex V, scaled so far vertices sit at cube roots of unity."""
    lat, lon = np.deg2rad(np.asarray(lat_deg, float)), np.deg2rad(np.asarray(lon_deg, float))
    vlat, vlon = np.deg2rad(v_lat_deg), np.deg2rad(v_lon_deg)
    # rotate so V is the north pole
    x = np.cos(lat) * np.cos(lon - vlon); y = np.cos(lat) * np.sin(lon - vlon); z = np.sin(lat)
    zr = z * np.sin(vlat) + x * np.cos(vlat); xr = x * np.sin(vlat) - z * np.cos(vlat)
    theta = np.arccos(np.clip(zr, -1, 1)); az = np.arctan2(y, xr) - np.deg2rad(az0_deg)
    zeta = np.tan(theta / 2) * np.exp(1j * az) / np.sqrt(2)
    return zeta, theta


class Lee:
    name = "lee_tetrahedral"

    def __init__(self, v_lat_deg=90.0, v_lon_deg=0.0, az0_deg=0.0):
        """V = one tetrahedron vertex; az0 rotates the other three about V.
        Edge-up orientation (poles at edge midpoints, no vertex near a pole):
        Lee(35.264, 0, az0) with az0 chosen so a far vertex lies at (35.264, 180)."""
        self.v = (v_lat_deg, v_lon_deg, az0_deg)

    def forward(self, lat_deg, lon_deg):
        zeta, _ = _zeta(lat_deg, lon_deg, *self.v)
        z3 = zeta[..., None] ** 3
        integ = np.sum(_W / np.sqrt(1.0 - z3 * _U ** 6), axis=-1)
        w = 2.0 * np.sqrt(zeta) * integ
        return np.real(w), np.imag(w)

    def scale(self, lat_deg, lon_deg):
        zeta, theta = _zeta(lat_deg, lon_deg, *self.v)
        with np.errstate(divide="ignore"):
            return np.abs(zeta) ** -0.5 * np.abs(1 - zeta ** 3) ** -0.5 / (np.sqrt(2) * (1 + np.cos(theta)))


def peirce_scale(lat_deg, lon_deg):
    """Same construction for Peirce quincuncial: stereographic from the pole, w = int (1 - t^4)^(-1/2) dt,
    k = |1 - zeta^4|^(-1/2) / (1 + cos theta), four branch points on the equator (|zeta| = 1)."""
    lat, lon = np.deg2rad(np.asarray(lat_deg, float)), np.deg2rad(np.asarray(lon_deg, float))
    theta = np.pi / 2 - lat
    zeta = np.tan(theta / 2) * np.exp(1j * lon)
    with np.errstate(divide="ignore"):
        return np.abs(1 - zeta ** 4) ** -0.5 / (1 + np.cos(theta))


if __name__ == "__main__":
    n_lat, n_lon = 360, 720
    lat = (np.arange(n_lat) + 0.5) * 180 / n_lat - 90
    lon = (np.arange(n_lon) + 0.5) * 360 / n_lon - 180
    LAT, LON = np.meshgrid(lat, lon, indexing="ij"); w = np.cos(np.deg2rad(LAT))
    for name, k in [("Peirce (closed form)", peirce_scale(LAT, LON)), ("Lee tetrahedral", Lee().scale(LAT, LON))]:
        ok = np.isfinite(k) & (k < 1e6)
        m = np.average(k[ok], weights=w[ok]); sd = np.sqrt(np.average((k[ok] - m) ** 2, weights=w[ok]))
        q = np.percentile(k[ok] / np.percentile(k[ok], 5), [5, 50, 95])
        print(f"{name:22s} CV_area(k)={sd/m:.3f}  k/p5 at p5/p50/p95 = {q[0]:.2f}/{q[1]:.2f}/{q[2]:.2f}")
