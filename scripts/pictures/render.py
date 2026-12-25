"""Pictures of the 2D games, rendered in Cycles with a clear background.
python render.py <what> <out.png> [size] [samples]   what: marmot burrow rim bomb lock open snake pawn-<hex> man-<hex>"""
import bpy, sys, math, numpy as np, os
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../beasts')
from clay import *
TEX = HERE + '/../../src/assets/tex/'; WHAT, OUT = sys.argv[1:3]; SIZE = int(sys.argv[3]) if len(sys.argv) > 3 else 480; SPP = int(sys.argv[4]) if len(sys.argv) > 4 else 96
rng = np.random.default_rng(3); bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
lin = lambda h: tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)) + (1,)
B = lambda v: np.stack([v[..., 2], -v[..., 0], v[..., 1]], -1)      # sculpture (front +x, up +y) -> Blender (front -y, up +z)


def material(color=(.8, .8, .8, 1), rough=.5, metal=0., tile=None, scale=1., bump=.3, attr=None, mix=1., sub=0., coat=0.):
    m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree; n, l = t.nodes, t.links; b = n['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Base Color'].default_value = color; b.inputs['Subsurface Weight'].default_value = sub; b.inputs['Subsurface Radius'].default_value = (.02, .008, .004); b.inputs['Coat Weight'].default_value = coat; src = None
    if attr: a = n.new('ShaderNodeAttribute'); a.attribute_name = attr; src = a.outputs['Color']; l.new(src, b.inputs['Base Color'])
    if tile:
        im = n.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(TEX + tile + '.webp'); im.image.colorspace_settings.name = 'Non-Color'; im.projection = 'BOX'; im.projection_blend = .25; g = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale,) * 3; l.new(g.outputs['Object'], mp.inputs[0]); l.new(mp.outputs[0], im.inputs[0])
        x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = mix; x.inputs[6].default_value = color; l.new(im.outputs[0], x.inputs[7]); l.new(x.outputs[2], b.inputs['Base Color']); bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .02; l.new(im.outputs[0], bp.inputs['Height']); l.new(bp.outputs[0], b.inputs['Normal'])
        if src: l.new(src, x.inputs[6])
    return m


def body(v, t, mat, col=None, smooth=True):
    m = bpy.data.meshes.new('m'); m.from_pydata(v.tolist(), [], t.tolist()); (m.shade_smooth if smooth else m.shade_flat)(); m.materials.append(mat)
    if col is not None: a = m.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[col, np.ones(len(col))].astype('f4').ravel())
    o = bpy.data.objects.new('o', m); S.collection.objects.link(o); return o


def lathe(pts, mat, n=96, at=(0, 0, 0), fine=10):
    from scipy.interpolate import PchipInterpolator
    p = np.array(pts, float); u = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; w = np.linspace(0, u[-1], len(p) * fine); q = PchipInterpolator(u, p)(w); a = np.arange(n) / n * 2 * np.pi
    v = np.stack([q[:, None, 0] * np.cos(a), q[:, None, 0] * np.sin(a), np.repeat(q[:, 1:2], n, 1)], -1).reshape(-1, 3) + np.array(at); k = len(q); i, j = np.meshgrid(np.arange(k - 1), np.arange(n), indexing='ij'); f = np.stack([i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j], -1).reshape(-1, 4); return body(v, f, mat)


def tube(pts, r, mat, cyc=False):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 6; c.resolution_u = 24; s = c.splines.new('NURBS'); s.points.add(len(pts) - 1); s.use_endpoint_u = True; s.order_u = 4; s.use_cyclic_u = cyc
    for q, p in zip(s.points, pts): q.co = (*p, 1)
    c.materials.append(mat); o = bpy.data.objects.new('t', c); S.collection.objects.link(o); return o


