"""Builds the famous places of both maps: exact shapes, painted surfaces and baked soft shade.
Everything is made of charts: a piece of surface that knows its own flat size, so the picture atlas packs itself.
Axes as in the app: y up, the front looks to +z, about two units tall."""
import numpy as np, zlib, math, os, bpy
from contextlib import contextmanager
RNG = np.random.default_rng(7); TAB = RNG.random(4096); PERM = RNG.permutation(4096)
V = lambda *a: np.array(a, float)
rgb = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
mix = lambda a, b, t: a + (b - a) * np.clip(t, 0, 1)[..., None]
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def noise(p, k=1.):
    """Smooth noise 0…1 at the points p (n×3)."""
    p = np.asarray(p, float) * k + 71.3; i = np.floor(p).astype(int); f = p - i; f = f * f * (3 - 2 * f); o = 0
    h = lambda a, b, c: TAB[PERM[(PERM[(PERM[a & 4095] + b) & 4095] + c) & 4095]]
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): o = o + h(i[:, 0] + a, i[:, 1] + b, i[:, 2] + c) * (f[:, 0] if a else 1 - f[:, 0]) * (f[:, 1] if b else 1 - f[:, 1]) * (f[:, 2] if c else 1 - f[:, 2])
    return o


def fbm(p, k=1., n=4): return sum(noise(p, k * 2 ** i + i * .17) * .5 ** i for i in range(n)) / sum(.5 ** i for i in range(n))


def cell(a): return TAB[PERM[(PERM[a[..., 0].astype(int) & 4095] + a[..., 1].astype(int)) & 4095]]


upright = lambda c: 1 - np.abs(c.n[:, 1])   # dirt gathers on walls, not on floors
# ---------- paint: every function gets a chart sample c (c.p place, c.n normal, c.q flat metres, c.s 0…1 across the chart) and returns colours
def plain(color, vary=.1, grain=.08, dirt=.25, k=3.):
    c0 = rgb(color)
    def f(c): a = fbm(c.p, k); b = noise(c.p, 60); g = 1 + (a - .5) * 2 * vary + (b - .5) * 2 * grain; g = g * (1 - dirt * upright(c) * step(.35, 0, c.p[:, 1]) * (.4 + .6 * noise(c.p * V(1, .2, 1), 14))); return c0 * g[:, None]
    return f


def streak(paint, amount=.18, color='3a3024'):
    d = rgb(color)
    return lambda c: mix(paint(c), d, amount * step(.45, .8, fbm(c.p * V(1, .12, 1), 11)) * (np.abs(c.n[:, 1]) < .5))


def brick(color, mortar='cbb894', w=.075, h=.028, vary=.16, dirt=.2, joint=.12):
    c0, m = rgb(color), rgb(mortar)
    def f(c):
        y = c.q[:, 1] / h; r = np.floor(y); x = c.q[:, 0] / w + (r % 2) * .5; i = np.floor(x); u, v = x - i, y - r
        j = np.minimum(np.minimum(u, 1 - u) * w / h, np.minimum(v, 1 - v)); t = cell(np.stack([i, r], -1)); o = c0 * (1 + (t - .5) * 2 * vary + (fbm(c.p, 4) - .5) * .3)[:, None]
        return mix(mix(o, m * .92, step(joint, joint * .4, j) * .7), o * .6, dirt * upright(c) * step(.3, 0, c.p[:, 1]))
    return f


def blocks(color, w=.16, h=.08, vary=.09, line=.45, dirt=.25):
    c0 = rgb(color)
    def f(c):
        y = c.q[:, 1] / h; r = np.floor(y); x = c.q[:, 0] / w + (r % 2) * .5 + r * .13; i = np.floor(x); u, v = x - i, y - r; j = np.minimum(np.minimum(u, 1 - u) * w / h, np.minimum(v, 1 - v)); t = cell(np.stack([i, r], -1))
        g = (1 + (t - .5) * 2 * vary + (fbm(c.p, 9) - .5) * .35) * (1 - line * step(.09, .03, j)) * (1 - dirt * upright(c) * step(.3, 0, c.p[:, 1])); return c0 * g[:, None]
    return f


def banna(base, a, b, size=.11):
    """Glazed bricks laid in diamonds between plain ones, as on the walls of Turkistan."""
    B, c1, c2 = brick(base, w=.05, h=.02), rgb(a), rgb(b)
    def f(c):
        k = size / 9; x, y = np.floor(c.q[:, 0] / k), np.floor(c.q[:, 1] / k); X, Y = np.abs((x % 18) - 9), np.abs((y % 18) - 9); d = X + Y; g = 1 + (cell(np.stack([x, y], -1)) - .5)[:, None] * .5
        o = B(c); o = np.where(((d == 9) | (d == 8))[:, None], c1 * g, o); o = np.where(((d == 5) | (d == 13))[:, None], c2 * g, o); return np.where((d <= 1)[:, None], rgb('f3efe0') * g, o)
    return f


