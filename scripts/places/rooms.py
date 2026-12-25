"""python rooms.py [--show DIR] [--quick] [names…]   writes src/assets/inside/<name>.bin, .webp and .json; --show also takes pictures from the door."""
import sys, os, importlib
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
from room import *
ALL = {}
for m in ('inkz', 'inworld', 'infar'):
    if os.path.exists(f'{HERE}/{m}.py'): ALL.update(importlib.import_module(m).ROOMS)
OUT = HERE + '/../../src/assets/inside'; args = sys.argv[1:]; quick = '--quick' in args; show = args[args.index('--show') + 1] if '--show' in args else None; args = [a for a in args if a not in ('--show', '--quick', show)]


def look(s, v, n, uv, tris, path):
    import bpy
    from mathutils import Vector
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = 6; S.cycles.max_bounces = 0; S.render.resolution_x = 760; S.render.resolution_y = 520; S.view_settings.view_transform = 'Standard'; T = np.concatenate(tris); me = bpy.data.meshes.new('m'); me.from_pydata(np.stack([v[:, 0], -v[:, 2], v[:, 1]], -1).tolist(), [], T.tolist()); L = me.uv_layers.new(name='u'); L.data.foreach_set('uv', uv[T.ravel()].astype('f4').ravel())
    m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree; x = t.nodes.new('ShaderNodeTexImage'); x.image = bpy.data.images.load(os.path.abspath(f'{OUT}/{s.name}.webp')); e = t.nodes.new('ShaderNodeEmission'); t.links.new(x.outputs[0], e.inputs[0]); g = t.nodes.new('ShaderNodeNewGeometry'); mix_ = t.nodes.new('ShaderNodeMixShader'); clear = t.nodes.new('ShaderNodeBsdfTransparent'); t.links.new(g.outputs['Backfacing'], mix_.inputs[0]); t.links.new(e.outputs[0], mix_.inputs[1]); t.links.new(clear.outputs[0], mix_.inputs[2]); t.links.new(mix_.outputs[0], t.nodes['Material Output'].inputs[0]); me.materials.append(m); S.cycles.transparent_max_bounces = 8; S.collection.objects.link(bpy.data.objects.new('o', me))
    cam = bpy.data.cameras.new('c'); cam.angle = 1.35; cam.clip_start = .05; c = S.camera = bpy.data.objects.new('c', cam); S.collection.objects.link(c); a, z = s.start
    for i, (p, to) in enumerate((((a, z), (0, -.12, -1)), ((0, 0), (-1, -.1, -.25)), ((0, 0), (1, -.1, -.25)))):
        c.location = (p[0], -p[1], s.eye); c.rotation_euler = Vector((to[0], -to[2], to[1])).to_track_quat('-Z', 'Y').to_euler(); S.render.filepath = f'{path}/in-{s.name}-{i}.png'; bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    for name in args or ALL:
        s, o = ALL[name](); a = finish(s, OUT, **{**o, **(dict(spp=12) if quick else {})})
        if show: look(s, *a, show)