def fur(pos, way, length, color, thick, bend, mat, k=6):
    """Hairs as curves: root, direction, length, own colour; they bend towards `bend`."""
    n = len(pos); c = bpy.data.hair_curves.new('h'); c.add_curves([k] * n); t = np.linspace(0, 1, k); P = pos[:, None] + way[:, None] * (t[:, None] * length[:, None, None]) + bend[:, None] * (t[:, None] ** 2 * length[:, None, None])
    c.attributes['position'].data.foreach_set('vector', P.astype('f4').ravel()); r = c.attributes.get('radius') or c.attributes.new('radius', 'FLOAT', 'POINT'); r.data.foreach_set('value', (thick * (1 - t * .85) * np.ones((n, 1))).astype('f4').ravel()); a = c.attributes.new('c', 'FLOAT_COLOR', 'CURVE'); a.data.foreach_set('color', np.c_[color, np.ones(n)].astype('f4').ravel())
    c.materials.append(mat); o = bpy.data.objects.new('h', c); S.collection.objects.link(o); return o


def spread(v, t, n):
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; w = np.linalg.norm(np.cross(b - a, c - a), axis=1); f = rng.choice(len(t), n, p=w / w.sum()); u, q = rng.random((2, n)); k = u + q > 1; u[k], q[k] = 1 - u[k], 1 - q[k]; return a[f] + (b[f] - a[f]) * u[:, None] + (c[f] - a[f]) * q[:, None], f, np.stack([1 - u - q, u, q], 1)


def shoot(at, look, scale=None, lens=70, w=SIZE, h=SIZE, sun=3.2, sky=.8, side=(-.5, -.7, 1.1), view='Standard', ex=-.25):
    W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; b = W.node_tree.nodes['Background']; b.inputs[0].default_value = (.80, .88, 1, 1); b.inputs[1].default_value = sky
    # The sky of the 3D games over a dark floor, so that metal has something to mirror.
    from PIL import Image as I
    q = np.asarray(I.open(TEX + '../nature/sky.webp').convert('RGB').resize((1024, 256))).astype('f4') / 255; g = np.concatenate([q, np.tile(np.linspace([.30, .29, .24], [.10, .09, .07], 256)[:, None], (1, 1024, 1))]); im = bpy.data.images.new('sky', 1024, 512); im.pixels.foreach_set(np.dstack([g[::-1], np.ones((512, 1024))]).astype('f4').ravel()); im.update()
    e = W.node_tree.nodes.new('ShaderNodeTexEnvironment'); e.image = im; W.node_tree.links.new(e.outputs[0], b.inputs[0])
    for e, d, c, a in ((sun, side, (1, .95, .87), .12), (sun * .35, (1.2, .5, .7), (.8, .9, 1), .5)): L = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); L.data.energy = e; L.data.angle = a; L.data.color = c; L.rotation_euler = Vector(d).to_track_quat('Z', 'Y').to_euler(); S.collection.objects.link(L)
    C = bpy.data.cameras.new('c'); C.lens = lens; o = bpy.data.objects.new('c', C); o.location = at; o.rotation_euler = (Vector(look) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o); S.camera = o
    if scale: C.type = 'ORTHO'; C.ortho_scale = scale
    r = S.render; r.engine = 'CYCLES'; S.cycles.samples = SPP; S.cycles.use_denoising = True; r.film_transparent = True; r.resolution_x, r.resolution_y = w, h; r.image_settings.color_mode = 'RGBA'; S.view_settings.view_transform = view; S.view_settings.look = 'AgX - Medium High Contrast' if view == 'AgX' else 'None'; S.view_settings.exposure = ex; r.filepath = OUT; bpy.ops.render.render(write_still=True)