def girih(ground, line, star, size=.12, edge=None):
    """A star-and-cross tile pattern."""
    g0, l, s0 = rgb(ground), rgb(line), rgb(star)
    def f(c):
        x, y = (c.q[:, 0] / size) % 1 - .5, (c.q[:, 1] / size) % 1 - .5; r = np.hypot(x, y); w = np.arctan2(y, x); star_ = r * (1 + .28 * np.cos(8 * w)); o = np.repeat(g0[None], len(x), 0) * (1 + (noise(c.p, 45) - .5) * .4)[:, None]
        d = np.minimum(np.abs(np.abs(x) - np.abs(y)), np.minimum(.5 - np.abs(x), .5 - np.abs(y))); o = mix(o, l, step(.06, .03, d)); o = mix(o, s0, step(.27, .24, star_)); o = mix(o, l, step(.045, .02, np.abs(star_ - .27))); return mix(o, l, step(.09, .06, star_))
    return f


def glaze(color, vary=.18, k=.03):
    """Small glazed tiles, each a little different."""
    c0 = rgb(color)
    def f(c): i = np.floor(c.q / k); u = c.q / k - i; j = np.minimum(np.minimum(u[:, 0], 1 - u[:, 0]), np.minimum(u[:, 1], 1 - u[:, 1])); return c0 * ((1 + (cell(i) - .5) * 2 * vary + (fbm(c.p, 5) - .5) * .3) * (1 - .28 * step(.12, .03, j)))[:, None]
    return f


def rows(color, h=.035, w=.03, dark=.45, vary=.12):
    """Roof tiles or shingles: rows with a dark lower edge."""
    c0 = rgb(color)
    def f(c): y = c.q[:, 1] / h; r = np.floor(y); x = c.q[:, 0] / w + (r % 2) * .5; i = np.floor(x); u, v = x - i, y - r; return c0 * ((1 + (cell(np.stack([i, r], -1)) - .5) * 2 * vary + (fbm(c.p, 4) - .5) * .4) * (1 - dark * step(.25, 0, v)) * (1 - .3 * step(.14, .02, np.minimum(u, 1 - u))))[:, None]
    return f


def panes(wall, glass, nx, ny, gap=(.32, .3), arch=False, frame=None, sill=True, y0=0., y1=1.):
    """A wall with nx × ny windows; `wall` is a paint, `glass` a colour."""
    g0 = rgb(glass); fr = rgb(frame) if frame else None
    def f(c):
        o = wall(c); y = (c.s[:, 1] - y0) / (y1 - y0); x = c.s[:, 0] * nx; i, u = np.floor(x), x % 1 - .5; j, v = np.floor(y * ny), (y * ny) % 1 - .5; a, b = .5 - gap[0], .5 - gap[1]; on = (y > 0) & (y < 1)
        d = np.maximum(np.abs(u) / a, np.abs(v) / b) if not arch else np.where(v > b - a * (ny / nx) * c.w[1] / c.w[1], np.maximum(np.abs(u) / a, 0) + np.maximum(0, (v - b * .45) / (b * .55)) ** 2 * .9, np.maximum(np.abs(u) / a, np.abs(v) / b))
        g = g0 * (.75 + .5 * cell(np.stack([i, j], -1)) + .25 * (v + .5))[:, None]
        if fr is not None: o = np.where(((d < 1.28) & on)[:, None], fr * (1 + (noise(c.p, 30) - .5) * .15)[:, None], o); g = np.where(((np.abs(u) < .035) | (np.abs(v) < .03))[:, None], fr * .9, g)
        else: o = np.where(((d < 1.15) & on)[:, None], o * .72, o)
        return np.where(((d < 1) & on)[:, None], g, o)
    return f


def band(paint, *bands):
    """Horizontal bands (from, to, paint) by the height across the chart."""
    def f(c):
        o = paint(c)
        for a, b, q in bands: m = (c.s[:, 1] >= a) & (c.s[:, 1] < b); o = np.where(m[:, None], q(c), o)
        return o
    return f


def stripes(a, b, n, twist=0., soft=.1, vertical=False):
    A, B = rgb(a), rgb(b)
    def f(c): x = (c.s[:, 0] if not vertical else c.s[:, 1]) * n + c.s[:, 1] * twist; t = np.abs((x % 1) - .5) * 2; return mix(A, B, step(.5 - soft, .5 + soft, t)) * (1 + (noise(c.p, 40) - .5) * .25)[:, None]
    return f


def strata(colors, k=9., wob=.35, dark=.35):
    L = np.array([rgb(c) for c in colors])
    def f(c):
        y = c.p[:, 1] * k + fbm(c.p, 1.6) * wob * 4; i = np.floor(y); t = y - i; o = L[(TAB[PERM[i.astype(int) & 4095]] * len(L)).astype(int)]; o2 = L[(TAB[PERM[(i.astype(int) + 1) & 4095]] * len(L)).astype(int)]
        g = 1 + (fbm(c.p * V(1, .35, 1), 13) - .5) * .7; return mix(o, o2, step(.75, 1, t)) * (g * (1 - dark * step(.16, 0, t) * noise(c.p, 8)))[:, None]
    return f


