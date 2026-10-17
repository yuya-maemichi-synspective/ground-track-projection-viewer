"""CV of apparent speed as a function of inclination, for several projections.
Each inclination is sampled at several RAAN values over 24 h; mean and std of CV are reported."""
import sys, numpy as np
import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
from conformal import Conformal, cut_mask
from projection import Projection
from render import split_at_cut
from tracks import satellite_from_elements, sample_track
from metrics import apparent_speed, summarize

INCS = [5, 15, 30, 45, 55, 65, 75, 82.6, 87, 90, 97.4]
RAANS = [0, 60, 120, 180, 240, 300]
HOURS, DT, ALT = 24.0, 10.0, 500.0

def cv_for(proj, tr, cyl):
    x, y = proj.forward(tr.lat_deg, tr.lon_deg)
    mask = split_at_cut(tr.lon_deg, 0.0) if cyl else cut_mask(x, y)
    return summarize(apparent_speed(x, y, tr.t_sec, mask))["cv"]

projs = {"Peirce quincuncial": (Conformal("peirce_q_square"), False),
         "August epicycloidal": (Conformal("august"), True),
         "Lagrange": (Conformal("lagrange"), True),
         "Kavrayskiy VII": (Projection(97.4, 0.0, False), True),
         "Mercator": (Conformal("mercator"), True)}
rows = {k: [] for k in projs}
print(f"{'inc':>6} " + " ".join(f"{k:>24}" for k in projs))
for inc in INCS:
    trs = [sample_track(satellite_from_elements(f"i{inc}", ALT, inc, r), HOURS*3600, DT) for r in RAANS]
    line = f"{inc:6.1f} "
    for k, (p, cyl) in projs.items():
        cvs = np.array([cv_for(p, tr, cyl) for tr in trs])
        rows[k].append((cvs.mean(), cvs.std()))
        line += f" {cvs.mean():.3f} ± {cvs.std():.3f}           "
    print(line)

fig, ax = plt.subplots(figsize=(8, 4.5))
for k, v in rows.items():
    m, s = np.array(v).T
    ax.errorbar(INCS, m, yerr=s, marker="o", ms=4, capsize=3, label=k)
ax.set_xlabel("inclination [deg]"); ax.set_ylabel("CV of apparent speed (24 h, mean ± std over RAAN)")
ax.grid(alpha=0.3); ax.legend(); fig.savefig("cv_vs_inclination.png", dpi=130, bbox_inches="tight")