def earth(front):
    """Mound of a burrow with grass; `front` = only the lip before the hole."""
    n, m = 160, 60; a = np.arange(n) / n * 2 * np.pi; r = np.linspace(.62, 1.42, m); R, A = np.meshgrid(r, a, indexing='ij'); u = (R - .62) / .8; wob = 1 + .05 * np.sin(A * 5 + 1) + .03 * np.sin(A * 11)
    Z = .20 * np.exp(-((u - .28) / .26) ** 2) * wob + .035 * np.sin(A * 9 + R * 14) * np.sin(R * 17 + A * 3) * (1 - u) - .10 * u ** 2; Z[0] = -.7; Z[1] = -.25; Z[2] = -.02; X, Y = R * np.cos(A) * wob, R * np.sin(A) * wob * .72
    X[0] *= .95; v = np.stack([X, Y, Z], -1).reshape(-1, 3); i, j = np.meshgrid(np.arange(m - 1), np.arange(n), indexing='ij'); f = np.stack([i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n], -1).reshape(-1, 4)
    if front: f = f[(v[f][:, :, 1].mean(1) < -.02) & ((i.ravel() > 1))]
    body(v, f, material((.30, .17, .08, 1), .95, tile='soil', scale=.9, bump=.9)); d = lambda q: q[:, 1] < 0 if front else np.ones(len(q), bool)
    k = 900; q = rng.normal(size=(k, 2)); q /= np.linalg.norm(q, axis=1, keepdims=True); rr = .72 + .68 * rng.random(k); s = .012 + .03 * rng.random(k) ** 3; P = np.c_[q[:, 0] * rr, q[:, 1] * rr * .72]; P = P[d(P)]; s = s[:len(P)]; ico = bpy.data.meshes.new('i')
    import bmesh; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1); iv = np.array([x.co[:] for x in bm.verts]); it = np.array([[x.index for x in y.verts] for y in bm.faces]); uu = (rr[:len(P)] - .62) / .8; Zp = .20 * np.exp(-((uu - .28) / .26) ** 2) - .10 * uu ** 2
    body((iv[None] * s[:, None, None] * rng.uniform(.7, 1.3, (len(P), 1, 3)) + np.c_[P, Zp][:, None]).reshape(-1, 3), (it[None] + np.arange(len(P))[:, None, None] * len(iv)).reshape(-1, 3), material((.26, .15, .075, 1), 1, tile='soil', scale=3, bump=.5))
    k = 9000; an = rng.random(k) * 6.283; rr = 1.0 + .48 * rng.random(k) ** .7; P = np.c_[np.cos(an) * rr, np.sin(an) * rr * .72]; q = d(P + [0, .0]); P = P[q]; rr = rr[q]; k = len(P); uu = (rr - .62) / .8; tone = rng.random((k, 1)); w = rng.normal(size=(k, 3)) * [.35, .35, .1] + [0, 0, 1]; w /= np.linalg.norm(w, axis=1, keepdims=True)
    fur(np.c_[P, .18 * np.exp(-((uu - .28) / .26) ** 2) - .10 * uu ** 2 - .02], w, .10 + .16 * rng.random(k), np.array([.07, .15, .02]) * (.6 + tone) + np.array([.16, .12, .02]) * tone ** 3, .0075, rng.normal(size=(k, 3)) * .45 + [0, 0, -.15], material(rough=.6, attr='c'))