def cliff(rock, flat, snow=None, line=9., slope=(.55, .75), snowy=(.35, .55)):
    """Bare rock on the steep, grass or sand on the flat, snow above `line`."""
    r, g = (rock if callable(rock) else plain(rock, .3, .2, 0, 6)), (flat if callable(flat) else plain(flat, .25, .2, 0, 8))
    def f(c):
        o = mix(r(c) * (.75 + .5 * fbm(c.p * V(1, .3, 1), 10))[:, None], g(c), step(*slope, c.n[:, 1] + (noise(c.p, 14) - .5) * .25))
        if snow: o = mix(o, rgb(snow) * (.93 + .1 * noise(c.p, 20))[:, None], step(-.12, .12, c.p[:, 1] - line + (fbm(c.p, 5) - .5) * .5) * step(*snowy, c.n[:, 1] + (noise(c.p, 12) - .5) * .3))
        return o
    return f


def leaves(color, dark='24401c', k=26.):
    a, b = rgb(color), rgb(dark)
    def f(c): t = noise(c.p, k) * .6 + noise(c.p, k * 2.3) * .4; return mix(b, a, step(.2, .62, t + c.n[:, 1] * .16)) * (1 + (fbm(c.p, 5) - .5) * .5)[:, None] * (1 + .25 * step(.66, .8, t))[:, None]
    return f


def water(deep='1f6f92', shore='7fb7b0', edge=.12):
    a, b = rgb(deep), rgb(shore)
    return lambda c: mix(b, a, step(0, edge, np.minimum(np.minimum(c.s[:, 0], 1 - c.s[:, 0]), np.minimum(c.s[:, 1], 1 - c.s[:, 1])) * min(c.w))) * (1 + (fbm(c.p * V(1, 1, 3), 12) - .5) * .3)[:, None]


def wood(color, k=.05, along=1):
    c0 = rgb(color)
    def f(c): x = c.q[:, 1 - along] / k; i = np.floor(x); u = x - i; q = c.q.copy(); q[:, along] *= .08; g = 1 + (TAB[PERM[i.astype(int) & 4095]] - .5) * .35 + (noise(np.c_[q * 90, i], 1) - .5) * .4; return c0 * (g * (1 - .5 * step(.1, .02, np.minimum(u, 1 - u))))[:, None]
    return f


def seams(paint, nx, ny, dark=.35, w=.03):
    """Panel joints."""
    def f(c): x, y = c.s[:, 0] * nx % 1, c.s[:, 1] * ny % 1; return paint(c) * (1 - dark * np.maximum(step(w, w * .3, np.minimum(x, 1 - x) / max(nx * .04, 1)), step(w, w * .3, np.minimum(y, 1 - y) / max(ny * .04, 1))))[:, None]
    return f


# ---------- shapes
class Chart: pass
MATTE, GLAZE, METAL = 0, 1, 2


def trim(p, limit=38):
    """Splits a profile where it turns sharply, so edges stay crisp."""
    p = [tuple(map(float, q)) for q in p]; out = [[p[0]]]
    for i in range(1, len(p)):
        out[-1].append(p[i])
        if i + 1 < len(p):
            a, b = np.subtract(p[i], p[i - 1]), np.subtract(p[i + 1], p[i]); w = abs(math.degrees(math.atan2(a[0] * b[1] - a[1] * b[0], a @ b)))
            if w > limit: out.append([p[i]])
    return out


