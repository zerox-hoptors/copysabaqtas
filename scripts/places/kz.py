"""What the regions of Kazakhstan are known for."""
from kit import *
SITES = {}


def place(name, **o):
    def wrap(f):
        def make(): s = Site(name, o.get('size', 512)); f(s); return s, {k: v for k, v in o.items() if k != 'size'}
        SITES[name] = make; return f
    return wrap


GOLD = lambda k=.12: plain('f0b83a', k, .05, 0)
TURQ = glaze('1b93a3', .2, .022); BLUE = glaze('1c5f9c', .2, .022)
STEEL = plain('c9ced2', .08, .04, .1); GRASS = plain('6d8a42', .3, .25, 0, 9); SAND = plain('cdab72', .15, .12, 0, 7)


@place('71')
def baiterek(s):
    pave = seams(plain('c9c4ba', .08, .08), 16, 1); s.drum(.92, .92, .035, pave, top=plain('cfcabf', .1, .1), n=40)
    with s.detail(.6): s.lathe([(.62, .035), (.6, .1), (.44, .17), (.2, .2)], plain('7f9a4e', .25, .2), 40)
    s.lathe([(.5, .12), (.5, .2), (.47, .21), (.3, .23)], panes(plain('e9ecee', .05), '2f4a5c', 28, 1, (.1, .2)), 36, GLAZE); white = plain('f1f3f4', .05, .03, .12)
    s.lathe([(.085, .15), (.075, 1.75)], seams(plain('dfe4e7', .05), 6, 26, .4), 14); n = 16; prof = lambda k: np.array([(.36, .1), (.2, .5), (.125, .95), (.125, 1.3), (.2, 1.62), (.3, 1.84), (.385, 2.1), (.425, 2.24 + .1 * k)])
    with s.same('leg'):
        for i in range(n):
            a = i / n * 2 * math.pi; p = prof(i % 2); s.tube(np.c_[np.sin(a) * p[:, 0], p[:, 1], np.cos(a) * p[:, 0]], [.02, .017, .014, .014, .015, .015, .013, .005], white, 5, fine=2)
    for r, y in ((.262, .35), (.165, .72), (.125, 1.1), (.158, 1.46), (.243, 1.72), (.335, 1.95)):
        w = np.linspace(0, 2 * math.pi, 25); s.tube(np.c_[np.sin(w) * r, np.full(25, y), np.cos(w) * r], .0095, white, 4)
    with s.same('brace'):
        for q, (y0, r0, y1, r1) in enumerate(((.35, .262, .72, .165), (.72, .165, 1.1, .125), (1.1, .125, 1.46, .158), (1.46, .158, 1.72, .243))):
            for i in range(8):
                for d in (0, 1): a, b = (i + d) / 8 * 2 * math.pi, (i + 1 - d) / 8 * 2 * math.pi; s.beam((math.sin(a) * r0, y0, math.cos(a) * r0), (math.sin(b) * r1, y1, math.cos(b) * r1), .008, white)
    s.drum(.17, .25, .06, plain('e6e9ea'), 1.76, n=28); s.ball(.3, seams(GOLD(.1), 24, 12, .5, .06), y=2.1, n=36, m=18, gloss=METAL)


@place('75')
def koktobe(s):
    f = lambda x, z: .52 * np.exp(-((x + .3) ** 2 + (z + .15) ** 2) * 3.2) + .3 * np.exp(-((x - .75) ** 2 * 3 + (z + .3) ** 2 * 5)) + .05 * np.sin(x * 9 + z * 5) * np.exp(-(x * x + z * z) * 1.2)
    s.land(f, 2.5, 1.8, cliff('8a7a5e', '5f8040', None, slope=(.45, .7)), 34, 26); gx, gz = -.3, -.15; y = float(f(gx, gz)) - .02; m = seams(plain('c3c9cd', .06, .04), 8, 14, .3)
    with s.at(gx, y, gz):
        s.lathe([(.15, 0), (.075, .55), (.058, 1.05)], m, 6, flat=True)
        for i in range(3):
            a = i * 2.094 + .5; s.beam((math.sin(a) * .28, 0, math.cos(a) * .28), (math.sin(a) * .06, .62, math.cos(a) * .06), .03, STEEL)
        pod = panes(plain('dfe3e6', .05), '27343f', 18, 1, (.08, .25))
        for q, (yy, r, h) in enumerate(((.62, .125, .1), (.86, .15, .12))): s.lathe([(.065, yy - .04), (r, yy), (r, yy + h), (.06, yy + h + .035)], band(plain('d3d8dc'), (0, 1, pod)), 18)
        s.lathe([(.05, 1.02), (.05, 1.3), (.034, 1.3), (.034, 1.55), (.02, 1.55), (.018, 1.78), (.008, 1.78), (.004, 1.98)], stripes('c8321f', 'eceae4', 5.5, vertical=True, soft=.03), 10)
    rng = np.random.default_rng(4); leaf = leaves('4f7a42', '1b301c')
    with s.same('pine'):
        for i in range(17):
            a, r = rng.uniform(0, 6.28), rng.uniform(.35, .95); x, z = math.cos(a) * r * 1.12, math.sin(a) * r * .75
            if math.hypot(x - gx, z - gz) > .2 and math.hypot(x - .5, z - .5) > .22: s.pine(x, z, rng.uniform(.2, .34), float(f(x, z)) - .01, leaf)
    y = float(f(.5, .5)); s.drum(.2, .19, .05, blocks('b9b3a8'), y, x=.5, z=.5, n=24); red = lambda c: mix(mix(rgb('b3202a'), rgb('d8a23c'), step(.52, .75, fbm(c.p * V(1, .25, 1), 13)) * .75), rgb('c98f3c'), step(.05, .0, np.hypot(c.p[:, 0] - .5, c.p[:, 2] - .5)))
    s.lathe([(.045, .015), (.1, 0), (.17, .06), (.195, .17), (.17, .27), (.1, .31), (.03, .275), (.001, .27)], red, 26, GLAZE, x=.5, y=y + .04, z=.5); s.tube([(.5, y + .3, .5), (.51, y + .37, .5), (.54, y + .43, .5)], [.01, .008, .011], plain('4a321f'), 5); s.blob(.06, leaves('6c9a3e', '3c6424', 9), .6, y + .4, .5, .1, 3, 1, .16)


@place('79')
def shymkent(s):
    clay = plain('c79a62', .2, .16, .3, 5); lay = lambda c: clay(c) * (1 - .22 * step(.2, .03, np.abs((c.p[:, 1] / .085 + noise(c.p, 7) * .3) % 1 - .1)))[:, None]; st = streak(lay, .3)
    s.land(lambda x, z: .16 * np.clip(1.25 - np.hypot(x / 1.25, z / 1.05), 0, .3) / .3, 2.7, 2.2, cliff('b08d5c', '8f8a4c', slope=(.6, .9)), 26, 22); Y = .15; dark = plain('3a2415', .2, .2)
    def merlons(n, r, y, w, h):
        with s.same('m'):
            for i in s.ring(n, r): s.box(w, h, .035, st, y=y, taper=(.75, .9))
    for x, z in ((-.82, .58), (.82, .58), (-.82, -.62), (.82, -.62)):
        with s.at(x, Y, z): s.lathe([(.27, 0), (.21, .72), (.225, .74), (.225, .8), (.19, .8), (.19, .74)], st, 22); s.disc(.19, plain('a97f4e'), .74, 18); merlons(11, .207, .8, .07, .075)
    for x, z, w, t in ((0, -.62, 1.4, 0), (-.82, -.02, .95, math.pi / 2), (.82, -.02, .95, math.pi / 2), (-.52, .58, .36, 0), (.52, .58, .36, 0)):
        with s.at(x, Y, z, t):
            s.box(w, .55, .2, st, taper=(1, .62)); n = max(2, round(w / .115))
            with s.same(f'w'):
                for i in range(n): s.box(.06, .07, .035, st, (i + .5 - n / 2) * w / n, .55, .035, taper=(.75, .9))
    with s.at(0, Y, .6):
        for q in (-1, 1): s.lathe([(.15, 0), (.115, .92), (.128, .94), (.128, 1.0), (.1, 1.0), (.1, .95)], st, 18, x=q * .26); s.disc(.1, plain('a97f4e'), .95, 14, x=q * .26)
        with s.same('g'):
            for q in (-1, 1):
                with s.at(q * .26): merlons(7, .114, 1.0, .055, .06)
        s.box(.4, .82, .2, st, z=-.07); s.niche(.4, .8, .24, .5, .1, st, wood('5a3a22', .035), lay, z=.135); s.box(.36, .05, .05, wood('6b4526'), y=.82, z=.1)
        with s.same('g2'):
            for i in range(4): s.box(.055, .06, .035, st, -.135 + i * .09, .82, .12)
    flat = panes(plain('d2a970', .15, .12), '3b2a1c', 2, 1, (.34, .3))
    for x, z, w, d, h, t in ((-.42, -.25, .42, .3, .24, .1), (.18, -.3, .5, .32, .28, -.06), (.5, .1, .28, .34, .22, .1), (-.5, .15, .26, .26, .2, 0)):
        with s.at(x, Y - .01, z, t): s.box(w, h, d, flat, top=plain('b98f59', .2, .15)); s.box(w * .3, .05, d * .3, clay, w * .15, h)
    s.ball(.13, clay, -.05, Y + .16, .08, 18, 7, 1., lo=0); s.drum(.14, .13, .17, flat, Y, x=-.05, z=.08, n=18)


