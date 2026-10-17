"""Four-branch-point conformal tiling maps (the p2 family containing Peirce and Lee), scored without
propagation.

For a conformal map of the sphere with branch points A_1..A_4 of ramification 2, the scale factor is
    k(P) = C * prod_i d(P, A_i)^(-1/2),     d = chordal distance on the unit sphere.
(Derivation: in a stereographic coordinate zeta, w' = prod (zeta - a_i)^(-1/2); |zeta - a| is the chordal
distance times sqrt((1+|zeta|^2)(1+|a|^2))/2, and the stereographic factor (1+|zeta|^2)/2 cancels the
zeta-dependent part.)  The formula is rotation invariant and needs no integral.

Along a circular orbit |v| is constant, so CV(apparent speed) along a track = CV(k) over the track's samples.
"""
import json, sys, numpy as np
from scipy.optimize import minimize

def unit(lat_deg, lon_deg):
    la, lo = np.deg2rad(lat_deg), np.deg2rad(lon_deg)
    return np.stack([np.cos(la)*np.cos(lo), np.cos(la)*np.sin(lo), np.sin(la)], -1)

def scale(P, A):
    """P: (...,3) unit vectors; A: (4,3) branch points. Returns k up to a constant."""
    d2 = np.maximum(2.0 - 2.0 * (P[..., None, :] * A).sum(-1), 1e-12)   # chord^2 = 2 - 2 cos
    return np.prod(d2 ** -0.25, axis=-1)

def cv(k, w=None):
    m = np.average(k, weights=w); return float(np.sqrt(np.average((k - m) ** 2, weights=w)) / m)

# --- reference configurations
PEIRCE = unit([0, 0, 0, 0], [0, 90, 180, 270])
vl = np.rad2deg(np.arcsin(1 / np.sqrt(3)))
LEE_EDGE = unit([vl, vl, -vl, -vl], [0, 180, 90, 270])          # edge midpoints at the poles
LEE_VERTEX = unit([90, -vl + 0, -vl, -vl], [0, 0, 120, 240]) if False else unit([90, -19.47, -19.47, -19.47], [0, 0, 120, 240])

# --- area grid
n_lat, n_lon = 120, 240
lat = (np.arange(n_lat)+0.5)*180/n_lat-90; lon = (np.arange(n_lon)+0.5)*360/n_lon-180
LAT, LON = np.meshgrid(lat, lon, indexing="ij"); GRID = unit(LAT, LON); W_AREA = np.cos(np.deg2rad(LAT))
def cv_area(A): return cv(scale(GRID, A), W_AREA)

# --- fleet samples (24 h, 60 s is enough for k statistics)
def fleet_samples(omm_path, hours=24, dt=60):
    from sgp4.api import Satrec; from sgp4 import omm
    from skyfield.api import EarthSatellite
    from tracks import TS, sample_track
    out = []
    for f in json.load(open(omm_path)):
        rec = Satrec(); omm.initialize(rec, {k: str(v) for k, v in f.items()})
        es = EarthSatellite.from_satrec(rec, TS); es.name = f["OBJECT_NAME"]
        tr = sample_track(es, hours*3600, dt); out.append((es.name, tr.inclination_deg, unit(tr.lat_deg, tr.lon_deg)))
    return out

def fleet_cvs(A, fleet): return np.array([cv(scale(P, A)) for _, _, P in fleet])

def params_to_A(x): return unit(np.rad2deg(np.arcsin(np.clip(x[:4], -1, 1))), np.rad2deg(x[4:]))   # x = (sin lat_i, lon_i)
def A_to_params(A): return np.concatenate([A[:, 2], np.arctan2(A[:, 1], A[:, 0])])

def optimize(objective, x0, iters=1500):
    best = None
    for start in [x0] + [x0 + np.random.default_rng(s).normal(0, 0.3, 8) for s in range(3)]:
        r = minimize(lambda x: objective(params_to_A(x)), start, method="Nelder-Mead", options={"maxiter": iters, "xatol": 1e-5, "fatol": 1e-7})
        if best is None or r.fun < best.fun: best = r
    return params_to_A(best.x), best.fun

def describe(A):
    lat = np.rad2deg(np.arcsin(A[:, 2])); lon = np.rad2deg(np.arctan2(A[:, 1], A[:, 0]))
    # pairwise angular separations
    ang = np.rad2deg(np.arccos(np.clip(A @ A.T, -1, 1))); seps = sorted(ang[np.triu_indices(4, 1)])
    return "pts " + ", ".join(f"({la:+.1f},{lo:+.1f})" for la, lo in zip(lat, lon)) + "  seps " + " ".join(f"{s:.0f}" for s in seps)

if __name__ == "__main__":
    fleet = fleet_samples(sys.argv[1])
    sso = [f for f in fleet if f[1] > 90]; mid = [f for f in fleet if f[1] < 90]
    def report(name, A):
        c = fleet_cvs(A, fleet)
        print(f"{name:34s} CV_area={cv_area(A):.3f}  fleet mean={c.mean():.3f} max={c.max():.3f}  SSO={np.mean([cv(scale(P,A)) for _,_,P in sso]):.3f} mid={np.mean([cv(scale(P,A)) for _,_,P in mid]):.3f}   {describe(A)}")
    print("== references"); report("Peirce", PEIRCE); report("Lee edge-up", LEE_EDGE); report("Lee vertex-up", LEE_VERTEX)
    print("== optimized")
    A1, f1 = optimize(cv_area, A_to_params(LEE_EDGE)); report("min CV_area", A1)
    A2, f2 = optimize(lambda A: fleet_cvs(A, fleet).mean(), A_to_params(PEIRCE)); report("min fleet mean CV", A2)
    A3, f3 = optimize(lambda A: fleet_cvs(A, fleet).max(), A_to_params(PEIRCE)); report("min fleet max CV", A3)
    A4, f4 = optimize(lambda A: np.mean([cv(scale(P,A)) for _,_,P in sso]), A_to_params(LEE_EDGE)); report("min SSO-group CV", A4)
    np.save("branch4_solutions.npy", np.stack([A1, A2, A3, A4]))
