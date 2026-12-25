"""Reads the CC0 MakeHuman base body (ara3d-data from npm, data only) and shapes a person from it.
python human.py <ara3d-data/assets> <out>  makes person.bin (face and hands), clothes.bin and face.webp"""
import sys, os, gzip, json, struct, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from clay import *


def read(path):
    b = gzip.open(path).read(); n = struct.unpack('<I', b[4:8])[0]; j = json.loads(b[8:8 + n]); T = dict(Uint32Array='<u4', Uint8Array='u1', Float32Array='<f4', Uint16Array='<u2')
    return j['meta'], {a['name']: np.frombuffer(b, T[a['type']], a['length'], 8 + n + a['offset']) for a in j['arrays']}


def person(assets, mix):
    m, a = read(assets + '/base.pack'); tm, ta = read(assets + '/targets.pack'); v = a['positions'].reshape(-1, 3).astype(float).copy(); T = tm['targets']
    for k, w in mix.items():
        if k not in T: raise SystemExit('no target ' + k + ' ' + str([q for q in T if q.split('/')[-1][:6] == k.split('/')[-1][:6]][:20]))
        o, n, s = T[k]; s = s if np.isscalar(s) else s[0]; i = ta['idx'][o:o + n]
        d = np.stack([(ta[c + 'lo'][o:o + n].astype(int) | ta[c + 'hi'][o:o + n].astype(int) << 8).astype(np.uint16).view(np.int16) for c in 'xyz'], 1) * s
        np.add.at(v, i, d * w)
    J = {k: v[q].mean(0) for k, q in m['joints'].items()}; F = a['faceVerts'].reshape(-1, 4); U = a['faceUVs'].reshape(-1, 4)
    return m, a, v, J, F, U, a['uvs'].reshape(-1, 2)


BONES = ['hips', 'spine', 'chest', 'neck', 'head'] + [b + s for b in ('arm', 'fore', 'hand', 'thigh', 'shin', 'foot') for s in 'LR']
SIDES = ['arm', 'fore', 'hand', 'thigh', 'shin', 'foot']
MIX = {'macrodetails/asian-male-young': 1, 'macrodetails/universal-male-young-averagemuscle-averageweight': 1}
st = lambda e0, e1, q: (lambda t: t * t * (3 - 2 * t))(np.clip((q - e0) / (e1 - e0), 0, 1))


def turn(v):  # decimetres facing +z -> metres facing +x, soles on y = 0
    return np.stack([v[..., 2], v[..., 1], -v[..., 0]], -1) / 10


