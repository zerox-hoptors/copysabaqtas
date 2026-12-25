"""Horse, 1.5 m at the withers, facing +x, standing square on y = 0. Sizes follow a stocky steppe riding horse."""
import sys, os, json, numpy as np
from scipy import ndimage
sys.path.insert(0, os.path.dirname(__file__))
from clay import *

SIDES = ['scap', 'arm', 'fore', 'fcan', 'fpas', 'thigh', 'gask', 'hcan', 'hpas']
BONES = ['body', 'neck', 'neck2', 'head'] + [b + s for b in SIDES for s in 'LR']


def hoof(cx, cz):
    def fn(x, y, z):
        c = cx + (.045 - y) * .55; r = .06 + (.045 - y) * .34
        d = (np.sqrt(((x - c) / 1.12) ** 2 + (z - cz) ** 2) - r) * .9
        return np.maximum(np.maximum(d, -y), y - .082 - (cx - x) * .28 * -1 - .0)
    return fn


def sculpt(step=.0085):
    c = Clay((-1.0, -.03, 0), (1.52, 2.1, .42), step)
    # Trunk
    c.ell('body', (.10, 1.135, 0), (.50, .325, .262), k=.05).ell('body', (.40, 1.15, 0), (.27, .325, .215), k=.08).ell('body', (-.24, 1.15, 0), (.42, .275, .25), 4, k=.08)
    c.cone('body', (.10, 1.355, 0), (-.46, 1.37, 0), .115, .125, 1.15, k=.08).cone('body', (.36, 1.395, 0), (.06, 1.385, 0), .105, .09, .62, k=.07)
    c.ell('body', (-.50, 1.275, 0), (.29, .22, .2), -12, k=.07).cone('body', (-.66, 1.36, 0), (-.80, 1.265, 0), .055, .032, k=.05)
    # Croup and thigh
    c.ell('body', (-.42, 1.30, .10), (.21, .17, .135), -14, k=.05).ell('thigh', (-.53, 1.20, .115), (.225, .20, .135), -30, k=.045).ell('thigh', (-.46, 1.04, .148), (.175, .225, .088), 12, k=.045)
    c.ell('thigh', (-.665, 1.09, .098), (.092, .27, .08), -4, k=.045).ell('thigh', (-.335, .945, .165), (.075, .085, .058), k=.05)
    # Lower hind leg
    c.cone('gask', (-.42, .95, .150), (-.635, .60, .140), .118, .046, .72, k=.045).ell('gask', (-.555, .80, .165), (.055, .13, .045), -28, k=.03).cone('gask', (-.60, .92, .128), (-.715, .605, .138), .06, .021, .8, k=.05).ell('gask', (-.60, .80, .140), (.075, .14, .036), -22, k=.04)
    c.ell('gask', (-.664, .565, .140), (.05, .055, .042), k=.025).cone('hcan', (-.722, .60, .138), (-.695, .50, .139), .028, .024, k=.02).ell('hcan', (-.660, .515, .140), (.046, .055, .04), k=.02)
    c.cone('hcan', (-.655, .48, .140), (-.640, .215, .140), .034, .031, .9, k=.018).cone('hcan', (-.692, .49, .139), (-.676, .21, .140), .019, .019, k=.014)
    c.ell('hcan', (-.645, .185, .140), (.043, .046, .041), k=.02).ell('hpas', (-.672, .168, .140), (.026, .032, .028), k=.018).cone('hpas', (-.638, .155, .140), (-.592, .085, .140), .034, .042, k=.018)
    c.shape('hpas', hoof(-.578, .140), (-.69, -.01, .04), (-.46, .10, .24), k=.008)
    # Shoulder and foreleg
    c.ell('scap', (.40, 1.245, .125), (.115, .27, .088), 33, k=.045).ell('scap', (.33, 1.30, .145), (.07, .20, .05), 30, k=.03).ell('arm', (.565, 1.07, .125), (.085, .10, .078), k=.04).ell('body', (.585, 1.05, .05), (.095, .135, .07), k=.035)
    c.ell('arm', (.40, 1.02, .150), (.145, .125, .066), 25, k=.035).ell('fore', (.36, .945, .145), (.04, .055, .036), k=.025)
    c.cone('fore', (.425, .94, .145), (.462, .545, .137), .083, .043, .84, k=.04).ell('fore', (.478, .82, .152), (.048, .115, .045), 4, k=.025).ell('fore', (.405, .80, .142), (.04, .11, .042), 6, k=.025)
    c.ell('fore', (.466, .525, .137), (.045, .045, .044), k=.02).ell('fcan', (.466, .485, .137), (.043, .042, .042), k=.02).ell('fcan', (.428, .50, .137), (.02, .035, .02), k=.015)
    c.cone('fcan', (.466, .455, .137), (.468, .215, .137), .031, .029, .9, k=.016).cone('fcan', (.430, .47, .137), (.433, .21, .137), .017, .018, k=.013)
    c.ell('fcan', (.464, .185, .137), (.04, .043, .039), k=.02).ell('fpas', (.436, .168, .137), (.025, .03, .027), k=.018).cone('fpas', (.472, .155, .137), (.520, .085, .137), .032, .041, k=.018)
    c.shape('fpas', hoof(.535, .137), (.42, -.01, .04), (.66, .10, .24), k=.008)
    # Neck
    c.cone('neck', (.38, 1.27, 0), (.70, 1.51, 0), .25, .195, .5, k=.11).cone('neck2', (.70, 1.50, 0), (.965, 1.745, 0), .19, .125, .5, k=.06)
    c.cone('neck', (.18, 1.42, 0), (.58, 1.60, 0), .07, .07, .75, k=.13).cone('neck2', (.58, 1.60, 0), (.90, 1.845, 0), .07, .05, .75, k=.10)
    c.cone('neck', (.56, 1.12, .03), (.80, 1.42, .025), .10, .07, .8, k=.05).cone('neck2', (.80, 1.42, .025), (1.0, 1.65, .02), .07, .055, .8, k=.04)
    # Head
    c.ell('head', (1.03, 1.80, 0), (.12, .10, .085), -48, k=.045).cone('head', (1.075, 1.765, 0), (1.30, 1.475, 0), .098, .056, .74, k=.03).ell('head', (1.105, 1.785, .035), (.07, .045, .045), -50, k=.03).ell('head', (1.065, 1.66, .040), (.125, .098, .036), -48, k=.02)
    c.cone('head', (1.09, 1.60, .012), (1.27, 1.385, .008), .048, .03, .9, k=.03).ell('head', (1.325, 1.43, 0), (.066, .068, .052), -30, k=.03).ell('head', (1.36, 1.445, .031), (.034, .038, .023), -20, k=.018)
    c.ell('head', (1.35, 1.385, 0), (.034, .034, .036), k=.022).ell('head', (1.30, 1.352, 0), (.036, .027, .031), -30, k=.018)
    c.ell('head', (1.108, 1.768, .070), (.052, .026, .026), -44, k=.014).cone('head', (1.13, 1.672, .070), (1.225, 1.560, .052), .014, .008, k=.012).cone('head', (1.17, 1.70, .02), (1.33, 1.50, .016), .03, .02, k=.03)
    c.ell('head', (1.122, 1.742, .092), (.030, .020, .021), -44, k=.008, cut=True).ell('head', (1.112, 1.738, .073), (.026, .025, .024), k=.004).ell('head', (1.386, 1.452, .044), (.013, .024, .012), -25, k=.008, cut=True).cone('head', (1.26, 1.402, .046), (1.352, 1.362, .040), .005, .004, k=.008, cut=True)
    c.ell('head', (.985, 1.955, .052), (.036, .095, .022), 6, k=.02, lean=10).ell('head', (1.012, 1.962, .068), (.024, .072, .014), 6, k=.008, cut=True, lean=10)
    # Lines between the muscles
    for a, b, r in (((.60, 1.14, .125), (.98, 1.62, .068), .012), ((.20, 1.44, .165), (.45, 1.10, .262), .006), ((-.27, 1.24, .262), (-.24, 1.02, .275), .014), ((-.585, 1.22, .238), (-.60, .95, .222), .005), ((.50, .90, .195), (.47, .66, .182), .008), ((-.50, .88, .225), (-.60, .68, .185), .008)):
        c.cone(None, a, b, r, r, k=.05, cut=True)
    return c


