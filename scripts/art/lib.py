import bpy,math,random,json
from math import pi,sin,cos,radians as rad
from mathutils import Vector as V
T='#00707f';DK='#073b4c';Y='#ffc21e';R='#d5301f';S='#7fcfe8';G='#1f8a4c';INK='#17233b';W='#fbf6ea';O='#f58a1f';P='#7a4fc4';WD='#b8743a'
def lin(h):
    h=h.lstrip('#');return tuple((lambda c:c/12.92 if c<=.04045 else((c+.055)/1.055)**2.4)(int(h[i:i+2],16)/255) for i in(0,2,4))+(1,)
def mat(c,rough=.38,metal=0,glass=0,emit=0,coat=.35,sub=0,ior=1.45):
    m=bpy.data.materials.new('m');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];q=b.inputs
    q['Base Color'].default_value=lin(c);q['Roughness'].default_value=rough;q['Metallic'].default_value=metal;q['Coat Weight'].default_value=0 if metal or glass else coat;q['Coat Roughness'].default_value=.12;q['IOR'].default_value=ior
    if glass:q['Transmission Weight'].default_value=glass
    if emit:q['Emission Color'].default_value=lin(c);q['Emission Strength'].default_value=emit
    return m
_c={}
def M(c):
    if not isinstance(c,str):return c
    if c not in _c:
        _c[c]={'gold':lambda:mat('#f2b23a',.2,1),'chrome':lambda:mat('#dfe6ec',.07,1),'glass':lambda:mat('#ffffff',.02,0,1),'brass':lambda:mat('#c98a35',.25,1),'dark':lambda:mat('#141c2c',.3)}.get(c,lambda:mat(c))()
    return _c[c]
def fin(o,c,bev=0,smooth=True,seg=4,rot=None,par=None):
    o.data.materials.clear();o.data.materials.append(M(c))
    if rot:o.rotation_euler=[rad(a) for a in rot]
    if bev:
        b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=seg;b.limit_method='ANGLE';b.angle_limit=rad(40)
    if smooth:
        bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
        try:bpy.ops.object.shade_auto_smooth(angle=rad(38))
        except Exception:bpy.ops.object.shade_smooth()
    if par:o.parent=par
    return o
ob=lambda:bpy.context.object
def box(p,s,c,bev=.05,rot=None,par=None):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=ob();o.scale=s;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return fin(o,c,bev,rot=rot,par=par)
def cyl(p,r,h,c,bev=.03,rot=None,n=72,r2=None,par=None):
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r if r2 is None else r2,depth=h,location=p);return fin(ob(),c,bev,rot=rot,par=par)
def rod(a,b,r,c,bev=0,par=None):
    a,b=V(a),V(b);d=b-a;bpy.ops.mesh.primitive_cylinder_add(vertices=40,radius=r,depth=d.length,location=(a+b)/2);o=ob();o.rotation_euler=d.to_track_quat('Z','Y').to_euler();return fin(o,c,bev,par=par)
def sph(p,r,c,s=(1,1,1),par=None,rot=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=72,ring_count=36,radius=r,location=p);o=ob();o.scale=s;return fin(o,c,par=par,rot=rot)
def ico(p,r,c,sub=1,bev=.04,rot=None,flat=True,par=None):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=r,location=p);return fin(ob(),c,bev,smooth=not flat,rot=rot,par=par)
def tor(p,r,t,c,rot=None,par=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=t,major_segments=96,minor_segments=28,location=p);return fin(ob(),c,rot=rot,par=par)
def lathe(p,prof,c,n=96,solid=0,par=None):
    vs=[];fs=[];k=len(prof)
    for i in range(n):
        a=2*pi*i/n
        for r,z in prof:vs.append((r*cos(a),r*sin(a),z))
    for i in range(n):
        for j in range(k-1):a=i*k+j;b=((i+1)%n)*k+j;fs.append((a,b,b+1,a+1))
    me=bpy.data.meshes.new('l');me.from_pydata(vs,[],fs);me.validate();o=bpy.data.objects.new('l',me);bpy.context.collection.objects.link(o);o.location=p
    import bmesh;bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
    if solid:
        s=o.modifiers.new('s','SOLIDIFY');s.thickness=solid
    return fin(o,c,par=par)