def dress(j, step):
    c = Clay((-.32, -.03, 0), (.36, 1.86, .62), step); S, E, W = j['arm'], j['fore'], j['hand']; K, A = j['shin'], j['foot']; hy = j['hips'][1]; by = hy + .10
    fold = lambda y, a, n, ph: np.sin(a * n + np.sin(y * 9 + ph) * 1.1 + ph)
    # Robe: body, skirt with folds, sleeves
    c.ell('chest', (.005, 1.255, 0), (.135, .20, .185), k=.04).ell('chest', (0, 1.36, .10), (.082, .07, .10), k=.05).ell('spine', (.02, 1.08, 0), (.137, .17, .165), k=.05)
    def skirt(x, y, z):
        a = np.arctan2(z, x); t = np.clip((by - y) / (by - .56), 0, 1); r = 1 + (.035 + .06 * t) * fold(y, a, 9, .6) * t ** .5
        q = np.sqrt((x / (.142 + .055 * t)) ** 2 + (z / (.168 + .085 * t)) ** 2); return np.maximum((q - r) * .15, np.maximum(y - by - .02, .56 + .02 * np.cos(a) - y))
    c.shape('hips', skirt, (-.28, .52, 0), (.28, by + .03, .34), k=.02)
    def tube(a, b, ra, rb, amp, n, ph):
        a, b = np.array(a), np.array(b); d = b - a; L = d @ d
        def fn(x, y, z):
            t = np.clip(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / L, 0, 1); px, py, pz = x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t
            w = np.sin(t * n * 6.28 + ph + 2.2 * np.sin((px - py) * 22 + ph) + pz * 30); return (np.sqrt(px * px + py * py + pz * pz) - ra - (rb - ra) * t - amp * w * np.sin(t * 3.14) ** .5) * .85
        return fn
    c.shape('arm', tube(S, E, .078, .068, .005, 3.2, .4), S - .1, S + (E - S) + .1, k=.045).shape('fore', tube(E, E + (W - E) * .93, .068, .06, .006, 3.6, 1.4), np.minimum(E, W) - .1, np.maximum(E, W) + .1, k=.03)
    d = (W - E) / np.linalg.norm(W - E); c.cone('fore', E + (W - E) * .80, E + (W - E) * .92, .066, .068, k=.006)
    c.cone('hand', W + d * .01, W + d * .03, .043, .043, k=.006, cut=True)
    # Belt, collar, front edge
    def belt(x, y, z): q = np.sqrt((x / .148) ** 2 + (z / .176) ** 2); return np.maximum((q - 1) * .16, np.abs(y - by) - .026)
    c.shape('spine', belt, (-.2, by - .05, 0), (.2, by + .05, .22), k=.006)
    def collar(x, y, z): yy = y - 1.432 + (x + .0) * .42; q = np.sqrt(((x + .004) / 1.0) ** 2 + (z / 1.02) ** 2) - .078; return np.sqrt(q * q + (yy * .62) ** 2) - .023
    c.shape('chest', collar, (-.14, 1.34, 0), (.14, 1.52, .14), k=.012)
    c.ell('neck', (0, 1.52, 0), (.064, .12, .062), k=.004, cut=True)
    # Trousers and boots
    H = j['thigh']; c.cone('thigh', H, K, .092, .066, k=.03); D = K + (A - K) * .12
    c.cone('shin', K, A, .064, .05, k=.03).cone('shin', D, A + V(0, .02, 0), .072, .053, k=.006).ell('foot', A + V(-.012, -.035, 0), (.052, .058, .042), k=.02).ell('foot', A + V(.075, -.058, .006), (.115, .038, .045), k=.03).ell('foot', A + V(.165, -.045, .008), (.045, .03, .034), 18, k=.03)
    c.shape(None, lambda x, y, z: y - 0 * x - .004, (-.3, -.02, 0), (.36, .02, .4), k=.004, cut=True)
    c.shape('foot', lambda x, y, z: np.maximum(np.maximum(np.hypot((x - A[0] - .055) / 3.0, z - A[2] - .004) - .049, y - .026), .002 - y), (A[0] - .12, 0, A[2] - .08), (A[0] + .24, .04, A[2] + .08), k=.006)
    # Fur hat with ear flaps
    h = j['head'] + V(.0, .115, 0); lump = lambda x, y, z, q: .0045 * np.sin(x * 95 + 3 * np.sin(y * 60)) * np.sin(y * 88 + 2 * np.sin(z * 70)) * np.sin(z * 90 + q)
    c.ell('head', h + V(-.005, .075, 0), (.106, .090, .092), k=.02).ell('head', h + V(-.008, .155, 0), (.05, .05, .045), k=.05)
    def brim(x, y, z): yy = y - h[1] - .046 + np.clip(x - h[0], 0, .1) * .10; q = np.sqrt(((x - h[0] + .002) / 1.13) ** 2 + z ** 2) - .092; return (np.sqrt((q * 1.0) ** 2 + (yy * .62) ** 2) - .030) - lump(x, y, z, 1)
    c.shape('head', brim, h + V(-.18, -.02, -h[2]), h + V(.18, .13, .16), k=.008)
    c.shape('head', lambda x, y, z: (np.sqrt(((x - h[0] + .035) / .052) ** 2 + ((y - h[1] + .035) / .095) ** 2 + ((z - .092) / .027) ** 2) - 1) * .027 - lump(x, y, z, 2), h + V(-.14, -.16, .04), h + V(.08, .1, .16), k=.02)
    c.shape('head', lambda x, y, z: (np.sqrt(((x - h[0] + .108) / .03) ** 2 + ((y - h[1] + .045) / .11) ** 2 + (z / .085) ** 2) - 1) * .03 - lump(x, y, z, 3), h + V(-.18, -.2, -h[2]), h + V(-.04, .1, .14), k=.02)
    c.ell('head', h + V(.055, -.02, 0), (.09, .062, .073), k=.004, cut=True).ell('head', h + V(0, -.02, 0), (.093, .085, .072), k=.004, cut=True)
    return c, by, h


