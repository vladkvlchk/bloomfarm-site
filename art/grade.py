"""Fog and tone for the renders of farm.py. Writes a PNG with an alpha channel. render.sh calls it."""
import argparse

import numpy as np
import OpenEXR
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument("src")
ap.add_argument("dst")
ap.add_argument("--small", help="also write a copy at 60 % of the size, for phones")
ap.add_argument("--exposure", type=float, default=0.0, help="in stops")
ap.add_argument("--fog", type=float, default=0.0, help="share of fog at the far end")
ap.add_argument("--fog-from", type=float, default=14.0, help="metres without fog")
ap.add_argument("--fog-depth", type=float, default=270.0, help="metres until the fog has taken 63 % of its share")
ap.add_argument("--fog-colour", default="#DCE5FF")
a = ap.parse_args()


def linear(h):
    c = np.array([int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)])
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def encode(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def tone(c):
    """A soft shoulder: the midtones stay as rendered, the lights roll off below white."""
    knee = 0.62
    over = np.maximum(c - knee, 0)
    return np.where(c <= knee, c, knee + (1 - knee) * (1 - np.exp(-over / (1 - knee))))


passes = {name: channel for part in OpenEXR.File(a.src).parts for name, channel in part.channels.items()}
rgba = np.array(next(c for name, c in passes.items() if "Combined" in name).pixels, np.float32)
depth = np.array(next(c for name, c in passes.items() if "Depth" in name).pixels, np.float32)
depth = depth.reshape(*rgba.shape[:2], -1)[..., 0]
alpha = np.clip(rgba[..., 3:4], 0, 1)
rgb = tone(np.maximum(rgba[..., :3], 0) / np.maximum(alpha, 1e-4) * 2**a.exposure)
if a.fog:
    fog = a.fog * (1 - np.exp(-np.clip(depth - a.fog_from, 0, None) / a.fog_depth))[..., None]
    rgb = rgb * (1 - fog) + linear(a.fog_colour) * fog

out = np.concatenate([encode(rgb), alpha], axis=2)
image = Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA")
image.save(a.dst)
if a.small:
    image.resize((round(image.width * 0.6), round(image.height * 0.6)), Image.Resampling.LANCZOS).save(a.small)
