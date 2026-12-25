"""Daylight sky for the games from a CC0 panorama of Poly Haven (winter_lake_01, npm aframe-enviropacks). python sky.py in.jpg out.webp"""
import sys, numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
m = Image.open(sys.argv[1]).convert('RGB').resize((4096, 2048), Image.LANCZOS); a = np.asarray(m).astype(float)[:1024] / 255; h = 1024
cut = int(h * (1 - 7.5 / 90)); a[cut:] = a[cut - 6:cut].mean(0)  # houses on the horizon go behind the mountains
a = a ** 2.2; y = np.linspace(1, 0, h)[:, None, None]; l = a.mean(2, keepdims=True)
a = a * 2.9; a = a / (1 + a * .42); g = np.array([.80, .98, 1.16]); a = a * (g * (y ** .5) + np.array([1.0, 1.0, 1.02]) * (1 - y ** .5)); l = a.mean(2, keepdims=True); a = l + (a - l) * 1.18
haze = np.array([.62, .74, .86]); k = np.clip(1 - y * 90 / 13, 0, 1) ** 1.5 * .55; a = a * (1 - k) + haze * k
Image.fromarray((np.clip(a, 0, 1) ** (1 / 2.2) * 255).astype('u1')).resize((3072, 768), Image.LANCZOS).save(sys.argv[2], quality=88, method=6)