@place('11')
def burabay(s):
    ridge = lambda x, z: np.maximum(0, .16 * np.exp(-((z + .45) * 2.2) ** 2) * (1 + .5 * np.sin(x * 5))) * np.clip(1.4 - np.abs(x), 0, 1) + .02
    f = lambda x, z: np.where(((x - .12) / .92) ** 2 + ((z - .42) / .42) ** 2 < 1, -.015, ridge(x, z) + .02); s.land(f, 2.7, 2.1, cliff('8d8a80', '59753a', slope=(.4, .6)), 36, 30)
    w = np.linspace(0, 2 * math.pi, 41)[:-1]; r = 1 + .06 * np.sin(w * 3 + 1) + .05 * np.sin(w * 5)
    with s.at(.12, .021, .42, tip=-math.pi / 2):
        rad = lambda c: np.hypot((c.p[:, 0] - .12) / .97, (c.p[:, 2] - .42) / .46); s.flat(np.c_[np.sin(w) * .97 * r, np.cos(w) * .46 * r][::-1], lambda c: mix(rgb('1f5f80')[None], rgb('7fb3a8')[None], step(.72, 1.05, rad(c))) * (1 + (fbm(c.p * V(1, 1, 4), 9) - .5) * .4)[:, None], gloss=GLAZE)
    gran = lambda c: plain('a39a8f', .35, .25, .1, 6)(c) * (1 - .4 * step(.12, .0, np.abs(((c.p[:, 1] + noise(c.p, 3) * .16) * 8.5) % 1 - .5)) * step(.35, .6, noise(c.p, 4)))[:, None] * (1 - .35 * step(.55, .75, fbm(c.p * V(3, .3, 3), 5)))[:, None]
    def rock(x, z, r, h, seed, top=.22, lean=0):
        def mod(w, t): p = np.stack(np.broadcast_arrays(np.sin(w) * 1.3, t * 2.4, np.cos(w) * 1.3), -1); return 1 + (fbm(p.reshape(-1, 3) + seed * 5.3, 1.7, 3).reshape(p.shape[:2]) - .5) * 1.25 + .1 * np.sign(np.sin(w * 4 + seed + np.floor(t * 5) * 1.7))
        t = np.linspace(0, 1, 15); q = top + (1 - top) * (1 - t ** 1.15); q = q * (1 - .1 * ((t * 6) % 1)); q[-1] = .02
        with s.at(x, 0, z, lean=lean): s.lathe(np.c_[q * r, t * h], gran, 26, mod=mod)
    rock(-.3, -.35, .46, 1.75, 1, .3, -.04); rock(-.02, -.42, .33, 1.25, 3, .35, .05); rock(-.62, -.32, .34, .95, 5, .35); rock(.35, -.5, .36, .72, 8, .4); rock(.68, -.55, .3, .48, 9, .5); rock(-.98, -.38, .25, .42, 6, .45)
    rock(.42, .42, .17, .2, 4, .55); rock(.44, .43, .13, .33, 11, .7, -.08); rock(.3, .5, .1, .11, 13, .6)
    rng = np.random.default_rng(2)
    with s.same('p'):
        for i in range(120):
            x, z = rng.uniform(-1.25, 1.25), rng.uniform(-.8, .95)
            if ((x - .12) / 1.) ** 2 + ((z - .42) / .5) ** 2 > 1 and (x / 1.3) ** 2 + (z / .98) ** 2 < 1 and not (abs(x + .2) < .55 and -.7 < z < -.1): s.pine(x, z, rng.uniform(.26, .46), float(f(x, z)) - .01)


@place('15')
def khromtau(s):
    def f(x, z):
        r = np.hypot((x + .15) / 1.12, (z + .1) / .88); d = np.clip((.95 - r) / .8, 0, 1); k = d * 5; st = np.floor(k) + step(.55, 1, k % 1); return .4 - st / 5 * .37 + .03 * noise(np.stack([x.ravel() * 6, z.ravel() * 6, 0 * x.ravel()], -1)).reshape(x.shape) - np.clip(r - .97, 0, 1) * 1.55
    s.land(lambda x, z: np.maximum(f(x, z), 0), 2.75, 2.25, cliff(strata(['8b6a48', 'a5835c', '6f5a48', '97765a'], 15), 'b39a78', slope=(.6, .85)), 60, 50)
    def truck(x, y, z, t, k):
        yel = plain('e2a51c', .1, .06, .3)
        with s.at(x, y, z, t, k):
            s.box(1., .12, .4, plain('3a3d40'), y=.2); s.slab([(-.62, .5), (.12, .42), (.5, .78), (.62, .8), (.6, .86), (-.55, .92), (-.72, .86)], .52, yel, z=-.26, back=True); s.box(.3, .3, .5, yel, .36, .3); s.box(.16, .2, .2, panes(yel, '1f2f3a', 1, 1, (.12, .2)), .4, .58, .13); s.box(.14, .2, .52, panes(plain('2d2f31'), '15181a', 6, 1), .55, .22); s.blob(.24, plain('7a5f45', .5, .5, 0), -.12, .84, 0, .4, 6, 2, .45, 12, 6)
            with s.same('wh'):
                for a in (-.4, .36):
                    for q in (-.27, .27):
                        with s.at(a, .17, q, 0 if q > 0 else math.pi, tip=math.pi / 2): s.lathe([(.17, -.07), (.18, -.05), (.18, .05), (.17, .07), (.09, .07), (.08, .03), (.001, .03)], lambda c: np.where((np.hypot(c.p[:, 0] - c.p[:, 0].mean(), c.p[:, 1] - c.p[:, 1].mean()) > 99)[:, None], 0, rgb('232325')) * (1 + (noise(c.p, 40) - .5) * .5)[:, None], 16)
    truck(.8, .3, .66, .25, .55); truck(-.35, float(f(np.array([[-.15]]), np.array([[.2]]))[0, 0]) + .02, .18, 2.6, .3)
    ore = lambda c: mix(rgb('3c3a40'), rgb('b9bcc6'), step(.4, .75, fbm(c.p, 9))) * (1 + (noise(c.p, 60) - .5) * .7)[:, None]
    for x, z, h, a, b in ((-1.02, .72, .5, .25, .1), (-.88, .78, .34, -.4, .2), (-1.13, .8, .3, .45, -.2), (-.98, .86, .22, .1, .5), (-.8, .66, .26, -.55, -.3)):
        with s.at(x, .1, z, x * 9, lean=a, tip=b): s.lathe([(.075, -.1), (.082, h * .72), (.001, h)], ore, 6, METAL, True)
    s.lathe([(.28, 0), (.2, .12), (.06, .17), (.001, .17)], ore, 16, x=-.98, z=.77, mod=lambda w, t: 1 + .12 * np.sin(w * 4))