class Site:
    def __init__(s, name, size=512): s.name, s.size, s.charts, s.m, s.key, s.dense = name, size, [], np.eye(4), None, 1.
    @contextmanager
    def at(s, x=0, y=0, z=0, turn=0, k=1., lean=0, tip=0):
        old = s.m; c, d = math.cos(turn), math.sin(turn); R = np.array([[c, 0, d, x], [0, 1, 0, y], [-d, 0, c, z], [0, 0, 0, 1.]]); a, b = math.cos(lean), math.sin(lean); L = np.array([[a, -b, 0, 0], [b, a, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1.]]); a, b = math.cos(tip), math.sin(tip); T = np.array([[1, 0, 0, 0], [0, a, -b, 0], [0, b, a, 0], [0, 0, 0, 1.]]); kk = np.diag([*(k if hasattr(k, '__len__') else (k,) * 3), 1.])
        s.m = old @ R @ L @ T @ kk; yield; s.m = old
    @contextmanager
    def same(s, key): old = s.key; s.key = [key, 0]; yield; s.key = old
    @contextmanager
    def detail(s, k): old = s.dense; s.dense = old * k; yield; s.dense = old
    def ring(s, n, r, start=0.):
        """for _ in ring(…): the same thing around a circle, looking outwards."""
        for i in range(n):
            a = start + i / n * 2 * math.pi
            with s.at(math.sin(a) * r, 0, math.cos(a) * r, a): yield i
    def add(s, v, uv, t, paint, gloss=0, normals=None, smooth=True):
        v, uv, t = np.asarray(v, float), np.asarray(uv, float), np.asarray(t, int).reshape(-1, 3); v = v @ s.m[:3, :3].T + s.m[:3, 3]; sc = abs(np.linalg.det(s.m[:3, :3])) ** (1 / 3); uv = uv * sc
        if np.linalg.det(s.m[:3, :3]) < 0: t = t[:, ::-1]
        f = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); keep = np.linalg.norm(f, axis=1) > 1e-10; t, f = t[keep], f[keep]
        if not len(t): return
        if normals is not None: n = np.asarray(normals, float) @ np.linalg.inv(s.m[:3, :3]).copy()
        else:
            n = np.zeros_like(v)
            for i in range(3): np.add.at(n, t[:, i], f)
            if smooth:  # points on the same spot of one chart share the normal
                _, inv = np.unique(np.round(v, 5), axis=0, return_inverse=True); inv = inv.ravel(); a = np.zeros((inv.max() + 1, 3)); np.add.at(a, inv, n); n = a[inv]
        n = n / np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
        c = Chart(); c.v, c.n, c.uv, c.t, c.paint, c.gloss, c.dense = v, n, uv - uv.min(0), t, paint, gloss, s.dense; c.w = np.maximum(c.uv.max(0), 1e-5); c.share = None
        if s.key: c.share = (s.key[0], s.key[1]); s.key[1] += 1
        s.charts.append(c)
    def grid(s, P, paint, gloss=0, flat=False, flip=False):
        P = np.asarray(P, float); m, n = P.shape[:2]; a = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2).max(0))]; b = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2).mean(1))]; U = np.stack(np.meshgrid(a, b), -1); I = np.arange(m * n).reshape(m, n); q = np.stack([I[:-1, :-1], I[:-1, 1:], I[1:, 1:], I[1:, :-1]], -1).reshape(-1, 4)
        if flip: q = q[:, ::-1]
        p, u = P.reshape(-1, 3), U.reshape(-1, 2)
        if flat: k = np.arange(len(q) * 4).reshape(-1, 4); p, u, q = p[q].reshape(-1, 3), u[q].reshape(-1, 2), k
        s.add(p, u, np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]), paint, gloss, smooth=not flat)
    def quad(s, a, b, c, d, paint, gloss=0): s.grid([[a, b], [d, c]], paint, gloss, True)
    def box(s, w, h, d, paint, x=0, y=0, z=0, top=None, taper=1., gloss=0, bottom=False, turn=0, back=True):
        top = top or paint; T = taper if hasattr(taper, '__len__') else (taper, taper)
        with s.at(x, y, z, turn):
            a, b, A, B = w / 2, d / 2, w / 2 * T[0], d / 2 * T[1]; s.quad((-a, 0, b), (a, 0, b), (A, h, B), (-A, h, B), paint, gloss); s.quad((a, 0, b), (a, 0, -b), (A, h, -B), (A, h, B), paint, gloss); s.quad((-a, 0, -b), (-a, 0, b), (-A, h, B), (-A, h, -B), paint, gloss)
            if back: s.quad((a, 0, -b), (-a, 0, -b), (-A, h, -B), (A, h, -B), paint, gloss)
            if A > 1e-4 and B > 1e-4: s.quad((-A, h, B), (A, h, B), (A, h, -B), (-A, h, -B), top, gloss)
            if bottom: s.quad((-a, 0, -b), (a, 0, -b), (a, 0, b), (-a, 0, b), paint, gloss)
    def lathe(s, prof, paint, n=28, gloss=0, flat=False, mod=None, a0=0., a1=1., x=0, y=0, z=0, turn=0., one=True):
        """prof: (radius, height) from the bottom up. `mod(angle, t)` multiplies the radius."""
        with s.at(x, y, z):
            for part in ([[tuple(map(float, q)) for q in prof]] if flat and one else trim(prof)):
                p = np.array(part); w = -math.pi + (np.linspace(a0, a1, n + 1)) * 2 * math.pi + turn; r = np.repeat(p[:, :1], n + 1, 1)
                if mod: r = r * mod(w[None], np.linspace(0, 1, len(p))[:, None])
                s.grid(np.stack([r * np.sin(w), np.repeat(p[:, 1:], n + 1, 1), r * np.cos(w)], -1), paint, gloss, flat)
    def disc(s, r, paint, y=0., n=28, gloss=0, x=0, z=0, turn=0., sz=1.): a = np.arange(n) / n * 2 * math.pi + turn; s.add(np.c_[x + np.r_[0, r * np.sin(a)], np.full(n + 1, y), z + np.r_[0, r * np.cos(a)] * sz], np.r_[[[0, 0]], np.c_[r * np.sin(a), -r * np.cos(a) * sz]], [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)], paint, gloss)
    def drum(s, r0, r1, h, paint, y=0., top=None, n=28, **k):
        s.lathe([(r0, 0), (r1, h)], paint, n, y=y, **k)
        if top is not False: s.disc(r1, top or paint, y + h, n, k.get('gloss', 0), k.get('x', 0), k.get('z', 0), k.get('turn', 0))
    def ball(s, r, paint, x=0, y=0, z=0, n=20, m=10, sy=1., gloss=0, lo=-1., mod=None): t = np.linspace(math.asin(lo), math.pi / 2, m + 1); s.lathe(np.c_[np.maximum(np.cos(t) * r, 1e-5), np.sin(t) * r * sy], paint, n, gloss, x=x, y=y, z=z, mod=mod)
    def tube(s, pts, r, paint, n=6, gloss=0, fine=1, up=None):
        p = np.array(pts, float)
        if fine > 1:
            from scipy.interpolate import CubicSpline
            u = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; p = CubicSpline(u, p)(np.linspace(0, u[-1], (len(p) - 1) * fine + 1))
        r = np.broadcast_to(r, len(p)) if np.ndim(r) == 0 else np.interp(np.linspace(0, 1, len(p)), np.linspace(0, 1, len(r)), r); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; up = up if up is not None else V(0, 1, 0) if abs(t[0][1]) < .9 else V(1, 0, 0); a = np.cross(t, up); a /= np.maximum(np.linalg.norm(a, axis=1), 1e-9)[:, None]; b = np.cross(t, a); w = np.linspace(0, 2 * math.pi, n + 1); s.grid(p[:, None] + r[:, None, None] * (np.cos(w)[None, :, None] * a[:, None] + np.sin(w)[None, :, None] * b[:, None]), paint, gloss)
    def beam(s, a, b, w, paint, gloss=0): s.tube([a, b], w * .7071, paint, 4, gloss)
    def flat(s, poly, paint, holes=(), z=0., gloss=0):
        """A flat polygon in the xy plane that looks to +z."""
        from mathutils.geometry import tessellate_polygon
        from mathutils import Vector
        L = [list(map(tuple, poly))] + [list(map(tuple, h)) for h in holes]; p = np.array([q for l in L for q in l], float); t = np.array(tessellate_polygon([[Vector((x, y, 0)) for x, y in l] for l in L])); a = p[t]; cr = (a[:, 1, 0] - a[:, 0, 0]) * (a[:, 2, 1] - a[:, 0, 1]) - (a[:, 1, 1] - a[:, 0, 1]) * (a[:, 2, 0] - a[:, 0, 0]); t = np.where((cr < 0)[:, None], t[:, ::-1], t); s.add(np.c_[p, np.full(len(p), z)], p, t, paint, gloss)
    def rim(s, poly, z0, z1, paint, closed=True, inward=False, gloss=0, flat=True): p = np.array(poly, float); p = np.r_[p, p[:1]] if closed else p; area = np.sum(p[:-1, 0] * p[1:, 1] - p[1:, 0] * p[:-1, 1]); s.grid([np.c_[p, np.full(len(p), z0)], np.c_[p, np.full(len(p), z1)]], paint, gloss, flat, flip=bool((area < 0) ^ inward))
    def slab(s, poly, depth, paint, side=None, z=0., gloss=0, holes=(), back=False):
        s.flat(poly, paint, holes, z + depth, gloss); s.rim(poly, z, z + depth, side or paint, gloss=gloss)
        for h in holes: s.rim(h, z, z + depth, side or paint, inward=True, gloss=gloss)
        if back:
            with s.at(0, 0, z, math.pi): s.flat([(-a, b) for a, b in poly][::-1], paint, [[(-a, b) for a, b in h] for h in holes], 0, gloss)
    def niche(s, w, h, aw, ah, deep, wall, inner, side=None, y0=0., x=0, y=0, z=0, kind='ogee', gloss=0, igloss=0, edge=True):
        """A wall face w × h with an arched recess aw × ah. It stands `deep` before the wall behind it."""
        a = arch(aw, ah, kind); a = [(p, q + y0) for p, q in a]
        with s.at(x, y, z):
            if edge: s.rim([(w / 2, 0), (w / 2, h), (-w / 2, h), (-w / 2, 0)], -deep, 0, wall, closed=False, gloss=gloss)
            s.flat([(-w / 2, 0), (a[0][0], 0), *a, (a[-1][0], 0), (w / 2, 0), (w / 2, h), (-w / 2, h)] if y0 < 1e-6 else [(-w / 2, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)], wall, () if y0 < 1e-6 else (a,), 0, gloss); s.rim(a, -deep, 0, side or inner, closed=y0 > 1e-6, inward=True, gloss=igloss); s.flat(a, inner, (), -deep, igloss)
    def gable(s, w, h, d, roof, wall=None, x=0, y=0, z=0, eave=.0, turn=0, gloss=0):
        """A ridge roof along x."""
        with s.at(x, y, z, turn):
            a, b = w / 2 + eave, d / 2 + eave; e = -h * eave / (d / 2); s.quad((-a, e, b), (a, e, b), (a, h, 0), (-a, h, 0), roof, gloss); s.quad((a, e, -b), (-a, e, -b), (-a, h, 0), (a, h, 0), roof, gloss)
            for q in (1, -1): p = [(q * w / 2, 0, q * d / 2), (q * w / 2, 0, -q * d / 2), (q * w / 2, h, 0)]; s.add(p, [(0, 0), (d, 0), (d / 2, h)], [(0, 1, 2)], wall or roof)
    def hip(s, w, d, h, paint, x=0, y=0, z=0, ridge=0., curve=0., lift=0., n=8, over=0., gloss=0, turn=0):
        """A four-sided roof; `curve` hollows it and `lift` raises the corners as in East Asia."""
        with s.at(x, y, z, turn):
            W, D = w / 2 + over, d / 2 + over; R = ridge / 2
            for q, (A, B, C) in enumerate(((W, D, R), (D, W, 0), (W, D, R), (D, W, 0))):
                u, t = np.linspace(-1, 1, n + 1), np.linspace(0, 1, n // 2 + 1); U, T = np.meshgrid(u, t); X = U * (A + (C - A) * T); Z = B * (1 - T) if q % 2 == 0 else B + (R - B) * T; Y = h * (T ** (1 + curve)) + lift * np.abs(U) ** 4 * (1 - T) ** 2; P = np.stack([X, Y, Z], -1); a = q * math.pi / 2; c, e = round(math.cos(a)), round(math.sin(a)); s.grid(np.stack([P[..., 0] * c + P[..., 2] * e, P[..., 1], -P[..., 0] * e + P[..., 2] * c], -1), paint, gloss)
    def land(s, f, w, d, paint, n=40, m=None, round_=True, gloss=0, x=0, z=0):
        """A piece of ground: height f(x, z). `round_` lets it end in an oval at the ground level."""
        m = m or n; a, b = np.linspace(-1, 1, n + 1), np.linspace(-1, 1, m + 1); U, T = np.meshgrid(a, b[::-1])
        if round_: U, T = U * np.sqrt(1 - T * T / 2), T * np.sqrt(1 - U * U / 2)
        X, Z = U * w / 2, T * d / 2; s.grid(np.stack([X + x, f(X, Z), Z + z], -1), paint, gloss)
    def solid(s, v, t, paint, gloss=0, axis=2):
        """Any closed mesh; it is painted from two sides."""
        v, t = np.asarray(v, float), np.asarray(t); n = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); vn = np.zeros_like(v)
        for i in range(3): np.add.at(vn, t[:, i], n)
        vn /= np.maximum(np.linalg.norm(vn, axis=1), 1e-12)[:, None]; o = [i for i in range(3) if i != axis]
        for side in (1, -1):
            k = t[(n[:, axis] >= 0) == (side > 0)]; use, inv = np.unique(k, return_inverse=True); s.add(v[use], np.c_[v[use][:, o[0]] * side, v[use][:, o[1]]], inv.reshape(-1, 3), paint, gloss, normals=vn[use])
    def blob(s, r, paint, x=0, y=0, z=0, rough=.25, k=4., seed=0, sy=1., n=16, m=9, gloss=0):
        def mod(w, t): b = (t - .5) * math.pi; p = np.stack(np.broadcast_arrays(np.cos(b) * np.sin(w), np.sin(b), np.cos(b) * np.cos(w)), -1); q = p.reshape(-1, 3) * k / 2 + seed * 7.7; e = 1 + rough * (fbm(q, 1., 3) - .5) * 2.4; return e.reshape(p.shape[:2])
        s.ball(r, paint, x, y, z, n, m, sy, gloss, mod=mod)
    # ready things
    def pine(s, x, z, h, y=0., leaf=None):
        leaf = leaf or leaves('4f7d46', '182c1a', 34); s.lathe([(h * .035, 0), (h * .02, h * .5)], plain('5b4431'), 5, x=x, y=y, z=z); L = 5
        for i in range(L): r = h * (.24 - i * .038); a = h * (.16 + i * .155); s.lathe([(r, a), (r * .62, a + h * .07), (r * .1, a + h * .25)], leaf, 11, x=x, y=y, z=z, turn=i * 1.3 + x * 9, mod=lambda w, t, i=i: 1 + (1 - t) * .2 * np.sin(w * 5 + i * 2 + z * 7))
    def tree(s, x, z, h, leaf, bark=None, y=0., wide=1., seed=0, trunk=.34):
        bark = bark or plain('5b4431', .3, .3); s.tube([(x, y, z), (x + h * .02, y + h * trunk, z), (x, y + h * .75, z + .01)], [h * .04, h * .028, h * .012], bark, 6, fine=2)
        for i, (a, b, c, r) in enumerate([(0, .66, 0, .25), (.17, .56, .09, .18), (-.18, .58, -.05, .19), (.03, .84, -.02, .17), (.02, .54, -.17, .17)]): s.blob(h * r * wide, leaf, x + a * h * wide, y + b * h, z + c * h * wide, .45, 5, seed * 5 + i, .9, 12, 7)