def paint(v):
    """Shares per corner: r = dark points (legs, muzzle, ears), g = pale underside, b = hoof / bare skin."""
    x, y, z = v.T; a = np.abs(z); st = lambda e0, e1, q: (lambda t: t * t * (3 - 2 * t))(np.clip((q - e0) / (e1 - e0), 0, 1))
    leg = st(.78, .42, y); d = (x - 1.0) * .61 - (y - 1.84) * .79; muz = st(.40, .56, d) * (x > 1); ear = st(1.93, 2.03, y) * (x > .9); eye = np.exp(-(((x - 1.122) / .04) ** 2 + ((y - 1.742) / .03) ** 2)) * (a > .04)
    back = st(.05, .0, a) * st(1.35, 1.48, y) * (x < .4) * .5
    dark = np.maximum.reduce([leg, muz, ear, eye * .9, back]); pale = st(1.02, .84, y) * (np.abs(x) < .75) * st(.24, .05, a) + st(1.72, 1.55, y) * (x > 1) * .25 * (1 - muz)
    h = np.minimum(np.where(x > 0, .082 + (.535 - x) * -.0, .082), .082); hoofs = st(h + .004, h - .006, y); nos = np.exp(-(((x - 1.386) / .018) ** 2 + ((y - 1.452) / .028) ** 2)) * (a > .02)
    return np.stack([dark, np.clip(pale, 0, 1), np.maximum(hoofs, nos)], 1)


