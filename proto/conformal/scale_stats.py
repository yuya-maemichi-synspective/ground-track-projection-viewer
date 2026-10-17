"""Area-weighted statistics of the conformal scale factor k over the sphere.
For a conformal map the apparent speed of a track is k*|v|, so a track covering the sphere
uniformly has CV(apparent speed) ~ CV_area(k). Computed by numerical Jacobian."""
import numpy as np
from conformal import Conformal

def k_field(proj, n_lat=180, n_lon=360, h=1e-4):
    lat = (np.arange(n_lat) + 0.5) * 180 / n_lat - 90
    lon = (np.arange(n_lon) + 0.5) * 360 / n_lon - 180
    LAT, LON = np.meshgrid(lat, lon, indexing="ij")
    x0, y0 = proj.forward(LAT, LON)
    x1, y1 = proj.forward(LAT + h, LON)
    # k = |dp/dphi| / R  (R = 1), isotropic for conformal maps
    k = np.hypot(x1 - x0, y1 - y0) / np.deg2rad(h)
    w = np.cos(np.deg2rad(LAT))
    ok = np.isfinite(k) & (k < 1e6)
    return k[ok], w[ok]

for name in ["mercator", "peirce_q_square", "august", "lagrange", "adams_ws1", "adams_ws2"]:
    k, w = k_field(Conformal(name))
    m = np.average(k, weights=w); sd = np.sqrt(np.average((k - m) ** 2, weights=w))
    q = np.percentile(k, [5, 50, 95])
    print(f"{name:16s} CV_area(k)={sd/m:.3f}   k p5/p50/p95 = {q[0]:.2f}/{q[1]:.2f}/{q[2]:.2f}  (lat<85 only for mercator)" if name!="mercator" else
          f"{name:16s} CV_area(k)={sd/m:.3f}   k p5/p50/p95 = {q[0]:.2f}/{q[1]:.2f}/{q[2]:.2f}")
