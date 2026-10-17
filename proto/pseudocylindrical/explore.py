"""Exploration: (1) parametric g(phi) families optimized for mean cv over a track set,
(2) Peirce quincuncial speed fluctuation for comparison."""
import numpy as np, pyproj
from dataclasses import replace
from projection import Projection, _wrap
from tracks import satellite_from_elements, sample_track
from render import split_at_cut
from metrics import apparent_speed, summarize

DT = 10.0
TRACKS = [sample_track(satellite_from_elements("SSO 97.4", 560, 97.4, 100), 3*3600, DT),
          sample_track(satellite_from_elements("LEO 51.6", 420, 51.6, 30), 3*3600, DT),
          sample_track(satellite_from_elements("LEO 30.0", 500, 30.0, 200), 3*3600, DT)]

def evaluate(forward):
    out = []
    for tr in TRACKS:
        x, y = forward(tr.lat_deg, tr.lon_deg)
        out.append(summarize(apparent_speed(x, y, tr.t_sec, split_at_cut(tr.lon_deg, 0))))
    return out

def report(name, res):
    print(f"{name:34s} " + "  ".join(f"[{t.name}] r={m['ratio']:.2f} cv={m['cv']:.3f}" for t, m in zip(TRACKS, res))
          + f"  | mean cv={np.mean([m['cv'] for m in res]):.3f}")

# --- Family A: mix Kavrayskiy VII and uniform-x,  g = (1-a) gK + a gU ; Family B: g = sqrt(1/3) cos(phi)^p
class Fam(Projection):
    pass

def make(gfun, uniform_y, i_ref=97.4):
    base = Projection(i_ref, 0.0, uniform_y)
    def fwd(lat, lon):
        phi = np.deg2rad(np.asarray(lat, float)); lam = _wrap(np.deg2rad(np.asarray(lon, float)))
        _, y = base.forward(lat, lon)
        return 1.5 * lam * gfun(phi), y
    return fwd

gK = lambda phi: np.sqrt(1/3 - (phi/np.pi)**2)
gU = Projection(97.4, 0, True, True, 15.0)._g

print("== references")
report("Kavrayskiy VII (y=phi)", evaluate(make(gK, False)))
report("Kavrayskiy VII + uniform_y", evaluate(make(gK, True)))
report("uniform_x + uniform_y", evaluate(make(gU, True)))

print("== Family A: mix a (uniform_y on/off)")
best = []
for uy in (False, True):
    for a in np.linspace(0, 1, 11):
        res = evaluate(make(lambda phi, a=a: (1-a)*gK(phi) + a*gU(phi), uy))
        best.append((np.mean([m['cv'] for m in res]), f"A a={a:.1f} uy={uy}", res))
print("== Family B: cos^p (uniform_y on/off)")
for uy in (False, True):
    for p in np.linspace(0, 2.5, 11):
        res = evaluate(make(lambda phi, p=p: np.sqrt(1/3)*np.cos(phi)**p, uy))
        best.append((np.mean([m['cv'] for m in res]), f"B p={p:.2f} uy={uy}", res))
best.sort(key=lambda t: t[0])
for cv, name, res in best[:8]:
    report(name, res)
print("-- worst")
for cv, name, res in best[-3:]:
    report(name, res)

# --- Peirce quincuncial (PROJ), cut detection by jump length
print("== Peirce quincuncial")
pq = pyproj.Proj("+proj=peirce_q +lon_0=25 +shape=square +R=1")
def fwd_pq(lat, lon):
    x, y = pq(np.asarray(lon, float), np.asarray(lat, float))
    return np.asarray(x), np.asarray(y)
res = []
for tr in TRACKS:
    x, y = fwd_pq(tr.lat_deg, tr.lon_deg)
    s = np.hypot(np.diff(x), np.diff(y)) / DT
    jump = s > 5 * np.median(s)   # edge crossings of the square
    res.append(summarize(s[~jump]))
    print(f"  {tr.name}: {jump.sum()} edge crossings dropped")
report("Peirce quincuncial (R=1)", res)

# --- Mercator benchmark
print("== Mercator")
m = pyproj.Proj("+proj=merc +R=1")
report("Mercator (R=1)", evaluate(lambda lat, lon: tuple(np.asarray(a) for a in m(np.asarray(lon, float), np.asarray(lat, float)))))