def arch(w, h, kind='ogee', n=7):
    """Outline of an arch from its lower left, over the top, to its lower right."""
    a = w / 2
    if kind == 'round': t = np.linspace(math.pi, 0, n * 2 + 1); top = [(math.cos(u) * a, h - a + math.sin(u) * a) for u in t]
    elif kind == 'flat': top = [(-a, h), (a, h)]
    else:
        rise_ = min(h * .6, w * (.62 if kind == 'ogee' else .85)); t = np.linspace(0, 1, n + 1); c = [(-a + a * (1 - math.cos(u * math.pi / 2)) ** .9, h - rise_ + rise_ * (.8 * math.sin(u * math.pi / 2) + .2 * u)) for u in t]; top = c + [(-x, y) for x, y in c[-2::-1]]
    return [(-a, 0), *top, (a, 0)]


def ribs(n, depth=.06): return lambda w, t: 1 - depth + depth * np.abs(np.cos(w * n / 2)) ** .6 * 1.6


# ---------- atlas, soft shade, file
def pack(charts, size, pad=2):
    own = [c for c in charts if c.first is c]; dim = lambda k: [(np.maximum(np.ceil(c.w * c.dense * k), 2) + pad * 2).astype(int) for c in own]
    def fit(k):
        d = dim(k); order = sorted(range(len(own)), key=lambda i: (-max(d[i]), -min(d[i]))); at = {}; sky = [(0, 0, size)]  # skyline: x, height, width
        for i in order:
            best = None
            for w, h, rot in ((*d[i], False), (d[i][1], d[i][0], True)):
                for j, (x, _, _) in enumerate(sky):
                    if x + w > size: break
                    y = 0; left = w; q = j
                    while left > 0: y = max(y, sky[q][1]); left -= sky[q][2]; q += 1
                    if y + h <= size and (best is None or (y + h, x) < best[0]): best = ((y + h, x), x, y, w, h, rot)
            if best is None: return None
            _, x, y, w, h, rot = best; at[i] = (x, y, rot); new = []
            for a, b, c in sky:
                if a + c <= x or a >= x + w: new.append((a, b, c)); continue
                if a < x: new.append((a, b, x - a))
                if a + c > x + w: new.append((x + w, b, a + c - x - w))
            new.append((x, y + h, w)); sky = sorted(new)
        return at
    lo, hi = 20., 600.
    for _ in range(15):
        k = (lo * hi) ** .5; lo, hi = (k, hi) if fit(k) else (lo, k)
    at = fit(lo)
    for i, c in enumerate(own):
        x, y, r = at[i]; w = np.maximum(np.ceil(c.w * c.dense * lo), 2); u = c.uv / c.w * w; c.px = (u[:, ::-1] if r else u) + (x + pad, y + pad); c.rot = r
    for c in charts:
        if c.first is not c: c.px = c.first.px
    return lo


