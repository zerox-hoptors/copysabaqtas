"""The inside of a place: a room in metres with things to look at. Light is baked with Cycles, so a phone only shows a picture on shapes.
The visitor comes in from +z and looks to -z."""
import json
from kit import *
from kit import raster, pack


class Room(Site):
    def __init__(s, name, title, size=1536): super().__init__(name, size); s.title, s.items, s.lamps, s.g, s.area, s.start, s.sky, s.eye, s.expo = title, [], [], 0., None, None, .12, 1.6, .38
    def add(s, *a, **k):
        n = len(s.charts); super().add(*a, **k)
        for c in s.charts[n:]: c.glow = s.g; c.share = (c.share, s.g) if c.share else None
    @contextmanager
    def glow(s, k=1.): old = s.g; s.g = k; yield; s.g = old
    @contextmanager
    def item(s, name, text, show=None):
        """Everything made inside belongs to one thing that can be tapped."""
        n = len(s.charts); old = s.dense; s.dense = old * 1.5; yield; s.dense = old; v = np.concatenate([c.v for c in s.charts[n:]]); lo, hi = v.min(0), v.max(0); s.items.append(dict(n=name, t=text, lo=lo.round(2).tolist(), hi=hi.round(2).tolist()))
    def lamp(s, x, y, z, power=60, color='ffd9a8', r=.12): p = s.m @ V(x, y, z, 1); s.lamps.append(('POINT', p[:3], None, power, rgb(color), r))
    def pane(s, w, h, power=None, color='dcebff'):
        """Daylight of a window: stands at the origin and shines to +z."""
        s.lamps.append(('AREA', s.m @ V(0, 0, .06, 1), s.m[:3, :3] @ V(0, 0, 1), (power or 55) * w * h, rgb(color), (w, h)))
    def sun(s, x, y, z, to, power=3000, color='fff0d0'): s.lamps.append(('SPOT', V(x, y, z), V(*to) - V(x, y, z), power, rgb(color), .05))
    def tube(s, pts, r, paint, n=6, gloss=0, fine=1, up=None):
        p = np.array(pts, float); u, d, w = np.linalg.svd(p - p.mean(0), full_matrices=True)
        if up is None and len(p) > 2 and d[1] > d[0] * .02 and (len(d) < 3 or d[2] < d[1] * .3): up = w[2]  # a flat curve keeps its frame
        super().tube(pts, r, paint, n, gloss, fine, up)
    # ---- the shell
    def hall(s, w, h, d, wall, floor, top, margin=.7, walls=None):
        s.w, s.h, s.d = w, h, d; a, b = w / 2, d / 2; n, m = max(1, int(w / 1.5)), max(1, int(d / 1.5)); P = lambda f, n, m: np.array([[f(i / n, j / m) for i in range(n + 1)] for j in range(m + 1)])
        s.grid(P(lambda u, v: (-a + w * u, 0, b - d * v), n, m), floor)
        if top is not None:
            with s.detail(.6): s.grid(P(lambda u, v: (-a + w * u, h, -b + d * v), n, m), top)
        for i, k in enumerate('nesw'):
            q = (walls or {}).get(k, wall)
            if q is not None:
                with s.side(k): L = w if k in 'ns' else d; s.grid(P(lambda u, v: (-L / 2 + L * u, h * v, 0), max(1, int(L / 1.5)), 2), q)
        s.area = [round(-a + margin, 2), round(-b + margin, 2), round(a - margin, 2), round(b - margin, 2)]; s.start = [0, round(b - margin, 2)]
    def side(s, k, x=0, y=0, out=0.):
        """A wall as a plane: x along it, y up, +z into the room."""
        a, b, t = {'n': (0, -s.d / 2, 0), 's': (0, s.d / 2, math.pi), 'w': (-s.w / 2, 0, math.pi / 2), 'e': (s.w / 2, 0, -math.pi / 2)}[k]; c, e = math.cos(t), math.sin(t); return s.at(a + c * x + e * out, y, b - e * x + c * out, t)
    def turret(s, r, h, wall, floor, n=40, margin=.7, a0=0., a1=1., top=None):
        """A round wall seen from inside."""
        s.w = s.d = r * 2; s.h = h; s.bowl([(r, 0), (r, h)], wall, n, a0=a0, a1=a1); s.disc(r, floor, 0, n); q = (r - margin) * .74; s.area = [-round(q, 2), -round(q, 2), round(q, 2), round(q, 2)]; s.start = [0, round(q, 2)]
        if top is not None:
            with s.at(0, h, 0, tip=math.pi): s.disc(r, top, 0, n)
    def bowl(s, prof, paint, n=40, gloss=0, x=0, y=0, z=0, a0=0., a1=1., mod=None):
        """The inside of a turned shape: domes, round walls."""
        with s.at(x, y, z):
            for part in trim(prof, 30):
                p = np.array(part); p = np.stack([np.interp(np.linspace(0, len(p) - 1, 7), np.arange(len(p)), p[:, i]) for i in (0, 1)], -1) if len(p) < 4 else p; w = -math.pi + np.linspace(a0, a1, n + 1) * 2 * math.pi; r = np.repeat(p[:, :1], n + 1, 1)
                if mod: r = r * mod(w[None], np.linspace(0, 1, len(p))[:, None])
                s.grid(np.stack([-r * np.sin(w), np.repeat(p[:, 1:], n + 1, 1), r * np.cos(w)], -1), paint, gloss)
    def dome(s, r, h, paint, y=0., eye=0., n=40, x=0, z=0, gloss=0, mod=None, a=1.): t = np.linspace(0, 1, 11) * (1 - eye); s.bowl(np.c_[r * np.cos(t * math.pi / 2) ** a + 1e-4, h * np.sin(t * math.pi / 2)], paint, n, gloss, x, y, z, mod=mod)
    def barrel(s, w, h, d, paint, y=0., n=16, kind='round'): t = np.linspace(0, math.pi, n + 1); X = -np.cos(t) * w / 2; Y = np.sin(t) ** (1 if kind == 'round' else .8) * h; s.grid(np.stack([np.stack([X, Y + y, np.full(n + 1, z)], -1) for z in np.linspace(-d / 2, d / 2, 7)]), paint)
    def window(s, w, h, view, frame, y=1., x=0, nx=2, ny=2, k='n', arched=False, power=None, t=.05, color='dcebff'):
        with s.side(k, x, y, .02):
            a = arch(w, h, 'round' if arched is True else arched) if arched else [(-w / 2, 0), (-w / 2, h), (w / 2, h), (w / 2, 0)]
            with s.glow(1.): s.flat(a, view)
            q = a + [a[0]]; s.tube([(*p, .02) for p in q], t, frame, 4); [s.beam((-w / 2 + w * i / nx, 0, .02), (-w / 2 + w * i / nx, h * (.97 if not arched else .9 if abs(i / nx - .5) < .3 else .7), .02), t * .7, frame) for i in range(1, nx)]; [s.beam((-w / 2, h * i / ny, .02), (w / 2, h * i / ny, .02), t * .7, frame) for i in range(1, ny)]
            s.box(w + .16, .05, .16, frame, y=-.06, z=.06)
            with s.at(0, h / 2): s.pane(w, h, power, color)
    def door(s, k='s', x=0, w=1.1, h=2.1, paint=None, frame=None, kind='flat'):
        paint = paint or wood('6b4526', .14); frame = frame or wood('4a2f1a', .1)
        with s.side(k, x, 0, .03): a = arch(w, h, kind); s.flat([*a], paint); s.tube([(*p, .02) for p in a], .07, frame, 4); s.ball(.045, plain('d9a83c', 0, 0, 0), w * .36, 1.02, .05, 10, 6, gloss=METAL)


