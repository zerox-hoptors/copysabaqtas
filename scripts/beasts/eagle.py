"""Golden eagle in flight, body only (wings and tail are laid feather by feather in animals.ts). Faces +x.
python eagle.py <outdir> [quick]  ->  eagle.bin; paint: beak, yellow skin, talon, shade"""
import sys, numpy as np
from clay import *


def bird(step):
    c = Clay((-1.0, -.55, -.42), (1.25, .42, .42), step); B = 'b'
    # Trunk: deep breast, flat back, narrow rump
    c.ell(B, (.08, -.045, 0), (.50, .205, .215), 4, k=.10).ell(B, (.26, -.085, .05), (.30, .175, .15), 10, k=.09).ell(B, (-.32, -.01, 0), (.36, .125, .15), 3, k=.12).cone(B, (-.45, .0, 0), (-.80, .01, 0), .10, .045, 1.5, k=.10)
    c.ell(B, (.22, .06, .13), (.26, .085, .12), 6, k=.09)                                        # shoulders
    # Neck and head
    c.cone(B, (.38, .02, 0), (.70, .115, 0), .165, .108, .95, k=.10).ell(B, (.775, .14, 0), (.125, .094, .088), 2, k=.05).ell(B, (.80, .108, .03), (.085, .062, .06), k=.03)
    c.cone(B, (.735, .205, .055), (.895, .168, .068), .020, .012, 1, k=.028)                      # brow
    c.ell(B, (.862, .146, .092), (.030, .023, .022), k=.012, cut=True)                              # eye hollow
    # Beak: cere, ridge that bends into a hook, lower half
    for a, b, ra, rb in (((.86, .128, 0), (.965, .120, 0), .050, .041), ((.965, .120, 0), (1.035, .088, 0), .041, .024), ((1.035, .088, 0), (1.062, .022, 0), .024, .003)): c.cone(B, a, b, ra, rb, .74, k=.022)
    c.cone(B, (.88, .076, 0), (1.005, .066, 0), .028, .011, 1.05, k=.008)
    c.cone(B, (.84, .092, .062), (.975, .088, .036), .005, .003, 1, k=.004, cut=True)               # mouth
    # Feathered legs drawn up, open toes
    c.ell(B, (-.05, -.20, .105), (.19, .095, .078), 12, k=.05).cone(B, (-.12, -.225, .105), (-.30, -.262, .10), .062, .036, 1, k=.04)
    foot = V(-.335, -.272, .10)
    for a, l, up in ((-.42, .15, 0), (0, .17, -.01), (.42, .15, 0), (3.0, .09, -.02)):
        d = V(-np.cos(a), -.18 if abs(a) < 2 else -.5, np.sin(a)); d /= np.linalg.norm(d); m, e = foot + d * l * .5 + V(0, .008, 0), foot + d * l
        c.cone(B, foot, m, .021, .018, k=.012).cone(B, m, e, .018, .015, k=.008); t = e + V(-.035, -.022, 0) * (1 if abs(a) < 2 else -.6); c.cone(B, e, t, .012, .009, k=.004).cone(B, t, t + V(-.018 if abs(a) < 2 else .012, -.046, 0), .009, .0025, k=.004)
    return c, foot


if __name__ == '__main__':
    out, quick = sys.argv[1], 'quick' in sys.argv; c, foot = bird(.010 if quick else .0062); v0, t0 = c.mesh(.5); v, t = simplify(v0, t0, 9000)
    from scipy.spatial import cKDTree
    n0 = normals(v0, t0); d, i = cKDTree(v0).query(v, 4); n = (n0[i] / np.maximum(d, 1e-3)[..., None]).sum(1); n /= np.linalg.norm(n, axis=1, keepdims=True)
    x, y, z = v[:, 0], v[:, 1], np.abs(v[:, 2]); st = lambda a, b, q: (lambda s: s * s * (3 - 2 * s))(np.clip((q - a) / (b - a), 0, 1))
    beak = st(.925, .94, x + (y - .12) * .15); cere = st(.893, .903, x + np.minimum(y - .12, 0) * .30) * (1 - beak); lip = st(.835, .85, x) * (1 - beak) * st(.011, .005, np.abs(y - .091)) * st(.045, .055, z); cere = np.maximum(cere, lip)
    leg = st(-.315, -.33, x) * (y < -.2); r = np.linalg.norm(np.c_[x, y, z] - foot, axis=1); talon = leg * np.maximum(st(.165, .175, r), 0) ; yellow = np.maximum(cere, leg * (1 - talon)); ao = np.ones(len(v)) if quick else relax(occlusion(v, t, n, 40, .3), t, 1)
    print(len(v), len(t), pack(out + '/eagle.bin', v, t, n, np.c_[beak, yellow, talon, ao]))
    col = V(.24, .13, .07) * np.ones((len(v), 1)); col = col + (V(.55, .33, .14) - col) * st(.4, .7, x + y * .5)[:, None]; col = col + (V(.08, .08, .09) - col) * np.maximum(beak, talon)[:, None]; col = col + (V(.85, .6, .1) - col) * yellow[:, None]
    show([(v, t, col, .7)], out + '/eag-', [(1, -.6, .25), (.1, -1, .05), (.6, -.8, -.6)], size=(700, 560), samples=10)