@place('19')
def charyn(s):
    red = strata(['b5623a', 'cd8152', '9c4a2c', 'd79a68', 'a9573a', 'c0714a'], 13, .3, .4); river = lambda x: .52 + .12 * np.sin(x * 3.2)
    def f(x, z): d = np.abs(z - river(x)); base = .13 * step(.06, .26, d); back = .6 * step(-.35, -.85, z) * (1 + .3 * np.sin(x * 4)); return base + back - .01
    s.land(f, 2.7, 2.1, cliff(red, 'c99562', slope=(.7, .92)), 40, 34); x = np.linspace(-1.2, 1.2, 25); z = river(x); k = .075 * np.minimum(1, (1.27 - np.abs(x)) * 8 + .3); s.grid(np.stack([np.stack([x, np.full(25, .02), z + k], -1), np.stack([x, np.full(25, .02), z - k], -1)]), lambda c: rgb('3f8f9a') * (1 + (fbm(c.p * V(1, 1, 5), 10) - .5) * .7)[:, None], GLAZE)
    def tower(x, z, r, h, seed):
        t = np.linspace(0, 1, 19); q = (1 - .5 * t ** 1.4) * (1 - .15 * (np.sin(t * h * 17 + seed) > .1)); q[-2] *= .7; q[-1] = .02
        def mod(w, t): p = np.stack(np.broadcast_arrays(np.sin(w), t * h * 1.2, np.cos(w)), -1); return 1 + (fbm(p.reshape(-1, 3) + seed * 3.1, 1.5, 3).reshape(p.shape[:2]) - .5) * 1. + .13 * np.cos(w * 4 + seed)
        s.lathe(np.c_[q * r, t * h], red, 18, x=x, y=float(f(np.array([[x]]), np.array([[z]]))[0, 0]) - .03, z=z, mod=mod)
    for i, a in enumerate(((-.78, -.12, .27, 1.05), (-.36, -.42, .27, 1.35), (.12, -.3, .25, 1.55), (.55, -.45, .28, 1.2), (.92, -.12, .24, .85), (-1.02, .25, .16, .5), (-.42, .12, .15, .62), (.42, .12, .15, .7), (.8, .28, .13, .42), (-.1, .06, .1, .42))): tower(*a, i * 2.3)
    with s.same('b'):
        for i in range(12): x = -1.05 + i * .19; s.blob(.045, leaves('6f8a45', '39502a'), x, .1, river(x) + (.17 if i % 2 else -.17), .4, 5, 1, .8, 8, 5)