def raster(charts, size):
    P, N, Q, S, I = (np.zeros((size * size, k)) for k in (3, 3, 2, 2, 1)); I -= 1
    for ci, c in enumerate(charts):
        if c.first is not c: continue
        for t in c.t:
            a, b, d = c.px[t]; lo, hi = np.floor(np.minimum(np.minimum(a, b), d) - 1.5).astype(int), np.ceil(np.maximum(np.maximum(a, b), d) + 1.5).astype(int); X, Y = np.meshgrid(np.arange(max(lo[0], 0), min(hi[0], size)), np.arange(max(lo[1], 0), min(hi[1], size))); x, y = X.ravel() + .5, Y.ravel() + .5; D = (b[1] - d[1]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[1] - d[1])
            if abs(D) < 1e-9: continue
            u = ((b[1] - d[1]) * (x - d[0]) + (d[0] - b[0]) * (y - d[1])) / D; v = ((d[1] - a[1]) * (x - d[0]) + (a[0] - d[0]) * (y - d[1])) / D; w = 1 - u - v; near = np.minimum(np.minimum(u, v), w); idx = Y.ravel() * size + X.ravel(); slack = -1.2 / max(np.sqrt(abs(D)), 1.2); on = near >= slack; on &= (near >= -1e-6) | (I[idx, 0] < 0); idx = idx[on]; W = np.clip(np.stack([u, v, w], -1)[on], 0, 1); W /= W.sum(1)[:, None]
            P[idx] = W @ c.v[t]; N[idx] = W @ c.n[t]; Q[idx] = W @ c.uv[t]; S[idx] = Q[idx] / c.w; I[idx] = ci
    return P, N, Q, S, I[:, 0].astype(int)


