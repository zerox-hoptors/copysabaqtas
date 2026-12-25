"""python build.py [--show DIR] [names…]   writes src/assets/places/<name>.bin and .webp; --show also renders a look at each."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
from kit import *
import kz, world
OUT = HERE + '/../../src/assets/places'; args = sys.argv[1:]; show = args[args.index('--show') + 1] if '--show' in args else None
if show: args = [a for a in args if a not in ('--show', show)]
ALL = {**kz.SITES, **world.SITES}


def look(name, v, n, uv, tris, path):
    import bpy
    from mathutils import Vector
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = 12; S.cycles.use_denoising = True; S.render.resolution_x = S.render.resolution_y = 420; S.view_settings.view_transform = 'Standard'; w = S.world = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.62, .78, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .75
    T = np.concatenate(tris); me = bpy.data.meshes.new('m'); me.from_pydata(np.stack([v[:, 0], -v[:, 2], v[:, 1]], -1).tolist(), [], T.tolist()); L = me.uv_layers.new(name='u'); L.data.foreach_set('uv', uv[T.ravel()].astype('f4').ravel()); me.shade_smooth(); me.normals_split_custom_set_from_vertices(np.stack([n[:, 0], -n[:, 2], n[:, 1]], -1).tolist()); im = bpy.data.images.load(os.path.abspath(f'{OUT}/{name}.webp'))
    for r, me_ in ((.85, 0), (.2, 0), (.28, 1)):
        m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = me_; x = t.nodes.new('ShaderNodeTexImage'); x.image = im; t.links.new(x.outputs[0], b.inputs['Base Color']); me.materials.append(m)
    me.polygons.foreach_set('material_index', np.repeat([0, 1, 2], [len(x) for x in tris]).astype('i4')); S.collection.objects.link(bpy.data.objects.new('o', me)); g = bpy.data.meshes.new('g'); g.from_pydata([(-9, -9, -.015), (9, -9, -.015), (9, 9, -.015), (-9, 9, -.015)], [], [(0, 1, 2, 3)]); m = bpy.data.materials.new('g'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (.22, .24, .1, 1); g.materials.append(m); S.collection.objects.link(bpy.data.objects.new('g', g))
    sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 3.6; sun.angle = .03; o = bpy.data.objects.new('s', sun); o.rotation_euler = Vector((-.55, .7, -.85)).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o); cam = bpy.data.cameras.new('c'); c = S.camera = bpy.data.objects.new('c', cam); S.collection.objects.link(c); cam.lens = 60; top = v[:, 1].max()
    for i, at in enumerate(((2.2, -4.6, 1.5), (0, -3.1, 4.6))): c.location = Vector(at) * max(1, top / 2.1) + Vector((0, 0, top * .45)); c.rotation_euler = (Vector((0, 0, top * .45)) - c.location).to_track_quat('-Z', 'Y').to_euler(); S.render.filepath = f'{path}/{name}-{i}.png'; bpy.ops.render.render(write_still=True)


for name in args or ALL:
    s, o = ALL[name](); a = build(s, OUT, **o)
    if show: look(s.name, *a, show)
