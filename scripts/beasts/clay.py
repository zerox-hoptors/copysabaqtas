"""Sculpting with distance fields: muscles are ellipsoids and cones that melt into each other.
Every piece belongs to a bone, so the skin weights come from the same shapes."""
import numpy as np
from scipy import ndimage, sparse
from skimage.measure import marching_cubes
import fast_simplification

V = lambda *a: np.array(a, float)


class Clay:
    def __init__(s, lo, hi, step, mirror=True):
        s.lo, s.step, s.mirror = np.array(lo, float), step, mirror
        s.n = np.ceil((np.array(hi) - s.lo) / step).astype(int) + 1
        if mirror: s.lo[2] = -2 * step
        ax = [s.lo[i] + np.arange(s.n[i]) * step for i in range(3)]
        s.ax, s.f, s.parts = ax, np.full(s.n, 9., np.float32), []

    def _box(s, a, b, pad):
        i = np.clip(np.floor((np.minimum(a, b) - pad - s.lo) / s.step).astype(int), 0, s.n)
        j = np.clip(np.ceil((np.maximum(a, b) + pad - s.lo) / s.step).astype(int) + 1, 0, s.n)
        return tuple(slice(p, max(p, q)) for p, q in zip(i, j))

    def _apply(s, fn, a, b, pad, k, cut, bone):
        w = s._box(a, b, pad + max(k, .02) * 2.2)
        P = np.meshgrid(*[s.ax[i][w[i]] for i in range(3)], indexing='ij', sparse=True)
        if min(x.size for x in P) == 0: return
        d, f = fn(*P).astype(np.float32), s.f[w]
        if cut: d = -d; h = np.maximum(k - np.abs(f - d), 0) / k; s.f[w] = np.maximum(f, d) + h * h * k / 4
        else:
            h = np.maximum(k - np.abs(f - d), 0) / k; s.f[w] = np.minimum(f, d) - h * h * k / 4
            if bone: s.parts.append((bone, fn))

    def ell(s, bone, c, r, turn=0, k=.04, cut=False, lean=0):
        """Ellipsoid; `turn` rotates it in the xy plane, `lean` in the zy plane (degrees)."""
        c, r = np.array(c, float), np.array(r, float); q, t = np.cos(np.radians(turn)), np.sin(np.radians(turn)); u, v = np.cos(np.radians(lean)), np.sin(np.radians(lean))
        def fn(x, y, z):
            x, y, z = x - c[0], y - c[1], z - c[2]; x, y = x * q + y * t, y * q - x * t; z, y = z * u + y * v, y * u - z * v
            a = np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2); b = np.sqrt((x / r[0] ** 2) ** 2 + (y / r[1] ** 2) ** 2 + (z / r[2] ** 2) ** 2)
            return a * (a - 1) / np.maximum(b, 1e-6)
        m = r.max(); s._apply(fn, c - m, c + m, 0, k, cut, bone); return s

    def cone(s, bone, a, b, ra, rb, w=1, k=.03, cut=False):
        """Round cone from a to b; `w` squeezes it sideways."""
        a, b = np.array(a, float), np.array(b, float); W = np.array([1, 1, 1 / w]); d = (b - a) * W; L = d @ d
        def fn(x, y, z):
            x, y, z = x - a[0], y - a[1], (z - a[2]) / w
            t = np.clip((x * d[0] + y * d[1] + z * d[2]) / L, 0, 1)
            return (np.sqrt((x - d[0] * t) ** 2 + (y - d[1] * t) ** 2 + (z - d[2] * t) ** 2) - ra - (rb - ra) * t) * min(1, w ** .5)
        s._apply(fn, a, b, max(ra, rb) * max(1, w), k, cut, bone); return s

    def shape(s, bone, fn, a, b, k=.01, cut=False):
        s._apply(fn, np.array(a, float), np.array(b, float), 0, k, cut, bone); return s

    def mesh(s, soft=.6):
        f = ndimage.gaussian_filter(s.f, soft) if soft else s.f
        if s.mirror: f = np.concatenate([f[:, :, :1:-1], f[:, :, 2 + 0:]], 2) if False else np.concatenate([f[:, :, :2:-1], f[:, :, 2:]], 2)
        v, t, nr, _ = marching_cubes(f, 0, spacing=(s.step,) * 3)
        lo = s.lo.copy(); lo[2] = -(s.n[2] - 3) * s.step if s.mirror else lo[2]
        v = v + lo; flip = (np.cross(v[t[:, 0]], v[t[:, 1]]) * v[t[:, 2]]).sum() < 0  # outside must look outwards
        return v, t[:, ::-1] if flip else t

    def weights(s, v, bones, soft=.03, sides=()):
        """`sides`: bone names that exist twice, name+L (z > 0) and name+R."""
        P = [v[:, 0], v[:, 1], np.abs(v[:, 2]) if s.mirror else v[:, 2]]; D = np.full((len(v), len(bones)), 9.)
        for b, fn in s.parts:
            d = fn(*P)
            if b in sides:
                for q, sg in (('L', 1), ('R', -1)):
                    i = bones.index(b + q); D[:, i] = np.minimum(D[:, i], d + np.maximum(0, -v[:, 2] * sg) * 3)
            else: i = bones.index(b); D[:, i] = np.minimum(D[:, i], d)
        w = np.exp(-(D - D.min(1, keepdims=True)) / soft); w[w < .02] = 0
        return w / w.sum(1, keepdims=True)


