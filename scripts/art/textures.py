"""Draws the seamless textures of src/assets/tex: light grey tiles that 3D materials and CSS tint with their own colour.
Usage: python textures.py <out folder>"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = sys.argv[1]; N = 384
fy, fx = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N, indexing='ij')
yy, xx = np.mgrid[0:N, 0:N] / N
def norm(a, lo=1, hi=99): p, q = np.percentile(a, [lo, hi]); return np.clip((a - p) / (q - p), 0, 1)
def fbm(seed, beta=1.6, ax=1., ay=1., low=1, high=999):
    r = np.random.default_rng(seed); f = np.hypot(fx * ax, fy * ay); f[0, 0] = 1
    a = np.where((f >= low) & (f <= high), f ** -beta, 0) * np.exp(2j * np.pi * r.random((N, N))); a[0, 0] = 0
    return norm(np.fft.ifft2(a).real)
def cells(seed, k, jitter=1):
    r = np.random.default_rng(seed); p = (np.stack(np.meshgrid(np.arange(k), np.arange(k)), -1).reshape(-1, 2) + .5 + (r.random((k * k, 2)) - .5) * jitter) / k
    F = np.full((3, N, N), 9.); ident = np.zeros((N, N), int)
    for i, (px, py) in enumerate(p):
        dx = np.abs(xx - px); dy = np.abs(yy - py); d = np.hypot(np.minimum(dx, 1 - dx), np.minimum(dy, 1 - dy)) * k
        near = d < F[0]; ident[near] = i; F[1] = np.where(near, F[0], np.minimum(F[1], d)); F[0] = np.minimum(F[0], d)
    return F[0], F[1], r.random(k * k)[ident]
def warp(a, dx, dy): return a[np.round((yy + dy) * N).astype(int) % N, np.round((xx + dx) * N).astype(int) % N]
def shade(h, k): return 1 + ((h - np.roll(h, 1, 0)) + (h - np.roll(h, 1, 1))) * k
def strokes(seed, n, length, width, angle, spread, curve=0, tone=(110, 255), base=170):
    """Hair-thin strokes that wrap around the edges."""
    r = np.random.default_rng(seed); S = 2; im = Image.new('L', (N * S, N * S), base); d = ImageDraw.Draw(im)
    for _ in range(n):
        x, y = r.random(2) * N * S; a = angle + r.normal() * spread; l = length * S * (.6 + r.random() * .8); c = r.normal() * curve; t = int(r.uniform(*tone)); pts = []
        for i in range(7): pts.append((x, y)); x += np.cos(a) * l / 6; y += np.sin(a) * l / 6; a += c
        for ox in (-N * S, 0, N * S):
            for oy in (-N * S, 0, N * S): d.line([(px + ox, py + oy) for px, py in pts], fill=t, width=max(1, int(width * S * (.6 + r.random() * .7))))
    return np.asarray(im.resize((N, N), Image.LANCZOS)) / 255
def save(name, a, lo=.45, hi=1., q=80, size=N):
    a = lo + (hi - lo) * np.clip(a, 0, 1); Image.fromarray((a * 255).astype('uint8')).resize((size, size), Image.LANCZOS).save(f'{OUT}/{name}.webp', quality=q, method=6)

# Coat of a horse: short hair lying along the body, with soft dapples.
f1, f2, _ = cells(3, 6, .8); dap = np.clip(1.15 - f1 * 1.5, 0, 1)
save('hide', .55 * strokes(1, 16000, 13, .8, np.pi / 2, .16, .05) + .2 * fbm(2, 1.5) + .27 * dap, .5)
save('hair', .75 * strokes(4, 9000, 130, 1.4, np.pi / 2, .05, .02, (40, 255), 110) + .25 * fbm(5, 1.2, 1, 12), .2)
# Body feathers in overlapping rows.
k = 8; a = np.full((N, N), 0.); top = np.zeros((N, N))
r = np.random.default_rng(8)
for row in range(k * 2 + 3):
    for col in range(-1, k + 1):
        cx = (col + (row % 2) / 2 + .5) / k; cy = (row - 1) / (2 * k); t = np.random.default_rng((row % (2 * k)) * 97 + col % k).random()
        u = (xx - cx) * k; v = (yy - cy) * k / 1.35; inside = (np.abs(u) < .56 * np.sqrt(np.clip(1 - np.clip((v - .5) / .5, 0, 1) ** 2, 0, 1))) & (v > -.45) & (v < 1)
        tone = .5 + .22 * t + .1 * np.sin((np.abs(u) * 3 + v * 2) * 26) - .3 * np.exp(-(u / .035) ** 2) * (v < .85) + .45 * np.clip(v - .55, 0, 1) - .35 * np.clip(.4 - v, 0, 1)
        edge = np.clip((np.abs(u) / .56) ** 6 + np.clip(v, 0, 1) ** 10, 0, 1); a = np.where(inside, tone - .25 * edge, a)
save('plume', a, .3)
def planks(n, seed):
    w = np.floor(xx * n); g = np.zeros((N, N)); r = np.random.default_rng(seed)
    base = fbm(seed, 2.6, 1, 1.6); ring = np.sin((np.abs(xx * n % 1 - .5) * 1.5 + base * 3.2 + w * 1.7) * 9)
    fine = fbm(seed + 1, .9, 1, 26); g = .5 + .17 * ring + .3 * (fine - .5) + (r.random(n)[w.astype(int) % n] - .5) * .32
    gap = np.abs(xx * n - np.round(xx * n)); return g - .75 * np.exp(-(gap / .018) ** 2)
save('wood', planks(4, 11), .35)
f1, f2, i = cells(21, 7); crack = np.exp(-((f2 - f1 + (fbm(23, 1.2) - .5) * .16) / .05) ** 2); h = fbm(22, 1.5)
save('stone', (.35 + .4 * h + .22 * i) * shade(h, 5) - .32 * crack, .35)
save('grass', .8 * strokes(31, 15000, 20, 1.5, -np.pi / 2, .5, .12, (40, 255), 90) + .25 * fbm(32, 1.8), .42)
f1, f2, i = cells(41, 26); peb = np.clip(1 - f1 * 2.6, 0, 1) * (i > .72); h = fbm(42, 1.35)
save('soil', (.25 + .55 * h) * shade(h + peb * .5, 1.6) + .25 * peb, .45)
save('felt', .5 * strokes(51, 9000, 30, .7, 0, 9, .35, (120, 255), 190) + .3 * fbm(52, .6) + .2 * fbm(53, 1.8), .62)
n = 48; wv = np.abs(np.sin(xx * n * np.pi)) * ((np.floor(xx * n) + np.floor(yy * n)) % 2) + np.abs(np.sin(yy * n * np.pi)) * ((np.floor(xx * n) + np.floor(yy * n) + 1) % 2)
save('cloth', .7 * wv + .3 * fbm(61, 1.4), .6)
# Snake skin
n = 14; u = xx * n + yy * n; v = xx * n - yy * n; du = np.abs(u - np.floor(u) - .5) * 2; dv = np.abs(v - np.floor(v) - .5) * 2; m = np.maximum(du, dv); t = ((np.floor(u) * 7 + np.floor(v) * 13) % 5) / 5
save('scales', np.clip(1.05 - m ** 4, 0, 1) * (.6 + .15 * t + .25 * (u - np.floor(u))), .3)
save('metal', .6 * fbm(71, .7, .4, 30) + .4 * fbm(72, 1.8), .62)
f1, f2, i = cells(81, 24); save('leather', np.clip((f2 - f1) * 2.6, 0, 1) * .7 + .3 * fbm(82, 1.6), .5)
save('paper', .55 * fbm(91, .5) + .45 * fbm(92, 1.7), .86)
h = fbm(95, 1.7); f1, f2, i = cells(96, 30); save('bone', .8 * h * shade(h, 2) + .3 - .5 * (np.clip(1 - f1 * 4, 0, 1) * (i > .8)), .68)
rows, cols = 8, 4; by = yy * rows; bx = xx * cols + (np.floor(by) % 2) / 2; gx = np.minimum(bx % 1, 1 - bx % 1) / cols; gy = np.minimum(by % 1, 1 - by % 1) / rows; mort = np.clip(np.minimum(gx, gy) / .012, 0, 1); t = ((np.floor(bx) % cols * 5 + np.floor(by) * 11) % 7) / 7; h = fbm(98, 1.2)
save('brick', mort * (.45 + .3 * t + .3 * h) * shade(np.clip(mort, 0, 1), .25), .4)
f1, f2, i = cells(101, 7, .9); w = warp(f2 - f1, .06 * (fbm(102, 2) - .5), .06 * (fbm(103, 2) - .5)); save('water', np.exp(-(w / .13) ** 1.3) * .75 + .25 * fbm(104, 1.6), .62)
# Leaves of a hedge
S = 2; r = np.random.default_rng(111); im = Image.new('L', (N * S, N * S), 40); d = ImageDraw.Draw(im)
for q in range(2600):
    x, y = r.random(2) * N * S; a = r.random() * 6.28; l = 17 * S * (.6 + .5 * r.random()); t = int(70 + 150 * q / 2600 + r.random() * 34); c, s = np.cos(a), np.sin(a); o = [(0, 0), (.3, .24), (.65, .2), (1, 0), (.65, -.2), (.3, -.24)]
    for ox in (-N * S, 0, N * S):
        for oy in (-N * S, 0, N * S):
            P = [(x + ox + (u * c - v * s) * l, y + oy + (u * s + v * c) * l) for u, v in o]; d.polygon(P, fill=t); d.line([P[0], P[3]], fill=t - 45, width=S)
save('leaf', np.asarray(im.resize((N, N), Image.LANCZOS)) / 255, .25)
# Craters
h = fbm(121, 1.5); c = np.zeros((N, N)); r = np.random.default_rng(122)
for _ in range(46):
    px, py = r.random(2); R = .015 + .075 * r.random() ** 3; dx = (xx - px + .5) % 1 - .5; dy = (yy - py + .5) % 1 - .5; q = np.hypot(dx, dy) / R; c += np.where(q < 1, (q ** 2 - 1) * .7, 0) * min(1, R * 22) + .35 * np.exp(-((q - 1.05) / .14) ** 2) * min(1, R * 22)
save('moon', (.45 + .35 * h) * shade(h * .5 + c, 2.6) + .1 * c, .35)
# Ram's horn ornament as white with alpha, cut like felt.
S = 4; M = 384; im = Image.new('L', (M * S, M * S), 0); d = ImageDraw.Draw(im)
def bez(p, n=40): t = np.linspace(0, 1, n)[:, None]; p = np.array(p, float); return (1 - t) ** 3 * p[0] + 3 * (1 - t) ** 2 * t * p[1] + 3 * (1 - t) * t * t * p[2] + t ** 3 * p[3]
def horn(cx, cy, s, ang, w):
    c, sn = np.cos(ang), np.sin(ang)
    for k in (-1, 1):
        P = np.concatenate([bez([(0, 1), (0, .3), (.02 * k, -.35), (.38 * k, -.72)]), bez([(.38 * k, -.72), (.8 * k, -1.02), (1.12 * k, -.45), (.78 * k, -.2)]), bez([(.78 * k, -.2), (.56 * k, -.06), (.36 * k, -.26), (.52 * k, -.42)])])
        for i, (x, y) in enumerate(P):
            X = cx + (x * c - y * sn) * s; Y = cy + (x * sn + y * c) * s; R = w * (1 - .45 * i / len(P))
            for ox in (-M, 0, M):
                for oy in (-M, 0, M): d.ellipse([(X + ox - R) * S, (Y + oy - R) * S, (X + ox + R) * S, (Y + oy + R) * S], fill=255)
for i in range(4): horn(M / 2 + 62 * np.sin(i * np.pi / 2), M / 2 - 62 * np.cos(i * np.pi / 2), 62, i * np.pi / 2, 11); horn(62 * np.sin(i * np.pi / 2), -62 * np.cos(i * np.pi / 2), 62, i * np.pi / 2, 11)
for cx, cy in ((M / 2, 0), (0, M / 2)):
    for ox in (0, M):
        for oy in (0, M): d.polygon([((cx + ox + a) * S, (cy + oy + b) * S) for a, b in ((0, -26), (26, 0), (0, 26), (-26, 0))], fill=255)
m = im.resize((256, 256), Image.LANCZOS); Image.merge('RGBA', [Image.new('L', m.size, 255)] * 3 + [m]).save(f'{OUT}/orna.webp', quality=70, method=6)
# One flight feather with alpha: shaft, barbs, dark bands.
W, H = 128, 512; v, u = np.mgrid[0:H, 0:W]; u = (u + .5) / W * 2 - 1; v = (v + .5) / H
half = np.where(u < 0, .62, .9) * np.clip(np.minimum(v / .16, 1), 0, 1) ** .6 * np.sqrt(np.clip(1 - np.clip((v - .72) / .28, 0, 1) ** 2, 0, 1)); A = np.clip((half - np.abs(u)) * 14, 0, 1)
split = np.sin((v * 7 + np.abs(u) * .5) * 6.28); A *= np.where((np.abs(u) > half * .55) & (split > .985), .2, 1)
sh = np.clip((.05 - np.abs(u)) * 30, 0, 1) * (v < .95); A = np.maximum(A, sh)
g = .72 + .1 * np.sin((v * 1.0 - np.abs(u) * .12) * 560) - .3 * (np.sin(v * 34 + 1) > .55) * (v < .7) - .42 * np.clip((v - .66) * 4, 0, 1); g = np.clip(g, .2, 1) * (1 - .18 * (u > 0)); g = g * (1 - sh) + .98 * sh * (1 - .4 * v)
G = Image.fromarray((np.clip(g, 0, 1) * 255).astype('uint8')); Image.merge('RGBA', [G, G, G, Image.fromarray((A * 255).astype('uint8'))]).save(f'{OUT}/quill.webp', quality=82, method=6)
# Clouds: a wide strip that closes into a ring.
W, H = 1024, 256; r = np.random.default_rng(131); FY, FX = np.meshgrid(np.fft.fftfreq(H) * H, np.fft.fftfreq(W) * W, indexing='ij'); f = np.hypot(FX * .8, FY * 2.4); f[0, 0] = 1; q = np.fft.ifft2(np.where(f > 2, f ** -1.75, 0) * np.exp(2j * np.pi * r.random((H, W)))).real; q = norm(q)
v = np.linspace(0, 1, H)[:, None]; al = np.clip((q - .5) * 3.4, 0, 1) * np.clip(np.minimum(v / .3, (1 - v) / .2), 0, 1); lit = np.clip(.97 + (q - np.roll(q, 9, 0)) * -.7, .87, 1)
L = Image.fromarray((lit * 255).astype('uint8')); Image.merge('RGBA', [L, L, L, Image.fromarray((al * 245).astype('uint8'))]).save(f'{OUT}/cloud.webp', quality=45, method=6)