@place('23')
def rig(s):
    s.drum(1.22, 1.22, .03, water('1d6787', '5fa7ad'), n=40, gloss=GLAZE); isle = blocks('8d877c', .09, .06)
    with s.at(0, .02): s.lathe([(1., 0), (.88, .12)], isle, 8, flat=True, mod=None); s.disc(.88, plain('a39c8c', .15, .15, 0), .12, 8)
    Y = .14; red, wht, yel, stl = plain('b93a22', .12, .08), plain('e4e5e2', .08, .06), plain('d9a01e', .12, .08), plain('6d7479', .15, .1)
    with s.at(.18, Y, -.12):
        s.box(.62, .16, .62, stl); s.box(.66, .02, .66, yel, y=.16); b, t, H, y0 = .25, .065, 1.62, .18; pt = lambda a, c, u: (a * (b + (t - b) * u), y0 + H * u, c * (b + (t - b) * u)); L = 8; C = ((1, 1), (1, -1), (-1, -1), (-1, 1)); lv = [0, .16, .31, .45, .58, .7, .81, .91, 1.]
        with s.same('l'):
            for a, c in C: s.beam(pt(a, c, 0), pt(a, c, 1), .028, red)
        for i in range(L):
            m = red if i % 2 else wht
            with s.same(f'x{i}'):
                for q in range(4):
                    A, B = C[q], C[(q + 1) % 4]; s.beam(pt(*A, lv[i]), pt(*B, lv[i + 1]), .014, m); s.beam(pt(*B, lv[i]), pt(*A, lv[i + 1]), .014, m); s.beam(pt(*A, lv[i + 1]), pt(*B, lv[i + 1]), .016, m)
        s.box(.17, .05, .17, yel, y=y0 + H); s.box(.1, .06, .07, stl, y=y0 + H + .05); s.beam((0, y0, 0), (0, y0 + H, 0), .02, stl); s.box(.12, .09, .12, yel, y=1.1); s.box(.2, .13, .16, panes(wht, '263746', 3, 1), .15, .18, .2)
        with s.same('pipes'):
            for i in range(5): s.beam((-.17 + i * .02, y0, -.17), (-.1 + i * .015, y0 + .95, -.1), .012, stl)
    tank = band(seams(plain('d8dbd8', .06, .05, .3), 10, 4, .25), (.86, 1, plain('b93a22')))
    with s.same('t'):
        for x, z, r, h in ((-.62, -.28, .17, .3), (-.62, .12, .17, .3)): s.lathe([(r, 0), (r, h), (r * .5, h + .05), (.001, h + .06)], tank, 22, x=x, y=Y, z=z)
    s.box(.5, .1, .16, wht, .05, Y, .48, top=stl); s.box(.34, .22, .2, panes(plain('d7d9d4'), '223643', 5, 3, (.22, .25)), -.32, Y, .46, top=plain('8a8f92')); s.drum(.11, .11, .015, plain('3f6b4c'), Y + .22, x=-.32, z=.46, n=16)
    with s.same('c'):
        for i in range(6): s.box(.13, .06, .055, plain(['b5472b', '2f6a8c', 'd7a42c'][0]), .45 + (i % 3) * .15, Y + (i // 3) * .06, .42)
    s.tube([(.55, Y, -.2), (.78, Y + .05, -.3), (.8, Y + .3, -.34), (.86, .98, -.38)], .016, stl, 6, fine=2); s.beam((.7, Y, -.4), (.84, .8, -.37), .012, stl); fire = lambda c: mix(rgb('ffe79a')[None], rgb('f2571a')[None], c.s[:, 1] * 1.1 + (fbm(c.p, 9) - .5)); s.lathe([(.012, 0), (.05, .07), (.062, .14), (.03, .26), (.001, .36)], fire, 10, x=.86, y=.98, z=-.38, mod=lambda w, t: 1 + .3 * np.sin(w * 2 + t * 7))
    s.tube([(-.62, .3, -.28), (-.3, .3, -.28), (-.2, .24, -.2)], .014, yel, 5); s.tube([(-.62, .26, .12), (-.3, .26, .1), (-.2, .24, .02)], .014, yel, 5)


@place('31', size=640)
def aisha(s):
    terra = brick('c07a45', 'a86a3c', .07, .028, .1); carve = girih('8f4f2a', 'd89a63', 'b86c3b', .085); carve2 = girih('a35f34', 'dfa56c', '8f4f2a', .06); s.box(1.75, .05, 1.75, blocks('b7a585'), top=blocks('c4b492', .12, .12)); s.box(1.5, .05, 1.5, blocks('bda983'), y=.05); Y = .1
    with s.at(0, Y): s.box(1.12, .98, 1.12, terra, top=plain('a9794c', .2, .15))
    for i in range(4):
        with s.at(0, Y, 0, i * math.pi / 2), s.same('side'):
            s.niche(.86, .98, .5, .74, .065, carve, wood('4a2d1a', .03) , carve2, z=.63); s.box(.86, .03, .08, terra, y=.98, z=.6)
            for q in (-1, 1): s.lathe([(.032, 0), (.026, .08), (.03, .48), (.038, .52)], carve2, 10, x=q * .27, z=.65)
            s.box(.9, .06, .1, band(terra, (0, 1, carve2)), y=1.01, z=.6)
            for k in range(9): s.box(.045, .05, .03, terra, -.38 + k * .095, 1.07, .62, taper=.6)
    with s.same('col'):
        for x in (-1, 1):
            for z in (-1, 1): s.lathe([(.19, 0), (.17, .06), (.15, .2), (.118, .52), (.13, .72), (.165, .93), (.19, 1.05), (.19, 1.09), (.001, 1.1)], carve, 24, x=x * .565, y=Y, z=z * .565)
    s.drum(.47, .46, .2, carve2, 1.08, n=16, flat=True); s.lathe([(.5, 1.28), (.5, 1.31), (.47, 1.32), (.02, 2.2), (.001, 2.22)], brick('b9713f', '8f5630', .045, .018), 48, mod=lambda w, t: 1 - .05 + .1 * np.abs(np.cos(w * 8)) ** .7); s.lathe([(.02, 2.19), (.035, 2.24), (.012, 2.27), (.02, 2.3), (.001, 2.36)], GOLD(), 10, METAL)


@place('33')
def dune(s):
    crest = lambda x: .2 * np.sin(x * 2.1) - .05
    def f(x, z):
        e = np.clip(1 - (np.abs(x) / 1.38) ** 2.6, 0, 1) * np.clip(1 - (np.abs(z) / 1.0) ** 2.4, 0, 1); r = z - crest(x); big = .98 * np.exp(-(np.sqrt(r * r + .0016) - .04) * np.where(r > 0, 2.35, 1.35)) * (.8 + .2 * np.cos(x * 1.4 - .3)); r2 = z - .62 - .1 * np.sin(x * 3.3 + 1); two = .2 * np.exp(-np.abs(r2) * np.where(r2 > 0, 6, 3.2)) * step(-1.2, -.2, x); y = e * (big + two) + .012 * e; k = step(.36, .2, np.hypot(x - .66, z - .6)); return y * (1 - k) + .1 * k
    def paint(c):
        g = fbm(c.p, 3); rip = np.sin((c.p[:, 2] * 1.0 + c.p[:, 0] * .35 + noise(c.p, 5) * .09) * 150); lee = step(.62, .8, c.n[:, 1]); o = mix(rgb('d9a659')[None], rgb('efc886')[None], g * .7 + c.n[:, 1] * .3); return o * (1 + rip * .06 * lee + (noise(c.p, 70) - .5) * .1)[:, None]
    s.land(f, 2.8, 2.05, paint, 66, 48); rng = np.random.default_rng(6)
    from world import yurt
    yurt(s, .66, .1, .6, .42, 'b5302c', .15)
    with s.same('sax'):
        for i in range(13):
            a = rng.uniform(0, 6.28); x, z = math.cos(a) * rng.uniform(1.02, 1.2), math.sin(a) * rng.uniform(.74, .86); h = rng.uniform(.12, .22); y = float(f(np.array([[x]]), np.array([[z]]))[0, 0])
            for q in range(4): w = q * 1.6 + i; s.tube([(x, y - .02, z), (x + math.cos(w) * h * .25, y + h * .45, z + math.sin(w) * h * .25), (x + math.cos(w) * h * .5, y + h * .8, z + math.sin(w) * h * .5)], [.012, .007, .003], plain('6b5a45', .3, .3), 4)
            for q in range(3): w = q * 2.1 + i; s.blob(h * .34, leaves('7f8f52', '4a5a34', 60), x + math.cos(w) * h * .34, y + h * .8, z + math.sin(w) * h * .34, .7, 7, 3, .7, 8, 5)


@place('35')
def mine(s):
    s.land(lambda x, z: np.maximum(0, .02 + .62 * np.clip(1 - np.hypot(x - .85, z - .38) / .5, 0, 1) + .42 * np.clip(1 - np.hypot(x - 1.02, z + .25) / .36, 0, 1)), 2.75, 2.1, lambda c: np.where((c.p[:, 1] > .035)[:, None], rgb('45403c') * (1 + (fbm(c.p * V(1, .4, 1), 12) - .5) * 1.1)[:, None], plain('77705c', .3, .25, 0, 6)(c)), 46, 38)
    br = brick('a65a3e', 'b9a894', .05, .02); red, stl = streak(plain('8f3a28', .2, .12), .4), plain('70777b', .2, .1); cor = lambda c: rgb('8a9094') * (1 + .16 * np.sin(c.q[:, 0] * 260) + (fbm(c.p, 6) - .5) * .5)[:, None]
    with s.at(-.72, 0, -.2): s.box(.86, .56, .62, panes(br, '33464f', 6, 2, (.28, .2), frame='d8d2c4')); s.gable(.86, .22, .62, cor, br, y=.56, eave=.03); s.box(.34, .3, .3, panes(br, '33464f', 3, 1, (.28, .2)), .1, 0, .42, top=cor); s.lathe([(.06, 0), (.045, 1.15), (.055, 1.17), (.055, 1.2)], band(brick('a4583c', 'b9a894', .05, .02), (.86, .92, plain('dcd8cc')), (.7, .76, plain('dcd8cc'))), 14, x=-.34, z=-.42)
    # head frame
    T = 1.62; leg = ((.02, .26), (.02, -.26), (.5, .26), (.5, -.26)); up = lambda x, z, u: (x + (.26 - x) * .45 * u, T * u, z * (1 - .42 * u))
    with s.same('leg'):
        for x, z in leg: s.beam(up(x, z, 0), up(x, z, 1), .045, red)
    lv = [0, .2, .4, .6, .8, 1]
    for i in range(5):
        with s.same(f'b{i}'):
            for (a, b) in ((0, 1), (1, 3), (3, 2), (2, 0)): A, B = leg[a], leg[b]; s.beam(up(*A, lv[i]), up(*B, lv[i + 1]), .018, red); s.beam(up(*B, lv[i]), up(*A, lv[i + 1]), .018, red); s.beam(up(*A, lv[i + 1]), up(*B, lv[i + 1]), .022, red)
    with s.same('st'):
        for q in (-1, 1): s.beam((-.42, .45, q * .2), (.2, T, q * .13), .045, red)
    for i in range(1, 6): u = i / 6; s.beam((-.42 + .62 * u, .45 + (T - .45) * u, .2 - .07 * u), (-.42 + .62 * u, .45 + (T - .45) * u, -.2 + .07 * u), .02, red)
    s.box(.44, .035, .42, stl, .27, T); s.box(.4, .03, .4, cor, .27, T + .5); [s.beam((.27 + a * .18, T, b * .17), (.27 + a * .18, T + .5, b * .17), .02, red) for a in (-1, 1) for b in (-1, 1)]
    with s.same('wheel'):
        for q in (-.09, .09):
            with s.at(.27, T + .26, q):
                w = np.linspace(0, 2 * math.pi, 29); s.tube(np.c_[np.cos(w) * .2, np.sin(w) * .2, 0 * w], .018, stl, 5)
                for k in range(8): s.beam((0, 0, 0), (math.cos(k * .785) * .2, math.sin(k * .785) * .2, 0), .009, stl)
    for q in (-.09, .09): s.beam((.12, T + .4, q), (-.62, .5, q * .8), .006, plain('2b2b2b'))
    s.tube([(.4, .35, .1), (.86, .72, .38)], .05, cor, 6); s.box(.3, .3, .26, panes(cor, '33464f', 3, 1), .42, .2, .1); rng = np.random.default_rng(1); coal = lambda c: rgb('232326') * (1 + (fbm(c.p, 14) - .5) * 1.4)[:, None]
    with s.same('coal'):
        for i in range(12): s.blob(rng.uniform(.03, .07), coal, rng.uniform(.0, .55), .03, rng.uniform(.5, .85), .5, 4, 2, .8, 7, 5, GLAZE)
    for i in range(3):
        with s.at(-.95 + i * .36, .06, .72), s.same('wagon'): s.box(.3, .13, .17, streak(plain('4b5a5e', .15), .5), y=.05, taper=(1.06, 1.1), top=coal); s.box(.26, .03, .1, plain('2a2a2a'), y=.02); [s.ball(.03, plain('2a2a2a'), a, .02, .07, 8, 4) for a in (-.09, .09)]
    for q in (.65, .79): s.beam((-1.2, .045, q), (.0, .045, q), .012, plain('6a5a4c'))


@place('39')
def wheat(s):
    s.land(lambda x, z: .03 + .02 * np.sin(x * 2) * np.cos(z * 2) - .03 * (np.hypot(x / 1.35, z / 1.02) > .97), 2.75, 2.1, lambda c: mix(plain('8a6b3c', .3, .3, 0, 8)(c), rgb('c79a3f')[None], step(.35, .65, fbm(c.p, 6))), 30, 24); gold = lambda c: mix(rgb('8d6a2a')[None], rgb('e9bf5b')[None], c.s[:, 1] * 1.15 + (noise(c.p, 50) - .5) * .4)
    crop = lambda x, z: .2 + .035 * noise(np.stack([x.ravel() * 9, z.ravel() * 9, 0 * x.ravel()], -1)).reshape(x.shape) + .02 * np.sin(x * 40) * np.sin(z * 31)
    top = lambda c: mix(rgb('a97c30')[None], rgb('f0cb6d')[None], noise(c.p * V(1, .4, 1), 42) * .8 + noise(c.p, 90) * .5 - .15) * (1 - .45 * step(.2, 0, np.abs((c.p[:, 0] * 11) % 1 - .5)))[:, None]
    def plot(x0, x1, z0, z1):
        n, m = 26, 16; X, Z = np.meshgrid(np.linspace(x0, x1, n + 1), np.linspace(z1, z0, m + 1)); Y = crop(X, Z); s.grid(np.stack([X, Y, Z], -1), top)
        for a, b, c, d in ((x0, z1, x1, z1), (x1, z1, x1, z0), (x1, z0, x0, z0), (x0, z0, x0, z1)): u = np.linspace(0, 1, 26); X, Z = a + (c - a) * u, b + (d - b) * u; s.grid(np.stack([np.stack([X, 0 * X, Z], -1), np.stack([X, crop(X, Z), Z], -1)]), gold)
    plot(-1.02, .28, -.3, .42); plot(-.72, .62, .5, .82); rng = np.random.default_rng(3)
    with s.same('ear'):
        for i in range(80):
            x, z = rng.uniform(-1., .26), rng.uniform(-.28, .4) if i % 3 else .41; h = rng.uniform(.2, .29); a = rng.uniform(-.25, .25)
            with s.at(x, 0, z, rng.uniform(0, 6), lean=a): s.beam((0, .1, 0), (0, h, 0), .005, plain('c99f45')); s.lathe([(.003, h - .02), (.013, h + .01), (.011, h + .05), (.002, h + .09)], plain('e3b655', .2, .3), 4)
    con = seams(plain('c9c6bd', .1, .08, .2), 4, 9, .25); s.box(.3, .95, .3, panes(con, '39464e', 2, 7, (.36, .34)), .52, .02, -.62); s.box(.34, .1, .34, plain('9aa3a8'), .52, .97, -.62)
    with s.same('silo'):
        for i in range(8): s.lathe([(.115, 0), (.115, .66), (.05, .74), (.001, .75)], con, 16, x=.28 - (i // 2) * .225, y=.02, z=-.73 + (i % 2) * .22)
    s.box(.92, .07, .1, plain('8b9599'), -.06, .78, -.62, top=plain('727b80'))
    with s.at(.68, .04, .12, -.12, .52):
        g, k = plain('b5231c', .1, .06), plain('202224'); s.box(.62, .34, .42, g, .05, .2, taper=(.95, .92)); s.box(.4, .13, .46, plain('8f1c17'), .14, .54, taper=(1.12, 1.1)); s.box(.2, .3, .36, panes(g, '1d3947', 1, 1, (.08, .12)), -.34, .36, taper=.92); s.box(.24, .16, 1.15, seams(plain('c9b53a'), 10, 1), -.62, .06); s.beam((-.4, .3, 0), (-.6, .16, 0), .12, g); s.beam((.1, .66, .2), (.05, .74, .72), .06, g)
        with s.at(-.68, .22, 0, tip=0):
            for q in range(5): a = q * 1.256; s.beam((math.cos(a) * .12, math.sin(a) * .12, -.55), (math.cos(a) * .12, math.sin(a) * .12, .55), .018, plain('d9b23a'))
        for x, r in ((-.22, .2), (.36, .13)):
            for q in (-1, 1):
                with s.at(x, r, q * .24, 0 if q > 0 else math.pi, tip=math.pi / 2): s.lathe([(r, -.06), (r, .05), (r * .6, .06), (r * .5, .02), (.001, .03)], lambda c: rgb('26262a') * (1 + (noise(c.p, 40) - .5) * .5)[:, None], 16)


@place('43')
def soyuz(s):
    con = plain('9c9a92', .15, .12); s.box(2.1, .1, 1.5, blocks('a19d92', .2, .1), top=seams(con, 7, 5, .3)); s.drum(.36, .36, .002, plain('26241f', .3, .3, 0), .1, n=28); w = np.linspace(0, 2 * math.pi, 33); s.tube(np.c_[np.sin(w) * .37, np.full(33, .11), np.cos(w) * .37], .025, plain('c78f2a'), 5)
    body = lambda c: mix(mix(rgb('5d655c')[None], rgb('e7eaea')[None], step(.0, .5, fbm(c.p * V(1, .3, 1), 6) - .28)), rgb('b9632a')[None], 0 * c.s[:, 0]) * (1 - .3 * step(.03, .01, np.abs((c.p[:, 1] * 5.5) % 1 - .5)))[:, None]; frost = seams(body, 4, 3, .2); K = 2.2 / 51 * 1.0; grey, wht, org = plain('6c736c', .15, .08, 0), plain('eceeed', .06, .04, 0), plain('b4602c', .2, .1, 0)
    with s.at(0, .17):
        s.lathe([(.062, 0), (.062, .75), (.088, .98), (.088, 1.16), (.07, 1.17)], frost, 24); s.lathe([(.072, 1.17), (.072, 1.21)], plain('3b3f3e', .2, .2, 0), 16); s.lathe([(.08, 1.21), (.08, 1.52), (.088, 1.53)], band(seams(wht, 4, 2, .25), (0, .12, org)), 24); s.lathe([(.088, 1.53), (.092, 1.58), (.092, 1.84), (.06, 1.97), (.03, 2.02)], band(wht, (.3, .38, plain('2a6fae')), (.38, .44, plain('d8322a'))), 24); s.lathe([(.022, 2.02), (.016, 2.05), (.016, 2.16), (.024, 2.17), (.018, 2.21), (.001, 2.26)], wht, 12)
        for i in s.ring(4, .125, math.pi / 4):
            with s.same('boost'):
                with s.at(tip=-.055): s.lathe([(.082, 0), (.086, .02), (.082, .3), (.03, .8), (.001, .86)], band(frost, (0, .16, org), (.16, .2, grey)), 18)
                for a, b in ((.034, .034), (-.034, .034), (.034, -.034), (-.034, -.034)): s.lathe([(.03, -.055), (.014, 0)], plain('7a4a2c', .2, .2, 0), 8, METAL, x=a, z=b)
                s.beam((0, .02, .08), (0, .1, .11), .008, grey)
        with s.same('core'):
            for a, b in ((.026, .026), (-.026, .026), (.026, -.026), (-.026, -.026)): s.lathe([(.024, -.055), (.012, 0)], plain('7a4a2c', .2, .2, 0), 8, METAL, x=a, z=b)
    grn, yel = plain('5d6f62', .15, .1), plain('caa032', .12, .08)
    for i in s.ring(4, .0, 0):
        with s.same('arm'):
            for q in (-.05, .05): s.beam((q, .1, .52), (q * .6, 1.0, .2), .026, grn)
            for k in range(6): u, v = k / 6, (k + 1) / 6; p = lambda u, q: (q * (1 - .4 * u), .1 + .9 * u, .52 - .32 * u); s.beam(p(u, -.05), p(v, .05), .012, grn); s.beam(p(v, -.05), p(v, .05), .012, grn)
            s.box(.13, .1, .16, yel, y=.1, z=.6); s.box(.12, .03, .1, yel, y=1.0, z=.17)
    for q in (-1, 1):
        def P(a, c, u): return (q * .62 + a * .085, .1 + 1.62 * u, c * .085)
        with s.same('tow'):
            C = ((1, 1), (1, -1), (-1, -1), (-1, 1)); [s.beam(P(a, c, 0), P(a, c, 1), .018, grn) for a, c in C]
            for k in range(9):
                for j in range(4): s.beam(P(*C[j], k / 9), P(*C[(j + 1) % 4], (k + 1) / 9), .01, grn); s.beam(P(*C[j], (k + 1) / 9), P(*C[(j + 1) % 4], (k + 1) / 9), .012, yel)
        for y in (.7, 1.12, 1.5): s.box(.42, .025, .1, yel, q * .36, y); s.box(.42, .05, .008, grn, q * .36, y + .02, .05)
    for x in (-.88, .88): s.lathe([(.022, .1), (.008, 1.95)], stripes('c23a24', 'e9e7e0', 5, vertical=True, soft=.03), 6, x=x, z=-.6)
    with s.same('tank'):
        for i in range(3): s.ball(.1, plain('dcdfdd', .06, .05), -.75 + i * .24, .2, -.55, 16, 8)
    s.box(.4, .16, .24, panes(plain('b8b4a6'), '2c3d48', 5, 1), .72, .1, .52, top=plain('8a8a82'))


@place('47')
def bozjyra(s):
    chalk = lambda c: strata(['f0e7d3', 'e6d8bd', 'f6f0e2', 'ddcbaa', 'efe2ca'], 15, .25, .22)(c) * (1 - .22 * step(.5, .72, fbm(c.p * V(1, .12, 1), 15)))[:, None]
    def f(x, z):
        r = np.hypot(x / 1.3, z / 1.02); g = noise(np.stack([x.ravel() * 7, z.ravel() * 7, 0 * x.ravel()], -1)).reshape(x.shape); skirt = lambda a, b, h, k: h * np.exp(-np.hypot(x - a, (z - b) * 1.1) * k); gully = 1 - .25 * np.abs(np.sin(np.arctan2(z, x) * 13)); return np.maximum(0, (.03 + (skirt(-.32, -.02, .75, 3.6) + skirt(.34, .04, .7, 3.6)) * gully + .02 * g) * np.clip((1 - r) * 6, 0, 1))
    s.land(f, 2.7, 2.15, cliff(chalk, 'dccba6', slope=(.72, .95)), 60, 50)
    def fang(x, z, r, h, seed, lean):
        t = np.linspace(0, 1, 24); q = (1 - t ** 1.25 * .9) * (1 + .12 * np.exp(-((t - .4) / .1) ** 2)) * (1 - .06 * ((t * 7) % 1)); q[-1] = .02
        def mod(w, t): p = np.stack(np.broadcast_arrays(np.sin(w), t * 1.4, np.cos(w)), -1); return (1 + (fbm(p.reshape(-1, 3) + seed, 1.9, 3).reshape(p.shape[:2]) - .5) * .9 + .12 * np.cos(w * 9 + seed)) * (1 - .38 * np.abs(np.cos(w)))
        with s.at(x, .1, z, lean=lean): s.lathe(np.c_[q * r, t * h], chalk, 26, mod=mod)
    fang(-.36, -.02, .46, 1.62, 3, .05); fang(.4, .04, .43, 1.42, 9, -.05)
    def mesa(x, z, r, h, seed, sz=.7):
        t = np.array([0, .25, .45, .55, .95, 1.]); q = np.array([1.35, 1.1, .92, .8, .74, .72])
        def mod(w, t): p = np.stack(np.broadcast_arrays(np.sin(w) * 1.4, 0 * t, np.cos(w) * 1.4), -1); return 1 + (fbm(p.reshape(-1, 3) + seed, 1.3, 3).reshape(p.shape[:2]) - .5) * 1. + .05 * np.cos(w * 17)
        with s.at(x, 0, z, k=(1, 1, sz)): s.lathe(np.c_[q * r, t * h], chalk, 40, mod=mod); s.lathe([(.72 * r, h), (.001, h + .01)], plain('e3d3b0', .15, .15, 0), 40, mod=lambda w, t: mod(w, t))
    mesa(-.95, -.42, .26, .62, 4); mesa(.98, -.4, .24, .55, 6); mesa(0, -.72, .34, .48, 8, .5); mesa(-1.02, .32, .13, .22, 2)


@place('55')
def pavlodar(s):
    w = streak(plain('eef0ee', .05, .04, .12), .08); blue = seams(plain('2a86c2', .1, .05, 0), 24, 9, .3); s.lathe([(1.22, 0), (1.22, .04)], blocks('b9b7b0'), 8, flat=True); s.disc(1.22, seams(plain('c7c3b8', .1, .1, 0), 9, 9, .2), .04, 8); s.lathe([(.98, .04), (.95, .1)], blocks('c9c8c2'), 8, flat=True); s.disc(.95, plain('cfccc4', .08, .08, 0), .1, 8); hall = panes(w, '1f4d70', 5, 1, (.27, .16), True, 'cfd8dc')
    s.lathe([(.68, .1), (.66, .66)], hall, 8, flat=True, one=False); s.lathe([(.7, .66), (.7, .71)], w, 8, flat=True); s.disc(.7, plain('d9dcda'), .71, 8)
    for i in range(4):
        with s.at(0, .1, 0, i * math.pi / 2), s.same('iw'): s.niche(.5, .72, .3, .54, .1, w, plain('1f5f8d', .1), girih('2a7fb8', 'f1f4f4', '15517d', .07), z=.78); s.box(.5, .72, .1, w, z=.625); s.box(.42, .03, .1, plain('2a7fb8'), y=.72, z=.73); [s.box(.05, .8, .05, w, q * .25, 0, .77) for q in (-1, 1)]
    s.lathe([(.56, .71), (.54, .86)], panes(w, '1f4d70', 24, 1, (.24, .2), True), 40); s.lathe([(.57, .86), (.55, .9), (.545, 1.02), (.47, 1.24), (.33, 1.43), (.16, 1.57), (.05, 1.64), (.001, 1.65)], blue, 40, GLAZE, mod=ribs(16, .05)); cr = GOLD(); s.lathe([(.05, 1.63), (.02, 1.68), (.034, 1.72), (.01, 1.76), (.007, 1.84)], cr, 10, METAL); a = np.linspace(.6, 5.7, 13); s.tube(np.c_[np.sin(a) * .035, 1.875 + np.cos(a) * -.035 * -1, 0 * a], [.002, .008, .002], cr, 5, METAL)
    with s.same('min'):
        for x in (-1, 1):
            for z in (-1, 1): s.lathe([(.075, .04), (.07, .3), (.052, .32), (.046, 1.16), (.078, 1.2), (.078, 1.24), (.046, 1.245), (.043, 1.52), (.066, 1.55), (.066, 1.58), (.034, 1.585), (.034, 1.7), (.05, 1.71), (.028, 1.86), (.002, 2.06)], band(w, (.86, 1, plain('2a86c2', .1)), (.55, .565, plain('2a86c2'))), 14, x=x * .74, z=z * .74)


@place('59')
def birch(s):
    s.land(lambda x, z: .05 + .03 * np.sin(x * 4) * np.cos(z * 3) - .05 * (np.hypot(x / 1.3, z / .98) > .96), 2.6, 2., lambda c: mix(plain('5f7f35', .4, .35, 0, 9)(c), rgb('b9a04a')[None], step(.55, .75, fbm(c.p, 7)) * .5), 30, 24)
    bark = lambda c: mix(rgb('eceae2') * (1 + (noise(c.p, 30) - .5) * .16)[:, None], rgb('27251f'), np.maximum(step(.6, .72, noise(c.p * V(.5, 3.2, .5), 26)), step(.16, .0, c.p[:, 1]) * step(.3, .6, noise(c.p, 24)))); rng = np.random.default_rng(12); spots = [(-.72, -.1, 1.75), (-.28, -.42, 2.05), (.2, -.12, 1.95), (.66, -.38, 1.8), (.95, .08, 1.45), (-1.02, .28, 1.3), (-.35, .38, 1.5), (.45, .42, 1.35), (0, -.75, 1.6), (-.75, -.6, 1.5)]
    for i, (x, z, h) in enumerate(spots):
        lf = leaves(['8aa83f', 'a3b048', '739a3c'][i % 3], ['3c5a1f', '5a6424', '34541f'][i % 3], 30)
        with s.same('tr'): s.tube([(x, 0, z), (x + .015, h * .3, z + .01), (x - .01, h * .65, z), (x + .01, h * .95, z)], [.034, .027, .018, .006], bark, 8, fine=2)
        for q in range(4): a = q * 1.7 + i; y = h * (.42 + q * .11); s.tube([(x, y, z), (x + math.cos(a) * .1, y + .1, z + math.sin(a) * .1)], [.009, .004], bark, 4)
        with s.same(f'l{i % 3}'):
            for q in range(9):
                a = q * 2.4 + i; u = q / 8; r = h * .1 * math.sin(math.pi * (.2 + .72 * u)); s.blob(h * (.12 - .05 * u), lf, x + math.cos(a) * r, h * (.46 + .54 * u), z + math.sin(a) * r, .75, 6, q * 3 + i, 1.15, 9, 6)
    with s.same('gr'):
        for i in range(26): a, r = rng.uniform(0, 6.28), rng.uniform(.3, 1.); s.blob(.05, leaves('7f9a3c', '45601f', 60), math.cos(a) * r * 1.15, .05, math.sin(a) * r * .85, .8, 7, i % 4, .8, 7, 4)


@place('61', size=768)
def yasawi(s):
    tan = brick('d0a56b', 'b9905a', .075, .03, .09); ban = banna('cda268', '1b7f9c', '1d4f8f', .1); rib = band(girih('17688f', 'e9e6d6', '1d9aa6', .06), (.0, .12, glaze('123f78')), (.88, 1, glaze('123f78'))); s.box(2.05, .035, 1.98, blocks('c2ad88', .1, .06), top=blocks('cdb994', .11, .11, .06, .25), z=-.02); Y = .035
    # body
    with s.at(0, Y, -.17):
        s.box(1.26, .78, 1.42, band(ban, (0, .09, blocks('b99a6c')), (.86, .98, rib)), top=plain('b9925f', .2, .15))
        for t in (math.pi / 2, -math.pi / 2, math.pi):
            with s.at(turn=t): d, w = (.63, 1.42) if t != math.pi else (.71, 1.26); [s.niche(.2, .5, .13, .34, .035, ban, girih('17688f', 'e9e6d6', '1d9aa6', .05), y0=.0, x=x, y=.12, z=d + .037) for x in ((-.5, -.17, .17, .5) if w > 1.3 else (-.42, 0, .42))]
        with s.same('par'):
            for x in (-.6, .6): s.box(.05, .05, 1.36, tan, x, .78)
    # portal: bare brick, never finished
    with s.at(0, Y, .6):
        s.box(1.08, 1.24, .07, tan, z=-.185, top=plain('a98252', .25, .2)); s.niche(1.08, 1.24, .62, 1.06, .27, tan, tan, tan, z=.125)
        with s.at(0, 0, -.15): s.niche(.6, .72, .24, .44, .05, girih('17688f', 'e4dcc4', '1d9aa6', .06), wood('6a4424', .03), tan, z=.057)
        with s.same('wood'):
            for i in range(4): s.beam((-.31, .5 + i * .13, .08), (.31, .5 + i * .13, .08), .014, plain('6b4b2c')) if i < 3 else None
        for q in (-1, 1):
            s.lathe([(.17, 0), (.165, .06), (.15, .1), (.128, 1.22), (.128, 1.26), (.118, 1.27), (.112, 1.38), (.001, 1.38)], tan, 24, x=q * .58, z=.03)
            with s.same('st'):
                for k in range(5): s.box(.02, .035, .012, plain('4a321c'), q * .58 + math.sin(k * .7 - 1.4) * .128, .98, .03 + math.cos(k * .7 - 1.4) * .128, turn=k * .7 - 1.4)
        s.box(.9, .06, .1, tan, y=1.24, z=-.1)
    # great dome, 18 metres wide, and the ribbed one over the tomb
    with s.at(0, Y + .78, -.12): s.drum(.36, .35, .2, band(ban, (.55, 1, rib)), n=36, top=False); s.lathe([(.365, .2), (.38, .22), (.385, .32), (.36, .45), (.29, .58), (.17, .68), (.06, .73), (.001, .74)], TURQ, 40, GLAZE); s.lathe([(.03, .73), (.012, .77), (.022, .8), (.008, .83), (.004, .9)], GOLD(), 8, METAL)
    with s.at(0, Y + .78, -.67): s.drum(.19, .185, .22, band(girih('1d4f8f', 'e9e6d6', '1d9aa6', .05), (.0, .1, glaze('123f78'))), n=30, top=False); s.lathe([(.18, .22), (.205, .25), (.21, .33), (.195, .42), (.14, .53), (.06, .6), (.001, .63)], TURQ, 64, GLAZE, mod=ribs(32, .09)); s.lathe([(.02, .62), (.008, .66), (.015, .69), (.003, .76)], GOLD(), 8, METAL)
    with s.same('sm'):
        for x, z in ((-.42, -.6), (.42, -.6), (-.44, .1), (.44, .1)): s.ball(.09, tan, x, Y + .77, z, 14, 6, .8, lo=0)


@place('62', size=640)
def jochi(s):
    red = brick('b5683f', 'c58f64', .075, .03, .1); l = brick('c67f52', 'b07c56', .075, .03, .09); t = glaze('1d8ea2', .2, .02); s.box(1.75, .04, 1.75, blocks('bfa986', .12, .06), top=blocks('cbb793', .12, .12, .06, .25)); Y = .04
    with s.at(0, Y, -.1):
        s.box(1.02, .74, 1.12, red, top=plain('a5714a', .2, .2)); s.box(1.05, .035, 1.15, l, y=.74)
        for q in (-1, 1):
            with s.at(turn=q * math.pi / 2), s.same('sn'): [s.niche(.34, .62, .2, .42, .04, l, red, l, x=x, y=.04, z=.552) for x in (-.27, .27)]
    with s.at(0, Y, .52):
        s.box(1.1, 1.08, .05, red, z=-.165); s.niche(1.1, 1.08, .54, .84, .19, l, red, red, z=.055)
        with s.at(z=-.13): s.niche(.52, .6, .2, .38, .03, l, wood('57341c', .03), red, z=.027)
        fr = girih('1d8ea2', 'e6d9bd', '1a5c8c', .05); s.box(.96, .07, .012, fr, y=.94, z=.055); [s.box(.07, .9, .012, fr, q * .45, .03, .055) for q in (-1, 1)]; [s.lathe([(.05, 0), (.044, 1.08), (.052, 1.1), (.052, 1.13), (.001, 1.13)], l, 12, x=q * .55, z=.04) for q in (-1, 1)]
    a = np.arange(68) / 68 * 2 * math.pi; n = 17; star = lambda k: np.c_[np.sin(a) * k, np.cos(a) * k] * (1 - .13 * np.abs(((a * n / 2 / math.pi) % 1) * 2 - 1))[:, None]
    with s.at(0, Y + .775, -.1):
        p = star(.44)[::-1]; c = np.r_[p, p[:1]]; s.grid([np.c_[c[:, 0], 0 * c[:, 0], c[:, 1]], np.c_[c[:, 0], 0 * c[:, 0] + .32, c[:, 1]]], band(red, (.78, .95, t)), 0, True, flip=True); top = np.r_[[[0, 0]], p]; s.add(np.c_[top[:, 0], np.full(len(top), .32), top[:, 1]], top, [(0, 1 + (i + 1) % 68, 1 + i) for i in range(68)], l)
        s.lathe([(.36, .32), (.375, .37), (.375, .46), (.335, .6), (.25, .73), (.13, .83), (.04, .88), (.001, .89)], t, 36, GLAZE); s.lathe([(.022, .86), (.009, .9), (.018, .93), (.003, 1.0)], GOLD(), 8, METAL)


def ridged(x, z, k, seed): p = np.stack([x.ravel() * k + seed, z.ravel() * k, 0 * x.ravel()], -1); o = sum((1 - np.abs(noise(p, 2 ** i) * 2 - 1)) ** 2 * .5 ** i for i in range(5)) / sum(.5 ** i for i in range(5)); return o.reshape(x.shape)


@place('63')
def belukha(s):
    def f(x, z):
        pk = lambda a, b, h, k: h * np.exp(-((np.hypot((x - a), (z - b) * 1.1) + .0) * k * .88) ** 1.55); m = np.maximum.reduce([pk(-.36, -.22, 1.75, 2.1), pk(.42, -.26, 1.6, 2.2), pk(-1., -.2, .8, 2.9), pk(1.02, -.12, .75, 3.), pk(.03, -.3, 1.15, 1.9)]); e = np.clip((1 - np.hypot(x / 1.34, z / 1.04)) * 5, 0, 1); return (m * (.62 + .62 * ridged(x, z, 2.6, 3.3)) + .05 * ridged(x, z, 5, 1)) * e
    s.land(f, 2.8, 2.2, cliff('6c6a6b', '557040', 'f4f8fc', .62, (.6, .85), (.12, .34)), 68, 54); rng = np.random.default_rng(8)
    with s.same('p'):
        for i in range(46):
            x, z = rng.uniform(-1.2, 1.2), rng.uniform(.3, .95); y = float(f(np.array([[x]]), np.array([[z]]))[0, 0])
            if (x / 1.25) ** 2 + (z / .95) ** 2 < 1 and y < .42: s.pine(x, z, rng.uniform(.16, .28), y - .015, leaves('41653c', '142817'))


@place('10', size=640)
def abai(s):
    w = streak(blocks('f0e9d8', .1, .05, .04, .13, .1), .15); w2 = blocks('e2d7bf', .1, .05, .05, .18); dark = plain('3a3128', .2, .1); s.box(2.5, .06, 1.5, w2, top=seams(plain('cbbfa6', .1, .1), 14, 9, .2)); s.box(2.24, .16, 1.16, band(w2, (.75, 1, w)), y=.06, top=seams(plain('ddd3bd', .08, .08), 12, 6, .2)); Y = .22
    for i in range(5): s.box(.62 - i * .0, .032, .05, w2, 0, .06 + i * .032 - .0, .76 - i * .045)
    for x, h, k in ((-.6, 1.78, 1.), (.6, 1.55, .92)):
        with s.at(x, Y, 0, k=(k, h / 1.78, k)):
            s.lathe([(.43, 0), (.43, .07), (.4, .08)], w2, 32); s.lathe([(.38, .08), (.37, .42), (.31, .8), (.235, 1.14), (.17, 1.4), (.12, 1.58)], w, 96, mod=lambda a, t: 1 - .055 + .11 * (np.abs(np.cos(a * 6)) > .55)); s.lathe([(.14, 1.58), (.14, 1.61), (.105, 1.62), (.085, 1.68), (.035, 1.75), (.001, 1.78)], w2, 24)
            for i in s.ring(4, 0):
                with s.same('d'): s.niche(.3, .56, .17, .42, .07, w, dark, w2, y=.08, z=.45); [s.box(.05, .56, .1, w2, q * .16, .08, .42) for q in (-1, 1)]; s.box(.37, .045, .12, w2, y=.64, z=.42)
            for i in s.ring(12, 0, math.pi / 12):
                with s.same('sl'): [s.box(.022, .1, .02, dark, 0, y, r) for y, r in ((.74, .305), (.98, .254), (1.2, .204))]
    with s.at(0, Y): s.box(.5, .2, .46, w, top=w2); s.niche(.5, .2, .2, .16, .03, w, dark, w2, z=.262); s.box(.34, .035, .3, plain('8a8578', .1), y=.2); s.lathe([(.12, .235), (.11, .3), (.13, .32), (.001, .33)], w2, 8, flat=True)


def antelope(s, k, horns, low):
    """A saiga: a big soft nose, thin legs, ringed amber horns of the male. Looks to +x, one unit is a metre."""
    import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../beasts'); from clay import Clay, simplify
    c = Clay((-.62, -.02, 0), (1., 1.12, .24), .011); a, h = (V(.52, .50, 0), V(.60, .33, 0)) if low else (V(.47, .78, 0), V(.545, .835, 0)); d = V(.52, -.85, 0) if low else V(.80, -.60, 0); e = V(-d[1], d[0], 0); at = lambda u, v, z=0: tuple(h + d * u + e * v + V(0, 0, z)); w = -58 if low else -40
    c.ell('b', (0, .585, 0), (.36, .165, .138), k=.05).ell('b', (.22, .575, 0), (.17, .178, .115), k=.06).ell('b', (-.27, .62, 0), (.165, .145, .118), k=.06).ell('b', (-.02, .515, 0), (.26, .12, .118), k=.05).cone('b', (.27, .66, 0), a, .115, .068, .8, k=.07).cone('b', a, h, .068, .062, .85, k=.04)
    c.ell('b', at(.02, .0), (.088, .074, .056), w, k=.03).cone('b', at(.05, -.005), at(.2, -.01), .058, .046, .85, k=.03).ell('b', at(.19, .034), (.082, .064, .054), w - 22, k=.03).ell('b', at(.255, -.004), (.044, .062, .05), w, k=.025).ell('b', at(.292, -.022, .021), (.018, .024, .016), w, k=.01, cut=True)
    c.ell('b', at(.05, .034, .05), (.016, .013, .012), k=.008).cone('b', at(-.045, .03, .045), at(-.1, .055, .125), .024, .012, k=.015).cone('b', (-.42, .66, 0), (-.475, .57, 0), .026, .012, k=.03)
    c.cone('b', (.25, .53, .068), (.262, .27, .066), .056, .021, .8, k=.04).ell('b', (.264, .262, .066), (.024, .03, .022), k=.01).cone('b', (.264, .26, .066), (.258, .065, .066), .0165, .0125, k=.01).ell('b', (.27, .028, .066), (.032, .028, .02), k=.01)
    c.ell('b', (-.29, .52, .078), (.125, .15, .058), 12, k=.04).cone('b', (-.27, .43, .08), (-.375, .285, .076), .06, .022, .8, k=.04).ell('b', (-.378, .275, .076), (.027, .032, .021), k=.01).cone('b', (-.375, .27, .076), (-.345, .065, .076), .0175, .0125, k=.01).ell('b', (-.332, .028, .076), (.032, .028, .02), k=.01)
    v, t = c.mesh(); v, t = simplify(v, t, 2600); base = s.m[1, 3]
    def coat(q):
        y = (q.p[:, 1] - base) / k; o = mix(rgb('c99a60')[None], rgb('f1e4cc')[None], step(.1, -.45, q.n[:, 1]) * step(.35, .5, y) + step(.42, .2, y) * .75); back = step(.6, .72, y) * step(.2, .9, q.n[:, 1]); o = mix(o, rgb('a9763f'), back * .55); o = mix(o, rgb('3a2d24'), step(.055, .03, y)); return o * (1 + (noise(q.p * V(1, 2.5, 2.5), 60) - .5) * .28 + (fbm(q.p, 7) - .5) * .25)[:, None]
    s.solid(v, t, coat); eye = plain('140e0a', 0, 0, 0)
    for z in (-1, 1):
        s.ball(.0125, eye, *at(.05, .037, .056 * z), 8, 6, gloss=GLAZE)
        if horns: s.tube([at(-.01, .05, .03 * z), at(-.05, .14, .055 * z), at(-.075, .23, .085 * z), at(-.05, .32, .07 * z), at(-.02, .37, .05 * z)], [.0165, .015, .012, .008, .003], lambda q: mix(rgb('d8a860')[None], rgb('8a5a2c')[None], (np.sin(q.s[:, 1] * 85) > .2) * step(.95, .5, q.s[:, 1]) * .8), 8, GLAZE, fine=5)


@place('27')
def saiga(s):
    f = lambda x, z: .05 + .035 * np.sin(x * 3) * np.cos(z * 2.6) - .055 * (np.hypot(x / 1.3, z / .98) > .96); s.land(f, 2.65, 2.05, lambda c: mix(plain('a59a55', .35, .35, 0, 8)(c), rgb('7f7a3c')[None], step(.45, .7, fbm(c.p, 6)) * .7), 28, 22)
    for x, z, t, k, m, low in ((-.12, .1, .3, 1.28, True, False), (.42, -.52, -.35, 1.05, False, True), (-.68, -.5, .1, .95, False, False)):
        with s.at(x, float(f(x, z)) + .0, z, t, k): antelope(s, k, m, low)
    rng = np.random.default_rng(5); straw = lambda c: mix(rgb('8a7c3a')[None], rgb('e6d9a6')[None], c.s[:, 1])
    with s.same('g'):
        for i in range(70):
            a, r = rng.uniform(0, 6.28), rng.uniform(.35, 1.12) ** .7; x, z = math.cos(a) * r * 1.15, math.sin(a) * r * .86
            for q in range(3): b = q * 2.1 + i; h = rng.uniform(.12, .26); y = float(f(x, z)); s.tube([(x, y - .01, z), (x + math.cos(b) * h * .16, y + h * .6, z + math.sin(b) * h * .16), (x + math.cos(b) * h * .5, y + h, z + math.sin(b) * h * .5)], [.006, .005, .001], straw, 3)