def colours(v, j, by, h):
    """a = robe, b = gold trim, c = pale (fur) against dark (leather)."""
    x, y, z = v.T; a = np.abs(z); hat = y > h[1] - .16; hat &= (np.hypot(x - h[0], z) < .2) & (y > 1.44); E, W = j['fore'], j['hand']; d = W - E; t = ((np.c_[x, y, a] - E) @ d) / (d @ d)
    crown = hat & (y > h[1] + .088 + (x - h[0]) * .1); arm = (a > .2) & (y > .95); boots = (y < j['shin'][1] - .03); belt = (np.abs(y - by) < .03) & (a < .2); trousers = (y < .575) & ~boots
    robe = (~hat | crown) & ~boots & ~belt & ~trousers; ang = np.arctan2(z, x)
    line = np.where(y > by, (z - .09 * np.clip((y - by) / .36, 0, 1) * 1.0 + .045), z + .045); front = (np.abs(line) < .021) & (x > .02) & (y > .56) & (y < 1.40) & ~arm
    collar = (np.hypot(x, z) < .112) & (y > 1.385) & ~hat; cuff = arm & (t > .78) & (t < 1.05); hem = (y < .60) & (y > .55) & ~boots; plates = belt & (np.cos(ang * 8) > .35)
    gold = (front | collar | cuff | hem) & robe | plates; seam = crown & (np.abs(np.sin(np.arctan2(z, x - h[0]) * 2)) < .13)
    pale = np.where(hat & ~crown, .75, np.where(trousers, .16, np.where(boots & (y < .024), .0, .05)))
    return np.stack([robe & ~gold, gold | seam, pale], 1).astype(float)


