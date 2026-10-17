"""Compare conformal candidates: ratio, CV, cut crossings; render one figure per candidate."""
import sys, json
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from conformal import Conformal, CANDIDATES, cut_mask, segments, boundary
from tracks import satellite_from_elements, satellite_from_tle, sample_track
from metrics import apparent_speed, summarize

DT = 10.0


def load_tracks(tle_path=None, hours=3.0):
    if tle_path:
        lines = [l.strip() for l in open(tle_path) if l.strip()]
        sats = [satellite_from_tle(lines[i], lines[i+1], lines[i+2]) for i in range(0, len(lines)-2, 3)]
    else:
        sats = [satellite_from_elements("SSO 97.4", 560, 97.4, 100),
                satellite_from_elements("LEO 51.6", 420, 51.6, 30),
                satellite_from_elements("LEO 30.0", 500, 30.0, 200)]
    return [sample_track(s, hours*3600, DT) for s in sats]


def draw_coastlines(ax, proj, path="ne_110m_coastline.geojson"):
    gj = json.load(open(path))
    for feat in gj["features"]:
        g = feat["geometry"]
        lines = g["coordinates"] if g["type"] == "MultiLineString" else [g["coordinates"]]
        for line in lines:
            arr = np.asarray(line)
            x, y = proj.forward(arr[:, 1], arr[:, 0])
            m8 = cut_mask(x, y, factor=8.0, lon_deg=arr[:, 0], lambda0_deg=proj.lambda0_deg) if proj.name == "mercator" else cut_mask(x, y, factor=8.0)
            for sx, sy in segments(x, y, m8):
                ax.plot(sx, sy, lw=0.4, color="0.5")


def main(lambda0=0.0, tle_path=None, hours=3.0, names=None):
    tracks = load_tracks(tle_path, hours)
    names = names or list(CANDIDATES)
    rows = []
    for name in names:
        proj = Conformal(name, lambda0)
        fig, ax = plt.subplots(figsize=(9, 9) if "merc" not in name else (12, 7))
        try:
            bx, by = boundary(proj)
            ax.plot(bx, by, color="k", lw=0.6)
        except Exception:
            pass
        draw_coastlines(ax, proj)
        row = {"projection": name}
        for tr, color in zip(tracks, plt.cm.tab10.colors):
            x, y = proj.forward(tr.lat_deg, tr.lon_deg)
            mask = cut_mask(x, y, lon_deg=tr.lon_deg, lambda0_deg=lambda0) if name == "mercator" else cut_mask(x, y)
            first = True
            for sx, sy in segments(x, y, mask):
                ax.plot(sx, sy, lw=1.0, color=color, label=tr.name if first else None); first = False
            m = summarize(apparent_speed(x, y, tr.t_sec, mask))
            row[tr.name] = (m["ratio"], m["cv"], int(mask.sum()))
        row["mean_cv"] = float(np.mean([v[1] for k, v in row.items() if isinstance(v, tuple)]))
        rows.append(row)
        ax.set_aspect("equal"); ax.axis("off"); ax.legend(loc="lower left", fontsize=8)
        ax.set_title(f"{name}  lambda0={lambda0}°  mean cv={row['mean_cv']:.3f}", fontsize=9)
        fig.savefig(f"cmp_{name}.png", dpi=130, bbox_inches="tight"); plt.close(fig)

    tn = [t.name for t in tracks]
    print("| projection | " + " | ".join(f"{n} ratio / cv / cuts" for n in tn) + " | mean cv |")
    print("|---|" + "---|" * (len(tn) + 1))
    for r in sorted(rows, key=lambda r: r["mean_cv"]):
        print(f"| {r['projection']} | " + " | ".join(f"{r[n][0]:.2f} / {r[n][1]:.3f} / {r[n][2]}" for n in tn) + f" | {r['mean_cv']:.3f} |")


def sweep(name="peirce_q_square", step=5.0, tle_path=None, hours=3.0):
    """Mean CV as a function of lambda0 (Peirce has 90-degree symmetry)."""
    tracks = load_tracks(tle_path, hours)
    for lam0 in np.arange(0, 90, step):
        proj = Conformal(name, lam0)
        cvs = []
        for tr in tracks:
            x, y = proj.forward(tr.lat_deg, tr.lon_deg)
            cvs.append(summarize(apparent_speed(x, y, tr.t_sec, cut_mask(x, y)))["cv"])
        print(f"lambda0={lam0:5.1f}  cv=" + " ".join(f"{c:.3f}" for c in cvs) + f"  mean={np.mean(cvs):.3f}")


if __name__ == "__main__":
    kw = {}
    for a in sys.argv[1:]:
        k, v = a.split("=", 1)
        kw[k] = v if k in ("tle_path", "name") else float(v)
    (sweep if kw.pop('sweep', 0) else main)(**kw)