def marmot():
    c = Clay((-.55, -1.0, -.62), (.75, 1.0, .62), .016); b = 'b'
    c.ell(b, (-.02, -.55, 0), (.40, .62, .47), k=.15).ell(b, (.02, -.05, 0), (.32, .40, .37), k=.15).ell(b, (.04, .38, 0), (.33, .30, .335), k=.14).ell(b, (.16, .24, .17), (.21, .19, .165), k=.09)           # body, head, cheeks
    c.ell(b, (.33, .285, 0), (.17, .125, .135), -8, k=.08).ell(b, (.41, .25, .05), (.085, .075, .075), k=.05).ell(b, (.36, .165, 0), (.10, .055, .075), k=.04)                                   # muzzle, chin
    c.ell(b, (-.05, .635, .235), (.045, .075, .072), k=.035).ell(b, (.0, .635, .235), (.03, .052, .05), k=.02, cut=True).ell(b, (.285, .455, .158), (.055, .05, .035), k=.03, cut=True)                      # ears, eye hollows
    c.cone(b, (.10, -.12, .34), (.33, -.33, .26), .10, .075, k=.08).cone(b, (.33, -.33, .26), (.43, -.26, .13), .072, .055, k=.04).ell(b, (.45, -.25, .11), (.06, .045, .07), k=.03)                         # arms
    v, t = c.mesh(.7); v, t = simplify(v, t, 42000); n = normals(v, t); st = lambda a, b_, q: (lambda s: s * s * (3 - 2 * s))(np.clip((q - a) / (b_ - a), 0, 1))
    def paint(p, nn):
        x, y, z = p[:, 0], p[:, 1], np.abs(p[:, 2]); base = np.array([.50, .30, .125]) * np.ones((len(p), 1)); mix = lambda col, k: base + (np.array(col) - base) * k[:, None]
        base = mix([.60, .40, .20], st(-.1, -.5, y) * st(.1, .3, x)); base = mix([.16, .085, .04], st(.50, .66, y + x * .25) * .85); base = mix([.17, .09, .045], st(.40, .47, y) * st(.30, .22, x) * st(.12, .2, z) * .35); base = mix([.66, .47, .26], st(.34, .22, y) * st(.12, .2, z) * st(.0, .12, x) * st(.0, .1, y)); base = mix([.72, .60, .44], st(.34, .43, x) * st(.36, .30, y) * st(.1, .14, y)); return mix([.10, .06, .035], st(.37, .42, x) * st(-.1, -.2, y) * .75)
    skin = body(B(v), t, material((.10, .05, .03, 1), .7))
    N = 210000; p, f, w = spread(v, t, N); q = np.einsum('ij,ijk->ik', w, n[t[f]]); q /= np.linalg.norm(q, axis=1, keepdims=True); x, y, z = p.T; az = np.abs(z)
    nose = np.linalg.norm((p - [.475, .305, 0]) / [.055, .045, .065], axis=1) < 1; eye = np.linalg.norm(np.c_[x - .29, y - .455, az - .155], axis=1) < .064; mouth = (x > .36) & (y < .205) & (y > .175) & (az < .04); hand = (np.linalg.norm(np.c_[x - .455, y + .25, az - .11], axis=1) < .05)
    keep = ~(nose | eye | mouth | hand); p, q, x, y, az = p[keep], q[keep], x[keep], y[keep], az[keep]; N = len(p); flow = np.c_[-.55 * st(.0, .3, y), -1. + .6 * st(.3, .6, y), np.tanh(p[:, 2] / .12) * .35 + .12 * np.sin(p[:, 1] * 23 + p[:, 2] * 9)]; flow -= (flow * q).sum(1, keepdims=True) * q; flow /= np.maximum(np.linalg.norm(flow, axis=1, keepdims=True), 1e-6)
    L = .035 + .055 * st(.25, .05, x) + .05 * st(.15, -.2, y); L *= 1 - .72 * st(.24, .38, x) * st(.0, .2, y); L *= 1 - .5 * (np.abs(y - .64) < .08) * (az > .16); L *= rng.uniform(.6, 1.25, N); long = rng.random(N) < .12; L[long] *= 1.35
    clump = np.sin(p @ [31, 17, 23] + 2 * np.sin(p @ [13, 29, 11])) * .22; way = q * .62 + flow * .8 + rng.normal(size=(N, 3)) * .16 + np.cross(q, flow) * clump[:, None]; way /= np.linalg.norm(way, axis=1, keepdims=True); col = paint(p, q) * rng.uniform(.62, 1.28, (N, 1)); dark = rng.random(N) < .14 * st(.35, .1, x); col[dark] *= .35
    fur(B(p), B(way), L, col, .0021, B(flow * .35 - q * .12), material(rough=.42, attr='c')); black = material((.008, .006, .005, 1), .06, coat=1.); sphere = lambda at, r, m, s=(1, 1, 1): (bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32, radius=r, location=at), setattr(bpy.context.object, 'scale', s), bpy.ops.object.shade_smooth(), bpy.context.object.data.materials.append(m))
    for s in (1, -1): sphere(B(np.array([.285, .455, .152 * s])), .059, black)
    sphere(B(np.array([.468, .305, 0])), .05, material((.018, .011, .010, 1), .32, coat=.4), (1.15, .75, .78)); tooth = material((.86, .74, .50, 1), .22, sub=.2)
    for s in (1, -1):
        bpy.ops.mesh.primitive_cube_add(size=1, location=B(np.array([.418, .150, .0175 * s]))); o = bpy.context.object; o.scale = (.031, .016, .085); m = o.modifiers.new('b', 'BEVEL'); m.width = .22; m.segments = 4; bpy.ops.object.shade_smooth(); o.data.materials.append(tooth)
        for k in range(9): a = k / 8; tube([B(np.array(q_)) for q_ in ([.41, .27 - a * .04, .09 * s], [.44, .30 - a * .12, .24 * s], [.36 - .1 * a, .33 - a * .3, .46 * s])], .0016, material((.02, .015, .01, 1), .4))
        for k in range(4): tube([B(np.array(q_)) for q_ in ([.47, -.235, (.075 + k * .024) * s], [.505, -.245, (.07 + k * .024) * s], [.52, -.285, (.066 + k * .024) * s])], .008, material((.02, .014, .01, 1), .3))


