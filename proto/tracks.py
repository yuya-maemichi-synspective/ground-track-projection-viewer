"""Satellite ground tracks from TLE (or orbital elements) via skyfield/SGP4."""
from dataclasses import dataclass
import numpy as np
from sgp4.api import Satrec, WGS72
from skyfield.api import EarthSatellite, load, wgs84

TS = load.timescale()
MU = 398600.4418  # km^3/s^2
R_EARTH = 6378.137


@dataclass
class Track:
    name: str
    t_sec: np.ndarray   # seconds from start
    lat_deg: np.ndarray
    lon_deg: np.ndarray
    inclination_deg: float


def satellite_from_tle(name: str, line1: str, line2: str) -> EarthSatellite:
    return EarthSatellite(line1, line2, name, TS)


def satellite_from_elements(name: str, alt_km: float, inc_deg: float,
                            raan_deg: float = 0.0, epoch_jd: float = 2461000.5) -> EarthSatellite:
    """Circular orbit from altitude and inclination, as an SGP4 record."""
    a = R_EARTH + alt_km
    n_rad_per_min = np.sqrt(MU / a ** 3) * 60.0
    sat = Satrec()
    sat.sgp4init(WGS72, "i", 0, epoch_jd - 2433281.5, 0.0, 0.0, 0.0,
                 0.0, 0.0, np.deg2rad(inc_deg), 0.0, n_rad_per_min, np.deg2rad(raan_deg))
    es = EarthSatellite.from_satrec(sat, TS)
    es.name = name
    return es


def sample_track(sat: EarthSatellite, duration_sec: float, dt_sec: float = 10.0) -> Track:
    t0 = sat.epoch
    t_sec = np.arange(0.0, duration_sec, dt_sec)
    t = TS.tt_jd(t0.tt + t_sec / 86400.0)
    sp = wgs84.subpoint(sat.at(t))
    return Track(sat.name, t_sec, sp.latitude.degrees, sp.longitude.degrees,
                 float(np.rad2deg(sat.model.inclo)))