def simplify(v, t, faces):
    v, t = fast_simplification.simplify(v.astype(np.float32), t.astype(np.int32), target_count=faces, agg=4)
    return v.astype(float), t


def normals(v, t):
    n = np.zeros_like(v); f = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    for i in range(3): np.add.at(n, t[:, i], f)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)


def neighbours(n, t):
    i = np.concatenate([t[:, 0], t[:, 1], t[:, 2], t[:, 1], t[:, 2], t[:, 0]]); j = np.concatenate([t[:, 1], t[:, 2], t[:, 0], t[:, 0], t[:, 1], t[:, 2]])
    m = sparse.csr_matrix((np.ones(len(i)), (i, j)), (n, n)); m.data[:] = 1
    return sparse.diags(1 / np.maximum(np.asarray(m.sum(1)).ravel(), 1)) @ m


def relax(x, t, times, k=.5):
    m = neighbours(len(x), t)
    for _ in range(times): x = x * (1 - k) + (m @ x) * k
    return x


def occlusion(v, t, n, rays=48, far=.5, floor=None):
    """How open each corner is to the sky, 0..1."""
    import bpy
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    tree = BVHTree.FromPolygons(v.tolist(), t.tolist()); r = np.random.default_rng(3); o = np.zeros(len(v))
    d = r.normal(size=(rays, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True)
    for i in range(len(v)):
        p = Vector(v[i] + n[i] * .004); hit = 0; tot = 0
        for q in d:
            c = q @ n[i]
            if c < 0: q = -q; c = -c
            tot += c
            if (floor is not None and q[1] < 0 and (p.y - floor) / -q[1] < far * 2) or tree.ray_cast(p, Vector(q), far)[0] is not None: hit += c
        o[i] = 1 - hit / tot
    return o


def pack(path, v, t, n, col, w=None, uv=None):
    """Header (counts), int16 positions in a box, int8 normals, uint8 colours, bones and weights, uint16 triangles."""
    lo, hi = v.min(0), v.max(0); out = [np.array([0x31594C43, len(v), len(t), (w is not None) + 2 * (uv is not None)], '<u4').tobytes(), np.concatenate([lo, hi]).astype('<f4').tobytes()]
    out += [np.round((v - lo) / (hi - lo) * 65535).astype('<u2').T.tobytes(), np.round(n * 127).astype('i1').T.tobytes(), np.round(np.clip(col, 0, 1) * 255).astype('u1').T.tobytes()]
    if w is not None:
        w = np.c_[w, np.zeros((len(w), max(0, 4 - w.shape[1])))]; o = np.argsort(-w, 1)[:, :4]; q = np.take_along_axis(w, o, 1); q /= q.sum(1, keepdims=True); q = np.round(q * 255).astype(int); q[:, 0] += 255 - q.sum(1)
        out += [o.astype('u1').T.tobytes(), q.astype('u1').T.tobytes()]
    if uv is not None: out += [b'\0' * (sum(map(len, out)) % 2), np.round(np.clip(uv, 0, 1) * 65535).astype('<u2').T.tobytes()]
    b = b''.join(out); b += b'\0' * (len(b) % 2); b += t.astype('<u2').T.tobytes(); open(path, 'wb').write(b); return len(b)


def show(objs, out, views, size=(900, 700), samples=24, lens=60, box=None):
    """Quick Cycles picture. objs: (v, t, colour per corner or one colour, roughness)."""
    import bpy, mathutils
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; al = []
    for v, t, c, ro in objs:
        q = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1); al.append(q); m = bpy.data.meshes.new('m'); m.from_pydata(q.tolist(), [], t.tolist()); m.shade_smooth()
        M = bpy.data.materials.new('m'); M.use_nodes = True; B = M.node_tree.nodes['Principled BSDF']; B.inputs['Roughness'].default_value = ro; c = np.array(c, float)
        if c.ndim == 2:
            a = m.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[c ** 2.2, np.ones(len(c))].ravel()); N = M.node_tree.nodes.new('ShaderNodeVertexColor'); N.layer_name = 'c'; M.node_tree.links.new(N.outputs[0], B.inputs[0])
        else: B.inputs[0].default_value = (*(c ** 2.2), 1)
        m.materials.append(M); S.collection.objects.link(bpy.data.objects.new('o', m))
    al = np.concatenate(al); lo, hi = (al.min(0), al.max(0)) if box is None else box; c = mathutils.Vector((lo + hi) / 2); s = (hi - lo).max() * max(1, 1.0 * size[0] / size[1] * .95)
    W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.6, .72, .9, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .55
    L = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); L.data.energy = 3.6; L.data.angle = .02; L.rotation_euler = (.75, .15, .5); S.collection.objects.link(L)
    C = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(C); S.camera = C; C.data.lens = lens
    S.render.engine = 'CYCLES'; S.cycles.samples = samples; S.cycles.use_denoising = True; S.render.resolution_x, S.render.resolution_y = size; S.view_settings.view_transform = 'Standard'
    for i, d in enumerate(views):
        d = mathutils.Vector(d).normalized(); C.location = c + d * s * lens / 36 * 1.12; C.rotation_euler = (c - C.location).to_track_quat('-Z', 'Y').to_euler(); S.render.filepath = f'{out}{i}.png'; bpy.ops.render.render(write_still=True)
