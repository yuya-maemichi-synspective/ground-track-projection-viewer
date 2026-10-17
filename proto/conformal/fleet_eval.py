"""Evaluate projection candidates on an operational fleet given as CelesTrak OMM JSON."""
import json, sys, numpy as np
from sgp4.api import Satrec
from sgp4 import omm
from skyfield.api import EarthSatellite
from tracks import TS, sample_track
from conformal import Conformal, cut_mask
from projection import Projection
from lee import Lee
from render import split_at_cut
from metrics import apparent_speed, summarize

def load_omm(path):
    sats = []
    for f in json.load(open(path)):
        rec = Satrec(); omm.initialize(rec, {k: str(v) for k, v in f.items()})
        es = EarthSatellite.from_satrec(rec, TS); es.name = f["OBJECT_NAME"]; sats.append(es)
    return sats

vl = float(np.rad2deg(np.arcsin(1 / np.sqrt(3))))
PROJS = {"Peirce": (Conformal("peirce_q_square"), None),
         "Lee edge-up": (Lee(vl, 0, 180), None),
         "Kavrayskiy VII": (Projection(97.4, 0, False), "lon"),
         "Mercator": (Conformal("mercator"), "lon"),
         "August": (Conformal("august"), "lon"),
         "Lagrange": (Conformal("lagrange"), "lon")}

sats = load_omm(sys.argv[1]); hours = float(sys.argv[2]) if len(sys.argv) > 2 else 24.0
rows = []
for s in sats:
    tr = sample_track(s, hours * 3600, 10.0); row = {"name": s.name, "inc": tr.inclination_deg}
    for pname, (p, cutmode) in PROJS.items():
        x, y = p.forward(tr.lat_deg, tr.lon_deg)
        mask = split_at_cut(tr.lon_deg, 0.0) if cutmode == "lon" else cut_mask(x, y)
        row[pname] = summarize(apparent_speed(x, y, tr.t_sec, mask))["cv"]
    rows.append(row)
names = list(PROJS)
print("| satellite | i [°] | " + " | ".join(names) + " |"); print("|---|---|" + "---|" * len(names))
for r in sorted(rows, key=lambda r: -r["inc"]):
    print(f"| {r['name']} | {r['inc']:.1f} | " + " | ".join(f"{r[n]:.3f}" for n in names) + " |")
def agg(sel, label):
    print(f"| **{label}** | | " + " | ".join(f"**{np.mean([r[n] for r in sel]):.3f}**" for n in names) + " |")
agg(rows, f"mean, all {len(rows)}")
agg([r for r in rows if r["inc"] > 90], "mean, SSO group")
agg([r for r in rows if r["inc"] < 90], "mean, mid-inclination group")
print("| **max over fleet** | | " + " | ".join(f"**{max(r[n] for r in rows):.3f}**" for n in names) + " |")
