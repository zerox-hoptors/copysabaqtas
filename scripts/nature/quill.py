"""One flight feather, grey with alpha, tip up: 192x768. python quill.py out.webp"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
W, H = 384, 1536; r = np.random.default_rng(8); y, x = np.mgrid[0:H, 0:W]; t = 1 - y / (H - 1); u = (x - W / 2) / (W / 2) + .10 * np.sin(t * 2.2) - .06; side = np.where(u > 0, 1., -1.)
half = np.where(u > 0, .86, .60) * np.clip(t / .10, 0, 1) ** .55 * np.clip((1 - t) / .13, 0, 1) ** .5 * (.86 + .14 * np.sin(t * 3))
k = t - np.abs(u) * .17 ; n = lambda s, a, b: gaussian_filter(r.random((a, b)), s, mode='wrap')
row = n(1.1, 1400, 1)[:, 0]; row = (row - row.mean()) / row.std(); row2 = n(9, 1400, 1)[:, 0]; row2 = (row2 - row2.mean()) / row2.std(); idx = np.clip(((k + .2) / 1.25 * 1400), 0, 1399).astype(int); idx = np.where(u > 0, idx, 1399 - idx)
barb = row[idx]; wide = row2[idx]; gap = np.zeros_like(t)
for c, s, d in ((.33, 1, .5), (.57, -1, .4), (.71, 1, .62), (.86, -1, .5), (.22, -1, .6)): gap = np.maximum(gap, (side == s) * np.clip((np.abs(u) / np.maximum(half, .01) - d) / (1 - d), 0, 1) * (np.abs(k - c + .1) < .010 * np.clip((np.abs(u) / np.maximum(half, .01) - d) / (1 - d), 0, 1)))
edge = half + .018 * barb; a = np.clip((edge - np.abs(u)) * 60, 0, 1) * (1 - gap); shaft = np.abs(u) < .035 * (1 - t * .75) + .006
L = .62 + .055 * barb + .05 * wide - .20 * (t < .34) * 0; L += .16 * np.exp(-(np.abs(u) / .16) ** 2) * -.6; L *= 1 - .34 * np.clip((t - .55) / .4, 0, 1)                     # darker tip
mott = n(7, H, W); mott = (mott - mott.mean()) / mott.std(); L += np.clip(.42 - t, 0, .4) * (.55 + .5 * np.clip(mott + np.sin(k * 60) * .8, -1, 1)); L -= .10 * (np.abs(u) / np.maximum(half, .05)) ** 4
L = np.where(shaft, .86 - .25 * np.abs(u) / .04 * (u > 0), L); a = np.maximum(a, shaft & (t < .985)); L = np.clip(L, 0, 1)
im = np.dstack([L * 255] * 3 + [a * 255]).astype('u1'); Image.fromarray(im, 'RGBA').resize((192, 768), Image.LANCZOS).save(sys.argv[1], quality=78, method=6)
