"""Continuous hand surface, opposed thumb, editable grasp shape key. Design dimensions in mm."""
from pathlib import Path
import bpy,sys,math
from mathutils import Vector
from math import cos,sin,sqrt,atan2,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
dest=Path(sys.argv[-1]);dest.mkdir(exist_ok=True,parents=True)
def ball(x,y,z,l,w,d):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,location=(x,-z,y))
 o=bpy.context.object;o.scale=(l,d,w)
 return o
def tube(path):
 for a,b in zip(path,path[1:]):
  x,y,z,r=a
  for j in range(5):
   params=[v+(b[k]-v)*j/5 for k,v in enumerate(a)]
   ball(*params,*([params[-1]]*2))
 x,y,z,r=path[-1];ball(x,y,z,r,r,r)
# Wrist to carpus, metacarpals, thumb pad
# A single taper from wrist to knuckles avoids a cleft on the back of the hand.
rings=[(-145,-26,4,27,26),(-128,-26,4,29.1,27),(-110,-21,5,33,27),(-97,-13,8,39,27),(-87,-6,13,45,27),(-76,-2,22,48,26),(-64,0,31,48,22),(-52,0,39,46,17),(-42,0,45,43,13),(-34,0,48,39,10)]
verts=[];faces=[]
N=44
for j,(x,y,z,h,d) in enumerate(rings):
 for k in range(N):
  a=k*2*pi/N
  def broad(v):return math.copysign(abs(v)**(.96-.32*j/9),v)
  verts.append((x,-z+d*broad(cos(a)),y+h*broad(sin(a))))
  if j:
   i=(j-1)*N+k;t=(j-1)*N+(k+1)%N
   faces.append((i,t,t+N,i+N))
faces.extend([tuple(reversed(range(N))),tuple(range(len(verts)-N,len(verts)))])
m=bpy.data.meshes.new("Metacarpo")
m.from_pydata(verts,[],faces);m.update()
palm=bpy.data.objects.new("Carpo",m);bpy.context.collection.objects.link(palm)
tube([(-91,2,-3,21),(-73,9,-17,18),(-57,13,-33,15.5),(-37,15,-50,13),(-19,16,-58,11.5),(4,14,-61,10.3)])
# Fingers of unequal length, arch and taper.
for i,(reach,dy,thick) in enumerate([(40,3,10.2),(49,-1,10.6),(42,-3,9.85),(24,-6,8.85)]):
 y=36-i*24
 n=reach*.5
 tube([(-54,y*.81,39,thick+2.5),(-36,y,49,thick+.8),(-19,y,54,thick*.88),(-5,y+dy*.33,56,thick*1.05),(5,y+dy*.5,57,thick*.86),(n,y+dy*.74,60,thick*.90),(n+5,y+dy*.87,61,thick*.78),(reach,y+dy,62,thick*.75)])
bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active=bpy.context.selected_objects[0]
bpy.ops.object.join()
hand=bpy.context.object;hand.name='Pegada'
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
hand.data.remesh_voxel_size=1.55
bpy.ops.object.voxel_remesh()
def apply(kind,**args):
 m=hand.modifiers.new(kind,kind)
 for k,v in args.items():setattr(m,k,v)
 bpy.ops.object.modifier_apply(modifier=m.name)
apply('SMOOTH',factor=.79,iterations=9)
# Smooth the web and palm while preserving the tips and distal joints.
mask=hand.vertex_groups.new(name='Dorso')
for v in hand.data.vertices:
 mask.add([v.index],max(0,min(1,(-19-v.co.x)/22)),'REPLACE')
apply('SMOOTH',factor=.74,iterations=35,vertex_group=mask.name)
apply('DECIMATE',ratio=min(1,7200/len(hand.data.polygons)))
apply('SMOOTH',factor=.43,iterations=2)
for poly in hand.data.polygons:poly.use_smooth=True
hand.scale=(.001,.001,.001)
bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
hand.shape_key_add(name='Aberta')
key=hand.shape_key_add(name='Segurar')
def smooth(x):
 t=max(0,min(x,1));return t*t*(3-2*t)
for v in key.data:
 x,z,y=v.co*1000;z=-z
 side=1 if z>=0 else -1
 # Curl phalanges around the measured wall, preserving finger cross sections.
 if x>-86:
  if side==1:
   # Four knuckles define three phalanges. Each segment is tangent to the grip.
   i=max(0,min(3,round((36-y)/24)))
   long=[40,49,42,24][i]
   t=[-44,-6,long*.50,long+6]
   a=[.78,1.49,1.49+(6+.50*long)/59,1.49+(12+long)/59]
   j=0 if x<-6 else (1 if x<t[2] else 2)
   u=(x-t[j])/(t[j+1]-t[j])
   theta=a[j]+(a[j+1]-a[j])*u
   ph=(a[j]+a[j+1])*.5
   mid=50+7*smooth((x+43)/45)+5*smooth((x-2)/28)
   radius=57.35-2.8*smooth((x+12)/55)+(z-mid)
   def plane(j):return min(1.037,1/cos(theta-(a[j]+a[j+1])*.5))
   q=smooth((x+14)/15)
   d=smooth((x-long*.5+7)/14)
   radius*=((1-q)*plane(0)+q*plane(1))*(1-d)+plane(2)*d
   u=smooth((x+40)/86)
  else:
   u=(x+54)/59
   theta=.615+1.07*u
   mid=38+25*smooth((x+57)/61)
   radius=59+(-z-mid)
  f=smooth((x+61)/42)*smooth((abs(z)-12)/24)
  x=x*(1-f)-radius*cos(theta)*f
  z=z*(1-f)+side*radius*sin(theta)*f
  y+=(-4.5-1.6*sin(y*.087))*smooth(u)
 r=sqrt(x*x+z*z)
 if r<47.25:x*=47.25/r;z*=47.25/r
 v.co=Vector((x,-z,y))*.001
