"""Render ground tracks on Peirce quincuncial: single square with time ticks, and a 2x2 tiling
showing tracks continuing across the square's edges."""
import json, numpy as np
import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
from conformal import Conformal, cut_mask, segments
from tracks import satellite_from_elements, sample_track

proj = Conformal("peirce_q_square", 0.0)
# half side of the square: the south pole sits at the corners
L = float(np.nanmax(np.abs(proj.forward(np.array([-89.999]), np.array([0.0]))[0])))

def tile(x, y, a, b):
    """Map a point of the base square into tile (a, b): odd tiles are rotated 180 degrees."""
    s = -1.0 if (a + b) % 2 else 1.0
    return s * x + 2 * L * a, s * y + 2 * L * b

def draw_coast(ax, tiles):
    gj = json.load(open("ne_110m_coastline.geojson"))
    for feat in gj["features"]:
        g = feat["geometry"]
        for line in (g["coordinates"] if g["type"] == "MultiLineString" else [g["coordinates"]]):
            arr = np.asarray(line); x, y = proj.forward(arr[:, 1], arr[:, 0])
            for sx, sy in segments(x, y, cut_mask(x, y, 8.0)):
                for a, b in tiles:
                    tx, ty = tile(sx, sy, a, b); ax.plot(tx, ty, lw=0.4, color="0.55")

def draw_tracks(ax, tracks, tiles, ticks_every_sec=600):
    for tr, color in zip(tracks, plt.cm.tab10.colors):
        x, y = proj.forward(tr.lat_deg, tr.lon_deg); mask = cut_mask(x, y)
        tick = (tr.t_sec % ticks_every_sec) == 0
        first = True
        for sx, sy in segments(x, y, mask):
            for a, b in tiles:
                tx, ty = tile(sx, sy, a, b)
                ax.plot(tx, ty, lw=1.1, color=color, label=tr.name if first else None); first = False
        for a, b in tiles:
            tx, ty = tile(x[tick], y[tick], a, b)
            ax.plot(tx, ty, "o", ms=2.5, color=color, mec="k", mew=0.3)
        tx, ty = tile(x[:1], y[:1], 0, 0); ax.plot(tx, ty, "s", ms=6, color=color, mec="k")

def frame(ax, tiles):
    for a, b in tiles:
        ax.plot([2*L*a-L, 2*L*a+L, 2*L*a+L, 2*L*a-L, 2*L*a-L], [2*L*b-L, 2*L*b-L, 2*L*b+L, 2*L*b+L, 2*L*b-L], color="k", lw=0.7)

tracks = [sample_track(satellite_from_elements("SSO 97.4 / 560 km", 560, 97.4, 100), 1.5*5760, 10),
          sample_track(satellite_from_elements("LEO 51.6 / 420 km", 420, 51.6, 30), 1.5*5560, 10),
          sample_track(satellite_from_elements("LEO 30 / 500 km", 500, 30.0, 200), 1.5*5680, 10)]

fig, ax = plt.subplots(figsize=(9, 9)); t0 = [(0, 0)]
frame(ax, t0); draw_coast(ax, t0); draw_tracks(ax, tracks, t0)
ax.set_aspect("equal"); ax.axis("off"); ax.legend(loc="lower left", fontsize=8)
ax.set_title("Peirce quincuncial — 1.5 orbits each, dots every 10 min, square = start", fontsize=9)
fig.savefig("peirce_tracks.png", dpi=140, bbox_inches="tight")

fig, ax = plt.subplots(figsize=(11, 11)); t4 = [(0, 0), (1, 0), (0, 1), (1, 1)]
frame(ax, t4); draw_coast(ax, t4); draw_tracks(ax, tracks, t4)
ax.set_aspect("equal"); ax.axis("off"); ax.legend(loc="lower left", fontsize=8)
ax.set_title("Peirce quincuncial, 2x2 tiling — tracks continue across the edges", fontsize=9)
fig.savefig("peirce_tracks_tiled.png", dpi=120, bbox_inches="tight")
print("L =", L)