if __name__ == '__main__':
    A, out = sys.argv[1:3]; quick = 'quick' in sys.argv; m, a, v, J, F, U, uv = person(A, MIX); v = turn(v); g = v[F].min((0, 1))[1]; v[:, 1] -= g; J = {k: turn(q) - V(0, g, 0) for k, q in J.items()}
    P = lambda k: J[k + '____head'] * V(1, 1, 1 if '.R' not in k else 1); side = lambda k: P(k + '.R')
    j = dict(hips=(P('root') + P('spine05')) / 2, spine=P('spine03'), chest=P('spine02'), neck=P('neck01'), head=P('head'), arm=side('upperarm01'), fore=side('lowerarm01'), hand=side('wrist'), thigh=side('upperleg01'), shin=side('lowerleg01'), foot=side('foot')); print({k: q.round(3).tolist() for k, q in j.items()}, v[F].max((0, 1)))
    c, by, h = dress(j, .009 if quick else .006); V0, T0 = c.mesh(.7); cv, ct = simplify(V0, T0, 11000); cn = normals(cv, ct)
    from scipy.spatial import cKDTree
    if not quick: N0 = normals(V0, T0); d, i = cKDTree(V0).query(cv, 5); q = (N0[i] / np.maximum(d, 1e-3)[..., None]).sum(1); cn = q / np.linalg.norm(q, axis=1, keepdims=True)
    cw = relax(c.weights(cv, BONES, .02, SIDES), ct, 5); ck = colours(cv, j, by, h); print('clothes', len(cv), len(ct))
    # Face and hands with their own picture
    ctr = v[F].mean(1); wr = [J['wrist.L____head'], J['wrist.R____head']]; el = [J['lowerarm01.L____head'], J['lowerarm01.R____head']]
    body = np.arange(len(F)) < 13378; keep = (ctr[:, 1] > j['neck'][1] - .03) & (np.hypot(ctr[:, 0], ctr[:, 2]) < .21)
    for w, e in zip(wr, el): keep |= ((ctr - w) @ (w - e) / np.linalg.norm(w - e) > -.035) & (np.linalg.norm(ctr - w, axis=1) < .26)
    np.savez(out + '/person.npz', v=v, F=F, U=U, uv=uv, keep=keep, **{'J_' + k: q for k, q in J.items()})
    key = np.unique(np.stack([F[keep].ravel(), U[keep].ravel()], 1), axis=0, return_inverse=True); ids = key[1].reshape(-1, 4); sv = v[key[0][:, 0]]; suv = uv[key[0][:, 1]]; stt = np.concatenate([ids[:, :3], ids[:, [0, 2, 3]]]); print('skin', len(sv), len(stt), suv.min(0), suv.max(0))
    # Fewer corners, same picture: Blender keeps the seams.
    import bpy
    from PIL import Image
    bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('m'); base = v[F[keep]]; used, inv = np.unique(F[keep], return_inverse=True); q = inv.reshape(-1, 4); faces = [list(dict.fromkeys(f)) for f in q.tolist()]
    me.from_pydata(v[used].tolist(), [], faces); lay = me.uv_layers.new(name='uv'); UU = U[keep]; k = 0
    for f, src, u in zip(faces, q.tolist(), UU.tolist()):
        for p in f: lay.data[k].uv = uv[u[src.index(p)]]; k += 1
    ob = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(ob); md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = .42; md.use_collapse_triangulate = True; ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    co = np.array([p.co for p in ev.vertices]); no = np.array([p.normal for p in ev.vertices]); lo = np.array([l.vertex_index for l in ev.loops]); lu = np.array([d.uv for d in ev.uv_layers[0].data]); lp = np.array([p.loop_indices[:] for p in ev.polygons])
    key, ids = np.unique(np.c_[lo, np.round(lu * 4096)], axis=0, return_inverse=True); ids = ids.ravel(); first = np.zeros(len(key), int); first[ids] = np.arange(len(ids)); sv, sn, suv, stt = co[key[:, 0].astype(int)], no[key[:, 0].astype(int)], lu[first], ids[lp]
    # Atlas: the head on the left, the hands on the right
    im = Image.open(A + '/textures/skin_young_asian_male.jpg').convert('RGB'); S = im.size[0] / 800; at = Image.new('RGB', (512, 512), (205, 150, 118)); H1, H2 = (508, 138, 800, 690), (283, 638, 614, 800)
    at.paste(im.crop([int(q * S) for q in H1]).resize((270, 512), Image.LANCZOS), (0, 0)); at.paste(im.crop([int(q * S) for q in H2]).resize((240, 118), Image.LANCZOS), (272, 0)); at.save(out + '/face.webp', quality=84)
    px, py = suv[:, 0] * 800, (1 - suv[:, 1]) * 800; hand = np.abs(sv[:, 2]) > .2; nu = np.where(hand[:, None], np.c_[272 + (px - H2[0]) / (H2[2] - H2[0]) * 240, (py - H2[1]) / (H2[3] - H2[1]) * 118], np.c_[(px - H1[0]) / (H1[2] - H1[0]) * 270, (py - H1[1]) / (H1[3] - H1[1]) * 512]) / 512
    sw = np.zeros((len(sv), len(BONES))); near = np.clip((sv[:, 1] - j['neck'][1] + .01) / (j['head'][1] - j['neck'][1]), 0, 1); near = near * near * (3 - 2 * near)
    sw[:, BONES.index('head')] = np.where(hand, 0, near); sw[:, BONES.index('neck')] = np.where(hand, 0, 1 - near)
    for s_, q in (('L', 1), ('R', -1)): sw[:, BONES.index('hand' + s_)] = (hand & (sv[:, 2] * q > 0))
    eyes = [J['eye.L____head'], J['eye.R____head']]; print('eyes', eyes, 'skin', len(sv), len(stt), 'hat', h)
    if not quick:
        ao = occlusion(cv, ct, cn, 40, .3); pk = np.c_[ck, relax(ao, ct, 1)]; both = np.r_[cv, sv]; bt = np.r_[ct, stt + len(cv)]; ab = occlusion(both, bt, np.r_[cn, sn], 32, .2)[len(cv):]
        print('bytes', pack(out + '/clothes.bin', cv, ct, cn, pk, cw), pack(out + '/person.bin', sv, stt, sn, np.c_[np.ones((len(sv), 3)), ab], sw, nu)); print(json.dumps({k: q.round(3).tolist() for k, q in j.items()}), by)
    robe, gold = V(.62, .12, .13), V(.80, .58, .20); low = V(.10, .06, .045) + (V(.52, .33, .20) - V(.10, .06, .045)) * ck[:, 2:]; col = robe * ck[:, :1] + gold * ck[:, 1:2] + low * (1 - ck[:, :1] - ck[:, 1:2])
    show([(cv, ct, col, .8), (sv, stt, (.80, .58, .45), .5)], out + '/man-', [(1, -.35, .1), (.2, -1, .1), (-1, -.4, .15)], size=(560, 760), samples=16)