def shade(site, v, t, uv, size, ground, reach, spp=48):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = spp; S.cycles.use_denoising = False; S.world = bpy.data.worlds.new('w'); S.world.light_settings.distance = reach; S.render.bake.margin = 0; S.render.threads_mode = 'AUTO'
    b = lambda p: np.stack([p[:, 0], -p[:, 2], p[:, 1]], -1); me = bpy.data.meshes.new('m'); me.from_pydata(b(v).tolist(), [], t.tolist()); L = me.uv_layers.new(name='u'); L.data.foreach_set('uv', (uv[t.ravel()] / size * V(1, 1)).astype('f4').ravel()); o = bpy.data.objects.new('o', me); S.collection.objects.link(o)
    if ground is not None: g = bpy.data.meshes.new('g'); q = 30; g.from_pydata([(-q, -q, ground), (q, -q, ground), (q, q, ground), (-q, q, ground)], [], [(0, 1, 2, 3)]); S.collection.objects.link(bpy.data.objects.new('g', g))
    im = bpy.data.images.new('i', size, size, float_buffer=True); m = bpy.data.materials.new('m'); m.use_nodes = True; n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n; me.materials.append(m); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.bake(type='AO'); a = np.empty(size * size * 4, 'f4'); im.pixels.foreach_get(a); return a.reshape(-1, 4)[:, 0]