def bake(site, v, n, t, uv, size, tint, spp):
    import bpy
    from mathutils import Vector
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = spp; S.cycles.use_denoising = False; S.cycles.max_bounces = 5; S.cycles.diffuse_bounces = 5; S.cycles.sample_clamp_indirect = 6; S.render.bake.margin = 0; w = S.world = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 0
    b = lambda p: (float(p[0]), -float(p[2]), float(p[1])); me = bpy.data.meshes.new('m'); me.from_pydata(np.stack([v[:, 0], -v[:, 2], v[:, 1]], -1).tolist(), [], t.tolist()); L = me.uv_layers.new(name='u'); L.data.foreach_set('uv', (uv[t.ravel()] / size).astype('f4').ravel()); me.shade_smooth(); me.normals_split_custom_set_from_vertices(np.stack([n[:, 0], -n[:, 2], n[:, 1]], -1).tolist()); A = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); A.data.foreach_set('color', np.c_[tint, np.ones(len(v))].astype('f4').ravel()); o = bpy.data.objects.new('o', me); S.collection.objects.link(o)
    for kind, p, to, power, color, r in site.lamps:
        l = bpy.data.lights.new('l', kind); l.energy = power; l.color = [float(x) ** 2.2 for x in color]
        if kind == 'AREA': l.shape = 'RECTANGLE'; l.size, l.size_y = r
        else: l.shadow_soft_size = r
        if kind == 'SPOT': l.spot_size = .5; l.spot_blend = .2
        q = bpy.data.objects.new('l', l); q.location = b(p)
        if to is not None: q.rotation_euler = Vector(b(to)).to_track_quat('-Z', 'Z').to_euler()
        S.collection.objects.link(q)
    im = bpy.data.images.new('i', size, size, float_buffer=True); m = bpy.data.materials.new('m'); m.use_nodes = True; N = m.node_tree; n_ = N.nodes.new('ShaderNodeTexImage'); n_.image = im; c = N.nodes.new('ShaderNodeVertexColor'); c.layer_name = 'c'; P = N.nodes['Principled BSDF']; P.inputs['Roughness'].default_value = 1; P.inputs['Specular IOR Level'].default_value = 0; N.links.new(c.outputs[0], P.inputs['Base Color']); N.nodes.active = n_; me.materials.append(m); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}); a = np.empty(size * size * 4, 'f4'); im.pixels.foreach_get(a); return a.reshape(size, size, 4)[..., :3]


