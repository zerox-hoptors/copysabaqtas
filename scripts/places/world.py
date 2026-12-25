"""Famous places of the world, named by country."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + "/../beasts")
from clay import Clay as clay, simplify
from kit import *
SITES = {}


def place(name, **o):
    def wrap(f):
        def make(): s = Site(name, o.get('size', 512)); f(s); return s, {k: v for k, v in o.items() if k != 'size'}
        SITES[name] = make; return f
    return wrap


GOLD = lambda k=.1: plain('f0b83a', k, .05, 0)
PAVE = lambda c='c6c0b2': seams(plain(c, .1, .08), 9, 9, .22)
GRASS = plain('64823f', .3, .28, 0, 9); SEA = water('1f6f92', '6fb0ae'); SAND = plain('dcc08a', .15, .14, 0, 7)
one = lambda f, x, z: float(f(np.array([[x]]), np.array([[z]]))[0, 0])
oval = lambda x, z, a, b: np.clip((1 - np.hypot(x / a, z / b)) * 6, 0, 1)


def palm(s, x, z, h, y=0., seed=0):
    b = seed * 1.7; top = (x + math.cos(b) * h * .16, y + h, z + math.sin(b) * h * .16); bark = lambda c: rgb('8d7355') * (1 + .28 * np.sin(c.p[:, 1] * 170) + (noise(c.p, 40) - .5) * .3)[:, None]; leaf = lambda c: mix(rgb('2f5a26')[None], rgb('8bb04a')[None], (np.sin(c.s[:, 1] * 95) > 0) * .5 + noise(c.p, 30) * .5)
    with s.same('ptrunk'): s.tube([(x, y - .02, z), (x + math.cos(b) * h * .04, y + h * .5, z + math.sin(b) * h * .04), top], [.035 * h ** .5, .024 * h ** .5, .018 * h ** .5], bark, 7, fine=2)
    with s.same('pleaf'):
        for i in range(11):
            a = i * .571 + b; L = h * .4 * (.85 + .3 * TAB[i + seed]); u = np.linspace(0, 1, 6); up = .55 if i % 2 else .22; r = u * L; yy = top[1] + L * (up * u - (.62 + up) * u ** 2 * 1.15); w = .062 * h * np.array([.25, 1, 1.05, .85, .5, .05]); cx, cz = top[0] + math.cos(a) * r, top[2] + math.sin(a) * r; sx, sz = -math.sin(a), math.cos(a); M = np.stack([cx, yy, cz], -1); L_, R_ = np.stack([cx + sx * w, yy - w * .45, cz + sz * w], -1), np.stack([cx - sx * w, yy - w * .45, cz - sz * w], -1); s.grid(np.stack([L_, M, R_], 1), leaf); s.grid(np.stack([R_, M, L_], 1) - V(0, .002, 0), leaf)


@place('FR')
def eiffel(s):
    iron = plain('8a6a4c', .1, .07, .15); mesh = lambda c: rgb('8a6a4c') * (1 - .55 * ((np.abs((c.q[:, 0] + c.q[:, 1]) * 34 % 1 - .5) > .2) & (np.abs((c.q[:, 0] - c.q[:, 1]) * 34 % 1 - .5) > .2)))[:, None]; s.box(1.5, .03, 1.5, PAVE('b9b2a4')); w = lambda y: .56 * math.exp(-y * 1.72) + .012; H = [.03, .16, .3, .43]
    with s.same('foot'):
        for a in (-1, 1):
            for b in (-1, 1):
                s.box(.27, .05, .27, blocks('b7aa94', .06, .025), a * .5, .02, b * .5)
                for i in range(3):
                    y0, y1 = H[i], H[i + 1]; o0, o1, t0, t1 = .60 - .2 * (y0 / .43), .60 - .2 * (y1 / .43), .2 - .05 * y0 / .43, .2 - .05 * y1 / .43; q = lambda o, t, u, v: (a * (o - t * u), b * (o - t * v)); P = lambda y, o, t: [(q(o, t, u, v)[0], y, q(o, t, u, v)[1]) for u, v in ((0, 0), (1, 0), (1, 1), (0, 1), (0, 0))]; s.grid([P(y0, o0, t0), P(y1, o1, t1)], mesh, 0, True, flip=(a * b > 0))
    s.box(.92, .06, .92, seams(iron, 22, 1, .5), y=.43); s.box(.98, .015, .98, iron, y=.485)
    for i in range(4):
        with s.at(turn=i * math.pi / 2), s.same('arc'): t = np.linspace(0, math.pi, 17); s.tube(np.c_[np.cos(t) * .33, .1 + np.sin(t) * .31, np.full(17, .475) - .06 * np.sin(t)], .016, iron, 4); s.tube(np.c_[np.cos(t) * .37, .1 + np.sin(t) * .345, np.full(17, .475) - .06 * np.sin(t)], .009, iron, 4)
    with s.same('leg2'):
        for a in (-1, 1):
            for b in (-1, 1):
                y0, y1, o0, o1, t = .5, .86, .37, .2, .13; P = lambda y, o, t: [(a * (o - t * u), y, b * (o - t * v)) for u, v in ((0, 0), (1, 0), (1, 1), (0, 1), (0, 0))]; s.grid([P(y0, o0, t), P(y1, o1, .1)], mesh, 0, True, flip=(a * b > 0))
    s.box(.46, .045, .46, seams(iron, 12, 1, .5), y=.86); s.box(.49, .012, .49, iron, y=.9); y = np.linspace(.91, 1.93, 9); s.lathe([(1.414 * (.165 * math.exp(-(q - .91) * 1.75) + .012), q) for q in y], mesh, 4, flat=True, turn=math.pi / 4); s.box(.085, .035, .085, iron, y=1.93); s.drum(.03, .025, .05, iron, 1.965, n=10); s.lathe([(.01, 2.01), (.004, 2.2)], iron, 6)


@place('EG')
def pyramids(s):
    s.land(lambda x, z: .02 + .03 * np.sin(x * 4 + z * 3) - .03 * (np.hypot(x / 1.4, z / 1.05) > .97), 2.9, 2.2, SAND, 30, 24); st = blocks('cfa566', .085, .042, .14, .5, .1)
    for x, z, w, h, cap in ((-.3, -.3, 1.25, .8, 0), (.62, .02, 1.12, .76, 1), (-.98, .35, .5, .31, 0)):
        n = 18; prof = []
        for i in range(n): r = w * .7071 * (1 - i / n); prof += [(r, h * i / n), (r, h * (i + 1) / n)]
        p = band(st, (.8, 1, plain('ead9b4', .1, .08))) if cap else st; s.lathe(prof + [(.001, h)], p, 4, flat=True, turn=math.pi / 4, x=x, z=z)
    t = plain('c9a066', .2, .2, .2, 8); ly = lambda c: t(c) * (1 - .25 * (np.sin(c.p[:, 1] * 160) > .5))[:, None]
    c = clay((-.5, -.02, 0), (.62, .62, .2), .0105); c.ell('b', (-.12, .13, 0), (.32, .13, .125), k=.05).ell('b', (-.32, .12, .08), (.13, .125, .06), k=.03).ell('b', (.13, .17, 0), (.12, .15, .115), k=.05).cone('b', (-.3, .03, .12), (-.12, .025, .125), .032, .03, k=.01).cone('b', (.12, .045, .085), (.53, .035, .085), .042, .034, k=.02)
    c.cone('b', (.16, .26, 0), (.18, .36, 0), .07, .06, k=.04).ell('b', (.205, .40, 0), (.062, .085, .057), k=.02).cone('b', (.12, .47, .0), (.10, .33, .075), .062, .05, k=.03).cone('b', (.10, .33, .085), (.15, .22, .07), .042, .026, k=.02).ell('b', (.12, .44, 0), (.085, .07, .082), k=.02).ell('b', (.262, .40, 0), (.014, .02, .012), k=.01).ell('b', (.252, .422, .025), (.012, .009, .014), k=.005, cut=True).cone('b', (.254, .368, 0), (.248, .368, .018), .007, .005, k=.004)
    v, f = c.mesh(); v, f = simplify(v, f, 1500)
    with s.at(.12, .03, .7, -.62, 1.02): s.solid(v, f, lambda c: t(c) * (1 - .2 * step(.55, .75, np.abs(np.sin(c.p[:, 1] * 95 + noise(c.p, 6) * 2))))[:, None])
    for i, (x, z) in enumerate(((1.12, .55), (1.02, .7), (-.62, .75), (-1.12, .72))): palm(s, x, z, .34, .02, i)


@place('IT')
def pisa(s):
    m = streak(plain('ece4d3', .08, .06, .1), .18); s.disc(.85, GRASS, .012, 36); s.drum(.56, .56, .03, blocks('cfc7b6'), top=PAVE(), n=36); inner = panes(plain('d9cfba', .1, .08), '4a4034', 15, 1, (.3, .16), True); base = panes(m, '8d8068', 15, 1, (.2, .1), True)
    with s.at(y=.02, lean=-.075):
        s.lathe([(.335, 0), (.335, .3), (.35, .31), (.35, .335), (.3, .335)], band(m, (0, 1, base)), 45)
        with s.same('fl'):
            for i in range(6):
                y = .335 + i * .2; s.lathe([(.265, y), (.265, y + .175)], inner, 30); s.lathe([(.265, y + .172), (.335, y + .172), (.342, y + .185), (.335, y + .2), (.265, y + .2)], m, 30)
        for i in range(6):
            with s.same('cl'):
                for _ in s.ring(24, .318): s.lathe([(.011, .335 + i * .2), (.0095, .335 + i * .2 + .172)], m, 5)
        s.lathe([(.23, 1.535), (.23, 1.75), (.245, 1.76), (.245, 1.78), (.2, 1.78), (.2, 1.75), (.001, 1.75)], band(m, (0, .8, panes(m, '4a4034', 8, 1, (.28, .14), True))), 28)


@place('GB')
def bigben(s):
    st = streak(blocks('c9a86c', .05, .025, .07, .2), .2); goth = panes(st, '3b3428', 3, 9, (.3, .12), True); s.box(1.9, .03, 1.1, PAVE('b3ada0'), .22)
    with s.at(-.42, .03, .12):
        s.box(.34, 1.12, .34, goth); [s.box(.05, 1.16, .05, st, a * .16, 0, b * .16) for a in (-1, 1) for b in (-1, 1)]; s.box(.38, .035, .38, st, y=1.12); s.box(.38, .34, .38, st, y=1.155)
        def dial(c):
            x, y = (c.s[:, 0] - .5) * 2.1, (c.s[:, 1] - .5) * 2.1; r = np.hypot(x, y); a = np.arctan2(x, y); o = mix(rgb('c79f43')[None], rgb('f4f1e4')[None], step(.92, .88, r)); o = mix(o, rgb('27282c'), step(.86, .84, r) * step(.62, .64, r) * (np.abs(((a / 6.283 * 12) % 1) - .5) > .36)); hand = lambda w, l, t: (np.abs(x * math.cos(w) - y * math.sin(w)) < t) & ((x * math.sin(w) + y * math.cos(w)) > -.1) & ((x * math.sin(w) + y * math.cos(w)) < l); o = np.where((hand(-1.0, .5, .05) | hand(.9, .78, .035))[:, None], rgb('1c2230'), o); return np.where((r > 1)[:, None], rgb('2b3a34'), o)
        for i in range(4):
            with s.at(turn=i * math.pi / 2), s.same('dial'), s.detail(1.6): s.quad((-.15, 1.175, .1915), (.15, 1.175, .1915), (.15, 1.475, .1915), (-.15, 1.475, .1915), dial)
        s.box(.4, .03, .4, GOLD(), y=1.495); s.box(.34, .13, .34, panes(st, '2f2a22', 7, 1, (.25, .1), True), y=1.525); roof = rows('3d4a4c', .03, .025); s.box(.37, .17, .37, roof, y=1.655, taper=.5); s.box(.17, .08, .17, panes(GOLD(), '2f2a22', 4, 1), y=1.825); s.box(.19, .28, .19, roof, y=1.905, taper=.02); s.lathe([(.008, 2.17), (.014, 2.2), (.003, 2.3)], GOLD(), 6, METAL)
        with s.same('pin'): [s.lathe([(.02, 1.49), (.02, 1.6), (.001, 1.72)], st, 4, flat=True, x=a * .185, z=b * .185) for a in (-1, 1) for b in (-1, 1)]
    hall = panes(st, '3b3428', 11, 3, (.26, .14), True)
    with s.at(.42, .03, 0):
        s.box(1.3, .4, .42, hall); s.gable(1.3, .2, .42, rows('4c5658', .03, .025), st, y=.4)
        with s.same('pin2'): [s.lathe([(.025, 0), (.025, .47), (.001, .58)], st, 4, flat=True, x=-.6 + i * .15, z=b * .22) for i in range(9) for b in (-1, 1)]
        s.box(.22, .75, .24, panes(st, '3b3428', 2, 5, (.28, .12), True), .52, 0, 0); [s.lathe([(.025, 0), (.025, .85), (.001, .98)], st, 4, flat=True, x=.52 + a * .11, z=b * .12) for a in (-1, 1) for b in (-1, 1)]


@place('IN', size=640)
def taj(s):
    m = plain('f3f0ea', .04, .03, .08); red = blocks('b5654a', .07, .035); inlay = lambda c: mix(m(c), rgb('6f6a60')[None], (np.abs((c.q[:, 0] * 30) % 1 - .5) < .1) * (np.abs((c.q[:, 1] * 30) % 1 - .5) < .3) * .5); dk = plain('8f8b86', .1, .05); s.box(2.1, .05, 1.9, red, top=PAVE('b98a72')); s.box(1.62, .1, 1.62, m, y=.05, top=PAVE('e6e1d8')); Y = .15; s.drum(.62, .62, .52, m, Y, n=8, flat=True, turn=math.pi / 8, top=m)
    for i in range(8):
        big = i % 2 == 0
        with s.at(turn=i * math.pi / 4), s.same('b' if big else 's'):
            if big:
                s.niche(.4, .66, .26, .5, .1, inlay, m, m, y=Y, z=.685)
                with s.at(0, Y, .59): s.niche(.24, .34, .1, .22, .02, m, dk, m, z=.022)
                [s.lathe([(.013, Y), (.011, Y + .7), (.018, Y + .72), (.001, Y + .76)], m, 6, x=q * .205, z=.69) for q in (-1, 1)]
            else: [s.niche(.3, .25, .14, .2, .05, inlay, m, m, y=Y + q * .26, z=.622) for q in (0, 1)]; s.box(.3, .02, .06, m, y=Y + .52, z=.6)
    s.drum(.27, .265, .16, band(inlay, (.82, 1, plain('cfc9bd'))), Y + .52, n=36, top=False); s.lathe([(.27, Y + .68), (.3, Y + .74), (.31, Y + .84), (.29, Y + .96), (.22, Y + 1.08), (.12, Y + 1.17), (.04, Y + 1.24), (.012, Y + 1.27)], seams(m, 16, 8, .1), 40, GLAZE); s.lathe([(.03, Y + 1.25), (.01, Y + 1.29), (.02, Y + 1.32), (.003, Y + 1.42)], GOLD(), 8, METAL)
    def chhatri(x, y, z, r):
        with s.same('ch'): s.drum(r, r, .02, m, y, x=x, z=z, n=12); [s.lathe([(.009, y + .02), (.009, y + .11)], m, 5, x=x + math.sin(k * .785) * r * .8, z=z + math.cos(k * .785) * r * .8) for k in range(8)]; s.lathe([(r * 1.15, y + .11), (r * 1.1, y + .125), (r * .95, y + .15), (r * .8, y + .2), (r * .3, y + .25), (.001, y + .29)], m, 14, GLAZE, x=x, z=z); s.disc(r * 1.1, dk, y + .108, 12, x=x, z=z)
    for a in (-1, 1):
        for b in (-1, 1):
            chhatri(a * .37, Y + .52, b * .37, .09)
            with s.same('mn'): s.lathe([(.05, Y), (.046, Y + .3), (.062, Y + .31), (.062, Y + .33), (.043, Y + .335), (.04, Y + .62), (.056, Y + .63), (.056, Y + .65), (.037, Y + .655), (.034, Y + .9), (.055, Y + .915), (.055, Y + .935), (.001, Y + .935)], seams(m, 1, 24, .15), 14, x=a * .73, z=b * .73)
            with s.same('mt'): [s.lathe([(.006, Y + .935), (.006, Y + 1.)], m, 4, x=a * .73 + math.sin(k * 1.05) * .035, z=b * .73 + math.cos(k * 1.05) * .035) for k in range(6)]; s.lathe([(.05, Y + 1.), (.043, Y + 1.03), (.02, Y + 1.07), (.001, Y + 1.1)], m, 12, GLAZE, x=a * .73, z=b * .73)


@place('CN')
def wall(s):
    path = lambda x: .3 * np.sin(x * 2.3 + .4); hill = lambda x: .42 + .22 * np.cos(x * 3.1 - .9) + .1 * np.sin(x * 5.3)
    def f(x, z): e = oval(x, z, 1.4, 1.02); d = np.abs(z - path(x)); return e * (hill(x) * np.exp(-(d * 1.75) ** 1.5) + .05 * ridge(x, z) + .02)
    def ridge(x, z): p = np.stack([x.ravel() * 5, z.ravel() * 5, 0 * x.ravel()], -1); return fbm(p, 1.).reshape(x.shape)
    s.land(f, 2.85, 2.1, cliff('77705c', leaves('6a7548', '34502a', 16), slope=(.4, .7)), 44, 34); br = blocks('a8957a', .055, .026, .1, .4, .1); x = np.linspace(-1.12, 1.12, 34); z = path(x); y = np.array([one(f, a, b) for a, b in zip(x, z)]); t = np.gradient(np.stack([x, z], -1), axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; n = np.stack([-t[:, 1], t[:, 0]], -1); up = .17; w = .075
    P = lambda o, h: np.stack([x + n[:, 0] * o, y + h, z + n[:, 1] * o], -1)
    for q in (1, -1): s.grid([P(q * (w + .015), -.14), P(q * w, up)], br, flip=q < 0); s.grid([P(q * w, up), P(q * (w - .018), up)], br, flip=q < 0); s.grid([P(q * (w - .018), up), P(q * (w - .018), up - .04)], br, flip=q < 0)
    s.grid([P(w - .018, up - .04), P(-w + .018, up - .04)], seams(plain('b8a78c', .1, .1), 40, 1, .3))
    with s.same('mer'):
        for q in (1, -1):
            for a in np.linspace(.4, len(x) - 1.4, 62): i = int(a); k = a - i; c = P(q * (w - .009), up)[i] * (1 - k) + P(q * (w - .009), up)[i + 1] * k; s.box(.022, .03, .018, br, *c, turn=-math.atan2(t[i, 1], t[i, 0]))
    for a in (-1.08, -.2, .72):
        zz = float(path(a)); yy = one(f, a, zz); i = int(np.argmin(np.abs(x - a)))
        with s.at(a, yy - .1, zz, -math.atan2(t[i, 1], t[i, 0])):
            s.box(.27, .45, .27, br, taper=.93); s.box(.27, .03, .27, br, y=.45)
            with s.same('win'):
                for k in range(4):
                    with s.at(turn=k * math.pi / 2): [s.box(.032, .06, .01, plain('2b241b'), u, .3, .131) for u in (-.07, 0, .07)]; [s.box(.035, .035, .025, br, -.1 + u * .066, .48, .12) for u in range(4)]
            s.box(.15, .08, .13, plain('8b4a35', .1), y=.48); s.gable(.19, .06, .17, rows('55585a', .02, .015), y=.56, eave=.01)


@place('US')
def liberty(s):
    st = blocks('c9b896', .07, .035); cu = lambda c: mix(mix(rgb('6fb3a0')[None], rgb('3f7d70')[None], step(.5, .8, fbm(c.p * V(1, .25, 1), 12))), rgb('a7d6c4')[None], step(.4, 1, c.n[:, 1]) * .5) * (1 + (noise(c.p, 50) - .5) * .15)[:, None]; a = np.arange(22) / 22 * 2 * math.pi; r = np.where(np.arange(22) % 2, .56, .8); s.drum(.98, .98, .02, SEA, n=36, gloss=GLAZE); s.drum(.9, .88, .035, GRASS, .01, n=30); p = np.c_[np.sin(a) * r, np.cos(a) * r][::-1]
    with s.at(0, .16, 0, tip=-math.pi / 2): s.slab(p, .12, PAVE('b9ad97'), blocks('a99a80', .08, .04), z=-.12)
    s.box(.5, .1, .5, st, y=.16, taper=.92); s.box(.38, .4, .38, st, y=.26, taper=.86); s.box(.38, .035, .38, st, y=.66); s.box(.3, .06, .3, st, y=.695); Y = .755
    def robe(w, t): return 1 + (.075 * np.sin(w * 9 + t * 3) + .05 * np.sin(w * 17 - t * 5)) * (1 - t * .6) + .1 * np.cos(w * 2) * (.4 + t)
    with s.at(0, Y): 
        s.lathe([(.155, 0), (.145, .12), (.128, .3), (.115, .46), (.118, .56), (.112, .63), (.07, .69), (.04, .715)], cu, 54, mod=robe); s.tube([(-.13, .52, .02), (-.05, .4, .11), (.09, .16, .125)], [.05, .06, .03], cu, 8, fine=3); s.lathe([(.034, .7), (.032, .745)], cu, 10); s.ball(.056, cu, 0, .785, .005, 16, 10, 1.18); s.ball(.06, cu, 0, .79, -.02, 14, 8, 1.05); s.box(.012, .02, .02, cu, 0, .775, .055)
        w = np.linspace(-1.5, 1.5, 13); s.tube(np.c_[np.sin(w) * .062, .83, np.cos(w) * .062 - .01], .009, cu, 5)
        with s.same('ray'):
            for i in range(7): b = (i - 3) * .42; s.beam((math.sin(b) * .06, .835, math.cos(b) * .045), (math.sin(b) * .165, .88 + .06 * math.cos(b), math.cos(b) * .1), .009, cu)
        s.tube([(.1, .64, 0), (.165, .74, .0), (.175, .88, .015), (.17, .97, .02)], [.045, .042, .032, .022], cu, 9, fine=2); s.lathe([(.014, .95), (.018, 1.03), (.035, 1.05), (.035, 1.065), (.012, 1.065)], cu, 12, x=.17, z=.02); s.lathe([(.016, 1.065), (.03, 1.095), (.02, 1.135), (.001, 1.17)], GOLD(), 10, METAL, x=.17, z=.02, mod=lambda w, t: 1 + .15 * np.sin(w * 4 + t * 6))
        s.tube([(-.105, .63, 0), (-.165, .5, .03), (-.13, .42, .11)], [.045, .038, .024], cu, 8, fine=2)
        with s.at(-.15, .4, .115, -.35, lean=.18): s.box(.09, .15, .022, cu)


@place('JP')
def fuji(s):
    def f(x, z): r = np.hypot(x + .02, z + .22); g = 1 + .05 * np.sin(np.arctan2(z + .22, x) * 11) * step(.1, .5, r); return np.maximum(0, (1.02 * np.exp(-r * 2.35 * g) - .06) * oval(x, z, 1.4, 1.08) - .1 * np.exp(-(r * 11) ** 2)) + .02
    s.land(f, 2.8, 2.15, lambda c: cliff(plain('5b5a68', .25, .2, 0, 6), leaves('5c7a40', '33502b', 14), 'fbfdff', .56 , (.75, .93), (-.2, .1))(c), 60, 46); red = plain('d2402a', .08, .06, .15); k = plain('24211f')
    s.land(lambda x, z: 0 * x + .028, 1.5, .62, SEA, 8, 6, gloss=GLAZE, z=.66)
    with s.at(-.42, .02, .68, .12):
        for q in (-1, 1): s.lathe([(.032, 0), (.03, .07)], k, 12, x=q * .21); s.lathe([(.028, .07), (.024, .5)], red, 12, x=q * .21)
        s.box(.52, .035, .045, red, y=.37); s.box(.05, .08, .03, k, y=.405); u = np.linspace(-1, 1, 9); lift = .035 * np.abs(u) ** 2.5; s.grid([np.stack([u * .33, .485 + lift, 0 * u + .035], -1), np.stack([u * .345, .53 + lift, 0 * u + .04], -1)], red); s.grid([np.stack([u * .33, .485 + lift, 0 * u - .035], -1), np.stack([u * .345, .53 + lift, 0 * u - .04], -1)], red, flip=True); s.grid([np.stack([u * .36, .53 + lift, 0 * u + .05], -1), np.stack([u * .36, .56 + lift, 0 * u], -1), np.stack([u * .36, .53 + lift, 0 * u - .05], -1)], k)
    wd, rf = panes(plain('b5402c', .08), 'efe6d2', 5, 1, (.2, .2)), rows('3f4a4d', .02, .015)
    with s.at(.62, .06, .42, -.25):
        s.box(.36, .03, .36, blocks('a49a88'))
        for i in range(5): k_ = 1 - i * .13; y = .03 + i * .125; s.box(.22 * k_, .075, .22 * k_, wd, y=y); s.hip(.22 * k_, .22 * k_, .055, rf, y=y + .07, over=.075, lift=.03, curve=.35, ridge=0.); s.box(.22 * k_ + .06, .01, .22 * k_ + .06, red, y=y + .066)
        s.lathe([(.012, .64), (.012, .66), (.02, .67), (.005, .7), (.004, .84)], GOLD(), 6, METAL)
    rng = np.random.default_rng(3); pink = leaves('f3bccb', 'c77c96', 40)
    for x, z, h in ((-.95, .5, .34), (.2, .4, .26), (.98, .55, .3), (-.72, .32, .26), (.3, .92, .22)): s.tree(x, z, h, pink, y=one(f, x, z) - .02, seed=int(h * 50))


@place('AU')
def sydney(s):
    s.drum(1.2, 1.2, .02, SEA, n=40, gloss=GLAZE); pod = blocks('c39a80', .1, .03, .06, .25); s.box(1.95, .1, .95, pod, y=.01, top=PAVE('cfa78c')); s.box(1.6, .07, .8, pod, y=.11, top=PAVE('d3ad93')); tile = lambda c: rgb('f4f1e8') * (1 - .13 * ((np.abs((c.s[:, 0] * 12) % 1 - .5) > .44) | (np.abs((c.s[:, 1] * 16) % 1 - .5) > .45)) + (noise(c.p, 30) - .5) * .05)[:, None]; gl = lambda c: rgb('39454c') * (1 + .5 * (np.abs((c.q[:, 0] * 26) % 1 - .5) > .4))[:, None]
    def shell(x, z, w, h, d, turn):
        """Two curved halves that meet in a ridge leaning forward."""
        with s.at(x, .18, z, turn):
            u, v = np.linspace(0, 1, 9), np.linspace(0, 1, 9); U, W = np.meshgrid(u, v)
            for q in (1, -1): ang = U * math.pi / 2; X = q * w * np.cos(ang) ** .8 * (1 - W ** 1.7); Yy = h * np.sin(ang) ** .9 * (1 - W ** 2.1) ; Z = d * (.42 * np.sin(ang) ** 1.5 * (1 - W) - W); P = np.stack([X, Yy, Z], -1); s.grid(P, tile, GLAZE, flip=q > 0); s.grid(P * V(.96, .96, 1), plain('b5ada0'), flip=q < 0)
            a = np.linspace(0, math.pi, 17); cx = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** .8 * w * .93; cy = np.sin(a) ** .9 * h * .93; cz = d * .36 * np.sin(a) ** 1.5; n = len(a); s.add(np.r_[[[0, 0, 0]], np.c_[cx, cy, cz - .02]], np.r_[[[0, 0]], np.c_[cx, cy]], [(0, i + 1, i + 2) for i in range(n - 1)], gl, GLAZE)
    e = math.pi / 2
    for x, w, h, d in ((.58, .19, .42, .3), (.26, .27, .72, .42), (-.12, .23, .54, .36)): shell(x, .2, w, h, d, e)
    shell(-.62, .2, .19, .4, .34, -e)
    for x, w, h, d in ((.4, .16, .34, .26), (.12, .22, .56, .36), (-.2, .18, .42, .3)): shell(x, -.24, w, h, d, e)
    shell(-.6, -.24, .15, .31, .28, -e); shell(.74, -.36 + .02, .08, .15, .12, e); shell(.88, .3, .1, .2, .14, e)


@place('BR')
def rio(s):
    def f(x, z): r = np.hypot(x * .95, z * 1.05); return np.maximum(0, .95 * np.exp(-(r * 2.3) ** 1.35) * (1 + .12 * np.sin(np.arctan2(z, x) * 5 + r * 6)) * oval(x, z, 1.3, 1.05)) + .015
    s.land(lambda x, z: np.minimum(f(x, z), .86), 2.6, 2.1, cliff(plain('6f6a5e', .3, .25, 0, 6), leaves('56703c', '20401c', 18), slope=(.3, .55)), 48, 40); m = plain('e3ded2', .08, .08, 0); y = .86; s.drum(.2, .19, .035, blocks('c9c2b2'), y - .015, top=PAVE(), n=24); s.box(.13, .12, .13, blocks('d5cebf', .05, .03), y=y, taper=.88); Y = y + .12
    with s.at(0, Y):
        s.lathe([(.07, 0), (.064, .16), (.062, .34), (.072, .47), (.062, .55), (.028, .585), (.022, .6)], m, 40, mod=lambda w, t: 1 + .07 * np.sin(w * 8 + t * 2) * (1 - t) - .12 * np.abs(np.cos(w)) * (1 - t * .4)); s.ball(.036, m, 0, .635, .006, 14, 10, 1.25); s.ball(.04, m, 0, .632, -.012, 12, 8, 1.1); s.tube([(-.05, .5, -.01), (0, .5, .06), (.05, .44, .055), (.045, .2, .06)], [.02, .028, .022, .012], m, 6, fine=2)
        for q in (-1, 1): s.tube([(q * .04, .53, 0), (q * .2, .525, .004), (q * .34, .52, .006)], [.044, .034, .02], m, 9, fine=2); s.tube([(q * .1, .5, 0), (q * .24, .485, 0)], [.05, .028], m, 7, fine=2); s.blob(.017, m, q * .355, .52, .008, .1, 3, 1, .7, 8, 5)
    rng = np.random.default_rng(6)
    with s.same('t'):
        for i in range(34):
            a, r = rng.uniform(0, 6.28), rng.uniform(.5, 1.1); x, z = math.cos(a) * r * 1.1, math.sin(a) * r * .9; s.blob(rng.uniform(.05, .1), leaves('5e8f3f', '24481f', 34), x, one(f, x, z) + .02, z, .6, 5, i % 5, .8, 9, 6)


@place('RU', size=640)
def basil(s):
    red = brick('a8432f', 'cfa78c', .06, .024, .1); wt = plain('f0ebe0', .05, .04, .05); s.box(2., .03, 1.9, PAVE('a9a39a')); s.drum(.9, .88, .16, band(red, (.78, 1, wt), (.0, .7, panes(red, 'efe8da', 24, 1, (.22, .12), True))), .03, n=8, flat=True, turn=math.pi / 8, top=PAVE('b9aa98')); Y = .19
    def tower(x, z, r, h, paint, R, rib=0, twist=0):
        with s.at(x, Y, z):
            s.lathe([(r * 1.12, 0), (r * 1.12, h * .4), (r * 1.18, h * .42), (r * 1.18, h * .46), (r, h * .5)], band(red, (.0, .55, panes(red, 'f0ebe0', 8, 1, (.24, .14), True)), (.62, .85, wt)), 8, flat=True, one=False)
            with s.same('kok' + str(R)):
                for _ in s.ring(8, r * 1.04): s.ball(r * .42, wt, 0, h * .5, -.01, 10, 5, 1., lo=0)
            s.lathe([(r * .82, h * .5), (r * .8, h * .94), (r * .92, h * .96), (r * .92, h)], band(red, (0, .8, panes(red, 'f0ebe0', 8, 1, (.32, .12), True)), (.86, 1, wt)), 16); t = np.array([0, .1, .25, .42, .58, .72, .86, 1.]); q = np.array([.72, .95, 1.03, .95, .7, .4, .16, .02]); s.lathe(np.c_[q * R, h + t * R * 2.05], paint, 48 if rib else 28, GLAZE, mod=(lambda w, t: 1 - .07 + .14 * np.abs(np.cos((w + t * twist) * rib / 2))) if rib else None); y = h + R * 2.0; s.lathe([(.012, y), (.02, y + .02), (.006, y + .04), (.005, y + .15)], GOLD(), 6, METAL); s.box(.05, .008, .008, GOLD(), y=y + .11, gloss=METAL)
    def scal(a, b, n=14, m=10): A, B = rgb(a), rgb(b); return lambda c: np.where((((np.floor(c.s[:, 0] * n + (np.floor(c.s[:, 1] * m) % 2) * .5) + np.floor(c.s[:, 1] * m)) % 2) > .5)[:, None], A, B) * (1 - .25 * (np.abs((c.s[:, 1] * m) % 1) < .15))[:, None]
    P = [(stripes('2a5fa8', 'eef0ee', 12, 2.), .15, 12, 0), (scal('b32d22', '2e7d4f'), .14, 0, 0), (stripes('d9a12b', '2e7d4f', 12, 3.5), .15, 12, 1.8), (scal('2e7d4f', 'd9b23a', 16, 9), .14, 0, 0), (stripes('b32d22', 'eee6d4', 11, 0), .15, 11, 0), (scal('2a5fa8', 'e9d9a8', 12, 12), .14, 0, 0), (stripes('2e7d4f', 'd9a12b', 12, -3), .15, 12, -1.6), (scal('d06a2a', '2e6f8f'), .14, 0, 0)]
    for i, (p, R, rb, tw) in enumerate(P): a = i / 8 * 2 * math.pi; big = i % 2 == 0; tower(math.sin(a) * .56, math.cos(a) * .56, .16 if big else .12, .66 if big else .46, p, R if big else R * .84, rb, tw)
    s.lathe([(.25, Y), (.25, Y + .55), (.27, Y + .56), (.27, Y + .6)], band(red, (0, .85, panes(red, 'f0ebe0', 8, 2, (.28, .16), True)), (.88, 1, wt)), 8, flat=True, one=False)
    with s.same('k2'):
        for _ in s.ring(8, .22): s.ball(.085, wt, 0, Y + .6, 0, 10, 5, lo=0)
    s.lathe([(.2, Y + .6), (.19, Y + .82), (.22, Y + .84)], band(red, (0, .9, panes(red, 'f0ebe0', 8, 1, (.26, .1), True))), 8, flat=True, one=False); s.lathe([(.225, Y + .84), (.06, Y + 1.42)], lambda c: np.where((np.abs((c.s[:, 1] * 9) % 1 - .5) > .4)[:, None], rgb('e9e0cc'), red(c)), 8, flat=True); s.lathe([(.055, Y + 1.42), (.05, Y + 1.5), (.075, Y + 1.54), (.075, Y + 1.58), (.04, Y + 1.65), (.001, Y + 1.72)], GOLD(), 18, METAL); s.lathe([(.005, Y + 1.7), (.004, Y + 1.86)], GOLD(), 5, METAL); s.box(.07, .009, .009, GOLD(), y=Y + 1.8, gloss=METAL)


def column(s, r, h, paint, y=0., x=0, z=0, n=10): s.lathe([(r * 1.35, y), (r * 1.35, y + r * .5), (r, y + r * .8), (r * .84, y + h - r * 1.6), (r * 1.3, y + h - r * .6), (r * 1.4, y + h)], paint, n, x=x, y=0, z=z)


@place('GR')
def parthenon(s):
    m = streak(plain('e0cda6', .12, .1, .15), .22); drum = seams(m, 7, 8, .28); s.land(lambda x, z: np.minimum(.2, oval(x, z, 1.4, 1.02) * .3) * (.9 + .1 * np.sin(x * 9 + z * 7)), 2.85, 2.15, cliff('a3937a', 'a89a6c', slope=(.7, .95)), 34, 28); Y = .175
    for i in range(3): s.box(1.98 - i * .07, .035, 1.06 - i * .07, blocks('d6c39d', .12, .06), y=Y + i * .035)
    Y += .105; H = .52; n, k = 13, 7; X, Z = np.linspace(-.86, .86, n), np.linspace(-.4, .4, k); spots = [(x, z) for x in X for z in (-.4, .4)] + [(x, z) for x in (-.86, .86) for z in Z[1:-1]]
    with s.same('c'):
        for i, (x, z) in enumerate(spots): column(s, .036, H, drum, Y, x, z, 10)
    with s.same('c2'): [column(s, .03, H, drum, Y, x, z, 8) for x in (-.72, .72) for z in (-.22, -.075, .075, .22)]
    s.box(1.1, H * .8, .46, blocks('d2bd94', .1, .05, .1, .35)); tri = lambda c: np.where((np.abs((c.s[:, 0] * c.w[0] / .072) % 1 - .5) < .22)[:, None], rgb('c0a67a') * (1 - .3 * (np.abs((c.q[:, 0] * 83) % 1 - .5) > .3))[:, None], m(c)); s.box(1.82, .055, .9, m, y=Y + H); s.box(1.82, .065, .9, tri, y=Y + H + .055); s.box(1.9, .025, .97, m, y=Y + H + .12); T = Y + H + .145
    for q in (-1, 1):
        with s.at(q * .94, T, 0, q * math.pi / 2): s.slab([(-.485, 0), (.485, 0), (0, .2)], .03, m, z=-.05, back=True); s.slab([(-.485, 0), (-.45, 0), (0, .182), (.45, 0), (.485, 0), (0, .2)], .03, m, z=-.02); [s.blob(.035, m, u, .035, -.005, .5, 5, int(u * 50), 1. + (.12 - abs(u)) * 5, 8, 6) for u in (-.24, -.15, -.07, .0, .08, .16, .25)]
    s.box(1.8, .006, .86, plain('b8a580', .2, .2), y=T)


@place('TR')
def sophia(s):
    w = streak(plain('cf9a7c', .1, .08, .15), .2); lead = seams(plain('8c9aa3', .08, .05, 0), 20, 5, .22); win = panes(w, '3c3a3a', 7, 2, (.3, .22), True); g = GOLD(); s.box(2.05, .03, 1.9, PAVE('bdb4a3')); s.box(1.3, .42, 1.25, win, y=.03, top=lead); s.box(.95, .28, .78, panes(w, '3c3a3a', 5, 1, (.3, .2), True), y=.45, top=lead); Y = .73; s.box(.74, .14, .74, w, y=Y - .02, top=lead); s.lathe([(.4, Y + .12), (.4, Y + .2), (.41, Y + .21)], panes(w, '3c3a3a', 24, 1, (.28, .12), True), 48)
    with s.same('butt'): [s.box(.028, .1, .05, w, 0, Y + .11, 0, taper=(1, .6)) for _ in s.ring(24, .41)]
    s.lathe([(.41, Y + .21), (.39, Y + .3), (.32, Y + .4), (.19, Y + .47), (.001, Y + .5)], lead, 48, GLAZE, mod=ribs(40, .02)); s.lathe([(.02, Y + .5), (.012, Y + .53), (.02, Y + .555), (.003, Y + .68)], g, 8, METAL)
    for q in (-1, 1): s.lathe([(.37, .5), (.35, .58), (.27, .68), (.14, .75), (.001, .77)], lead, 32, GLAZE, z=0, x=q * .42); s.lathe([(.37, .4), (.37, .5)], panes(w, '3c3a3a', 14, 1, (.3, .15), True), 32, x=q * .42); [s.lathe([(.17, .42), (.16, .5), (.1, .57), (.001, .6)], lead, 20, GLAZE, x=q * .62, z=k * .34) for k in (-1, 1)]; s.box(.13, .5, .3, w, q * .36, .3, .52, taper=(1, .5)); s.box(.13, .5, .3, w, q * .36, .3, -.52, taper=(1, .5))
    s.niche(.5, .46, .26, .36, .06, w, plain('4a3a30'), w, y=.03, z=.7)
    for i, (x, z) in enumerate(((-.86, .76), (.86, .76), (-.86, -.76), (.86, -.76))):
        c = w if i == 1 else plain('d8cbb8', .06, .05)
        with s.same('mn' + str(int(i == 1))): s.box(.16, .3, .16, c, x, .03, z, taper=.85); s.lathe([(.06, .33), (.05, .86), (.078, .89), (.078, .93), (.045, .935), (.043, 1.16), (.066, 1.18), (.066, 1.21), (.038, 1.215), (.036, 1.33), (.046, 1.34), (.003, 1.68)], band(c, (.79, 1, lead)), 14, x=x, z=z)


@place('AE')
def burj(s):
    gl = lambda c: mix(rgb('8fa9b8')[None], rgb('d5e2e8')[None], (np.abs((c.q[:, 0] * 45) % 1 - .5) > .32) * .7) * (1 - .22 * (np.abs((c.q[:, 1] * 42) % 1 - .5) > .4) + (fbm(c.p, 3) - .5) * .25)[:, None]; s.drum(.72, .72, .02, PAVE('d8c9a8'), n=36); s.lathe([(.7, .021), (.5, .022)], SEA, 36, GLAZE, a0=.1, a1=.62); s.disc(.42, GRASS, .023, 30); tip = [1.62, 1.44, 1.52]
    for a in range(3):
        for i in range(9):
            r = .37 - i * .038; h = .28 + i * .15 + a * .05; k = .062 - i * .0025
            if r > .02:
                with s.same(f'w{i}'): s.lathe([(k, .02), (k * .97, h), (k * .8, h + .006), (.001, h + .006)], gl, 12, GLAZE, x=math.sin(a * 2.094) * r, z=math.cos(a * 2.094) * r)
                if i < 8:
                    with s.at(turn=a * 2.094), s.same(f'b{i}'): s.box(k * 1.5, h - .03, .045, gl, 0, .02, r - .02, gloss=GLAZE)
    s.lathe([(.07, .02), (.066, 1.62), (.05, 1.64), (.046, 1.78), (.032, 1.79), (.026, 1.95), (.012, 1.96), (.009, 2.12), (.002, 2.36)], gl, 14, GLAZE)
    with s.same('h'): [s.box(.09, .09 + .05 * (i % 3), .07, panes(plain('d9cdb6'), '4c6470', 4, 5), math.sin(i * .7 + .4) * .58, .02, math.cos(i * .7 + .4) * .58, turn=i * .7) for i in range(4, 9)]
    for i in range(7): palm(s, math.sin(i * .9) * .47, math.cos(i * .9) * .47, .13, .02, i)


@place('UZ', size=640)
def registan(s):
    tan = brick('d2a970', 'b98f58', .075, .03, .09); gir = girih('1c6d96', 'e8e2cc', '1d9aa6', .075); ban = banna('d2a970', '1b7f9c', '1d4f8f', .09); tq = glaze('1b93a3', .2, .022); s.box(2.2, .04, 1.35, blocks('cdb891', .1, .06), top=PAVE('d0bd97')); Y = .04
    with s.at(0, Y, -.1):
        s.box(1.6, .46, .5, ban, top=plain('c19a63', .15, .12))
        for q in (-1, 1): [s.niche(.24, .4, .17, .32, .06, gir, tan, tan, x=q * x, y=.03, z=.312) for x in (.42, .67)]
        s.box(.78, .96, .1, ban, z=.12); s.niche(.78, .96, .5, .76, .16, gir, girih('174f7c', 'e8e2cc', 'd2a13a', .07), gir, z=.335); fr = band(girih('174f7c', 'f0e9d2', '1d9aa6', .05)); s.box(.7, .06, .012, fr, y=.86, z=.335); [s.box(.055, .84, .012, fr, u * .33, .02, .335) for u in (-1, 1)]
        with s.at(0, 0, .175): s.niche(.3, .38, .13, .26, .03, gir, wood('5a3a20', .02), tan, z=.034)
        for q in (-1, 1):
            s.drum(.19, .185, .16, band(ban, (.6, 1, gir)), .46, x=q * .52, n=28, top=False); s.lathe([(.185, .62), (.205, .65), (.21, .73), (.19, .83), (.12, .94), (.04, .99), (.001, 1.01)], tq, 64, GLAZE, x=q * .52, mod=ribs(32, .09)); s.lathe([(.016, 1.0), (.007, 1.04), (.014, 1.07), (.002, 1.13)], GOLD(), 8, METAL, x=q * .52); s.lathe([(.085, 0), (.062, 1.12), (.075, 1.15), (.09, 1.22), (.09, 1.25), (.001, 1.25)], band(ban, (.8, .88, gir), (.4, .45, gir)), 18, x=q * .88, z=.18)


@place('JO')
def petra(s):
    r = strata(['c9795a', 'b8644a', 'd99b78', 'a85a45', 'cf8a68'], 9, .5, .15); smooth = lambda c: mix(r(c), rgb('d08c6b')[None], .65); dk = plain('4a2a20', .2, .2)
    n, m = 34, 26; U, T = np.meshgrid(np.linspace(-1, 1, n + 1), np.linspace(0, 1, m + 1)); W = U * .98; q = fbm(np.stack([W.ravel() * 2.2, T.ravel() * 2.2, 0 * W.ravel()], -1), 1.).reshape(W.shape); hole = (np.abs(W) < .56) & (T * 2.05 < 1.66); Z = np.where(hole, -.13, .02 + .5 * q * step(.5, .8, np.abs(W) + T * .12) + .1 * (q - .5) + step(.8, 1., T) * -.22 + .06); Hh = 2.05 * T * (1 - .13 * np.abs(U) ** 2 * T + .05 * np.sin(W * 7) * T); s.grid(np.stack([W, Hh, Z], -1), r); s.grid(np.stack([W[:, ::-1], Hh, 0 * W - .42 + .1 * q], -1), r); [s.grid(np.stack([np.stack([W[:, i], Hh[:, i], Z[:, i]], -1), np.stack([W[:, i], Hh[:, i], 0 * T[:, 0] - .42 + .1 * q[:, i]], -1)], 1), r, flip=i == 0) for i in (0, -1)]; s.grid(np.stack([np.stack([W[-1], Hh[-1], Z[-1]], -1), np.stack([W[-1], Hh[-1], 0 * W[-1] - .42 + .1 * q[-1]], -1)]), r)
    s.land(lambda x, z: 0 * x + .015, 2.2, 1.7, plain('c79473', .2, .15, 0, 6), 10, 8, z=.22)
    with s.at(0, .01, 0):
        s.box(1.02, .04, .24, smooth, z=.02)
        with s.same('c'): [column(s, .036, .62, smooth, .04, x, .1, 12) for x in (-.44, -.27, -.11, .11, .27, .44)]
        s.box(.13, .36, .012, dk, y=.04, z=-.125); [s.box(.07, .28, .012, dk, q * .36, .04, -.125) for q in (-1, 1)]; s.box(1.02, .07, .24, smooth, y=.66, z=.02); s.box(1.06, .025, .28, smooth, y=.73, z=.02)
        with s.at(0, .755, .02): s.slab([(-.36, 0), (.36, 0), (0, .12)], .26, smooth, z=-.13)
        U2 = .82; s.lathe([(.11, U2), (.11, U2 + .38), (.14, U2 + .39), (.145, U2 + .42), (.1, U2 + .44), (.03, U2 + .58), (.035, U2 + .62), (.055, U2 + .66), (.03, U2 + .72), (.001, U2 + .74)], smooth, 24, z=.03)
        with s.same('c2'): [column(s, .024, .38, smooth, U2, math.sin(a) * .14, .03 + math.cos(a) * .14, 10) for a in (-1.2, -.4, .4, 1.2)]; [column(s, .026, .38, smooth, U2, q * x, .08, 10) for q in (-1, 1) for x in (.29, .44)]
        for q in (-1, 1):
            s.box(.24, .36, .1, smooth, q * .37, U2, -.02); s.box(.25, .05, .2, smooth, q * .37, U2 + .38, .02)
            with s.at(q * .37, U2 + .43, .02): s.slab([(-q * .125, 0), (q * .125, 0), (q * .125, .13)][::q], .2, smooth, z=-.1)


@place('NL')
def mill(s):
    s.land(lambda x, z: .03 + 0 * x - .03 * (np.hypot(x / 1.3, z / 1.) > .97), 2.7, 2.1, GRASS, 26, 20); th = lambda c: rgb('7a6348') * (1 + (noise(c.p * V(8, 1.2, 8), 9) - .5) * .7 + (noise(c.p, 60) - .5) * .4)[:, None]; br = brick('9c5540', 'c9b59c', .06, .025, .1); wt = plain('ece6d6', .06); grn = plain('35604a', .1)
    with s.at(-.18, .02, -.12):
        s.lathe([(.36, 0), (.33, .36), (.345, .37)], band(br, (.2, .8, panes(br, 'efe8d6', 8, 1, (.34, .28)))), 8, flat=True, turn=.393); s.lathe([(.46, .36), (.46, .385)], wood('6a4c30', .03), 24); s.disc(.46, wood('8a6a48', .04), .386, 24)
        with s.same('r'): [s.box(.012, .075, .012, wt, 0, .386, .45) for _ in s.ring(16, 0)]
        w = np.linspace(0, 2 * math.pi, 25); s.tube(np.c_[np.sin(w) * .455, 0 * w + .465, np.cos(w) * .455], .008, wt, 4); s.lathe([(.31, .38), (.24, .72), (.195, 1.08)], th, 8, flat=True, turn=.393, one=False); s.lathe([(.215, 1.08), (.215, 1.11)], wt, 16); s.lathe([(.21, 1.11), (.2, 1.2), (.14, 1.31), (.001, 1.36)], th, 16, mod=lambda w, t: 1 + .14 * np.cos(w) ** 2); s.box(.08, .09, .02, grn, 0, 1.14, .23); s.beam((0, 1.2, .1), (0, 1.2, .33), .05, wood('6a4c30')); s.box(.1, .22, .02, grn, 0, 0.02, .335)
        sail = lambda c: np.where(((np.abs((c.s[:, 0] * 4) % 1 - .5) > .41) | (np.abs((c.s[:, 1] * 15) % 1 - .5) > .41))[:, None], rgb('6d4a2e'), rgb('ece2c8') * (1 + (noise(c.p, 20) - .5) * .15)[:, None])
        with s.at(0, 1.2, .335):
            for i in range(4):
                with s.at(lean=i * math.pi / 2 + .42), s.same('sail'): s.beam((0, 0, 0), (0, .74, 0), .026, wood('5a3b22')); s.quad((.01, .13, .004), (.165, .13, .03), (.165, .73, .03), (.01, .73, .004), sail); s.quad((.165, .13, .028), (.01, .13, .002), (.01, .73, .002), (.165, .73, .028), sail)
    s.box(.4, .2, .3, panes(br, 'efe8d6', 3, 1, (.32, .24)), .72, .02, -.3); s.gable(.4, .2, .3, rows('b0522f', .03, .025), br, .72, .22, -.3, .03); s.box(.05, .16, .05, br, .84, .32, -.3)
    cols = ['d8322c', 'f2c230', 'e27aa6', 'f4f1ea', '7c3f94', 'ee7d2a']
    for i in range(6):
        z = .36 + i * .095; L = .95 * math.sqrt(max(.1, 1 - (z / 1.02) ** 2)); fl = lambda c, k=rgb(cols[i]): mix(rgb('4d7a38')[None], k[None], step(.35, .55, noise(c.p, 60) + .25 * c.n[:, 1])) * (.75 + .5 * noise(c.p, 45))[:, None]; u = np.linspace(-L, L, 26); y = .085 + .018 * np.sin(u * 60 + i); s.grid([np.stack([u, 0 * u + .02, 0 * u + z + .03], -1), np.stack([u, y, 0 * u + z + .018], -1), np.stack([u, y + .008, 0 * u + z], -1), np.stack([u, y, 0 * u + z - .018], -1), np.stack([u, 0 * u + .02, 0 * u + z - .03], -1)], fl)
    s.quad((-1.25, .034, .3), (1.25, .034, .3), (1.25, .034, .2), (-1.25, .034, .2), SEA, GLAZE)


@place('MG')
def baobab(s):
    s.land(lambda x, z: .03 + .015 * np.sin(x * 5) - .03 * (np.hypot(x / 1.3, z / 1.) > .97), 2.7, 2.1, cliff('b5764a', 'b98355', slope=(0, .1)), 26, 20); bark = lambda c: rgb('a48a78') * (1 + (fbm(c.p * V(1, .3, 1), 10) - .5) * .7 - .15 * step(.3, 0, c.p[:, 1]))[:, None]; rng = np.random.default_rng(5)
    for i, (x, z, h) in enumerate(((-.05, -.25, 1.75), (-.72, .05, 1.4), (.68, .02, 1.5), (.3, .55, 1.05), (-.95, -.55, 1.15), (1., -.55, 1.2))):
        r = .15 * h ** .7; s.lathe([(r * 1.25, 0), (r * 1.02, h * .08), (r, h * .35), (r * .95, h * .62), (r * .62, h * .76), (r * .3, h * .8), (.001, h * .8)], bark, 20, x=x, z=z, y=.01, mod=lambda w, t: 1 + .04 * np.sin(w * 5 + t * 2 + i))
        with s.same('br'):
            for k in range(8):
                a = k * .785 + i; L = h * rng.uniform(.18, .27); s.tube([(x + math.cos(a) * r * .3, h * .75, z + math.sin(a) * r * .3), (x + math.cos(a) * L * .6, h * .86, z + math.sin(a) * L * .6), (x + math.cos(a) * L, h * .93, z + math.sin(a) * L)], [.03 * h, .017 * h, .007 * h], bark, 6, fine=2)
        with s.same('lf'):
            for k in range(13): a = k * 2.4; q = h * .27 * math.sqrt(k / 13); s.blob(h * .085, leaves('6f9a45', '37562a', 40), x + math.cos(a) * q, h * (.99 - .1 * (k / 13) ** 2), z + math.sin(a) * q, .7, 6, k % 4, .6, 9, 5)
    with s.same('sh'): [s.blob(.05, leaves('8f9a4c', '55602c', 50), math.cos(a) * 1.05, .04, math.sin(a) * .8, .6, 6, i, .8, 8, 5) for i, a in enumerate(np.linspace(0, 6, 9))]


@place('PE')
def machu(s):
    def rg(x, z, k): return fbm(np.stack([x.ravel() * k, z.ravel() * k, 0 * x.ravel()], -1), 1.).reshape(x.shape)
    def f(x, z): pk = 1.55 * np.exp(-((np.abs(x + .1) * 2.7) ** 1.5 + (np.abs(z + .6) * 2.6) ** 1.5)); p2 = .75 * np.exp(-((np.abs(x - .55) * 3.2) ** 1.5 + (np.abs(z + .5) * 3) ** 1.5)); saddle = .42 * np.exp(-((np.abs(x) / .95) ** 3.2 + (np.abs(z - .2) / .42) ** 3.2)); return (np.maximum(np.maximum(pk, p2) * (.6 + .75 * rg(x, z, 3.2)), saddle) + .03 * rg(x, z, 7)) * oval(x, z, 1.36, 1.1)
    def terr(x, z):
        y = f(x, z); on = (z > .02) & (np.hypot(x / 1.1, (z - .32) / .66) < 1); k = np.floor(y / .052) + step(.72, 1, (y / .052) % 1); return np.where(on, k * .052, y)
    st = blocks('b3aa96', .05, .022, .15, .5, 0); s.land(terr, 2.8, 2.25, cliff(lambda c: np.where((c.p[:, 2] > 0)[:, None], st(c), plain('6d6a5c', .3, .25, 0, 6)(c)), leaves('7a8c4e', '3b5f2b', 20), slope=(.45, .75)), 56, 46); hut = blocks('b8ae99', .045, .02, .16, .5, .0); that = lambda c: rgb('a88d55') * (1 + (noise(c.p * V(6, 1, 1), 22) - .5) * .7)[:, None]; rng = np.random.default_rng(2)
    for i in range(24):
        x, z = -.62 + (i % 8) * .175 + rng.uniform(-.02, .02), .06 + (i // 8) * .17 + rng.uniform(-.02, .02); y = float(terr(np.array([[x]]), np.array([[z]]))[0, 0]) - .015; w, d, h = rng.uniform(.09, .14), .075, rng.uniform(.055, .08)
        if i in (3, 11): continue
        with s.at(x, y, z, rng.uniform(-.12, .12)), s.same(f'h{i % 3}'):
            s.box(w, h, d, panes(hut, '2c261d', 2, 1, (.36, .3)), top=plain('57503f')); 
            if i % 3: s.gable(w, .06, d, that if i % 2 else hut, hut, y=h, eave=.012 if i % 2 else 0)
    n = 8; prof = []
    for i in range(n): prof += [(1.12 - i * .075, .01 + i * .05), (1.12 - i * .075, .06 + i * .05)]
    s.lathe(prof + [(.52, .41)], lambda c: np.where((np.abs(c.n[:, 1]) < .5)[:, None], st(c), leaves('86a052', '56733a', 30)(c)), 40, x=.02, z=.1, a0=.3, a1=.7, mod=lambda w, t: .84 + .04 * np.sin(w * 7))
    s.quad((-.2, .445, .33), (.05, .445, .33), (.05, .445, .2), (-.2, .445, .2), GRASS)


@place('MX')
def chichen(s):
    st = streak(blocks('cfc4a6', .06, .03, .14, .4), .22); s.land(lambda x, z: 0 * x + .012, 2.6, 2.3, GRASS, 14, 12); n = 9; Y = .012
    for i in range(n): w = 1.62 - i * .135; s.box(w, .105, w, lambda c: np.where(((c.s[:, 1] > .3) & (c.s[:, 1] < .72) & (np.abs((c.q[:, 0] * 8) % 1 - .5) < .36))[:, None], st(c) * .82, st(c)), y=Y + i * .105, taper=1 - .055 / w)
    H = Y + n * .105
    for k in range(4):
        with s.at(turn=k * math.pi / 2), s.same('st'):
            m = 27; z0, z1 = 1.06, .25; p = []
            for i in range(m): a = z0 + (z1 - z0) * i / m; b = z0 + (z1 - z0) * (i + 1) / m; p += [(H * i / m, a), (H * (i + 1) / m, a)]
            s.grid([[(-.12, y, z), (.12, y, z)] for y, z in p], st, 0, True)
            for q in (-1, 1): a, b = (q * .165, q * .12) if q < 0 else (q * .12, q * .165); s.grid([[(a, .06, z0 + .02), (b, .06, z0 + .02)], [(a, H + .05, z1 - .0), (b, H + .05, z1 - .0)]], st, 0, True); s.add([(a if q < 0 else b, 0, z0 + .02), (a if q < 0 else b, .06, z0 + .02), (a if q < 0 else b, H + .05, z1), (a if q < 0 else b, 0, z1)], [(0, 0), (0, .06), (.8, H), (.8, 0)], [(0, 1, 2), (0, 2, 3)] if q < 0 else [(0, 2, 1), (0, 3, 2)], st); s.blob(.05, st, q * .142, .05, z0 + .05, .35, 5, 2, .9, 10, 7)
    s.box(.36, .2, .32, st, y=H); s.box(.4, .035, .36, st, y=H + .2); s.box(.36, .05, .32, st, y=H + .235)
    for k in range(4):
        with s.at(0, H, 0, k * math.pi / 2), s.same('dr'): s.box(.1 if k % 2 == 0 else .07, .15, .01, plain('2f281e'), z=.162 if k % 2 == 0 else .182)
    [s.tree(x, z, h, leaves('5f8c3e', '29481f'), seed=i) for i, (x, z, h) in enumerate(((1.05, .8, .32), (-1.08, .7, .28), (-1.05, -.85, .36), (1.1, -.7, .3)))]


@place('KH')
def angkor(s):
    st = streak(blocks('a89a82', .06, .03, .12, .35), .35, '2e2c24'); win = panes(st, '3a342a', 16, 1, (.26, .24)); rf = rows('8f8571', .02, .02, .5); s.box(2.3, .015, 1.75, GRASS); s.box(2.12, .012, 1.55, SEA, y=.012, gloss=GLAZE); s.box(1.85, .05, 1.3, st, y=.01, top=PAVE('a39a84')); Y = .06
    def gal(w, d, h, y):
        t = .085
        for z in (-1, 1): s.box(w, h, t, win, 0, y, z * (d / 2 - t / 2)); s.gable(w, .055, t, rf, st, 0, y + h, z * (d / 2 - t / 2), .012)
        for x in (-1, 1): s.box(d, h, t, win, x * (w / 2 - t / 2), y, 0, turn=math.pi / 2); s.gable(d, .055, t, rf, st, x * (w / 2 - t / 2), y + h, 0, .012, math.pi / 2)
    def tower(x, y, z, r, h):
        t = np.linspace(0, 1, 10); prof = []
        for i in range(9): q = r * (1 - t[i] ** 2.1) ** .75; prof += [(q, y + h * t[i]), (q * .93, y + h * (t[i] + .075)), (q * 1.0, y + h * (t[i] + .08))]
        s.lathe(prof + [(.001, y + h * 1.02)], st, 16, x=x, z=z, mod=lambda w, t: 1 + .09 * np.cos(w * 4) + .05 * np.cos(w * 8)); s.lathe([(.012, y + h), (.002, y + h * 1.12)], st, 6, x=x, z=z)
    gal(1.7, 1.15, .11, Y); s.box(1.2, .14, .82, st, y=Y, top=PAVE('a39a84')); gal(1.1, .74, .1, Y + .14); s.box(.76, .32, .56, st, y=Y, taper=.92, top=PAVE('a39a84')); T = Y + .32; gal(.68, .5, .08, T)
    for a in (-1, 1):
        for b in (-1, 1):
            with s.same('tw'): s.box(.15, .15, .15, st, a * .29, T, b * .2); tower(a * .29, T + .15, b * .2, .088, .38)
            with s.same('tl'): tower(a * .8, Y + .11, b * .53, .06, .16)
    s.box(.2, .26, .2, win, y=T); s.box(.42, .16, .09, win, y=T); s.box(.09, .16, .42, win, y=T); tower(0, T + .26, 0, .125, .62); s.box(.14, .06, .4, st, 0, Y, .77 - .0, top=PAVE()); s.box(.24, .16, .14, win, 0, Y, .6); s.gable(.24, .07, .14, rf, st, 0, Y + .16, .6)
    for i, (x, z) in enumerate(((-1.03, .74), (1.03, .74), (-1.03, -.74), (1.03, -.74), (-.6, .78), (.6, .78))): palm(s, x, z, .32, .01, i)


def eastern(s, levels, wall, roof, trim, w=.62, h=.27, lift=.09, over=.17, shrink=.17, ends='d8b04a', bracket='3f7f6a'):
    y = .16; s.box(1.7, .05, 1.5, blocks('b9b1a0', .1, .05), top=PAVE()); s.box(w + .42, .11, w + .42, blocks('c9c1ae', .08, .04), y=.05, top=PAVE('d0c9ba')); [s.box(.26, .11 - i * .037, .04, blocks('c9c1ae'), 0, .05, w / 2 + .3 - i * .0 + (2 - i) * -.04 + .06) for i in range(3)]
    for i in range(levels):
        k = 1 - i * shrink; W = w * k; s.box(W, h * .62, W, panes(wall, 'efe3c4', 5, 1, (.18, .16), frame='4a2c1c'), y=y)
        with s.same(f'p{i}'): [s.lathe([(.017, 0), (.017, h * .62)], trim, 7, x=a * W * .52, y=y, z=b * W * .52) for a in (-1, -.34, .34, 1) for b in (-1, 1)]
        s.box(W + .05, h * .1, W + .05, stripes(bracket, 'c9402c', 16), y=y + h * .6); s.box(W + over * 1.3, .012, W + over * 1.3, plain('7a3a28'), y=y + h * .69); last = i == levels - 1; H = .13 * k + (.13 if last else 0); s.hip(W, W, H, roof, y=y + h * .7, over=over * k ** .5, lift=lift * k, curve=.55, ridge=W * (.5 if last else 0) if last else W * .55, n=10)
        for q in range(4):
            with s.at(turn=q * math.pi / 2 + math.pi / 4), s.same(f'e{i}'): R = (W / 2 + over * k ** .5) * 1.414; s.tube([(0, y + h * .7 + lift * k + .008, R), (0, y + h * .7 + .02, R * .72), (0, y + h * .7 + H * .5, R * .5)], .011, plain(ends), 5, fine=2)
        y += h * .7 + H * (.62 if not last else 1)
    return y


@place('KR')
def korea(s): y = eastern(s, 2, plain('a8392b', .1, .06), rows('4c555a', .026, .018, .6), plain('b5402f', .08), .78, .4, .08, .2, .16, '8c9498'); s.box(.42, .03, .03, plain('8c9498'), y=y - .01); [s.pine(x, z, h) for x, z, h in ((-.98, .3, .5), (.98, -.3, .55), (-.95, -.5, .42), (1., .45, .36))]


@place('VN')
def vietnam(s):
    y = eastern(s, 4, plain('d0a03c', .1, .06), rows('a8472e', .026, .018, .5), plain('8f2f22', .08), .56, .3, .07, .13, .16); s.lathe([(.03, y - .02), (.05, y + .02), (.015, y + .05), (.03, y + .08), (.004, y + .2)], GOLD(), 10, METAL)
    for i, (x, z) in enumerate(((-.78, .55), (.78, .5), (.76, -.55))): palm(s, x, z, .55, .04, i)


@place('TH')
def thailand(s):
    w = plain('f1ece0', .05, .04, .08); g = GOLD(); rf = lambda c: np.where((np.minimum(np.minimum(c.s[:, 0], 1 - c.s[:, 0]) * c.w[0], np.minimum(c.s[:, 1], 1 - c.s[:, 1]) * c.w[1]) < .035)[:, None], rgb('2f7a4c') * (1 + (noise(c.p, 40) - .5) * .3)[:, None], rows('cf5a2c', .02, .015, .45)(c)); s.box(2., .04, 1.5, PAVE('cfc8ba')); s.box(1.2, .09, .8, w, y=.04, z=.16, top=PAVE('d8d2c4')); Y = .13; s.box(.8, .32, .42, panes(w, '6d2a1e', 5, 1, (.33, .14), False, 'e0ae3c'), y=Y, z=.16)
    with s.same('c'): [s.lathe([(.024, 0), (.022, .32), (.032, .34)], band(w, (.8, 1, g)), 8, x=x, y=Y, z=.16 + z) for x in (-.52, -.31, -.1, .1, .31, .52) for z in (-.31, .31)]
    for i, (L, d, y, h) in enumerate(((1.2, .82, Y + .34, .16), (.98, .58, Y + .43, .24), (.74, .42, Y + .54, .3))):
        a = d / 2
        for q in (-1, 1): u = np.linspace(0, 1, 6); zz, yy = a * (1 - u), h * (u ** 1.35); s.grid([[(-q * L / 2, t, .16 + q * z), (q * L / 2, t, .16 + q * z)] for z, t in zip(zz, yy + y)], rf, GLAZE)
        for q in (-1, 1):
            with s.at(q * L / 2, y, .16, q * math.pi / 2): u = np.linspace(-1, 1, 11); s.flat([(b * a, h * (1 - abs(b)) ** 1.35) for b in u[::-1]], girih('8c2a20', 'e6b843', 'e6b843', .06), z=-.004); s.tube([(b * a, h * (1 - abs(b)) ** 1.35 + .01, .01) for b in u], .014, g, 5, METAL); s.tube([(0, h, .01), (0, h + .07, .03), (0, h + .12, .0)], [.013, .008, .002], g, 5, METAL)
    for x, z, k in ((-.72, -.42, 1.), (.72, -.42, .85), (.05, -.48, .7)):
        with s.at(x, .04, z, k=k): s.lathe([(.27, 0), (.27, .05), (.23, .06), (.23, .11), (.2, .12), (.2, .17)], g, 4, METAL, flat=True, turn=math.pi / 4, one=False); s.lathe([(.15, .17), (.16, .22), (.145, .24), (.15, .32), (.12, .46), (.07, .52), (.06, .56), *[(.055 * (1 - i / 9) + (.006 if i % 2 else 0), .56 + i * .055) for i in range(9)], (.004, 1.15), (.001, 1.3)], g, 24, METAL)


@place('MM')
def myanmar(s):
    g = seams(GOLD(.14), 26, 14, .3); s.box(2.05, .05, 2.05, PAVE('d7cdb8')); s.lathe([(1.06, .05), (1.06, .13), (.98, .14)], plain('ece4d2', .06), 8, flat=True, turn=.393); s.disc(.98, PAVE('d9cdb4'), .14, 8, turn=.393); s.lathe([(.74, .14), (.74, .22), (.68, .23), (.68, .32), (.61, .33), (.61, .42)], g, 24, METAL, flat=True, one=False, mod=lambda w, t: 1 + .035 * np.cos(w * 4)); s.lathe([(.56, .42), (.56, .47), (.5, .49), (.5, .54), (.44, .56), (.43, .62), (.4, .66), (.37, .8), (.31, .93), (.21, 1.05), (.17, 1.09), *[(.165 - i * .014 + (.01 if i % 2 else 0), 1.1 + i * .035) for i in range(8)], (.075, 1.4), (.085, 1.45), (.05, 1.55), (.055, 1.63), (.03, 1.76), (.045, 1.79), (.012, 1.86), (.001, 2.05)], g, 36, METAL)
    with s.same('st'):
        for i in s.ring(24, .85, .13): k = 1.25 if i % 6 == 0 else 1.; s.lathe([(.075 * k, .14), (.075 * k, .19), (.06 * k, .2), (.058 * k, .27), (.03 * k, .33), (.02 * k, .38), (.001, .5 * k)], GOLD(), 10, METAL)
    for i in range(4):
        with s.at(turn=i * math.pi / 2), s.same('hall'): s.box(.26, .16, .16, plain('b5402f', .08), y=.14, z=.98); s.hip(.26, .16, .08, rows('3f7a4c', .02, .015), y=.3, z=.98, over=.03, lift=.02, curve=.4, ridge=.14); s.hip(.16, .1, .1, GOLD(), y=.36, z=.98, over=.02, lift=.02, curve=.5, ridge=0, gloss=METAL)


@place('DE', size=640)
def castle(s):
    f = lambda x, z: np.maximum(0, .42 * oval(x, z, 1.25, .95) ** .7 * (.75 + .35 * fbm(np.stack([x.ravel() * 3, z.ravel() * 3, 0 * x.ravel()], -1), 1.).reshape(x.shape))); s.land(f, 2.55, 1.95, cliff('8d8a80', leaves('5c7042', '24451f', 18), slope=(.45, .7)), 40, 32); w = streak(blocks('ece6d8', .07, .035, .04, .1, 0), .12); rf = rows('46586a', .024, .018, .4); Y = .36
    s.box(1., .52, .32, panes(w, '3d4650', 9, 4, (.33, .24), True), .02, Y, -.08); s.gable(1., .26, .32, rf, w, .02, Y + .52, -.08); s.box(.42, .3, .3, panes(brick('b0563c', 'cdb29c', .05, .02), '3d4650', 4, 2, (.33, .24), True), .76, Y - .04, .05, top=rf); s.gable(.42, .14, .3, rf, w, .76, Y + .26, .05); s.box(.5, .3, .22, panes(w, '3d4650', 5, 2, (.33, .24), True), -.2, Y - .06, .26); s.gable(.5, .15, .22, rf, w, -.2, Y + .24, .26)
    def t(x, z, r, h, c=.32, n=16, bal=True):
        s.lathe([(r, Y - .14), (r, Y + h), (r * 1.28, Y + h + .05), (r * 1.28, Y + h + .12), (r * 1.12, Y + h + .12)] if bal else [(r, Y - .14), (r, Y + h)], panes(w, '3d4650', 5, 9, (.4, .36)), n, x=x, z=z); q = r * 1.12 if bal else r * 1.18; y = Y + h + (.12 if bal else 0)
        if bal: s.lathe([(r * .95, y - .02), (r * .95, y + .1)], panes(w, '3d4650', 5, 1, (.33, .2)), n, x=x, z=z); y += .1
        s.lathe([(q, y), (q * .5, y + c * .5), (.001, y + c)], rf, n, x=x, z=z); s.lathe([(.006, y + c * .96), (.001, y + c + .07)], GOLD(), 5, METAL, x=x, z=z)
    t(-.18, -.3, .105, 1.02, .34); t(.5, -.27, .08, .66, .3); t(-.52, .06, .075, .52, .3, bal=False); t(-.52, -.24, .06, .6, .28, bal=False); t(.54, .1, .055, .5, .25, bal=False); t(.98, .2, .07, .22, .2); t(.98, -.1, .07, .22, .2); t(.06, .4, .05, .3, .22, bal=False)
    with s.same('dm'): [(s.box(.05, .06, .06, w, x, Y + .56, .05), s.gable(.06, .05, .06, rf, w, x, Y + .62, .05, 0, math.pi / 2)) for x in (-.3, -.1, .1, .3)]
    rng = np.random.default_rng(4)
    with s.same('pn'):
        for i in range(44):
            a = rng.uniform(0, 6.28); r = rng.uniform(.74, .97); x, z = math.cos(a) * 1.2 * r, math.sin(a) * .9 * r; s.pine(x, z, rng.uniform(.16, .27), one(f, x, z) - .01)


@place('ES', size=640)
def sagrada(s):
    st = streak(plain('c9ab80', .14, .12, .2), .3); holes = lambda c: np.where(((np.abs((c.s[:, 0] * 10) % 1 - .5) < .2) & (np.abs((c.s[:, 1] * 17) % 1 - .5) < .3) & (c.s[:, 1] < .86))[:, None], rgb('4a3a28'), st(c)); s.box(1.7, .03, 1.5, PAVE('b9b1a3')); s.box(.62, .52, 1.1, panes(st, '3f4a55', 7, 2, (.3, .16), True), y=.03, z=-.08); s.gable(1.1, .16, .62, rows('8f8472', .03, .02), st, 0, .55, -.08, 0, math.pi / 2); s.box(1.05, .5, .34, panes(st, '3f4a55', 7, 2, (.3, .16), True), y=.03, z=-.15); s.gable(1.05, .14, .34, rows('8f8472', .03, .02), st, 0, .53, -.15)
    def spire(x, z, r, h, top, cross=False):
        t = np.linspace(0, 1, 9); s.lathe(np.c_[r * (1 - t ** 2.4 * .8), .03 + h * t], holes, 18, x=x, z=z); y = .03 + h; c = plain(top, .1, .06, 0); s.lathe([(r * .2, y), (r * .16, y + .06), (r * .42, y + .085), (r * .42, y + .1), (.004, y + .16)], c, 8, x=x, z=z)
        if cross: s.box(.018, .1, .018, GOLD(), x, y + .13, z, gloss=METAL); s.box(.07, .018, .018, GOLD(), x, y + .175, z, gloss=METAL)
    for x, h in ((-.33, 1.12), (-.12, 1.34), (.12, 1.34), (.33, 1.12)): spire(x, .5, .095, h, 'd9a53a')
    for x, h in ((-.33, 1.05), (-.12, 1.22), (.12, 1.22), (.33, 1.05)): spire(x, -.72, .085, h, 'c9432f')
    for x, z in ((-.2, -.02), (.2, -.02), (-.2, -.32), (.2, -.32)): spire(x, z, .1, 1.5, 'e9e2cf')
    spire(0, -.17, .15, 1.92, 'f3f0e4', True)
    for i, (x, w, h) in enumerate(((0, .26, .62), (-.27, .2, .46), (.27, .2, .46))):
        with s.at(x, .03, .54): s.niche(w, h * .8, w * .62, h * .66, .06, st, plain('3a2c1e', .2, .2), st, z=.075 + (i == 0) * .03); s.add([(-w / 2, h * .8, .075), (w / 2, h * .8, .075), (0, h * 1.35, .03)], [(0, 0), (w, 0), (w / 2, .3)], [(0, 1, 2)], st)
    with s.same('blob'): rng = np.random.default_rng(1); [s.blob(.03, st, rng.uniform(-.36, .36), rng.uniform(.4, .62), .6, .6, 5, i % 4, 1.2, 7, 5) for i in range(16)]
    [s.tree(x, z, .3, leaves('5f8a3f', '2a4a22'), y=.02, seed=i) for i, (x, z) in enumerate(((-.7, .55), (.7, .55), (-.7, .1), (.7, .1), (-.7, -.5), (.7, -.5)))]


@place('ZA')
def table(s):
    def f(x, z): n = lambda k, o: fbm(np.stack([x.ravel() * k + o, z.ravel() * k, 0 * x.ravel()], -1), 1.).reshape(x.shape); r = np.maximum(np.abs(x) / .72, np.abs(z + .22) / .4) + (n(3, 0) - .5) * .5; mesa = .84 * step(1.12, .86, r) + .32 * step(1.9, .9, r); peak = .72 * np.exp(-((np.hypot((x + 1.02), (z + .08) * .9)) * 4.2) ** 1.4); lion = .46 * np.exp(-((np.hypot((x - 1.05) * .9, (z - .05))) * 4.) ** 1.6); return np.maximum(np.maximum(mesa, peak), lion) * (.93 + .14 * n(9, 4)) * oval(x, z, 1.4, 1.08)
    s.land(f, 2.85, 2.2, cliff(strata(['8d8478', 'a3988a', '7a7268', '968b7c'], 13, .25, .3), leaves('7f8450', '3f5c30', 16), slope=(.45, .72)), 60, 46); h = panes(plain('efe9dc'), '4f6673', 3, 2); rng = np.random.default_rng(8)
    with s.same('town'):
        for i in range(34): x, z = rng.uniform(-.95, .95), rng.uniform(.45, .92); y = one(f, x, z); (x / 1.3) ** 2 + (z / 1.) ** 2 < .93 and y < .16 and s.box(.07, rng.uniform(.05, .16), .06, h, x, y - .01, z, top=plain('b5654a'), turn=rng.uniform(-.3, .3))


@place('KE')
def acacia(s):
    s.land(lambda x, z: .03 + .02 * np.sin(x * 3 + z) - .035 * (np.hypot(x / 1.3, z / 1.) > .97), 2.7, 2.1, lambda c: mix(plain('c2a052', .3, .3, 0, 9)(c), rgb('8f8a3e')[None], step(.5, .7, fbm(c.p, 6)) * .6), 26, 20); bark = plain('6b5440', .3, .3); lf = leaves('7f9a3f', '3c5524', 42)
    for i, (x, z, h) in enumerate(((-.15, -.25, 1.35), (.78, .05, .95), (-.92, .15, .85))):
        s.tube([(x, 0, z), (x + .03 * h, h * .35, z), (x, h * .55, z)], [.05 * h, .035 * h, .028 * h], bark, 8, fine=2)
        for k in range(6): a = k * 1.05 + i; L = h * (.3 + .1 * (k % 2)); s.tube([(x, h * .5, z), (x + math.cos(a) * L * .55, h * .74, z + math.sin(a) * L * .55), (x + math.cos(a) * L, h * .86, z + math.sin(a) * L)], [.022 * h, .013 * h, .005 * h], bark, 5, fine=2)
        with s.same('c'):
            for k in range(20): a = k * 2.4; r = h * .52 * math.sqrt(k / 20); s.blob(h * .125, lf, x + math.cos(a) * r, h * (.93 - .06 * (k / 20) ** 2), z + math.sin(a) * r, .7, 6, k % 5, .42, 10, 6)
    # a giraffe
    c = clay((-.62, -.02, 0), (1.05, 2.1, .26), .017); c.ell('b', (0, .92, 0), (.34, .2, .15), 14, k=.06).ell('b', (.2, .98, 0), (.17, .22, .14), k=.06).cone('b', (.26, 1.08, 0), (.58, 1.78, 0), .13, .06, .8, k=.08).cone('b', (.58, 1.8, 0), (.82, 1.68, 0), .065, .04, .85, k=.03).ell('b', (.6, 1.82, 0), (.08, .07, .055), k=.03).cone('b', (.55, 1.86, .035), (.53, 1.95, .04), .012, .014, k=.01).cone('b', (.53, 1.83, .05), (.47, 1.85, .12), .025, .01, k=.01).cone('b', (-.32, .95, 0), (-.4, .62, 0), .02, .012, k=.02)
    for x, y in ((.2, .85), (-.24, .82)): c.cone('b', (x, y, .08), (x + .01, .46, .075), .07, .03, .8, k=.05).cone('b', (x + .01, .46, .075), (x, .04, .075), .028, .019, k=.01).ell('b', (x + .01, .03, .075), (.035, .035, .028), k=.01)
    v, t = c.mesh(); v, t = simplify(v, t, 2200)
    def coat(q): p = q.p * 13; i = np.floor(p); best = np.stack([np.linalg.norm(p - (i + np.array([a, b, c_]) + np.stack([TAB[PERM[((i[:, 0] + a) * 7 + (i[:, 1] + b) * 31 + (i[:, 2] + c_) * 57 + k * 101).astype(int) & 4095]] for k in range(3)], -1)), axis=1) for a in (-1, 0, 1) for b in (-1, 0, 1) for c_ in (-1, 0, 1)], -1); best.sort(1); o = mix(rgb('ecd9ae')[None], rgb('a8622c')[None], step(.1, .2, best[:, 1] - best[:, 0])); return mix(o, rgb('e8d6ae')[None], step(.24, .14, q.p[:, 1])) * (1 + (noise(q.p, 50) - .5) * .2)[:, None]
    with s.at(.28, .03, .5, -.5, .52): s.solid(v, t, coat)
    rng = np.random.default_rng(2); straw = lambda c: mix(rgb('8a7c3a')[None], rgb('e8d692')[None], c.s[:, 1])
    with s.same('g'):
        for i in range(50): a, r = rng.uniform(0, 6.28), rng.uniform(.3, 1.); x, z = math.cos(a) * r * 1.15, math.sin(a) * r * .88; [s.tube([(x, .02, z), (x + math.cos(b) * .03, .1, z + math.sin(b) * .03), (x + math.cos(b) * .07, .15, z + math.sin(b) * .07)], [.006, .005, .001], straw, 3) for b in (i, i + 2, i + 4)]


@place('SA')
def kaaba(s):
    cl = lambda c: rgb('1d1d20') * (1 + (noise(c.p * V(1, .4, 1), 30) - .5) * .5 + .1 * np.sin(c.q[:, 0] * 90))[:, None]
    def belt(c): x = c.s[:, 0] * c.w[0] / .07; y = c.s[:, 1]; w = noise(np.stack([x * 1.7, y * 3, 0 * x], -1)); return mix(rgb('1d1d20')[None], rgb('d9ad45')[None], ((np.abs(y - .5) > .38) | (np.abs(w - .5) < .1)) * 1.)
    mb = plain('efece4', .05, .04, 0); s.drum(1.15, 1.15, .02, lambda c: mix(mb(c), rgb('b8b2a5')[None], (np.abs((np.hypot(c.p[:, 0], c.p[:, 2]) * 13) % 1 - .5) > .45) * .7), n=48); s.box(.74, .025, .66, blocks('d8d2c4', .1, .05), y=.02); s.box(.68, .74, .6, cl, y=.045, top=mb); s.box(.686, .09, .606, belt, y=.58, back=True, top=cl); s.box(.12, .26, .01, lambda c: girih('d9ad45', 'f3d98a', '9a7424', .05)(c), .17, .16, .3, gloss=METAL); a = np.linspace(-1.45, 1.45, 15); s.grid([np.stack([-.52 - .0 * a - np.cos(a) * .22 + .1, 0 * a + .02, np.sin(a) * .32], -1), np.stack([-.52 - np.cos(a) * .22 + .1, 0 * a + .13, np.sin(a) * .32], -1)], mb); s.grid([np.stack([-.52 - np.cos(a) * .19 + .1, 0 * a + .02, np.sin(a) * .29], -1), np.stack([-.52 - np.cos(a) * .19 + .1, 0 * a + .13, np.sin(a) * .29], -1)], mb, flip=True); s.grid([np.stack([-.42 - np.cos(a) * .22, 0 * a + .13, np.sin(a) * .32], -1), np.stack([-.42 - np.cos(a) * .19, 0 * a + .13, np.sin(a) * .29], -1)], mb)
    arc = panes(mb, '8f877a', 9, 2, (.24, .14), True)
    for i in range(8):
        if i in (0,): continue
        with s.at(turn=i * math.pi / 4), s.same('ar'): s.box(.78, .24, .12, arc, y=.02, z=.98); s.box(.78, .02, .13, plain('d9d3c5'), y=.26, z=.98)
    with s.same('mn'):
        for i in (1, 3, 5, 7): a = i * math.pi / 4 + math.pi / 8; s.lathe([(.055, .02), (.05, .5), (.075, .53), (.075, .56), (.04, .565), (.037, .85), (.058, .87), (.058, .9), (.028, .905), (.026, 1.02), (.04, 1.05), (.03, 1.1), (.001, 1.16)], mb, 12, x=math.sin(a) * 1.03, z=math.cos(a) * 1.03); s.lathe([(.006, 1.15), (.002, 1.27)], GOLD(), 5, METAL, x=math.sin(a) * 1.03, z=math.cos(a) * 1.03)
    rng = np.random.default_rng(1)
    with s.same('ppl'):
        for i in range(90): a, r = rng.uniform(0, 6.28), .5 + abs(rng.normal(0, .17)); s.lathe([(.013, .02), (.009, .055), (.001, .062)], plain('e9e6df' if i % 3 else '2a2a2e'), 5, x=math.sin(a) * r * 1.05, z=math.cos(a) * r)


@place('CA')
def maple(s):
    def f(x, z): return (.05 + 1.05 * np.exp(-((np.abs(x + .35) * 2.6) ** 1.4 + (np.abs(z + .62) * 3) ** 1.4)) + .85 * np.exp(-((np.abs(x - .45) * 2.7) ** 1.4 + (np.abs(z + .6) * 3) ** 1.4))) * (.7 + .55 * fbm(np.stack([x.ravel() * 4, z.ravel() * 4, 0 * x.ravel()], -1), 1.).reshape(x.shape)) * oval(x, z, 1.38, 1.08)
    s.land(f, 2.8, 2.2, cliff('747a80', '6c7f3e', 'f6f9fc', .6, (.55, .8), (.1, .4)), 56, 44); w = np.linspace(0, 2 * math.pi, 33)[:-1]; r = 1 + .08 * np.sin(w * 3 + 1)
    with s.at(.1, .065, .42, tip=-math.pi / 2): s.flat(np.c_[np.sin(w) * .62 * r, np.cos(w) * .26 * r][::-1], lambda c: rgb('2f8f9f') * (1 + (fbm(c.p * V(1, 1, 4), 9) - .5) * .5)[:, None], gloss=GLAZE)
    for i, (x, z, h) in enumerate(((-.85, .35, .62), (.92, .3, .58), (-.55, .78, .5), (.62, .82, .46), (-1.05, -.02, .48), (.05, .92, .4), (1.08, -.08, .42))): s.tree(x, z, h, leaves(['d4412a', 'e2742a', 'c93326', 'e8a531'][i % 4], ['7a1f18', '8f3a16', '6d1a1a', '94551a'][i % 4], 34), y=max(0, one(f, x, z)) - .01, seed=i, wide=1.15)
    [s.pine(x, z, h, one(f, x, z) - .01) for x, z, h in ((-.7, .05, .34), (-.45, .02, .3), (.75, .02, .32), (.2, -.02, .3), (.45, .05, .26), (-.2, .05, .24))]
    log = wood('8a5a34', .035)
    with s.at(-.32, .06, .7, .3): s.box(.24, .11, .17, log); s.gable(.24, .09, .17, rows('5a4638', .025, .02), log, y=.11, eave=.025); s.box(.04, .08, .005, plain('3b2718'), y=0, z=.087)


@place('IS')
def geyser(s):
    f = lambda x, z: (.06 + .22 * np.exp(-(np.hypot(x, z) * 3.2) ** 1.6) - .16 * np.exp(-(np.hypot(x, z) * 8) ** 2) + .5 * np.exp(-((np.abs(x + .75) * 3.2) ** 1.5 + (np.abs(z + .62) * 3) ** 1.5)) + .62 * np.exp(-((np.abs(x - .7) * 3) ** 1.5 + (np.abs(z + .6) * 3) ** 1.5))) * (.85 + .3 * fbm(np.stack([x.ravel() * 5, z.ravel() * 5, 0 * x.ravel()], -1), 1.).reshape(x.shape)) * oval(x, z, 1.36, 1.05); rock = plain('5b5650', .3, .25, 0, 7)
    def paint(c): r = np.hypot(c.p[:, 0], c.p[:, 2]) + (fbm(c.p, 5) - .5) * .25; o = cliff(rock, plain('75804a', .3, .3, 0, 8), 'f2f6f8', .42, (.6, .85), (.2, .5))(c); o = mix(o, rgb('c98a4a')[None], step(.62, .5, r)); o = mix(o, rgb('e9dcc0')[None], step(.5, .36, r)); o = mix(o, rgb('8fc7c4')[None], step(.24, .17, r)); return mix(o, rgb('2f8fa8')[None], step(.15, .1, r))
    s.land(f, 2.75, 2.15, paint, 56, 44); foam = lambda c: mix(rgb('a9c9d6')[None], rgb('fbfeff')[None], fbm(c.p * V(1, .5, 1), 9) * 1.3 + c.n[:, 1] * .2)
    s.lathe([(.05, .12), (.06, .4), (.075, .8), (.1, 1.15), (.075, 1.45), (.001, 1.6)], foam, 20, GLAZE, mod=lambda w, t: 1 + .25 * np.sin(w * 5 + t * 14) * (.3 + t)); rng = np.random.default_rng(4)
    with s.same('st'):
        for i in range(48): u = rng.uniform(.25, 1); a = rng.uniform(0, 6.28); r = .03 + .2 * u ** 2 * rng.uniform(.4, 1); s.blob(.035 + .06 * u, foam, math.cos(a) * r, .2 + 1.32 * u, math.sin(a) * r, .8, 6, i % 6, 1.15, 9, 6)
    with s.same('dr'): [s.blob(.02 + .02 * rng.uniform(), foam, math.cos(a) * q, 1.55 - q * 2.1 * rng.uniform(.3, 1), math.sin(a) * q, .6, 6, int(a * 9) % 5, 1.3, 6, 4) for a, q in zip(rng.uniform(0, 6.28, 46), rng.uniform(.2, .42, 46))]


@place('SE')
def sweden(s):
    s.land(lambda x, z: np.where(z + .12 * np.sin(x * 3) > .42, .0, .07) + .02 * np.sin(x * 4 + z * 3) + .012, 2.7, 2.1, cliff('8b877e', '5f7d3d', slope=(.5, .8)), 46, 36); s.land(lambda x, z: 0 * x + .032, 2.5, .8, SEA, 10, 8, gloss=GLAZE, z=.62); fal = panes(wood('9c2f24', .03, 0), '34434c', 3, 1, (.34, .26), frame='f3f0e8'); wt = plain('f3f0e8', .04)
    def house(x, z, t, w, h, d, big):
        with s.at(x, .07, z, t):
            s.box(w + .02, .035, d + .02, blocks('8f8b83', .05, .03)); s.box(w, h, d, fal if not big else panes(wood('9c2f24', .03, 0), '34434c', 4, 2, (.34, .27), frame='f3f0e8'), y=.03); s.gable(w, d * .52, d, rows('3c3f44', .025, .02, .4), wood('9c2f24', .03, 0), y=.03 + h, eave=.03); [s.box(.018, h, .018, wt, a * w / 2, .03, b * d / 2) for a in (-1, 1) for b in (-1, 1)]
            for q in (-1, 1): [s.beam((q * (w / 2 + .012), .03 + h, b * d / 2), (q * (w / 2 + .012), .03 + h + d * .52, 0), .016, wt) for b in (-1, 1)]
            s.box(.05, .13, .05, brick('a5563f', 'c9b59c', .03, .014), w * .22, .03 + h + d * .3, 0); s.box(.07, h * (.42 if big else .72), .012, wt, 0, .03, d / 2 + .003); s.box(.05, h * (.38 if big else .66), .016, plain('3f5d4a'), 0, .03, d / 2 + .003)
    house(-.42, -.12, .15, .62, .36, .38, True); house(.45, -.02, -.2, .42, .2, .3, False); house(.98, -.32, .5, .32, .17, .24, False); [s.box(.022, .09, .022, wood('6a5a48'), x, 0, z) for x in (-.3, -.1, .1) for z in (.5, .62)]; s.box(.56, .015, .17, wood('9a8468', .03, 0), -.1, .085, .56)
    with s.at(.5, .02, .66, .3): s.tube([(-.16, .045, 0), (-.05, .02, 0), (.08, .02, 0), (.17, .05, 0)], [.012, .045, .045, .008], wood('d8c39a', .02), 8, fine=3)
    rng = np.random.default_rng(9)
    with s.same('p'):
        for i in range(30): x, z = rng.uniform(-1.2, 1.2), rng.uniform(-.92, -.3); (x / 1.28) ** 2 + (z / .98) ** 2 < 1 and s.pine(x, z, rng.uniform(.4, .75), .06)


def island(s, w=2.4, d=1.9, wide=.8):
    s.drum(1.2, 1.2, .02, water('2a9fb5', 'a9e0d4', .3), n=40, gloss=GLAZE); f = lambda x, z: .13 * np.clip(1 - np.hypot(x / (wide * 1.1), z / (wide * .85)) ** 2, 0, 1) ** .7; s.land(f, wide * 2.2, wide * 1.7, lambda c: mix(SAND(c) * 1.1, leaves('6f9a45', '3f6a2c', 24)(c), step(.085, .11, c.p[:, 1] + (noise(c.p, 9) - .5) * .05)), 32, 26); return lambda x, z: one(f, x, z)


def hut(s, x, y, z, k=1., t=0.):
    th = lambda c: rgb('b0905a') * (1 + (noise(c.p * V(7, 1, 7), 14) - .5) * .8)[:, None]; wd = wood('8a623c', .025, 0)
    with s.at(x, y, z, t, k): [s.lathe([(.012, -.12), (.012, .03)], wood('6a4a2e'), 5, x=a * .13, z=b * .1) for a in (-1, 1) for b in (-1, 1)]; s.box(.36, .015, .3, wood('a57c4e', .03), y=.03); s.box(.26, .15, .2, panes(wd, '2f2418', 3, 1, (.33, .22)), y=.045); s.hip(.26, .2, .2, th, y=.18, over=.075, ridge=.08, curve=-.12, n=8)


@place('MV')
def maldives(s):
    f = island(s, wide=.72)
    for i, (x, z, h) in enumerate(((-.1, -.15, .95), (.18, .05, .8), (-.36, .08, .7), (.32, -.22, .72), (-.02, .22, .55), (-.45, -.18, .6))): palm(s, x, z, h, f(x, z) - .01, i)
    for i in range(4): hut(s, .62 + (i % 2) * .34 - (i // 2) * .1, .13, .42 + (i // 2) * .34 - (i % 2) * .12, .62, -.4)
    s.beam((.28, .11, .2), (1.0, .11, .62), .035, wood('a57c4e', .03))


@place('CU')
def cuba(s):
    f = island(s, wide=.9)
    for i, (x, z, h) in enumerate(((-.45, -.2, 1.15), (.5, -.1, 1.), (.15, .3, .7), (-.68, .12, .75), (.72, .15, .66))): palm(s, x, z, h, f(x, z) - .01, i)
    for i, c in enumerate(('d9a441', '5fa3b5', 'cf7d6a')):
        w = panes(streak(plain(c, .1, .08), .15), '3f4a4a', 3, 2, (.32, .24), True, 'f3efe4')
        with s.at(-.27 + i * .25, .1, -.15): s.box(.24, .34 + .04 * (i % 2), .22, w, top=plain('b8a58a')); s.box(.25, .02, .23, plain('f3efe4'), y=.33 + .04 * (i % 2)); s.box(.24, .012, .05, plain('f3efe4'), y=.17, z=.13)
    with s.at(.12, .115, .16, .2): s.box(.24, .035, .1, plain('c8372f', .05), y=.018, gloss=GLAZE); s.box(.12, .035, .09, panes(plain('c8372f'), '22313a', 2, 1, (.1, .15)), -.01, .053, taper=(.75, .85), gloss=GLAZE); [s.ball(.022, plain('1d1d1f'), a, .018, b, 8, 4) for a in (-.075, .075) for b in (-.048, .048)]


@place('FJ')
def fiji(s):
    f = island(s, wide=.85); s.land(lambda x, z: .55 * np.exp(-((np.abs(x) * 3) ** 1.5 + (np.abs(z) * 3.4) ** 1.5)) * (.8 + .4 * np.sin(x * 9) ** 2) + .02, 1.3, 1., leaves('5f9443', '27501f', 20), 26, 20, x=-.12, z=-.28); hut(s, -.22, .12, .28, 1.25, .2); hut(s, .38, .1, .22, .95, -.35)
    for i, (x, z, h) in enumerate(((.1, .08, .85), (.62, .0, .75), (-.62, .12, .7), (-.5, .36, .5), (.18, .5, .45))): palm(s, x, z, h, f(x, z) - .01, i + 3)
    with s.at(.7, .025, .68, .5): s.tube([(-.17, .045, 0), (-.05, .02, 0), (.08, .02, 0), (.18, .05, 0)], [.008, .03, .03, .006], wood('8a5a34', .02), 7, fine=3)


def yurt(s, x, y, z, k, band_, t=0.):
    felt = lambda c: rgb('f0eadc') * (1 - .1 * step(.45, .5, np.abs((c.q[:, 0] * 5) % 1 - .5)) + (fbm(c.p, 8) - .5) * .16 - .14 * step(.2, .8, np.abs(np.sin(c.q[:, 1] * 24))) * .4)[:, None]; orn = girih(band_, 'f0d48a', 'f3ead2', .1)
    with s.at(x, y, z, t, k): s.lathe([(.5, 0), (.51, .1), (.5, .4)], felt, 36); s.lathe([(.512, .33), (.512, .41)], orn, 36); s.lathe([(.512, .13), (.512, .15)], plain('b5966a'), 36); s.lathe([(.525, .39), (.42, .5), (.26, .62), (.12, .69)], felt, 36); s.lathe([(.3, .597), (.12, .7)], lambda c: mix(felt(c), rgb(band_)[None], (np.abs((c.s[:, 0] * 8) % 1 - .5) < .5 * (1 - c.s[:, 1])) * .85), 36); s.lathe([(.12, .69), (.125, .72), (.09, .755), (.001, .775)], plain('9a4a2c', .1), 18); [s.tube([(math.sin(a) * .1, .73, math.cos(a) * .1), (0, .785, 0), (-math.sin(a) * .1, .73, -math.cos(a) * .1)], .01, plain('7a3a20'), 4, fine=2) for a in (0, .785, 1.57, 2.356)]; s.box(.27, .4, .05, plain('b5562c', .1), z=.495); s.box(.2, .34, .012, lambda c: np.where((np.minimum(c.s[:, 0], 1 - c.s[:, 0]) < .09)[:, None] | (np.abs(c.s[:, 0] - .5) < .03)[:, None], rgb('e2a83c'), girih('b5402c', 'f0c65a', '2d6f8f', .09)(c)), y=.02, z=.518)


@place('MN')
def mongolia(s):
    s.land(lambda x, z: .02 + .03 * np.sin(x * 2 + 1) * np.cos(z * 2) + .2 * np.exp(-((x + .3) ** 2 * 1.5 + (z + .85) ** 2 * 9)) - .03 * (np.hypot(x / 1.32, z / 1.02) > .97), 2.75, 2.15, cliff('8b7a58', '8f9a4c', slope=(.3, .6)), 34, 26); yurt(s, -.25, .02, .02, 1.15, '2d73b8', .1); yurt(s, .72, .02, -.22, .72, 'a8362c', -.25)
    with s.at(.5, .02, .55, .3, .62): s.box(.5, .03, .26, wood('8a623c', .04, 0), y=.16); [s.tube([(math.cos(w) * .12 + a, .13 + math.sin(w) * .12, b) for w in np.linspace(0, 6.283, 15)], .012, wood('6a4a2e'), 4) for a in (0,) for b in (-.16, .16)]; [s.beam((.2, .17, b), (.62, .06, b), .018, wood('8a623c')) for b in (-.08, .08)]; [s.box(.09, .12, .11, plain('c9b48c', .1), -.15 + i * .13, .19, 0) for i in range(3)]


@place('KG')
def kyrgyz(s):
    f = lambda x, z: (.04 + (1.25 * np.exp(-((np.abs(x - .1) * 2.3) ** 1.4 + (np.abs(z + .58) * 2.7) ** 1.4)) + .85 * np.exp(-((np.abs(x + .7) * 2.9) ** 1.4 + (np.abs(z + .55) * 3) ** 1.4)) + .7 * np.exp(-((np.abs(x - .85) * 3) ** 1.4 + (np.abs(z + .5) * 3) ** 1.4))) * (.62 + .7 * fbm(np.stack([x.ravel() * 4, z.ravel() * 4, 0 * x.ravel()], -1), 1.).reshape(x.shape))) * oval(x, z, 1.36, 1.06); s.land(f, 2.75, 2.15, cliff('77757a', '7b8850', 'f6f9fd', .6, (.55, .82), (.1, .35)), 62, 48); yurt(s, -.2, .035, .4, .72, 'b5302c', .1); yurt(s, .55, .035, .3, .5, 'b5302c', -.2)
    [s.pine(x, z, h, one(f, x, z) - .01) for x, z, h in ((-.9, .12, .34), (-.75, .0, .3), (1., .15, .3), (.88, .02, .34), (.25, .02, .26), (-1.02, .3, .26), (.05, .0, .24))]