JOINTS = dict(body=(0, 1.2, 0), neck=(.42, 1.30, 0), neck2=(.70, 1.52, 0), head=(.985, 1.80, 0), scap=(.30, 1.42, .11), arm=(.57, 1.07, .13), fore=(.395, .955, .145), fcan=(.462, .505, .137), fpas=(.460, .185, .137),
              thigh=(-.50, 1.16, .13), gask=(-.36, .945, .155), hcan=(-.680, .565, .140), hpas=(-.648, .185, .140))

def tack(horse, step):
    """Blanket and saddle, laid over the horse's own surface. The straps are painted by the shader."""
    f = ndimage.gaussian_filter(horse.f, 1.2); c = Clay((-1.0, -.03, 0), (1.52, 2.1, .42), step); c.n = horse.n; c.ax = horse.ax; c.lo = horse.lo; c.f = np.full(horse.n, 9., np.float32); c.bones = np.zeros(horse.n, 'u1'); X, Y, Z = np.meshgrid(*c.ax, indexing='ij', sparse=True); s = np.zeros(horse.n, 'u1')
    def lay(d, kind, bone=0):
        w = d < c.f; s[w] = kind; c.bones[w] = bone; c.f[:] = np.minimum(c.f, d)
    r = .05; cx = np.maximum(np.maximum(X - .25, -.35 - X), 0); cy = np.maximum(1.01 - Y, 0); flap = np.hypot(cx, cy) - r
    lay(np.maximum(np.maximum(f - .017, -.012 - f), flap), 1)
    # Saddle: wooden seat with a high pommel and cantle, padded
    seat = Clay((-1.0, -.03, 0), (1.52, 2.1, .42), step); seat.ax, seat.n, seat.lo = c.ax, c.n, c.lo; seat.f = np.full(c.n, 9., np.float32)
    seat.ell('body', (-.03, 1.485, 0), (.235, .042, .165), k=.02).cone('body', (.155, 1.50, 0), (.215, 1.625, 0), .050, .034, 1.5, k=.05).cone('body', (-.215, 1.49, 0), (-.27, 1.60, 0), .055, .03, 3.6, k=.05).ell('body', (-.03, 1.41, .19), (.18, .10, .032), k=.05, lean=-24)
    lay(np.maximum(seat.f, .018 - f), 4); pad = np.maximum(np.sqrt(((X + .03) / .17) ** 2 + ((Y - 1.525) / .03) ** 2 + (Z / .13) ** 2) - 1, 0 * X - 9) * .03; lay(pad, 5)
    return c, s