def finish(site, out, spp=26, quality=36, half=2):
    """Paints, lights and writes a room: .webp picture, .bin shapes, .json things."""
    from PIL import Image
    from scipy.ndimage import distance_transform_edt, gaussian_filter, median_filter, zoom
    cs = site.charts; first = {}
    for c in cs: c.first = first.setdefault((c.share, len(c.v)), c) if c.share else c
    N = site.size; k = pack(cs, N, 3); P, Nn, Q, S, I = raster(cs, N); v = np.concatenate([c.v for c in cs]); n = np.concatenate([c.n for c in cs]); px = np.concatenate([c.px for c in cs]); off = np.r_[0, np.cumsum([len(c.v) for c in cs])]; away = np.concatenate([c.px + (0 if c.first is c else N * 3) for c in cs]); tri = np.concatenate([c.t + o for c, o in zip(cs, off)]); img = np.zeros((N * N, 3)); glow = np.zeros(N * N); tint = np.zeros((len(v), 3)); order = np.argsort(I, kind='stable'); at = np.searchsorted(I[order], np.arange(len(cs) + 1))
    for i, c in enumerate(cs):
        m = order[at[i]:at[i + 1]]
        if len(m): s = Chart(); s.p, s.n, s.q, s.s, s.w = P[m], Nn[m] / np.maximum(np.linalg.norm(Nn[m], axis=1), 1e-9)[:, None], Q[m], S[m], c.w; img[m] = np.clip(c.paint(s), 0, 1); glow[m] = c.glow; c.mean = (img[m] ** 2.2).mean(0)
        tint[off[i]:off[i + 1]] = getattr(c.first, 'mean', V(.4, .4, .4))
    M = N // half; L = bake(site, v, n, tri, away / half, M, tint, spp).astype(float); on = I.reshape(N, N) >= 0; got = L.max(-1) > 1e-5; ix = distance_transform_edt(~got, return_distances=False, return_indices=True); L = L[ix[0], ix[1]]; L = np.stack([gaussian_filter(np.minimum(L[..., i], median_filter(L[..., i], 5) * 1.6 + 1e-4), 1.) for i in range(3)], -1)
    L = np.stack([zoom(L[..., i], half, order=1) for i in range(3)], -1); g_ = L @ V(.21, .72, .07); L = L * .5 + g_[..., None] * .5; lin = (img ** 2.2).reshape(N, N, 3); g = glow.reshape(N, N); lit = lin * (L + site.sky * np.percentile(L[on], 60)); lum = lit @ V(.21, .72, .07); lit *= site.expo / max(np.percentile(lum[on & (g == 0)], 82), 1e-6)
    film = lambda x: x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); im = np.where((g > 0)[..., None], np.clip(lin * g[..., None], 0, 1), np.clip(film(lit * .9), 0, 1)) ** (1 / 2.2); fill = distance_transform_edt(~on, return_distances=False, return_indices=True); im = im[fill[0], fill[1]]; Image.fromarray((im[::-1] * 255 + .5).astype('u1')).save(f'{out}/{site.name}.webp', quality=quality, method=6)
    order = sorted(range(len(cs)), key=lambda i: cs[i].gloss); tris = [np.concatenate([cs[i].t + off[i] for i in order if cs[i].gloss == g] or [np.zeros((0, 3), int)]) for g in range(3)]; T = np.concatenate(tris); assert len(v) < 65536, len(v)
    write(f'{out}/{site.name}.bin', v, n, px / N, T, tris); json.dump(dict(title=site.title, area=site.area, start=site.start, eye=site.eye, items=site.items), open(f'{out}/{site.name}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    # The single offline file carries this smaller copy.
    os.makedirs(f'{out}/small', exist_ok=True); Image.open(f'{out}/{site.name}.webp').resize((1024, 1024), Image.LANCZOS).save(f'{out}/small/{site.name}.webp', quality=70, method=6)
    print(f'{site.name}: {len(v)} points, {len(site.items)} things, {k:.0f} px/m, bin {os.path.getsize(f"{out}/{site.name}.bin") // 1024} KB, webp {os.path.getsize(f"{out}/{site.name}.webp") // 1024} KB', flush=True); return v, n, px / N, tris
