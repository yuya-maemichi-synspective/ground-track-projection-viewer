"""Apparent-speed uniformity metrics for projected tracks."""
import numpy as np


def apparent_speed(x, y, t_sec, split_mask=None):
    """s_k = |p_{k+1}-p_k| / dt. Pairs flagged in split_mask (cut crossings) are dropped."""
    dx, dy, dt = np.diff(x), np.diff(y), np.diff(t_sec)
    s = np.hypot(dx, dy) / dt
    keep = np.isfinite(s)
    if split_mask is not None:
        keep &= ~split_mask
    return s[keep]


def summarize(s):
    return {"ratio": float(s.max() / s.min()), "cv": float(s.std() / s.mean()), "n": int(s.size)}
