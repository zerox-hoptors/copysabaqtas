"""Renders a ring of snowy mountains seen from the steppe, as a 360 degree strip with alpha. python range.py out.png [draft]"""
import bpy, sys, math, numpy as np
out = sys.argv[1]; draft = 'draft' in sys.argv; rng = np.random.default_rng(11)
N, SIZE = (900 if draft else 1500), 30000.; ax = np.linspace(-SIZE / 2, SIZE / 2, N); X, Y = np.meshgrid(ax, ax, indexing='ij')


def noise(x, y, seed):
    """Value noise with its slopes."""
    P = np.random.default_rng(seed).random((257, 257)); i, j = np.floor(x).astype(int), np.floor(y).astype(int); u, v = x - i, y - j; i &= 255; j &= 255
    a, b, c, d = P[i, j], P[i + 1, j], P[i, j + 1], P[i + 1, j + 1]; U, V, dU, dV = u ** 3 * (u * (u * 6 - 15) + 10), v ** 3 * (v * (v * 6 - 15) + 10), 30 * u * u * (u - 1) ** 2, 30 * v * v * (v - 1) ** 2
    k1, k2, k4 = b - a, c - a, a - b - c + d; return a + k1 * U + k2 * V + k4 * U * V, dU * (k1 + k4 * V), dV * (k2 + k4 * U)


def eroded(x, y, octaves, seed):
    h = np.zeros_like(x); dx = np.zeros_like(x); dy = np.zeros_like(x); amp, c, s = 1., .8, .6
    for o in range(octaves):
        n, a, b = noise(x + 40, y + 40, seed + o); n = 1 - np.abs(n * 2 - 1) if o < 3 else n; dx += a * (.9 if o else .5); dy += b * (.9 if o else .5); h += amp * n / (1 + dx * dx + dy * dy); amp *= .5; x, y = (c * x - s * y) * 2.02, (s * x + c * y) * 2.02
    return h


R = np.hypot(X, Y); T = np.arctan2(X, Y); ring = np.clip((R - 5200) / 7000, 0, 1); ring = ring * ring * (3 - 2 * ring); swell = .78 + .22 * np.sin(T * 3 + .7) * np.sin(T * 2 + 2)
H = ring * swell * (2650 * eroded(X / 4300, Y / 4300, 11 if not draft else 9, 5) ** 1.15 + 250) + np.clip((R - 1500) / 3500, 0, 1) ** 1.6 * 230 * eroded(X / 1700 + 9, Y / 1700, 7, 40) - 12
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
idx = np.arange(N * N).reshape(N, N); f = np.stack([idx[:-1, :-1], idx[1:, :-1], idx[1:, 1:], idx[:-1, 1:]], -1).reshape(-1, 4); f = f[(R[:-1, :-1].ravel() > 900) & (R[:-1, :-1].ravel() < 14800)]
m = bpy.data.meshes.new('m'); m.vertices.add(N * N); m.vertices.foreach_set('co', np.stack([X, Y, H], -1).ravel()); m.loops.add(f.size); m.loops.foreach_set('vertex_index', f.ravel()); m.polygons.add(len(f)); m.polygons.foreach_set('loop_start', np.arange(len(f)) * 4); m.update(); m.shade_smooth()
gx, gy = np.gradient(H, ax[1] - ax[0]); slope = np.hypot(gx, gy); wob = noise(X / 260, Y / 260, 77)[0]; wob2 = noise(X / 90, Y / 90, 78)[0]; st = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
mix = lambda a, b, k: a + (np.array(b) - a) * k[..., None]
C = np.zeros((N, N, 3)) + np.array([.17, .20, .055]); C = mix(C, [.23, .19, .08], st(.4, .75, wob) * .6); C = mix(C, [.018, .038, .016], st(240, 480, H + wob * 160) * st(1250, 950, H + wob * 260) * st(.44, .56, wob2 * .55 + noise(X / 700, Y / 700, 90)[0] * .5) * .95)
rock = mix(np.zeros((N, N, 3)) + np.array([.115, .10, .088]), [.21, .185, .16], wob2); C = C + (rock - C) * np.maximum(st(.62, .95, slope), st(1150, 1450, H + wob * 200))[..., None]; snow = st(1330, 1780, H + wob * 420 - slope * 330) * st(1.75, 1.0, slope); C = mix(C, [.86, .89, .95], snow)
a = m.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([C, np.ones((N, N, 1))], -1).ravel())
M = bpy.data.materials.new('m'); M.use_nodes = True; t = M.node_tree; n = t.nodes; B = n['Principled BSDF']; B.inputs['Roughness'].default_value = .9; O = n['Material Output']; vc = n.new('ShaderNodeVertexColor'); vc.layer_name = 'c'; t.links.new(vc.outputs[0], B.inputs[0])
nt = n.new('ShaderNodeTexNoise'); nt.inputs['Scale'].default_value = .018; nt.inputs['Detail'].default_value = 8; tc = n.new('ShaderNodeNewGeometry'); t.links.new(tc.outputs['Position'], nt.inputs['Vector']); bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .8; bp.inputs['Distance'].default_value = 26; t.links.new(nt.outputs[0], bp.inputs['Height']); t.links.new(bp.outputs[0], B.inputs['Normal'])
cd = n.new('ShaderNodeCameraData'); ex = n.new('ShaderNodeMath'); ex.operation = 'MULTIPLY'; ex.inputs[1].default_value = -1 / 40000; t.links.new(cd.outputs['View Distance'], ex.inputs[0]); e2 = n.new('ShaderNodeMath'); e2.operation = 'EXPONENT'; t.links.new(ex.outputs[0], e2.inputs[0]); em = n.new('ShaderNodeEmission'); em.inputs[0].default_value = (.46, .60, .78, 1); ms = n.new('ShaderNodeMixShader'); t.links.new(e2.outputs[0], ms.inputs[0]); t.links.new(em.outputs[0], ms.inputs[1]); t.links.new(B.outputs[0], ms.inputs[2]); t.links.new(ms.outputs[0], O.inputs[0]); m.materials.append(M)
S.collection.objects.link(bpy.data.objects.new('o', m)); W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.42, .58, .9, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .75
import mathutils
L = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); L.data.energy = 3.3; L.data.color = (1, .93, .82); L.rotation_euler = mathutils.Vector((22, -10, 17)).to_track_quat('Z', 'Y').to_euler(); S.collection.objects.link(L)
C_ = bpy.data.cameras.new('c'); C_.type = 'PANO'; C_.panorama_type = 'EQUIRECTANGULAR'; C_.latitude_min, C_.latitude_max = math.radians(-1), math.radians(17); C_.longitude_min, C_.longitude_max = -math.pi, math.pi; C_.clip_end = 60000; cam = bpy.data.objects.new('c', C_); cam.location = (0, 0, 30); cam.rotation_euler = (math.pi / 2, 0, 0); S.collection.objects.link(cam); S.camera = cam
S.render.engine = 'CYCLES'; S.cycles.samples = 12 if draft else 20; S.cycles.use_denoising = True; S.cycles.max_bounces = 3; S.render.film_transparent = True; S.render.resolution_x, S.render.resolution_y = (3072, 154) if draft else (6144, 307); S.render.image_settings.color_mode = 'RGBA'; S.view_settings.view_transform = 'Standard'; S.render.filepath = out; bpy.ops.render.render(write_still=True)