if __name__ == '__main__':
    out = sys.argv[1]; quick = 'quick' in sys.argv; c = sculpt(.011 if quick else .005); V0, T0 = c.mesh(.8 if quick else 1.4)
    v, t = simplify(V0, T0, 13000); n = normals(v, t)
    if not quick:
        from scipy.spatial import cKDTree
        N0 = normals(V0, T0); d, i = cKDTree(V0).query(v, 6); q = (N0[i] / np.maximum(d, 1e-3)[..., None]).sum(1); n = q / np.linalg.norm(q, axis=1, keepdims=True)
    p = paint(v); print('verts', len(v), 'faces', len(t), v.min(0), v.max(0))
    w = relax(c.weights(v, BONES, .022, SIDES), t, 6)
    if not quick:
        ao = occlusion(v, t, n, 40, .45, 0); print('bytes', pack(os.path.join(out, 'horse.bin'), v, t, n, np.c_[p, relax(ao, t, 1)], w))
    if 'tack' in sys.argv or not quick:
        k, kinds = tack(c, c.step); kv, kt = k.mesh(.55); kv, kt = simplify(kv, kt, 5200); kn = normals(kv, kt); g = np.round((np.c_[kv[:, 0], kv[:, 1], np.abs(kv[:, 2])] - k.lo) / k.step).astype(int); g = np.clip(g, 1, np.array(k.n) - 2)
        best = np.full(len(kv), 9.); kd = np.zeros(len(kv), int); bn = np.zeros(len(kv), int)
        for o in np.ndindex(3, 3, 3): q = tuple((g + np.array(o) - 1).T); d = k.f[q]; w_ = d < best; best[w_] = d[w_]; kd[w_] = kinds[q][w_]; bn[w_] = k.bones[q][w_]
        hd = np.zeros((len(kv), len(BONES))); hd[np.arange(len(kv)), bn] = 1; hd = relax(hd, kt, 1); print('tack', len(kv), len(kt), np.bincount(kd))
        code = np.array([[0, 0, 0], [1, 0, 0], [0, 0, .1], [0, 1, 0], [0, 0, .55], [0, 0, 1]])[kd]
        if not quick: print('bytes', pack(os.path.join(out, 'tack.bin'), kv, kt, kn, np.c_[code, occlusion(kv, kt, kn, 32, .15)], hd))
        TK = [(kv, kt, np.array([[.2, .2, .2], [.55, .1, .12], [.16, .08, .05], [.75, .72, .65], [.45, .22, .10], [.65, .16, .16]])[kd], .6)]
    else: TK = []
    bay, dk, pl = V(.45, .235, .11), V(.075, .05, .04), V(.60, .38, .22)
    col = bay + (pl - bay) * p[:, 1:2] * .6; col = col + (dk - col) * p[:, :1]; col = col + (V(.12, .10, .09) - col) * p[:, 2:]
    show([(v, t, col, .45)] + TK, os.path.join(out, 'horse-'), [(-.15, -1, .1), (.8, -.8, .15), (-.9, -.6, .2)] if quick else [(-.25, -1, .12)])
    if quick:
        import bpy
        h = (v[:, 0] > .95) & (v[:, 1] > 1.2); k_ = h[t].all(1); ids = np.cumsum(h) - 1
        show([(v[h], ids[t[k_]], col[h], .45)] + [(a_, b_[(a_[b_][:, :, 0] > .95).all(1)], c_, d_) for a_, b_, c_, d_ in TK], os.path.join(out, 'head-'), [(.35, -1, .1), (1, -.45, .2)], samples=16)
