"""Things that stand in the rooms. All sizes are metres; everything stands on y = 0 at the origin and looks to +z."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../beasts')
from clay import Clay as clay, simplify
from PIL import Image, ImageDraw, ImageFont
from room import *

# ---------- paints
GOLD = lambda c='f0b83a': plain(c, .1, .04, 0)
STEEL = lambda c='aeb6bd': plain(c, .08, .05, 0)
CLOTH = lambda c, v=.12: plain(c, v, .16, 0, 5)
OAK, DARK, PINE_, RED = wood('8a5a32', .14), wood('4b2f1c', .12), wood('b98a55', .16), wood('8f3526', .16)
WHITE = plain('efeae0', .05, .05, .12); PLASTER = lambda c: plain(c, .09, .05, .18, 1.6)
FLAGS = lambda c='b9ae9b', n=.7: blocks(c, n, n, .1, .4, 0)
FOREST = leaves('5d8a3f', '223f1b', 9.)
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'


def boards(c='9a6a3c', w=.16): return wood(c, w, 1)


def ply(f, k=4.):
    """Wider noise for large walls."""
    return lambda c: f(c) * (1 + (fbm(c.p, k * .3) - .5) * .3)[:, None]


def image(im):
    """A picture laid over the whole chart."""
    a = np.asarray(im.convert('RGB'), float) / 255; h, w = a.shape[:2]
    def f(c): x = np.clip(c.s[:, 0] * w - .5, 0, w - 1.001); y = np.clip((1 - c.s[:, 1]) * h - .5, 0, h - 1.001); i, j = x.astype(int), y.astype(int); u, v = (x - i)[:, None], (y - j)[:, None]; i2, j2 = np.minimum(i + 1, w - 1), np.minimum(j + 1, h - 1); return (a[j, i] * (1 - u) + a[j, i2] * u) * (1 - v) + (a[j2, i] * (1 - u) + a[j2, i2] * u) * v
    return f


def draw(w, h, bg, f):
    im = Image.new('RGB', (w * 2, h * 2), '#' + bg); f(ImageDraw.Draw(im), w * 2, h * 2); return image(im.resize((w, h), Image.LANCZOS))


def words(t, w=300, h=80, bg='1d2b3a', fg='f4e6b8', size=.5):
    def f(d, W, H):
        L = t.split('\n'); k = int(H * size / len(L)); q = ImageFont.truetype(FONT, k)
        while max(d.textlength(x, q) for x in L) > W * .92: k -= 2; q = ImageFont.truetype(FONT, k)
        for i, x in enumerate(L): d.text((W / 2, H / 2 + (i - (len(L) - 1) / 2) * k * 1.25), x, '#' + fg, q, 'mm')
    return draw(w, h, bg, f)


def view(kind='steppe', sky=('5fa8e0', 'd8ecf6'), line=.42, near=None, far='8fa6b8', seed=0):
    """What is seen from a window."""
    a, b = rgb(sky[0]), rgb(sky[1]); G = {'steppe': 'b8a45c', 'sea': '2b7fa6', 'city': '8a9a7c', 'forest': '3f6b35', 'desert': 'd8b072', 'space': '0a1024', 'field': 'dfb545', 'garden': '6f9a48', 'snow': 'e8eef4', 'river': '4d8fae'}
    n0 = rgb(near or G[kind])
    def f(c):
        x, y = c.s[:, 0], c.s[:, 1]; p = np.c_[x * 3 + seed * 9.1, y * 5, 0 * x]
        if kind == 'space': st = noise(np.c_[c.s * 170, 0 * x], 1) > .93; o = np.where(st[:, None], rgb('ffffff'), rgb('05091a') + .03 * fbm(p, 1)[:, None]); r = np.hypot((x - .5) * 1.0, y + .75); e = step(1.1, 1.085, r); t = fbm(np.c_[x * 7, y * 9, 0 * x], 1.); land = mix(rgb('1f5fa8')[None], rgb('8a9a5a')[None], step(.52, .56, t)); return mix(mix(o, rgb('8fd0ff'), step(1.16, 1.09, r) * .8), mix(land, rgb('ffffff'), step(.55, .7, fbm(np.c_[x * 11, y * 16, 0 * x + 4], 1.)) * .8), e)
        o = mix(b[None], a[None], step(line, 1.05, y)); o = mix(o, rgb('ffffff'), step(.52, .75, fbm(p * V(1, 1.4, 1), 1.6)) * step(line, line + .3, y) * .8)
        h = line + .05 + .1 * (fbm(np.c_[x * 4 + seed * 3, 0 * x, 0 * x], 1.) - .3) * (kind not in ('sea', 'desert', 'field')); o = mix(o, mix(rgb(far)[None], n0[None], .25), step(h + .008, h - .008, y))
        if kind == 'city': i = np.floor(x * 26 + seed); T = TAB[PERM[i.astype(int) & 4095]]; hh = line - .06 + .26 * T ** 2; w = (np.abs((x * 26 * 3) % 1 - .5) < .3) & (np.abs((y * 60) % 1 - .5) < .3); o = np.where((y < hh)[:, None], mix(rgb('b9b4a8')[None], rgb('7f93a6')[None], T) * np.where(w, .7, 1.)[:, None], o); line2 = line - .1
        else: line2 = line
        g = n0 * (1 + (fbm(np.c_[x * 9, y * 40, 0 * x], 1.) - .5) * .7)[:, None]; g = mix(g, rgb(far)[None], step(line2 - .12, line2, y) * .35); o = np.where((y < line2)[:, None], g, o)
        if kind in ('forest', 'garden'): t = line2 + .12 * noise(np.c_[x * 22, 0 * x, 0 * x], 1.) - .02; k = (y < t) & (y > line2 - .12); o = np.where(k[:, None], mix(rgb('27491f')[None], rgb('6f9a48')[None], noise(np.c_[x * 60, y * 60, 0 * x], 1.)), o)
        return o
    return f


def ornament(ground, line, k=.5, second=None):
    """Kazakh ram-horn pattern as on felt."""
    g, l, q = rgb(ground), rgb(line), rgb(second or line)
    def f(c):
        x, y = (c.q[:, 0] / k) % 1 - .5, (c.q[:, 1] / k) % 1 - .5; X, Y = np.abs(x), y; o = np.repeat(g[None], len(x), 0) * (1 + (noise(c.p, 70) - .5) * .25)[:, None]
        a = np.hypot(X - .19, Y - .12); w = np.arctan2(Y - .12, X - .19); sp = np.abs(a - (.05 + .022 * (w + math.pi))) < .026; st = (X < .035) & (Y < .16) & (Y > -.36); base = (np.abs(Y + .3) < .03) & (X < .2); di = (X + np.abs(Y + .44)) < .06; on = (sp & (a < .19)) | st | base; o = np.where(on[:, None], l, o); return np.where(di[:, None], q, o)
    return f


def carpet(ground='7d1f24', edge='1f2f55', line='e4c88a', kind='medal'):
    g, e, l = rgb(ground), rgb(edge), rgb(line)
    def f(c):
        W, H = c.w; x, y = c.q[:, 0], c.q[:, 1]; m = np.minimum(np.minimum(x, W - x), np.minimum(y, H - y)); u, v = x - W / 2, y - H / 2; o = np.repeat(g[None], len(x), 0); b = min(W, H)
        if kind == 'medal':
            r = np.abs(u) / (W * .3) + np.abs(v) / (H * .3); w = np.arctan2(v, u); o = np.where((np.abs(r - 1) < .06)[:, None], l, o); o = np.where((r < .94)[:, None], e, o); o = np.where((np.abs(r - .5 - .08 * np.cos(8 * w)) < .06)[:, None], l, o); o = np.where((r < .3)[:, None], g * 1.25, o)
        t = np.abs(((x / .11) % 1) - .5) + np.abs(((y / .11) % 1) - .5); fine = (np.abs(t - .3) < .07) & (m > b * .13); o = np.where(fine[:, None], o * .6 + l * .4, o)
        band_ = (m < b * .13); o = np.where(band_[:, None], e * 1.05, o); z = np.abs((((x + y) / .13) % 1) - .5) + np.abs((((x - y) / .13) % 1) - .5); o = np.where((band_ & (np.abs(z - .5) < .12) & (m > .035))[:, None], l, o); o = np.where(((np.abs(m - b * .13) < .012) | (m < .02))[:, None], l, o)
        return o * (1 + (noise(c.p * V(1, 1, 1), 90) - .5) * .4)[:, None]
    return f


def lattice(c1, c2, k=.16):
    a, b = rgb(c1), rgb(c2)
    return lambda c: np.where((np.maximum(np.abs(((c.q[:, 0] + c.q[:, 1]) / k) % 1 - .5), np.abs(((c.q[:, 0] - c.q[:, 1]) / k) % 1 - .5)) > .4)[:, None], a * (1 + (noise(c.p, 40) - .5) * .3)[:, None], b)


def spots(base, dot, k=.12, r=.3): a, b = rgb(base), rgb(dot); return lambda c: mix(a[None], b[None], step(r, r - .08, np.hypot((c.q[:, 0] / k) % 1 - .5, (c.q[:, 1] / k) % 1 - .5))) * (1 + (noise(c.p, 50) - .5) * .2)[:, None]


# ---------- things
def rug(s, w, d, paint=None, x=0, z=0, turn=0.):
    with s.at(x, 0, z, turn), s.detail(1.3): s.box(w, .025, d, paint or carpet())


def table(s, w=1.4, d=.7, h=.76, paint=OAK, top=None, legs='box', x=0, z=0, turn=0.):
    with s.at(x, 0, z, turn):
        s.box(w, .05, d, paint, y=h - .05, top=top, bottom=True); s.box(w * .92, .08, d * .88, paint, y=h - .13)
        with s.same(f'leg{w}{d}{h}{x}{z}'):
            for a in (-1, 1):
                for b in (-1, 1):
                    p = (a * (w / 2 - .08), b * (d / 2 - .08))
                    if legs == 'box': s.box(.07, h - .13, .07, paint, *(p[0], 0, p[1]))
                    else: s.lathe([(.03, 0), (.05, .05), (.028, .12), (.045, h * .45), (.03, h * .8), (.045, h - .13)], paint, 8, x=p[0], z=p[1])


def lowtable(s, r=.55, h=.34, paint=OAK, x=0, z=0, top=None): s.lathe([(r * .55, 0), (r * .5, .04), (r * .2, h * .5), (r * .3, h - .06), (r, h - .05), (r, h)], paint, 24, x=x, z=z); s.disc(r, top or paint, h, 24, x=x, z=z)


def chair(s, paint=OAK, seat=None, x=0, z=0, turn=0., back=.98):
    with s.at(x, 0, z, turn):
        s.box(.44, .05, .42, paint, y=.42, top=seat or paint, bottom=True); [s.box(.04, .42, .04, paint, a * .19, 0, .18) for a in (-1, 1)]; [s.box(.04, back, .04, paint, a * .19, 0, -.19) for a in (-1, 1)]; s.box(.36, .1, .025, paint, y=back - .12, z=-.19); s.box(.36, .06, .025, paint, y=back - .32, z=-.19)


def bench(s, w=1.6, paint=OAK, x=0, z=0, turn=0., back=False):
    with s.at(x, 0, z, turn):
        s.box(w, .06, .38, paint, y=.4, bottom=True); [s.box(.07, .4, .34, paint, a * (w / 2 - .15)) for a in (-1, 1)]
        if back: s.box(w, .14, .03, paint, y=.75, z=-.18); s.box(w, .1, .03, paint, y=.56, z=-.18); [s.box(.05, .5, .04, paint, a * (w / 2 - .15), .4, -.18) for a in (-1, 1)]


def cushion(s, w=.5, d=.5, h=.13, paint=None, x=0, z=0, y=0., turn=0.):
    with s.at(x, y, z, turn, k=(w / 2, h / 2, d / 2)): t = np.linspace(-math.pi / 2, math.pi / 2, 7); s.lathe(np.c_[np.maximum(np.cos(t) ** .45, 1e-3) * 1.1, np.sin(t) * 1 + 1], paint or CLOTH('a8322c'), 16, mod=lambda w_, t_: 1 / np.maximum(np.abs(np.cos(w_)) ** 6 + np.abs(np.sin(w_)) ** 6, .1) ** (1 / 6))


def chest(s, w=1., d=.5, h=.5, paint=None, trim_=None, x=0, z=0, turn=0.):
    p, t = paint or lattice('d8b25a', '8a2a24', .14), trim_ or GOLD()
    with s.at(x, 0, z, turn):
        s.box(w, h, d, p); s.box(w + .04, .05, d + .04, DARK, y=h); [s.box(.04, h, .02, t, a * (w / 2 - .02), 0, d / 2 + .005, gloss=METAL) for a in (-1, 0, 1)]; s.box(.12, .12, .03, t, 0, h - .14, d / 2 + .01, gloss=METAL)


def shelf(s, w=1.2, h=2., d=.32, n=4, paint=DARK, fill='books', x=0, z=0, turn=0., seed=0):
    with s.at(x, 0, z, turn):
        s.quad((-w / 2, 0, -d / 2 + .02), (w / 2, 0, -d / 2 + .02), (w / 2, h, -d / 2 + .02), (-w / 2, h, -d / 2 + .02), paint); [s.box(.04, h, d, paint, a * (w / 2 - .02)) for a in (-1, 1)]; [s.box(w - .06, .035, d - .02, paint, y=i * (h - .04) / n + (.0), bottom=True) for i in range(n + 1)]
        g = (h - .04) / n
        for i in range(n):
            y = i * g + .035
            if fill == 'books':
                col = ['7a2a24', '23466b', '3f5a35', 'b08a45', '5a3a5a', '8a5a32', 'd8cba8', '2d5f62']
                def f(c, i=i): u = c.s[:, 0] * (w / .045); k = np.floor(u); q = PERM[(k.astype(int) + i * 37 + seed * 91) & 4095]; o = np.array([rgb(z_) for z_ in col])[q % 8] * (.75 + .5 * TAB[q])[:, None]; v = c.s[:, 1]; o = np.where(((np.abs(v - .78) < .03) | (np.abs(v - .2) < .02))[:, None], rgb('e2bf6a'), o); o = o * (1 - .6 * step(.12, .02, np.minimum(u - k, 1 - u + k)))[:, None]; return np.where((v > .82 + .17 * TAB[(q + 7) & 4095])[:, None], rgb('150d08'), o)
                s.box(w - .1, g * .84, d * .62, f, y=y, z=-.02, top=plain('d8cba8'))
            elif fill == 'jars':
                for j in range(int((w - .1) / .19)): q = TAB[(i * 13 + j * 7 + seed) & 4095]; jar(s, .06 + .02 * q, g * (.5 + .3 * q), -w / 2 + .15 + j * .19, y, 0, ['b5623c', '2f6f86', 'c9a24a', 'd9d2c0', '5a7a45'][int(q * 5)])
            else: fill(s, i, y)


def jar(s, r=.12, h=.35, x=0, y=0, z=0, color='b5623c', paint=None, gloss=GLAZE, n=14): s.lathe([(r * .55, 0), (r * .95, h * .3), (r, h * .5), (r * .8, h * .72), (r * .4, h * .86), (r * .42, h * .94), (r * .56, h)], paint or plain(color, .14, .06, 0), n, gloss, x=x, y=y, z=z); s.disc(r * .5, plain('1c1410'), y + h * .97, n, x=x, z=z)


def bowl_(s, r=.12, h=.07, x=0, y=0, z=0, color='f2ead8', fill=None): s.lathe([(r * .4, 0), (r * .45, h * .1), (r * .85, h * .6), (r, h)], plain(color, .05, .02, 0), 16, GLAZE, x=x, y=y, z=z); s.disc(r * .9, fill or plain('d9cfb8'), y + h * .85, 16, x=x, z=z)


def candle(s, x=0, y=0, z=0, h=.16, holder=True):
    if holder: s.lathe([(.06, 0), (.05, .015), (.015, .03), (.018, .05), (.035, .06)], GOLD(), 12, METAL, x=x, y=y, z=z); y += .06
    s.drum(.016, .015, h, plain('f4ead0', .03, .02, 0), y, n=8, x=x, z=z)
    with s.glow(1.): s.lathe([(.004, 0), (.012, .015), (.002, .05)], plain('ffd86a', 0, 0, 0), 6, x=x, y=y + h, z=z)


def chandelier(s, r=.8, x=0, y=3., z=0, top=1., n=10, gold=None, power=120, tiers=1):
    g = gold or GOLD()
    with s.at(x, y, z):
        s.tube([(0, .1, 0), (0, top, 0)], .015, g, 5, METAL); s.lathe([(.01, -.3), (.07, -.2), (.03, -.08), (.1, .02), (.04, .14), (.015, .25)], g, 14, METAL)
        for k in range(tiers):
            q, u = r * (1 - k * .38), k * .42
            with s.same(f'arm{r}{k}{x}{z}'):
                for _ in s.ring(max(5, n - k * 3), 0): s.tube([(0, u, .02), (0, u - .12, q * .5), (0, u - .02, q)], .014, g, 5, METAL, fine=3); candle(s, 0, u - .02, q, .1)
        s.lamp(0, -.35, 0, power * .6); s.lamp(0, top * .6, 0, power * .4)


def lantern(s, x=0, y=2.2, z=0, r=.14, h=.3, color='ffcf70', top=.6, frame=None, power=35):
    f = frame or GOLD('c98f35')
    with s.at(x, y, z):
        if top: s.tube([(0, h, 0), (0, h + top, 0)], .008, f, 4, METAL)
        with s.glow(1.): s.lathe([(r * .75, .02), (r, h * .4), (r * .8, h * .85)], stripes(color, 'fff3c8', 8, soft=.25), 12)
        s.lathe([(r * .85, 0), (r * .85, .03), (r * .4, .03)], f, 12, METAL); s.lathe([(r * .95, h * .82), (r * .3, h), (.012, h * 1.1)], f, 12, METAL); s.lamp(0, -.12, 0, power)


def torch(s, k='n', x=0, y=1.9, power=45):
    with s.side(k, x, y):
        s.tube([(0, -.3, .03), (0, 0, .16)], [.02, .035], DARK, 6); s.lathe([(.03, 0), (.06, .05), (.055, .07)], STEEL('3b3633'), 10, METAL, y=0, z=.16)
        with s.glow(1.): s.lathe([(.05, .05), (.06, .11), (.03, .22), (.003, .34)], lambda c: mix(rgb('fff0a0')[None], rgb('ff8a1f')[None], c.s[:, 1]), 8, z=.16)
        s.lamp(0, .22, .45, power, 'ffb867')


def picture(s, w=.8, h=.6, paint=None, frame=None, y=1.3, x=0, k='n', gloss=METAL):
    f = frame or GOLD('c79b45')
    with s.side(k, x, y, .02), s.detail(1.7): s.quad((-w / 2, 0, .02), (w / 2, 0, .02), (w / 2, h, .02), (-w / 2, h, .02), paint); t = .05; [s.box(w + t * 2, t, .05, f, y=q, z=.015, bottom=True, gloss=gloss) for q in (-t, h)]; [s.box(t, h, .05, f, a * (w / 2 + t / 2), 0, .015, gloss=gloss) for a in (-1, 1)]


def pedestal(s, w=.5, h=.9, paint=None, x=0, z=0, cap=None): p = paint or PLASTER('d9d2c4'); s.box(w * 1.15, .08, w * 1.15, p, x, 0, z); s.box(w, h - .14, w, p, x, .08, z); s.box(w * 1.12, .06, w * 1.12, cap or p, x, h - .06, z)


def glassbox(s, w=.8, d=.5, h=.45, y=.85, x=0, z=0, turn=0., base=None):
    """A museum case: only its edges are seen."""
    with s.at(x, 0, z, turn): s.box(w, y, d, base or DARK, top=CLOTH('6e2228')); e = STEEL('d5dadd'); a, b = w / 2 - .01, d / 2 - .01; [s.box(.018, h, .018, e, i * a, y, j * b, gloss=METAL) for i in (-1, 1) for j in (-1, 1)]; [s.box(w, .018, .018, e, 0, y + h, j * b, gloss=METAL, bottom=True) for j in (-1, 1)]; [s.box(.018, .018, d, e, i * a, y + h, 0, gloss=METAL, bottom=True) for i in (-1, 1)]


def column(s, r=.28, h=3.4, paint=None, x=0, z=0, kind='doric', n=20, cap=None):
    p = paint or PLASTER('d8cfbe'); c = cap or p; k = f'col{r}{h}{kind}'
    with s.same(k), s.at(x, 0, z):
        s.box(r * 2.9, .1, r * 2.9, c); s.lathe([(r * 1.35, .1), (r * 1.4, .16), (r * 1.2, .24), (r, .28)], c, n); s.lathe([(r, .28), (r * .97, h * .5), (r * .85, h - .42)], p, n, mod=ribs(n, .05) if kind == 'fluted' else None)
        s.lathe([(r * .85, h - .42), (r * .98, h - .38), (r * .9, h - .34), (r * 1.4, h - .1)], c, n); s.box(r * 3., .1, r * 3., c, y=h - .1, bottom=True)


def bars(s, w, h, n, paint, y=0., gloss=METAL, r=.012): [s.tube([(-w / 2 + w * i / (n - 1), y, 0), (-w / 2 + w * i / (n - 1), y + h, 0)], r, paint, 5, gloss) for i in range(n)]; [s.beam((-w / 2, y + q, 0), (w / 2, y + q, 0), r * 2.2, paint, gloss) for q in (.05, h - .05)]


def rail(s, w, h=1., paint=None, n=9, x=0, z=0, turn=0.):
    with s.at(x, 0, z, turn): bars(s, w, h - .04, n, paint or STEEL()); s.box(w, .05, .07, paint or STEEL(), y=h - .05, bottom=True, gloss=METAL)


def barrel(s, r=.3, h=.8, paint=None, x=0, y=0, z=0, turn=0.):
    p = paint or wood('9a6a3c', .1, 1)
    with s.at(x, y, z, turn): s.lathe([(r * .84, 0), (r * .96, h * .25), (r, h * .5), (r * .96, h * .75), (r * .84, h)], p, 18); s.disc(r * .82, p, h * .97, 18); [s.lathe([(r * k + .008, h * a - .02), (r * k + .008, h * a + .02)], STEEL('4a4642'), 18, METAL) for a, k in ((.1, .9), (.33, .985), (.67, .985), (.9, .9))]


def sack(s, r=.26, h=.5, x=0, z=0, color='c7ab78', seed=0, open_=None, y=0.):
    s.lathe([(r * .8, 0), (r, h * .25), (r * .95, h * .6), (r * .6, h * .85), (r * .3 if not open_ else r * .75, h * .92), (r * .42 if not open_ else r * .85, h)], CLOTH(color), 14, x=x, y=y, z=z, mod=lambda w, t: 1 + .06 * np.sin(w * 3 + seed) + .04 * np.sin(w * 7 + t * 5 + seed))
    if open_: s.ball(r * .8, open_, x, y + h * .93, z, 14, 4, .3, lo=0.)


def stove(s, w=.8, h=1.2, d=.6, paint=None, x=0, z=0, turn=0., power=30):
    p = paint or PLASTER('e4dccb')
    with s.at(x, 0, z, turn):
        s.box(w, h, d, p); s.box(w * 1.1, .06, d * 1.1, p, y=h); s.box(w * .45, 1.6, d * .5, p, y=h + .06)
        with s.at(0, .22, d / 2 + .012): s.flat(arch(w * .5, .42, 'round'), plain('1a100c')); s.tube([(*q, .01) for q in arch(w * .5, .42, 'round')], .025, STEEL('4a4642'), 5, METAL)
        with s.glow(1.), s.at(0, .24, d / 2 + .02): fire(s, .14)
        s.lamp(0, .45, d / 2 + .35, power, 'ff9a4a')


def fire(s, r=.2, n=5):
    with s.glow(1.):
        for i in range(n): a = i * 2.4; s.lathe([(r * .3, 0), (r * .36, r * .5), (r * .16, r * 1.3), (.002, r * (1.8 + .5 * TAB[i]))], lambda c: mix(rgb('fff2a0')[None], rgb('ff6a14')[None], c.s[:, 1] ** 1.3), 7, x=math.sin(a) * r * .5, z=math.cos(a) * r * .28, y=0)


def logs(s, r=.35):
    for i in range(5): a = i * 1.256; s.tube([(math.sin(a) * r, .05, math.cos(a) * r), (0, .16, 0)], .045, wood('5a3a22', .05), 6)


def plant(s, h=1.2, x=0, z=0, pot='b5623c', leaf='4f8a3a', seed=0, kind='bush', y=0.):
    with s.at(x, y, z):
        s.lathe([(h * .1, 0), (h * .15, h * .26), (h * .17, h * .27), (h * .17, h * .3)], plain(pot, .1), 14); s.disc(h * .15, plain('3a2618'), h * .29, 12)
        if kind == 'bush': s.tube([(0, h * .28, 0), (0, h * .6, 0)], h * .02, OAK, 5); [s.blob(h * q, leaves(leaf, '1f3f18', 16), a * h, b * h, c * h, .5, 5, seed + i, 1, 12, 7) for i, (a, b, c, q) in enumerate(((0, .75, 0, .2), (.12, .62, .05, .14), (-.12, .64, -.04, .15)))]
        else:
            for i in range(9): a = i * .7 + seed; u = np.linspace(0, 1, 5); r = u * h * .42; Y = h * .28 + h * .75 * u - h * .42 * u ** 2.4; w = h * .045 * np.array([.4, 1, 1, .7, .05]); c, d = math.cos(a), math.sin(a); L, R = np.stack([c * r - d * w, Y, d * r + c * w], -1), np.stack([c * r + d * w, Y, d * r - c * w], -1); s.grid([L, R], leaves(leaf, '1f3f18', 20)); s.grid([R, L], leaves(leaf, '1f3f18', 20))


def bed(s, w=1., d=2., paint=OAK, cover=None, x=0, z=0, turn=0.):
    with s.at(x, 0, z, turn): s.box(w, .32, d, paint); s.box(w * .96, .16, d * .97, CLOTH('efe8d8'), y=.32); s.box(w, .06, d * .68, cover or carpet('8a2a2a'), y=.44, z=d * .15); s.box(w, .9, .06, paint, z=-d / 2); cushion(s, w * .7, .4, .16, CLOTH('fbf6ea'), 0, -d * .36, .48)


def sword(s, L=.95, gold=None, y=0., x=0, z=0., curve=.1):
    g = gold or GOLD(); u = np.linspace(0, 1, 9); a = np.c_[u * L, curve * np.sin(u * 2.2) * L * .6, 0 * u]; w = .022 * np.minimum(1, (1.02 - u) * 7)
    with s.at(x - L / 2, y, z): s.grid([a - np.c_[0 * u, w, 0 * u], a + np.c_[0 * u, w, 0 * u]], STEEL('d9dfe4'), METAL); s.tube([(-.16, .01, .01), (0, 0, .01)], .017, DARK, 6); s.tube([(0, -.07, .01), (0, .07, .01)], .012, g, 6, METAL); s.ball(.024, g, -.17, .01, .01, 8, 5, gloss=METAL)


def shield(s, r=.32, a='8a2a24', b='e2b84a'):
    """Hangs on a wall and looks to +z."""
    with s.at(tip=math.pi / 2): s.lathe([(r, 0), (r * .8, .06), (r * .3, .12), (.001, .13)], lambda c: np.where(((np.abs(c.s[:, 1] - .15) < .05) | (np.abs(c.s[:, 1] - .6) < .04) | (np.abs((c.s[:, 0] * 8) % 1 - .5) < .05))[:, None], rgb(b), rgb(a)) * (1 + (noise(c.p, 30) - .5) * .3)[:, None], 24)


def dombra(s, L=1.05, paint=None):
    """Stands upright; the belly is below."""
    p = paint or wood('b5743a', .05, 1); k = L / 1.05
    with s.at(k=k): s.lathe([(.001, 0), (.09, .035), (.135, .13), (.12, .25), (.05, .38), (.02, .42)], p, 20, mod=lambda w, t: .8 + .2 * np.abs(np.sin(w))); s.box(.03, .62, .02, DARK, y=.4, z=.02); s.box(.055, .11, .025, DARK, y=.99, z=.015); [s.tube([(q, .12, .115), (q * .8, .4, .05), (q, 1.03, .035)], .0016, plain('f4ecd8', 0, 0, 0), 3) for q in (-.009, .009)]; s.ball(.02, plain('20140c'), 0, .2, .1, 8, 5, .8)


def screen(s, w=.7, h=.42, paint=None, glow=1., bezel='22262b'):
    with s.detail(1.6): s.box(w + .05, h + .05, .05, plain(bezel, .05, .02, 0), z=0)
    with s.glow(glow), s.detail(1.8): s.quad((-w / 2, .025, .03), (w / 2, .025, .03), (w / 2, h + .025, .03), (-w / 2, h + .025, .03), paint)


def chart(bg='0c1f33', line='5ee0ff', kind='wave', seed=0):
    b, l = rgb(bg), rgb(line)
    def f(c):
        x, y = c.s[:, 0], c.s[:, 1]; o = np.repeat(b[None], len(x), 0); o = np.where(((np.abs((x * 8) % 1 - .5) > .47) | (np.abs((y * 5) % 1 - .5) > .47))[:, None], b * 2 + .05, o)
        if kind == 'wave': o = np.where((np.abs(y - .5 - .28 * np.sin(x * 14 + seed) * np.cos(x * 5)) < .03)[:, None], l, o)
        elif kind == 'bars': k = TAB[(np.floor(x * 9).astype(int) + seed * 17) & 4095]; o = np.where(((y < .1 + .75 * k) & (np.abs((x * 9) % 1 - .5) < .32))[:, None], l, o)
        else: r = np.hypot((x - .5) * c.w[0] / c.w[1], y - .5); o = np.where(((np.abs(r - .4) < .015) | (np.abs(r - .22) < .012) | ((np.abs(y - .5) < .008) & (r < .4)))[:, None], l, o)
        return o
    return f


def console(s, w=1.6, x=0, z=0, turn=0., n=2, h=.8, body='c9ced2'):
    """A control desk with lamps and screens."""
    def keys(c): u, v = c.q[:, 0] / .07, c.q[:, 1] / .07; i = PERM[(PERM[np.floor(u).astype(int) & 4095] + np.floor(v).astype(int)) & 4095]; on = (np.abs(u % 1 - .5) < .33) & (np.abs(v % 1 - .5) < .33); C = np.array([rgb(q) for q in ('e8e8e4', 'd9483a', '3fae5a', 'f0b83a', '3a7fc0', '5a6068', '5a6068', 'e8e8e4')]); return np.where(on[:, None], C[i % 8], rgb('3a4148'))
    p = plain(body, .05, .03, .1)
    with s.at(x, 0, z, turn):
        s.box(w, h, .5, p, z=-.05); 
        with s.detail(1.5): s.quad((-w / 2, h, .3), (w / 2, h, .3), (w / 2, h + .16, -.2), (-w / 2, h + .16, -.2), keys)
        s.quad((-w / 2, h - .12, .2), (w / 2, h - .12, .2), (w / 2, h, .3), (-w / 2, h, .3), p); s.box(w, .7, .14, p, y=h + .1, z=-.26)
        for i in range(n):
            with s.at(-w / 2 + w * (i + .5) / n, h + .22, -.175): screen(s, w / n * .8, .42, chart(kind=('wave', 'bars', 'ring')[i % 3], line=('5ee0ff', '9df25a', 'ffb84a')[i % 3], seed=i))


def pipe(s, pts, r=.07, paint=None, gloss=METAL, joints=True):
    p = paint or STEEL(); s.tube(pts, r, p, 10, gloss)
    if joints: [s.ball(r * 1.25, p, *q, 10, 6, gloss=gloss) for q in pts[1:-1]]


def wheel(s, r=.2, paint=None):
    """A valve wheel in the xy plane."""
    p = paint or plain('c8342a', .08, .04, 0); t = np.linspace(0, 2 * math.pi, 17); s.tube(np.c_[np.cos(t) * r, np.sin(t) * r, 0 * t], r * .1, p, 6, GLAZE); [s.beam((math.cos(a) * r, math.sin(a) * r, 0), (-math.cos(a) * r, -math.sin(a) * r, 0), r * .14, p, GLAZE) for a in (0, 1.05, 2.09)]


def gauge(s, r=.1): s.lathe([(r, 0), (r * 1.05, .04), (r * .9, .045)], STEEL('8a7a45'), 16, METAL)


def yoke(s, pts, r, paint): s.tube(pts, r, paint, 8, fine=4)


def body(f, paint, x=0, y=0, z=0, turn=0., k=1., faces=1500, res=.02, box=((-.6, -.05, -.5), (.6, 2., .5)), gloss=0):
    """Modelled figures: f(clay) adds soft shapes; it comes out as one skin."""
    def make(s):
        c = clay(*box, res, mirror=False); f(c); v, t = c.mesh(); v, t = simplify(v, t, faces)
        with s.at(x, y, z, turn, k): s.solid(v, t, paint, gloss)
    return make


def person(s, robe, skin=None, x=0, z=0, turn=0., k=1., y=0., sit=False, gloss=0, hat=None, faces=1700, arms='down', paint=None):
    """A calm statue or wax figure, standing or with crossed legs."""
    def f(c):
        q = .0 if not sit else -.62
        if sit: c.ell('r', (0, .14, .06), (.40, .13, .27), k=.05).ell('r', (.24, .13, .16), (.2, .1, .14), k=.05).ell('r', (-.24, .13, .16), (.2, .1, .14), k=.05).cone('r', (0, .2, 0), (0, .72, -.02), .19, .2, k=.08)
        else: c.cone('r', (0, .02, 0), (0, .95, 0), .25, .16, k=.05).cone('r', (0, .95, 0), (0, 1.35, 0), .16, .2, k=.08)
        s0 = 1.38 + q; c.ell('r', (0, s0, 0), (.25, .1, .13), k=.08).cone('r', (0, s0, 0), (0, s0 + .16, .01), .065, .055, k=.03).ell('r', (0, s0 + .29, .015), (.092, .125, .105), k=.02).ell('r', (0, s0 + .275, .118), (.014, .025, .016), k=.012)
        for a in (-1, 1):
            if arms == 'down': c.cone('r', (a * .25, s0 - .02, 0), (a * .3, s0 - .34, .03), .062, .052, k=.04).cone('r', (a * .3, s0 - .34, .03), (a * .2, s0 - .52, .2) if sit else (a * .28, s0 - .6, .1), .052, .036, k=.03)
            elif arms == 'pray': c.cone('r', (a * .25, s0 - .02, 0), (a * .29, s0 - .3, .08), .062, .052, k=.04).cone('r', (a * .29, s0 - .3, .08), (a * .03, s0 - .2, .24), .05, .034, k=.03)
            elif arms == 'lap': c.cone('r', (a * .25, s0 - .02, 0), (a * .33, s0 - .34, .04), .062, .052, k=.04).cone('r', (a * .33, s0 - .34, .04), (a * .06, s0 - .5, .22), .05, .04, k=.03)
        if hat: hat(c, s0)
    lo = -.03; hi = (1.85 if not sit else 1.25) + (.25 if hat else 0); top = (1.38 - (.62 if sit else 0)) + .14
    sk = rgb(skin) if skin else None; R = robe if callable(robe) else CLOTH(robe)
    def col(c):
        o = R(c)
        if sk is None: return o
        h = (c.q[:, 1] * 0 + c.p[:, 1] - s.m[1, 3] - y) / k_; return np.where(((h > top) & (h < top + .36))[:, None], sk * (1 + (noise(c.p, 20) - .5) * .1)[:, None], o)
    k_ = k * abs(np.linalg.det(s.m[:3, :3])) ** (1 / 3); body(f, paint or col, x, y, z, turn, k, faces, .02, ((-.62, lo, -.36), (.62, hi, .5)), gloss)(s)


def tomb(s, w=1., d=2.2, h=.8, paint=None, side=None, x=0, z=0, turn=0., gloss=0):
    """A stepped tombstone."""
    p = paint or PLASTER('d8cdb6'); q = side or p
    with s.at(x, 0, z, turn): s.box(w * 1.5, h * .18, d * 1.25, p, gloss=gloss); s.box(w * 1.2, h * .2, d * 1.1, q, y=h * .18, gloss=gloss); s.box(w, h * .4, d, q, y=h * .38, gloss=gloss); s.box(w * .7, h * .22, d * .9, p, y=h * .78, taper=(.55, .92), gloss=gloss)


def mat_(s, w, d, paint, x=0, z=0, y=0.): s.box(w, .02, d, paint, x, y, z)


def yurt(s, r=2.9, wall=1.5, top=2.9, felt='e9dfc9', red='a8322c', door=True, floor=None):
    """The inside of a felt house: lattice, roof poles, the round crown open to the sky."""
    s.turret(r, wall, lattice('a8482f', felt, .22), floor or ornament('6e2a24', 'e8c878', .8), 36, .75); R = .62; k = 40; n = 60
    s.bowl([(r, wall), (r * .82, wall + (top - wall) * .32), (R, top)], lambda c: np.where((np.abs((c.s[:, 0] * n) % 1 - .5) < .16)[:, None], rgb(red) * (1 + (noise(c.p, 30) - .5) * .3)[:, None], CLOTH(felt)(c)), k)
    s.bowl([(r - .02, wall - .17), (r - .02, wall + .1)], ornament('8a2a24', 'f0d28a', .27), k)
    with s.glow(1.), s.at(0, top + .02, 0, tip=math.pi): s.disc(R, plain('cfe6f8', .05, 0, 0), 0, 24)
    t = np.linspace(0, 2 * math.pi, 25); s.tube(np.c_[np.cos(t) * R, 0 * t + top, np.sin(t) * R], .05, RED, 6); u = np.linspace(-1, 1, 9)
    for a in (-.18, 0, .18): s.tube(np.c_[u * R * .97, top + .16 * (1 - u ** 2), 0 * u + a], .014, RED, 5); s.tube(np.c_[0 * u + a, top + .16 * (1 - u ** 2), u * R * .97], .014, RED, 5)
    s.lamps.append(('AREA', V(0, top - .05, 0), V(0, -1, .001), 260, rgb('eaf2ff'), (R * 1.6, R * 1.6)))
    for w in (0, 1.57, 3.14, 4.71): s.lamp(math.sin(w + .8) * 1.1, 1.9, math.cos(w + .8) * 1.1, 22, 'ffe2b8', .3)
    if door:
        with s.at(0, 0, r - .1, math.pi): s.box(.95, 1.75, .08, spots('b5402f', 'e8b84a', .2), z=-.02); [s.box(.1, 1.8, .14, RED, a * .5) for a in (-1, 1)]; s.box(1.15, .12, .16, RED, y=1.75, bottom=True)


def flower(s, h=.4, color='d9483a', x=0, y=0, z=0, kind='tulip', seed=0):
    a = seed * 2.4; X, Z = x + .06 * h * math.sin(a), z + .06 * h * math.cos(a); s.tube([(x, y, z), (X, y + h, Z)], .006, plain('4f8a3a'), 4)
    if kind == 'tulip': s.lathe([(.004, 0), (.028, .025), (.024, .06), (.03, .075)], plain(color, .15, .05, 0), 8, x=X, y=y + h - .01, z=Z)
    elif kind == 'lotus': [s.lathe([(.01, 0), (r, .02 + i * .02), (r * .9, .07 + i * .02)], plain(color, .12, .04, 0), 8, x=X, y=y + h, z=Z, turn=i * .4, mod=lambda w, t: 1 + .22 * np.cos(w * 8) * t) for i, r in enumerate((.09, .065, .04))]
    else: s.lathe([(.001, .01), (.035, 0), (.045, .02)], plain(color, .15, .05, 0), 10, x=X, y=y + h, z=Z, mod=lambda w, t: 1 + .2 * np.cos(w * 5) * t); s.ball(.012, plain('f0c84a'), X, y + h + .015, Z, 6, 4)
    s.grid([[(x, y, z), (x + .02, y, z)], [(x + math.sin(a + 1) * .1 * h * 3, y + h * .6, z + math.cos(a + 1) * .1 * h * 3), (x + math.sin(a + 1.2) * .1 * h * 3, y + h * .6, z + math.cos(a + 1.2) * .1 * h * 3)]], plain('4f8a3a'))


def bouquet(s, n, r, h, colors, x=0, y=0, z=0, kind='tulip'):
    for i in range(n): a = i * 2.4; q = r * (i / n) ** .5; flower(s, h * (.85 + .3 * TAB[i]), colors[i % len(colors)], x + math.sin(a) * q, y, z + math.cos(a) * q, kind, i)


def drumskin(s, r=.4, d=.5, paint=None, y=0., x=0, z=0, skin='efe2c4', lying=False):
    """A drum; lying it looks to +z."""
    p = paint or RED
    with s.at(x, y, z, tip=math.pi / 2 if lying else 0): s.lathe([(r * .92, 0), (r * 1.06, d * .5), (r * .92, d)], p, 26, GLAZE); s.disc(r * .93, CLOTH(skin, .06), d + .002, 26); [s.ball(.018, GOLD(), math.sin(a) * r * .96, d - .03, math.cos(a) * r * .96, 6, 4, gloss=METAL) for a in np.linspace(0, 2 * math.pi, 23)[:-1]]


def bell(s, r=.5, h=.8, paint=None, x=0, y=0, z=0):
    p = paint or (lambda c: rgb('8f7a45') * (.75 + .5 * fbm(c.p, 6) - .3 * (np.abs((c.q[:, 1] % (h * .3)) - h * .15) < .008))[:, None])
    with s.at(x, y, z): s.lathe([(r, 0), (r * .98, h * .06), (r * .74, h * .35), (r * .62, h * .72), (r * .45, h * .92), (.02, h)], p, 28, METAL); s.bowl([(r * .1, h * .9), (r * .6, h * .7), (r * .7, h * .35), (r * .97, .0)][::-1], plain('4a3f26'), 28); s.tube([(0, h * .8, 0), (0, h * .02, 0)], r * .04, STEEL('4a4642'), 6, METAL); s.ball(r * .12, STEEL('4a4642'), 0, h * .04, 0, 10, 6, gloss=METAL); t = np.linspace(0, math.pi, 9); s.tube(np.c_[np.cos(t) * r * .22, h * .97 + np.sin(t) * r * .3, 0 * t], r * .06, p, 8, METAL)


def telescope(s, L=1.1, y=1.25, c='b98a3c', x=0, z=0, turn=0., up=.35):
    with s.at(x, 0, z, turn):
        [s.beam((0, y - .05, 0), (math.sin(a) * .42, 0, math.cos(a) * .42), .04, OAK) for a in (.5, 2.6, 4.7)]
        with s.at(0, y, 0, tip=math.pi / 2 - up + math.pi): s.lathe([(.045, -L * .4), (.045, 0), (.06, .02), (.06, L * .35), (.075, L * .36), (.075, L * .6)], GOLD(c), 16, METAL); s.disc(.07, plain('8fb8d0'), L * .58, 16, GLAZE); s.disc(.04, plain('20242a'), -L * .4, 12)


def board(s, w, h, paint, frame=None, x=0, z=0, turn=0., y=.9):
    """A stand with a picture or a plan."""
    f = frame or STEEL('5a656d')
    with s.at(x, 0, z, turn): [s.box(.05, y + h, .05, f, a * (w / 2 + .03)) for a in (-1, 1)]; s.box(w, h, .03, f, y=y, bottom=True); s.quad((-w / 2 + .03, y + .03, .02), (w / 2 - .03, y + .03, .02), (w / 2 - .03, y + h - .03, .02), (-w / 2 + .03, y + h - .03, .02), paint)


def boat(s, L=2., w=.5, h=.35, paint=None):
    p = paint or wood('8a5a32', .08, 1); u = np.linspace(-1, 1, 15); t = np.linspace(-1, 1, 9); P = np.array([[(x * L / 2 * (1 + .06 * abs(q)), h * (.15 + .85 * abs(q) ** 1.6) + .35 * h * abs(x) ** 3 * 2, q * w / 2 * (1 - abs(x) ** 2.6)) for x in u] for q in t[::-1]]); s.grid(P, p, flip=True); s.grid(P + V(0, .02, 0), plain('5a3a22'))


def loaf(s, x, y, z, r=.13, sy=.55): s.ball(r, lambda c: mix(rgb('c98a3f')[None], rgb('f0d8a0')[None], step(.6, .7, noise(c.p, 25)) * .6), x, y, z, 16, 8, sy, lo=-.2)


def heap(s, r, h, paint, x=0, y=0, z=0): s.lathe([(r, 0), (r * .72, h * .4), (r * .35, h * .8), (.001, h)], paint, 20, x=x, y=y, z=z, mod=lambda w, t: 1 + .05 * np.sin(w * 5 + 1))


def stained(cols, nx=6, ny=12, lead='1a1a20'):
    C = np.array([rgb(c) for c in cols])
    def f(c): x, y = c.s[:, 0] * nx + .35 * np.sin(c.s[:, 1] * 9), c.s[:, 1] * ny + .4 * np.sin(c.s[:, 0] * 7); i, j = np.floor(x), np.floor(y); u, v = x - i, y - j; q = PERM[(PERM[i.astype(int) & 4095] + j.astype(int)) & 4095]; k = np.clip((j / ny * len(C) + (TAB[q] - .5) * 2.4).astype(int), 0, len(C) - 1); return np.where((np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v)) < .06)[:, None], rgb(lead), C[k] * (.85 + .4 * TAB[(q + 5) & 4095])[:, None])
    return f


def buddha(s, h=1.6, x=0, y=0, z=0, gold='e8ae35', robe=None, turn=0.):
    """A seated Buddha with a calm face, hands in the lap, on a lotus throne."""
    k = h / 1.55; g = GOLD(gold)
    with s.at(x, y, z, turn, k):
        s.lathe([(.56, 0), (.6, .06), (.5, .14), (.58, .24), (.52, .27)], g, 28, GLAZE, mod=lambda w, t: 1 + .035 * np.cos(w * 18)); s.disc(.54, g, .26, 28)
        def hat(c, q): c.ell('h', (0, q + .41, -.01), (.05, .05, .05), k=.03).cone('h', (0, q + .43, -.01), (0, q + .54, -.01), .025, .006, k=.02).ell('h', (0, q + .3, -.005), (.1, .125, .105), k=.02); [c.ell('h', (a * .098, q + .26, 0), (.012, .045, .02), k=.01) for a in (-1, 1)]
        person(s, g, None, 0, 0, sit=True, arms='lap', hat=hat, y=.24, gloss=GLAZE, faces=2600, paint=lambda c: (g if robe is None else CLOTH(robe))(c) * (1 - .25 * (np.abs(((c.p[:, 1] + c.p[:, 0] * .6) * 14 / k) % 1 - .5) < .07) * (c.p[:, 1] - s.m[1, 3] < 1. * k))[:, None])