def bomb():
    iron = material((.045, .047, .052, 1), .38, .85, 'stone', .35, .22, mix=.55); bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=64, radius=1); bpy.ops.object.shade_smooth(); bpy.context.object.data.materials.append(iron); M = Matrix.Rotation(math.radians(32), 4, 'Y')
    neck = lathe([(.0, 1.20), (.23, 1.20), (.265, 1.17), (.27, 1.0), (.30, .96), (.34, .93), (.34, .85)], iron); neck.matrix_world = M; seam = tube([(math.cos(a) * 1.002, math.sin(a) * 1.002, 0) for a in np.linspace(0, 2 * math.pi, 40)[:-1]], .012, iron, True); seam.matrix_world = Matrix.Rotation(math.radians(58), 4, 'X')
    path = [M @ Vector(p) for p in ((0, 0, 1.15), (0, 0, 1.38), (.16, 0, 1.56), (.40, .0, 1.60), (.56, 0, 1.47))]; from scipy.interpolate import CubicSpline
    q = CubicSpline(np.linspace(0, 1, 5), np.array(path))(np.linspace(0, 1, 160)); d = np.gradient(q, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); u = np.cross(d, [0, 1, 0]); u /= np.linalg.norm(u, axis=1, keepdims=True); w = np.cross(d, u); a = np.linspace(0, 44, 160)
    for k in range(3): tube((q + (u * np.cos(a + k * 2.094)[:, None] + w * np.sin(a + k * 2.094)[:, None]) * .030).tolist(), .031, material((.55, .37, .17, 1), .9, tile='hair', scale=5, bump=.5))
    open(OUT + '.txt', 'w').write(str(q[-1].tolist()))


def lock(opened):
    brass = material((.78, .50, .14, 1), .27, 1., 'metal', .5, .06, mix=.45); steel = material((.72, .73, .75, 1), .16, 1., 'metal', .5, .05, mix=.4); dark = material((.012, .010, .008, 1), .6)
    def box(at, size, r, m): bpy.ops.mesh.primitive_cube_add(size=1, location=at); o = bpy.context.object; o.scale = size; bpy.ops.object.transform_apply(scale=True, location=False, rotation=False); b = o.modifiers.new('b', 'BEVEL'); b.width = r; b.segments = 8; bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o
    box((0, 0, 0), (1.62, .62, 1.24), .15, brass)
    for z in (.43, -.43): box((0, 0, z), (1.66, .65, .035), .014, brass)
    for x in (-.64, .64):
        for z in (-.27, .27): bpy.ops.mesh.primitive_uv_sphere_add(radius=.052, location=(x, -.305, z)); bpy.context.object.scale = (1, .55, 1); bpy.ops.object.shade_smooth(); bpy.context.object.data.materials.append(steel)
    for y, r, m in ((-.312, .235, brass), (-.332, .175, steel)): bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=r, depth=.05, location=(0, y, .03), rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; b = o.modifiers.new('b', 'BEVEL'); b.width = .015; b.segments = 4; bpy.ops.object.shade_smooth(); o.data.materials.append(m)
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=.062, depth=.03, location=(0, -.352, .085), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(dark); box((0, -.352, -.02), (.056, .03, .19), .006, dark)
    up = .30 if opened else 0; s = tube([(-.5, 0, .3)] * 2 + [(-.5, 0, .9 + up), (-.5, 0, 1.12 + up), (-.36, 0, 1.45 + up), (0, 0, 1.56 + up), (.36, 0, 1.45 + up), (.5, 0, 1.12 + up)] + ([(.5, 0, .78 + up)] * 2 if opened else [(.5, 0, .9), (.5, 0, .3), (.5, 0, .3)]), .118, steel); s.data.use_fill_caps = True
    if opened: s.rotation_euler = (0, 0, math.radians(-28)); s.location = (-.5 + .5 * math.cos(math.radians(-28)), .5 * math.sin(math.radians(-28)), 0)
    for x in (-.5, .5): bpy.ops.mesh.primitive_torus_add(location=(x, 0, .625), major_radius=.135, minor_radius=.028); bpy.ops.object.shade_smooth(); bpy.context.object.data.materials.append(brass)