def poly(pts,h,c,p=(0,0,0),rot=None,bev=.03,par=None):
    n=len(pts);vs=[(x,y,0) for x,y in pts]+[(x,y,h) for x,y in pts]
    fs=[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    me=bpy.data.meshes.new('p');me.from_pydata(vs,[],fs);o=bpy.data.objects.new('p',me);bpy.context.collection.objects.link(o);o.location=p
    import bmesh;bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
    return fin(o,c,bev,rot=rot,par=par)
def curve(pts,r,c,par=None,cyc=False):
    cu=bpy.data.curves.new('c','CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=8;cu.resolution_u=16;s=cu.splines.new('BEZIER');s.bezier_points.add(len(pts)-1);s.use_cyclic_u=cyc
    for b,p in zip(s.bezier_points,pts):b.co=p;b.handle_left_type=b.handle_right_type='AUTO'
    cu.use_fill_caps=True;o=bpy.data.objects.new('c',cu);bpy.context.collection.objects.link(o);cu.materials.append(M(c))
    if par:o.parent=par
    return o
_f={}
def text(t,p,size,c,depth=.18,bev=.035,rot=(90,0,0),font=None,par=None):
    from fontTools.ttLib import TTFont
    font=font or ('latin' if all(ord(x)<256 for x in t) else 'cyrillic-ext' if any(x in 'ӘҚҒҢ' for x in t) else 'cyrillic')
    f=_f.get(font) or _f.setdefault(font,bpy.data.fonts.load(f'//f/{font}.ttf' if 0 else __file__.replace('lib.py',f'f/{font}.ttf')))
    cu=bpy.data.curves.new('t','FONT');cu.body=t;cu.font=f;cu.size=size;cu.extrude=depth;cu.bevel_depth=bev;cu.bevel_resolution=5;cu.align_x='CENTER';cu.align_y='BOTTOM_BASELINE';o=bpy.data.objects.new('t',cu);bpy.context.collection.objects.link(o);o.location=p;o.rotation_euler=[rad(a) for a in rot];cu.materials.append(M(c))
    if par:o.parent=par
    return o
def grp(p=(0,0,0),rot=(0,0,0),s=1):
    o=bpy.data.objects.new('g',None);bpy.context.collection.objects.link(o);o.location=p;o.rotation_euler=[rad(a) for a in rot];o.scale=(s,)*3;return o
def pencil(p,rot,L,c,par=None,r=.11):
    g=grp(p,rot);g.parent=par
    cyl((0,0,L/2),r,L,c,.012,n=6,par=g);cyl((0,0,L+.17),r*.98,.34,'#e9bf8b',0,n=40,r2=.03,par=g);cyl((0,0,L+.36),.034,.09,c if c!=Y else INK,0,r2=.004,par=g);cyl((0,0,-.05),r*1.02,.16,'chrome',.01,par=g);cyl((0,0,-.2),r*.95,.18,'#ef8d8d',.04,par=g);return g
def book(p,s,c,rot=(0,0,0),par=None):
    g=grp(p,rot);g.parent=par;x,y,z=s;t=.06
    box((0,0,t/2),(x,y,t),c,.025,par=g);box((0,0,z-t/2),(x,y,t),c,.025,par=g);box((-x/2+t/2,0,z/2),(t*1.4,y,z),c,.03,par=g);box((.02,0,z/2),(x-.14,y-.12,z-2*t),W,.01,par=g)
    for k in range(1,int((z-2*t)/.035)):box((.02,0,t+k*.035),(x-.132,y-.112,.006),'#d9cfb8',0,par=g)
    return g
def openbook(p,rot=(0,0,0),s=1,c=T,par=None,lines=True):
    g=grp(p,rot,s);g.parent=par;box((0,0,.03),(3.5,2.3,.06),c,.03,par=g)
    for sd in(-1,1):
        pr=[(0,.1)]+[(1.62*i/14,.1+.26*sin(pi*(i/14)**.55)*(1-.55*i/14)+.02) for i in range(1,15)]
        pts=[(0,.06)]+pr+[(1.62,.06)];o=poly([(sd*x,z) for x,z in pts],2.1,W,(0,1.05,0),(90,0,0),.0,par=g)
        if lines:
            for r in range(7):
                for i in range(2,12):
                    if r==6 and i>7:continue
                    a,b=pr[i],pr[i+1];rod((sd*a[0],.75-r*.24,a[1]+.004),(sd*b[0],.75-r*.24,b[1]+.004),.012,'#8d97a5',par=g)
    return g
def start():
    bpy.ops.wm.read_factory_settings(use_empty=True);_c.clear();_f.clear();random.seed(4)
def area(p,size,e,c='#ffffff',at=(0,0,1)):
    l=bpy.data.lights.new('a','AREA');l.size=size;l.energy=e;l.color=lin(c)[:3];o=bpy.data.objects.new('a',l);bpy.context.collection.objects.link(o);o.location=p;o.rotation_euler=(V(at)-V(p)).to_track_quat('-Z','Y').to_euler();return o
def shoot(name,bg,cam=(0,-9.2,3.6),at=(0,0,1.25),lens=50,spp=96,size=(960,720),key=900,rim='#ffffff',fs=5.6,floor=None):
    sc=bpy.context.scene
    pr=[(-14,0)]+[(5+3.5*sin(a),3.5-3.5*cos(a)) for a in[pi/2*i/16 for i in range(17)]]+[(8.5,14)]
    vs=[(x,y,z) for y,z in pr for x in(-22,22)];me=bpy.data.meshes.new('cyc');me.from_pydata(vs,[],[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(pr)-1)]);o=bpy.data.objects.new('cyc',me);bpy.context.collection.objects.link(o)
    for q in me.polygons:q.use_smooth=True
    me.materials.append(floor or mat(bg,.6,coat=0))
    area((-4.5,-4.5,7),3,key,'#fff1dc');area((5.5,-3,4),4,key*.3,'#dcefff');area((3.5,4.2,5.5),2,key*.75,rim);area((0,-8,2),6,key*.12)
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;b=w.node_tree.nodes['Background'];b.inputs[0].default_value=lin('#ffffff');b.inputs[1].default_value=.35
    ca=bpy.data.cameras.new('c');ca.lens=lens;ca.dof.use_dof=True;ca.dof.aperture_fstop=fs;ca.dof.focus_distance=(V(cam)-V(at)).length-.4;co=bpy.data.objects.new('c',ca);bpy.context.collection.objects.link(co);co.location=cam;co.rotation_euler=(V(at)-V(cam)).to_track_quat('-Z','Y').to_euler();sc.camera=co
    r=sc.render;r.engine='CYCLES';c=sc.cycles;c.device='CPU';c.samples=spp;c.use_adaptive_sampling=True;c.adaptive_threshold=.03;c.use_denoising=True;c.max_bounces=10;c.transmission_bounces=10;c.caustics_reflective=False;c.sample_clamp_indirect=6
    r.resolution_x,r.resolution_y=size;sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Punchy';r.image_settings.file_format='PNG';r.filepath=__file__.replace('lib.py',f'out/{name}.png')
    bpy.ops.render.render(write_still=True)
