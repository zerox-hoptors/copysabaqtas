"""Asyk (the ankle bone of a sheep) and an asteroid. python things.py <outdir> [quick]  ->  asyk.bin, rock.bin, cat.bin; paint: hollow, -, -, shade"""
import sys, numpy as np
from clay import *


def asyk(step):
    c = Clay((-.80, -.45, -.52), (.80, .48, .52), step, mirror=False); B = 'b'
    c.shape(B, lambda x, y, z: (np.linalg.norm(np.stack(np.broadcast_arrays(np.maximum(np.abs(x) - .40, 0), np.maximum(np.abs(y) - .13, 0), np.maximum(np.abs(z) - .17, 0))), axis=0) - .10), (-.55, -.3, -.32), (.55, .3, .32), k=.05)
    for z, r, up in ((.20, .235, .03), (-.205, .22, .0)): c.cone(B, (.38, .02 + up, z - .075), (.38, .02 + up, z + .075), r, r * .93, k=.05)     # upper pulley: two ridges
    for z, r in ((.17, .195), (-.175, .205)): c.cone(B, (-.42, -.01, z - .08), (-.42, -.01, z + .08), r, r * .95, k=.06)                       # lower pulley
    c.ell(B, (.02, .12, .25), (.26, .13, .07), -16, k=.05).ell(B, (-.05, -.08, -.27), (.30, .13, .06), 12, k=.05).ell(B, (.12, -.17, .19), (.16, .10, .10), k=.05)
    c.ell(B, (.44, .30, -.01), (.34, .17, .085), k=.06, cut=True).ell(B, (.66, .02, -.01), (.11, .30, .075), k=.06, cut=True)                    # groove between the ridges
    c.ell(B, (-.66, .0, 0), (.09, .28, .085), k=.07, cut=True).ell(B, (-.05, .30, -.03), (.19, .13, .19), k=.06, cut=True)
    c.ell(B, (.0, -.32, .0), (.33, .135, .20), 6, k=.06, cut=True).ell(B, (-.04, .03, .37), (.16, .10, .10), 22, k=.05, cut=True).ell(B, (.08, .02, -.37), (.21, .09, .09), -12, k=.05, cut=True)
    c.ell(B, (.16, -.17, .02), (.05, .07, .035), k=.02, cut=True).ell(B, (-.13, .15, -.09), (.03, .06, .03), k=.02, cut=True).ell(B, (-.20, -.12, .29), (.03, .03, .05), k=.02, cut=True)
    X = np.meshgrid(*c.ax, indexing='ij', sparse=True); c.f += (.006 * np.sin(X[0] * 23 + 2 * np.sin(X[2] * 17)) * np.sin(X[1] * 27 + 1) * np.sin(X[2] * 21)).astype(np.float32)
    return c


def rock(step):
    c = Clay((-1.75,) * 3, (1.75,) * 3, step, mirror=False); r = np.random.default_rng(5); B = 'b'
    c.ell(B, (0, 0, 0), (1.22, .98, 1.05), 20, k=.3).ell(B, (.45, .3, .2), (.75, .7, .72), k=.4).ell(B, (-.5, -.25, -.2), (.7, .72, .66), k=.4)
    for i in range(46):
        d = r.normal(size=3); d /= np.linalg.norm(d); s = .07 + .30 * r.random() ** 3; P = d * np.array([1.22, 1.02, 1.08]) * (1 + s * .18); c.ell(B, P, (s, s, s), k=s * .35, cut=True)
    w = r.normal(size=(26, 3)) * np.repeat([2.2, 5, 9], [8, 9, 9])[:, None]; p = r.random(26) * 6.3; X = np.meshgrid(*c.ax, indexing='ij', sparse=True)
    for i in range(26): c.f += (np.sin(X[0] * w[i, 0] + X[1] * w[i, 1] + X[2] * w[i, 2] + p[i]) * (.05 if i < 8 else .022 if i < 17 else .011)).astype(np.float32)
    return c


def cat(step):
    """Seated cat of the pharaohs, facing +z after the turn below."""
    c = Clay((-.62, -.05, -.42), (.62, 1.72, .42), step); B = 'b'
    c.ell(B, (-.16, .28, 0), (.30, .27, .25), k=.1).ell(B, (-.04, .58, 0), (.21, .36, .185), 14, k=.12).ell(B, (.06, .84, 0), (.145, .24, .135), 6, k=.1).ell(B, (-.10, .20, .19), (.25, .19, .10), 10, k=.06)
    c.cone(B, (.10, .66, .085), (.19, .10, .085), .075, .048, k=.06).ell(B, (.245, .05, .087), (.095, .048, .055), k=.03).ell(B, (.13, .05, .205), (.13, .046, .055), k=.03)
    c.ell(B, (.07, 1.20, 0), (.165, .15, .145), k=.07).ell(B, (.195, 1.155, 0), (.10, .07, .075), k=.05).ell(B, (.155, 1.17, .055), (.07, .06, .05), k=.04)
    c.cone(B, (.03, 1.29, .085), (.0, 1.50, .125), .066, .018, 1.0, k=.03).ell(B, (.075, 1.38, .115), (.05, .10, .034), -8, k=.02, cut=True).ell(B, (.205, 1.225, .083), (.035, .026, .03), k=.02, cut=True)
    c.cone(B, (-.42, .07, .02), (-.18, .05, .28), .05, .045, k=.03).cone(B, (-.18, .05, .28), (.10, .045, .29), .045, .032, k=.02)
    return c


if __name__ == '__main__':
    out, quick = sys.argv[1], 'quick' in sys.argv; from scipy.spatial import cKDTree; ob = []
    for name, c, n, x in (('asyk', asyk(.02 if quick else .0105), 5200, 0), ('rock', rock(.05 if quick else .028), 9000, 0), ('cat', cat(.02 if quick else .009), 5200, 0)):
        if len(sys.argv) > 3 and name not in sys.argv[3:]: continue
        v0, t0 = c.mesh(.6); v, t = simplify(v0, t0, n); n0 = normals(v0, t0); d, i = cKDTree(v0).query(v, 4); q = (n0[i] / np.maximum(d, 1e-3)[..., None]).sum(1); q /= np.linalg.norm(q, axis=1, keepdims=True)
        ao = np.ones(len(v)) if quick else relax(occlusion(v, t, q, 40, .5 if name == 'asyk' else .9), t, 1); hol = np.clip((relax(v, t, 14) - v)[:, :] * q, -1, 1).sum(1); hol = np.clip(hol / (np.abs(hol).max() + 1e-9) * 3, 0, 1)
        
        if name == 'cat': hol = ((np.linalg.norm((np.c_[v[:, :2], np.abs(v[:, 2])] - [.205, 1.225, .083]) / [.05, .021, .04], axis=1) < 1)).astype(float); v, q = np.c_[v[:, 2], v[:, 1], v[:, 0]] * [-1, 1, 1], np.c_[q[:, 2], q[:, 1], q[:, 0]] * [-1, 1, 1]
        print(name, len(v), len(t), pack(f'{out}/{name}.bin', v, t, q, np.c_[hol, hol * 0, hol * 0, ao])); show([(v, t, (.8, .7, .52) if name == 'asyk' else (.35, .32, .3), .5)], f'{out}/{name}-', [(.6, -1, .7), (-.6, -1, -.2)], size=(560, 460), samples=10)