key.value=0
# Separate pose for an empty hand. Adduct the thumb towards the index
# around the saddle joint and shorten its reach, leaving the pads round.
relax=hand.shape_key_add(name='Relaxar')
for v in relax.data:
 x,z,y=v.co*1000;z=-z
 thumb=smooth((-z-4)/28)*smooth((x+89)/44)
 if thumb:
  dx=x+74;dz=z+18
  a=.46
  tip=smooth((x+61)/48)
  px=-74+cos(a)*dx-sin(a)*dz-9*tip
  pz=-18+sin(a)*dx+cos(a)*dz+6*tip
  x+=(px-x)*thumb;z+=(pz-z)*thumb
  # Fold the loose thumb towards the palm behind the index. Retract
  # the whole distal segment together to preserve the pad thickness.
  fold=smooth((dx+9)/54)*thumb
  x-=37*fold
  z-=5*fold
  y+=thumb*(8*tip)
 # Soften the raised ridge behind the index in the extended pose.
 y-=smooth((y-19)/25)*smooth((x+103)/30)*(1-smooth((x+66)/31))*7
 v.co=Vector((x,-z,y))*.001
relax.value=0
# Lower the opposed ray as a unit in the unloaded poses. In the 3/4
# view a high thumb projects above the index even when it is folded in.
# Use its original coordinates as the mask for both keys. No scaling of pads.
for base,rest in zip(hand.data.shape_keys.key_blocks[0].data,relax.data):
 x,z,y=base.co*1000;z=-z
 opposition=smooth((-z-2)/24)*smooth((x+96)/44)
 base.co.z-=.023*opposition
 rest.co.z-=.027*opposition
 # Round the web from the wrist to the index without touching the finger.
 ridge=smooth((y-23)/21)*smooth((x+105)/28)*(1-smooth((x+64)/30))
 base.co.z-=.006*ridge
mat=bpy.data.materials.new('Pele');mat.use_nodes=True
mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.745,.356,.209,1)
hand.data.materials.append(mat)
# Project the nail beds onto the actual skin in each pose.
from mathutils.bvhtree import BVHTree
surfaces=[BVHTree.FromPolygons([v.co*1000 for v in k.data],[list(f.vertices) for f in hand.data.polygons]) for k in hand.data.shape_keys.key_blocks]
nmat=bpy.data.materials.new('Unha');nmat.use_nodes=True
p=nmat.node_tree.nodes.get('Principled BSDF')
p.inputs['Roughness'].default_value=.33
pigment=nmat.node_tree.nodes.new('ShaderNodeVertexColor')
pigment.layer_name='Leito'
nmat.node_tree.links.new(pigment.outputs['Color'],p.inputs['Base Color'])
for i,(length,y) in enumerate([(40,39),(49,11),(42,-15),(24,-42)]):
 width=4.55-i*.22
 coords=[(0,0,0)]
 faces=[]
 n=24
 for row in range(1,6):
  for j in range(n):
   r=row/5
   a=j*2*pi/n
   coords.append((r*5.42*math.copysign(abs(cos(a))**.78,cos(a)),r*width*math.copysign(abs(sin(a))**.83,sin(a)),r))
   start=1+(row-1)*n
   u=start+j;v=start+(j+1)%n
   faces.append((0,u,v) if row==1 else (u-n,u,v,v-n))
 def plate(closed):
  points=[]
  for dx,dy,r in coords:
   x=length-2.45+dx
   Y=y+dy
   if closed:
    a=1.49+(6+x)/59
    Y+=(-4.5-1.6*sin(Y*.087))*smooth(smooth((x+40)/86))
    ray=Vector((cos(a),sin(a),0))
    origin=Vector((0,0,Y))-ray*92
   else:
    origin=Vector((x,-93,Y));ray=Vector((0,1,0))
   hit,norm,_,_=surfaces[closed].ray_cast(origin,ray,65)
   if hit is None:raise RuntimeError((i,x,Y))
   points.append((hit-ray*(.32+.33*(1-r*r)))*.001)
  return points
 mesh=bpy.data.meshes.new('Unha');mesh.from_pydata(plate(0),[],faces);mesh.update()
 # A warm pink bed under translucent keratin. Pale margin only at the free edge.
 colors=mesh.color_attributes.new(name='Leito',type='BYTE_COLOR',domain='POINT')
 for idx,(dx,dy,r) in enumerate(coords):
  free=smooth((dx+dy*dy*.045-3.72)/1.4)
  moon=.36*smooth((-3.18-dx-.08*dy*dy)/1.37)
  bed=(.745-.12*r**3,.307-.085*r**3,.266-.053*r**3)
  pale=(.956,.775,.611)
  colors.data[idx].color=tuple(a+(b-a)*(free+moon) for a,b in zip(bed,pale))+(1,)
 nail=bpy.data.objects.new('Unha'+str(i),mesh);bpy.context.collection.objects.link(nail)
 for poly in mesh.polygons:poly.use_smooth=True
 nail.shape_key_add(name='Aberta')
 bend=nail.shape_key_add(name='Segurar')
 for v,co in zip(bend.data,plate(1)):v.co=co
 nmat.use_backface_culling=False;nail.data.materials.append(nmat)
bpy.ops.wm.save_as_mainfile(filepath=str(dest/'Mao.blend'))
bpy.ops.export_scene.gltf(filepath=str(dest/'grip.glb'),export_format='GLB',export_morph=True,export_morph_normal=True,export_animations=False)