def snake():
    """Head from above, nose towards +x of the picture."""
    c = Clay((-1.3, -.4, -.7), (1.1, .5, .7), .014); b = 'b'; c.cone(b, (-1.6, 0, 0), (-.35, .02, 0), .30, .27, 1.05, k=.2).ell(b, (.0, .04, .0), (.52, .24, .40), k=.2).ell(b, (-.12, .02, .20), (.34, .20, .20), k=.12).ell(b, (.42, .03, 0), (.42, .185, .27), k=.15).ell(b, (.72, .02, 0), (.20, .14, .19), k=.1)
    c.cone(b, (-.05, .20, .20), (.52, .165, .17), .045, .03, k=.05).ell(b, (.27, .13, .265), (.075, .07, .06), k=.03, cut=True).ell(b, (.83, .10, .07), (.03, .03, .022), k=.015, cut=True)
    v, t = c.mesh(.6); v, t = simplify(v, t, 40000); x, y, z = v.T
    # Scales: small plates on the neck, wide shields on the head
    u, w = x * 13, np.arctan2(z, y + .05) * 5.2; i = np.floor(u); fx = u - i; fw = (w + .5 * (i % 2)) % 1 - .5; plate = np.clip(1 - np.maximum(np.abs(fw) * 2, np.abs(fx - .5) * 2) ** 4, 0, 1); head = np.clip((x + .25) / .3, 0, 1); shield = np.clip(np.abs(np.sin(x * 7 + np.abs(z) * 5)) * 6, 0, 1) * np.clip(np.abs(z) * 40, 0, 1)
    n = normals(v, t); v = v + n * ((plate * (1 - head) + shield * head * .5) * .011)[:, None]; pat = np.clip(np.sin(x * 11 + 1.2) * 2.2 - np.abs(z) * 7 + 1.0, 0, 1) * (1 - head); eyeband = np.exp(-((np.abs(z) - .27 + (x - .27) * -.12) / .045) ** 2) * (x < .3) * (x > -.5)
    base = np.array([.115, .20, .035]) * np.ones((len(v), 1)); base = base + (np.array([.33, .36, .10]) - base) * np.clip(np.abs(z) * 2.6 - .3, 0, 1)[:, None] * .7; base = base + (np.array([.022, .032, .010]) - base) * np.maximum(pat, eyeband * .9)[:, None]; base *= (.45 + .55 * np.maximum(plate * (1 - head), shield * head))[:, None]
    body(B(v), t, material(rough=.33, attr='c', coat=.25), base); m = material((.75, .42, .05, 1), .08, coat=1); k = material((.004, .004, .004, 1), .1)
    for s in (1, -1):
        for r, at, mm, sc in ((.068, (.275, .118, .238 * s), m, (1, 1, 1)), (.045, (.28, .155, .252 * s), k, (.38, 1.2, .75))): bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, radius=r, location=B(np.array(at))); bpy.context.object.scale = sc; bpy.ops.object.shade_smooth(); bpy.context.object.data.materials.append(mm)
        tube([B(np.array(q)) for q in ([.86, .0, 0], [1.02, .0, 0], [1.12, .0, .03 * s], [1.20, .0, .09 * s])], .013, material((.35, .02, .03, 1), .3))


