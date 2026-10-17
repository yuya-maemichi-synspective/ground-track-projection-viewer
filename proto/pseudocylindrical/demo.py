"""Driver: one SSO track and one lower-inclination track, rendered with metrics."""
import sys
import numpy as np
import matplotlib.pyplot as plt
from projection import Projection
from tracks import satellite_from_elements, satellite_from_tle, sample_track
from render import new_figure, draw_coastlines, draw_track
from metrics import apparent_speed, summarize


def main(i_ref=97.4, lambda0=0.0, tle_path=None, hours=3.0, dt=10.0, out="ground_tracks.png", uniform_y=1.0, uniform_x=0.0, n_ref=15.0):
    proj = Projection(i_ref, lambda0, bool(uniform_y), bool(uniform_x), n_ref)
    sats = []
    if tle_path:
        lines = [l.strip() for l in open(tle_path) if l.strip()]
        for i in range(0, len(lines) - 2, 3):
            sats.append(satellite_from_tle(lines[i], lines[i + 1], lines[i + 2]))
    else:
        sats = [satellite_from_elements("SSO 560km i=97.4", 560, 97.4, raan_deg=100),
                satellite_from_elements("LEO 420km i=51.6", 420, 51.6, raan_deg=30)]

    fig, ax = new_figure(proj)
    draw_coastlines(ax, proj)
    for sat, color in zip(sats, plt.cm.tab10.colors):
        tr = sample_track(sat, hours * 3600, dt)
        x, y, mask = draw_track(ax, proj, tr, color=color)
        m = summarize(apparent_speed(x, y, tr.t_sec, mask))
        print(f"{tr.name:24s} inc={tr.inclination_deg:6.2f}  ratio={m['ratio']:.3f}  cv={m['cv']:.3f}  n={m['n']}")
    ax.legend(loc="lower left", fontsize=8)
    ax.set_title(f"i_ref={i_ref}°  (i_eff={proj.i_eff_deg:.1f}°)  lambda0={lambda0}°  uniform_y={bool(uniform_y)}  uniform_x={bool(uniform_x)}", fontsize=9)
    fig.savefig(out, dpi=150, bbox_inches="tight")
    print("wrote", out)


if __name__ == "__main__":
    kw = {}
    for a in sys.argv[1:]:
        k, v = a.split("=")
        kw[k] = v if k in ("tle_path", "out") else float(v)
    main(**kw)
