"""Rendering: coastlines + tracks, with polylines split at the cut meridian."""
import json
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from projection import Projection, _wrap


def split_at_cut(lon_deg, lambda0_deg):
    """Boolean mask over consecutive pairs: True where the segment crosses the cut."""
    lam = _wrap(np.deg2rad(lon_deg - lambda0_deg))
    return np.abs(np.diff(lam)) > np.pi


def segments(x, y, mask):
    """Split (x,y) into runs separated where mask is True or x is NaN."""
    breaks = np.flatnonzero(mask | ~np.isfinite(x[1:]) | ~np.isfinite(x[:-1])) + 1
    for seg in np.split(np.arange(len(x)), breaks):
        if len(seg) > 1:
            yield x[seg], y[seg]


def draw_coastlines(ax, proj, path="ne_110m_coastline.geojson", **kw):
    with open(path) as f:
        gj = json.load(f)
    for feat in gj["features"]:
        g = feat["geometry"]
        lines = g["coordinates"] if g["type"] == "MultiLineString" else [g["coordinates"]]
        for line in lines:
            arr = np.asarray(line)
            lon, lat = arr[:, 0], arr[:, 1]
            x, y = proj.forward(lat, lon)
            for sx, sy in segments(x, y, split_at_cut(lon, proj.lambda0_deg)):
                ax.plot(sx, sy, lw=0.4, color="0.5", **kw)


def draw_track(ax, proj, track, **kw):
    x, y = proj.forward(track.lat_deg, track.lon_deg)
    mask = split_at_cut(track.lon_deg, proj.lambda0_deg)
    first = True
    for sx, sy in segments(x, y, mask):
        ax.plot(sx, sy, lw=0.9, label=track.name if first else None, **kw)
        first = False
    return x, y, mask


def new_figure(proj):
    fig, ax = plt.subplots(figsize=(12, 7))
    fx, fy = proj.frame()
    ax.plot(fx, fy, color="k", lw=0.6)
    ax.set_aspect("equal")
    ax.axis("off")
    return fig, ax
