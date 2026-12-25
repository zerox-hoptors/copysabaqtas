"""A seamless tile of steppe grass seen from above, made of real blades. python grass.py out.png [draft]"""
import bpy, sys, math, numpy as np
out = sys.argv[1]; draft = 'draft' in sys.argv; r = np.random.default_rng(4); n = 26000 if draft else 60000; W = 1.6
x, y = r.random((2, n)) * W; h = r.uniform(.05, .13, n) * (1 + .5 * np.sin(x / W * 6.283 * 2 + 1) * np.sin(y / W * 6.283)); a = r.uniform(0, 6.283, n) * .8 + .4; lean = r.uniform(.25, 1.25, n); w = r.uniform(.0018, .0042, n)
dry = np.clip(.28 + .25 * np.sin(x / W * 6.283 + 2 + np.sin(y / W * 6.283 * 2)) + r.normal(0, .25, n), 0, 1); V, F, C = [], [], []
for ox in (-W, 0, W):
    for oy in (-W, 0, W):
        k = (x + ox > -.2) & (x + ox < W + .2) & (y + oy > -.2) & (y + oy < W + .2); X, Y, Hh, A, Le, Wd, D = x[k] + ox, y[k] + oy, h[k], a[k], lean[k], w[k], dry[k]; base = sum(len(q) for q in V); m = len(X); rows = []
        for i, t in enumerate((0, .35, .7, 1)):
            d = Hh * Le * t ** 1.6; z = Hh * t * np.cos(Le * t * .8); px, py = X + np.cos(A) * d, Y + np.sin(A) * d; ww = Wd * (1 - t * .85)
            for s in (-1, 1): rows.append(np.stack([px - np.sin(A) * ww * s, py + np.cos(A) * ww * s, z], 1))
        V.append(np.stack(rows, 1).reshape(-1, 3)); o = base + np.arange(m)[:, None] * 8
        for i in range(3): F.append(np.concatenate([o + i * 2, o + i * 2 + 1, o + i * 2 + 3, o + i * 2 + 2], 1))
        g = np.stack([.10 + .26 * D, .17 + .10 * D, .022 + .06 * D], 1) * r.uniform(.7, 1.25, (m, 1)); C.append(np.repeat(g[:, None], 8, 1).reshape(-1, 3))
V, F, C = np.concatenate(V), np.concatenate(F), np.concatenate(C); bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; m = bpy.data.meshes.new('m')
m.vertices.add(len(V)); m.vertices.foreach_set('co', V.ravel()); m.loops.add(F.size); m.loops.foreach_set('vertex_index', F.ravel()); m.polygons.add(len(F)); m.polygons.foreach_set('loop_start', np.arange(len(F)) * 4); m.update(); c = m.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.c_[C, np.ones(len(C))].ravel())
M = bpy.data.materials.new('m'); M.use_nodes = True; t = M.node_tree; B = t.nodes['Principled BSDF']; B.inputs['Roughness'].default_value = .55; vc = t.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'c'; t.links.new(vc.outputs[0], B.inputs[0]); tr = t.nodes.new('ShaderNodeBsdfTranslucent'); t.links.new(vc.outputs[0], tr.inputs[0]); mx = t.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .35; t.links.new(B.outputs[0], mx.inputs[1]); t.links.new(tr.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], t.nodes['Material Output'].inputs[0]); m.materials.append(M); S.collection.objects.link(bpy.data.objects.new('g', m))
bpy.ops.mesh.primitive_plane_add(size=9, location=(W / 2, W / 2, 0)); E = bpy.data.materials.new('e'); E.use_nodes = True; E.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (.045, .036, .02, 1); bpy.context.object.data.materials.append(E)
w_ = bpy.data.worlds.new('w'); S.world = w_; w_.use_nodes = True; w_.node_tree.nodes['Background'].inputs[0].default_value = (.7, .8, 1, 1); w_.node_tree.nodes['Background'].inputs[1].default_value = 1.1
L = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); L.data.energy = 2.6; L.data.angle = .1; L.rotation_euler = (.5, .35, 0); S.collection.objects.link(L)
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = W; o = bpy.data.objects.new('c', cam); o.location = (W / 2, W / 2, 3); S.collection.objects.link(o); S.camera = o
S.render.engine = 'CYCLES'; S.cycles.samples = 24 if draft else 48; S.cycles.use_denoising = True; S.render.resolution_x = S.render.resolution_y = 512 if draft else 1024; S.view_settings.view_transform = 'Standard'; S.render.filepath = out; bpy.ops.render.render(write_still=True)