def write(path, v, n, uv, T, tris):
    lo, hi = v.min(0), v.max(0); p16 = np.round((v - lo) / (hi - lo) * 65535).astype('<u2'); n8 = np.round(n * 127).astype('i1'); u16 = np.round(uv * 65535).clip(0, 65535).astype('<u2'); d = lambda a: np.diff(a.astype(int), axis=0, prepend=np.zeros((1, a.shape[1]), int)).astype(a.dtype); idx = np.diff(T.ravel().astype(int), prepend=0).astype('<u2'); split = lambda a: np.frombuffer(a.T.tobytes(), 'u1').reshape(-1, 2).T.tobytes()
    raw = split(d(p16)) + split(d(u16)) + d(n8).T.tobytes() + np.frombuffer(idx.tobytes(), 'u1').reshape(-1, 2).T.tobytes(); head = np.array([len(v), *(len(x) for x in tris)], '<u4').tobytes() + np.r_[lo, hi].astype('<f4').tobytes(); open(path, 'wb').write(head + zlib.compress(raw, 9))


def build(site, out, ground=-.02, reach=.7, quality=62, spp=48, deep=.72):
    from PIL import Image
    from scipy.ndimage import distance_transform_edt, gaussian_filter
    cs = site.charts; first = {}
    for c in cs: c.first = first.setdefault((c.share, len(c.v)), c) if c.share else c
    N = site.size; k = pack(cs, N); P, Nn, Q, S, I = raster(cs, N); v = np.concatenate([c.v for c in cs]); n = np.concatenate([c.n for c in cs]); px = np.concatenate([c.px for c in cs]); off = np.r_[0, np.cumsum([len(c.v) for c in cs])]; away = np.concatenate([c.px + (0 if c.first is c else N * 3) for c in cs]); tri = np.concatenate([c.t + o for c, o in zip(cs, off)])
    ao = shade(site, v, tri, away, N, ground, reach, spp).astype(float); on = I >= 0; img = np.zeros((N * N, 3))
    for i, c in enumerate(cs):
        m = I == i
        if m.any(): s = Chart(); s.p, s.n, s.q, s.s, s.w = P[m], Nn[m] / np.maximum(np.linalg.norm(Nn[m], axis=1), 1e-9)[:, None], Q[m], S[m], c.w; img[m] = c.paint(s)
    lin = np.clip(img, 0, 1) ** 2.2; hole = (ao <= 0).reshape(N, N) | ~on.reshape(N, N); ix = distance_transform_edt(ao.reshape(N, N) <= .004, return_distances=False, return_indices=True) if (ao > .004).any() else None
    a = ao.reshape(N, N); same = I.reshape(N, N); g = gaussian_filter(np.where(on.reshape(N, N), a, 0), .7) / np.maximum(gaussian_filter(on.reshape(N, N).astype(float), .7), .2); a = np.clip(g, 0, 1).ravel(); a = 1 - deep + deep * a ** .85
    tint = np.stack([a ** .92, a, a ** 1.06], -1); lin = lin * tint; im = (np.clip(lin, 0, 1) ** (1 / 2.2)).reshape(N, N, 3); fill = distance_transform_edt(~on.reshape(N, N), return_distances=False, return_indices=True); im = im[fill[0], fill[1]]
    Image.fromarray((im[::-1] * 255 + .5).astype('u1')).save(f'{out}/{site.name}.webp', quality=quality, method=6)
    order = sorted(range(len(cs)), key=lambda i: cs[i].gloss); tris = [np.concatenate([cs[i].t + off[i] for i in order if cs[i].gloss == g] or [np.zeros((0, 3), int)]) for g in range(3)]; T = np.concatenate(tris); assert len(v) < 65536
    write(f'{out}/{site.name}.bin', v, n, px / N, T, tris)
    print(f'{site.name}: {len(v)} points, {len(T)} faces, {k:.0f} px a unit, bin {os.path.getsize(f"{out}/{site.name}.bin") / 1024:.0f} KB, webp {os.path.getsize(f"{out}/{site.name}.webp") / 1024:.0f} KB', flush=True)
    return v, n, px / N, tris
