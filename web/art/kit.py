"""Drawing helpers of the Skillverse images (Blender in Python)."""
import bpy, math, random
from pathlib import Path
from mathutils import Vector, Euler
OUT = str(Path(__file__).parent / "out")
def hexc(h,a=1):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in(0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)+(a,)
def reset(w,h,samples=96,exposure=0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=samples; s.cycles.use_denoising=True
    s.cycles.use_adaptive_sampling=True; s.cycles.max_bounces=6; s.render.film_transparent=True
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'
    s.view_settings.view_transform='Khronos PBR Neutral'; s.view_settings.exposure=exposure
    s.world=bpy.data.worlds.new('w'); s.world.use_nodes=True; _m.clear(); return s
def world(col,strength):
    n=bpy.context.scene.world.node_tree.nodes['Background']; n.inputs[0].default_value=hexc(col); n.inputs[1].default_value=strength
_m={}
def mat(col,rough=.45,metal=0,emit=0,coat=0,alpha=1,trans=0,sss=0):
    k=(col,rough,metal,emit,coat,alpha,trans,sss)
    if k in _m: return _m[k]
    m=bpy.data.materials.new(str(k)[:50]); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=hexc(col); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    b.inputs['Coat Weight'].default_value=coat; b.inputs['Alpha'].default_value=alpha; b.inputs['Transmission Weight'].default_value=trans
    if sss: b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(.1,.08,.12)
    if emit: b.inputs['Emission Color'].default_value=hexc(col); b.inputs['Emission Strength'].default_value=emit
    _m[k]=m; return m
def fin(o,m,smooth=True,bevel=0,parent=None,seg=3):
    if m: o.data.materials.append(m)
    if bevel: md=o.modifiers.new('b','BEVEL'); md.width=bevel; md.segments=seg; md.limit_method='ANGLE'
    if smooth and o.type=='MESH':
        for p in o.data.polygons: p.use_smooth=True
        if bevel: o.modifiers.new('wn','WEIGHTED_NORMAL')
    if parent: o.parent=parent
    return o
def mesh(name,v,f,m,**k):
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.update(); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); return fin(o,m,**k)
def ball(loc,r,m,rot=(0,0,0),**k):
    r=(r,)*3 if isinstance(r,(int,float)) else r
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,location=loc,rotation=rot); o=bpy.context.object; o.scale=r; return fin(o,m,**k)
def box(loc,size,m,rot=(0,0,0),bevel=.04,**k):
    x,y,z=[a/2 for a in size]; v=[(i*x,j*y,l*z) for i in(-1,1) for j in(-1,1) for l in(-1,1)]
    f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    o=mesh('box',v,f,m,bevel=bevel,**k); o.location=loc; o.rotation_euler=rot; return o
def cyl(loc,r,h,m,rot=(0,0,0),r2=None,bevel=.03,verts=48,**k):
    bpy.ops.mesh.primitive_cone_add(vertices=verts,radius1=r,radius2=r if r2 is None else r2,depth=h,location=loc,rotation=rot); return fin(bpy.context.object,m,bevel=bevel,**k)
def ring(loc,R,r,m,rot=(0,0,0),**k):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=72,minor_segments=16,location=loc,rotation=rot); return fin(bpy.context.object,m,**k)
def superball(loc,r,m,e=2.6,rot=(0,0,0),**k):
    n1,n2=64,40; v=[];f=[]
    p=lambda a,q: math.copysign(abs(a)**q,a)
    q=2/e
    for i in range(n2+1):
        t=-math.pi/2+math.pi*i/n2
        for j in range(n1):
            u=2*math.pi*j/n1; v.append((r[0]*p(math.cos(t),q)*p(math.cos(u),q),r[1]*p(math.cos(t),q)*p(math.sin(u),q),r[2]*p(math.sin(t),q)))
    for i in range(n2):
        for j in range(n1): a=i*n1+j; b=i*n1+(j+1)%n1; f.append((a,b,b+n1,a+n1))
    o=mesh('sb',v,f,m,**k); o.location=loc; o.rotation_euler=rot; return o
def tube(pts,r,m,cyclic=False,smooth_curve=True,parent=None,radii=None):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=8; c.resolution_u=20; c.use_fill_caps=True
    s=c.splines.new('NURBS' if smooth_curve else 'POLY'); s.points.add(len(pts)-1)
    for i,p in enumerate(pts): s.points[i].co=(*p,1); s.points[i].radius=radii[i] if radii else 1
    if smooth_curve: s.order_u=min(4,len(pts)); s.use_endpoint_u=True
    s.use_cyclic_u=cyclic; o=bpy.data.objects.new('t',c); bpy.context.collection.objects.link(o); c.materials.append(m)
    if parent: o.parent=parent
    return o
def area(loc,target,size,power,col='#ffffff'):
    d=bpy.data.lights.new('a','AREA'); d.energy=power; d.size=size; d.color=hexc(col)[:3]; o=bpy.data.objects.new('a',d); bpy.context.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def sun(rot,power,col='#ffffff',angle=.15):
    d=bpy.data.lights.new('s','SUN'); d.energy=power; d.color=hexc(col)[:3]; d.angle=angle; o=bpy.data.objects.new('s',d); bpy.context.collection.objects.link(o); o.rotation_euler=rot; return o
def cam(loc,target,lens=70,ortho=None):
    d=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',d); bpy.context.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); d.lens=lens; d.clip_end=1000
    if ortho: d.type='ORTHO'; d.ortho_scale=ortho
    bpy.context.scene.camera=o; return o
def empty(loc=(0,0,0),rot=(0,0,0),scale=1,parent=None):
    o=bpy.data.objects.new('e',None); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=rot; o.scale=(scale,)*3
    if parent: o.parent=parent
    return o
def render(path,**k):
    bpy.context.scene.render.filepath=path; bpy.ops.render.render(write_still=True)
BLUE,VIOLET,MINT,AMBER='#4F8CFF','#9270FF','#43D9A3','#FFB86B'