def pawn(h):
    lathe([(.0, 0), (.50, 0), (.52, .05), (.50, .13), (.40, .18), (.40, .22), (.44, .26), (.36, .32), (.22, .50), (.16, .75), (.145, .92), (.26, .97), (.27, 1.02), (.15, 1.07), (.17, 1.10), (.28, 1.22), (.305, 1.37), (.27, 1.52), (.15, 1.645), (.0, 1.675)], material(lin(h), .24, 0, 'wood', .55, .05, mix=.5, coat=.8), at=(0, 0, 0))


def man(h):
    """The person of the 3D games, leaning back on a rope."""
    D = HERE + '/../../src/assets/beasts/'; J = [('hips', -1, -.031, .881, 0), ('spine', 0, .015, 1.003, 0), ('chest', 1, .026, 1.096, 0), ('neck', 2, .007, 1.406, 0), ('head', 3, .016, 1.514, 0)]
    for n, p, x, y, z in (('arm', 2, .015, 1.341, .168), ('fore', 5, .013, 1.166, .313), ('hand', 7, .176, 1.062, .431), ('thigh', 0, .012, .865, .11), ('shin', 11, .032, .447, .158), ('foot', 13, -.001, .072, .22)): J += [(n + 'L', p, x, y, z), (n + 'R', p + 1 if p > 4 else p, x, y, -z)]
    N = [j[0] for j in J]; R0 = np.array([j[2:] for j in J]); P = [j[1] for j in J]; G = {}; from scipy.spatial.transform import Rotation as Q
    lean = {'hips': 24, 'spine': 5, 'chest': -4, 'neck': -10, 'head': -10}; limb = dict(armL=(.90, -.42, -.10), foreL=(.93, .05, -.42), armR=(.80, -.48, .05), foreR=(.88, .16, .46), thighL=(.95, -.70, .10), shinL=(.16, -1, .02), thighR=(.62, -.95, -.12), shinR=(-.42, -1, -.02), footL=None, footR=None, handL=None, handR=None)
    nxt = dict(arm='fore', fore='hand', thigh='shin', shin='foot'); pos = {}
    for i, n in enumerate(N):
        up = Q.identity() if P[i] < 0 else G[N[P[i]]]; pos[n] = R0[i].copy() if P[i] < 0 else pos[N[P[i]]] + up.apply(R0[i] - R0[P[i]])
        if n in lean: G[n] = up * Q.from_euler('z', lean[n], degrees=True)
        elif limb.get(n): a = R0[N.index(nxt[n[:-1]] + n[-1])] - R0[i]; a /= np.linalg.norm(a); b = np.array(limb[n]); b = b / np.linalg.norm(b); G[n] = Q.align_vectors([b], [a])[0]
        else: G[n] = up if n[0] == 'h' else Q.from_euler('z', 14 if n == 'footL' else 6, degrees=True)
    for name in ('clothes', 'person'):
        b = open(f'{D}{name}.bin', 'rb').read(); _, n, f, bits = (int(q) for q in np.frombuffer(b, '<u4', 4)); box = np.frombuffer(b, '<f4', 6, 16); at = [40]
        def take(d, k, c=n): r = np.frombuffer(b, d, c * k, at[0]).reshape(k, c).T; at[0] += r.nbytes; return r
        p = take('<u2', 3) / 65535 * (box[3:] - box[:3]) + box[:3]; take('i1', 3); col = take('u1', 4) / 255; ix, w = take('u1', 4), take('u1', 4) / 255; at[0] += at[0] % 2; uv = take('<u2', 2) / 65535 if bits & 2 else None; at[0] += at[0] % 2; t = take('<u2', 3, f).astype(int); v = np.zeros_like(p)
        for i, q in enumerate(N): k = (w * (ix == i)).sum(1); v += k[:, None] * (G[q].apply(p - R0[i]) + pos[q])
        if name == 'clothes':
            x, y, z = p.T; az = np.abs(z); hy = y - 1.6293; hat = (y > 1.44) & (np.hypot(x - .016, z) < .2) & (hy > -.16); crown = hat & (hy > .082 - np.maximum(x - .016, 0) * .06); boots = y < .417; belt = (np.abs(y - .9813) < .028) & (az < .2); trousers = (y < .572) & ~boots; furm = hat & ~crown; dye = np.array(lin(h)[:3]) * .85
            c = np.ones((n, 1)) * dye; gold = np.array([.68, .44, .12]); line = np.where(y > .9813, z - .09 * np.clip((y - .9813) / .36, 0, 1) + .045, z + .045); el, wr = np.array([.013, 1.166, .313]), np.array([.176, 1.062, .431]); s = ((np.c_[x, y, az] - el) @ (wr - el)) / ((wr - el) @ (wr - el)); arm = (az > .2) & (y > .95)
            c[((np.abs(line) < .024) & (x > .02) & ~arm) | ((np.hypot(x, z) < .115) & (y > 1.385) & ~hat) | (arm & (s > .78)) | ((y > .55) & (y < .607))] = gold; c[furm] = [.16, .08, .035]; c[boots] = [.075, .032, .016]; c[trousers] = [.045, .03, .024]; c[belt] = [.05, .022, .012]; m = material(rough=.75, attr='c', tile='cloth', scale=3.2, bump=.12, mix=.6); body(B(v), t, m, c)
            q, fi, wt = spread(v, t[furm[t].all(1)], 26000); tt = t[furm[t].all(1)][fi]; nn = np.einsum('ij,ijk->ik', wt, normals(v, t)[tt]); wy = nn * .7 + rng.normal(size=nn.shape) * .35 + [0, -.4, 0]; wy /= np.linalg.norm(wy, axis=1, keepdims=True); fur(B(q), B(wy), rng.uniform(.018, .04, len(q)), np.array([.20, .10, .045]) * rng.uniform(.35, 1.7, (len(q), 1)), .0011, B(np.tile([0, -.4, 0], (len(q), 1))), material(rough=.5, attr='c'))
        else:
            m = material(rough=.5, sub=.15); im = m.node_tree.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(D + 'face.webp'); m.node_tree.links.new(im.outputs[0], m.node_tree.nodes['Principled BSDF'].inputs[0]); o = body(B(v), t, m); lay = o.data.uv_layers.new(name='uv'); lay.data.foreach_set('uv', (np.c_[uv[:, 0], 1 - uv[:, 1]][t.ravel()]).astype('f4').ravel()); hd = N.index('head')
            for s in (1, -1):
                for r, e, cc in ((.0118, (.1245, 1.5452, .0308 * s), (.8, .77, .72, 1)), (.0072, (.1305, 1.5452, .0305 * s), (.01, .005, .003, 1))): bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=B(G['head'].apply(np.array(e) - R0[hd]) + pos['head'])); bpy.ops.object.shade_smooth(); bpy.context.object.data.materials.append(material(cc, .1))
    print('hands', pos['handL'], pos['handR'], 'feet', pos['footL'], pos['footR'])


k = WHAT.split('-')
if k[0] == 'marmot': marmot(); shoot((0, -6, .55), (0, 0, .02), 1.62, w=SIZE, h=int(SIZE * 1.08), view='AgX', ex=.5, sky=1.)
elif k[0] in ('burrow', 'rim'): earth(k[0] == 'rim'); shoot((0, -6, 3.3), (0, 0, .02), 3.1, w=SIZE, h=int(SIZE * .52), view='AgX', ex=.4, sky=1.)
elif k[0] == 'bomb': bomb(); shoot((0, -7, 1.6), (.28, 0, .18), 3.15, sun=3.4)
elif k[0] in ('lock', 'open'): lock(k[0] == 'open'); shoot((.9, -7, 1.5), (0, 0, .62), 2.95, w=int(SIZE * .82), sun=2.4, sky=1.)
elif k[0] == 'snake': snake(); shoot((0, 0, 6), (0, -.0001, 0), 2.6)
elif k[0] == 'pawn': pawn(k[1]); shoot((0, -6, 2.2), (0, 0, .82), 2.0, w=int(SIZE * .66))
elif k[0] == 'man': man(k[1]); shoot((-7, 0, 1.25), (0, 0, .93), 2.15, side=(-.9, -.5, 1.2))
