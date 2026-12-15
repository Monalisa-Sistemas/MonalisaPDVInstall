"""Editable stylised portraits for the shop. Run Blender -b -P heads.py -- <art directory>.
Authoring coordinates in metres: Three.js Y up, +Z face. Object origin matches the body.
"""
import bpy, math, sys
from pathlib import Path
from math import pi, sin, cos, exp, sqrt, atan2, asin
from mathutils import Vector as V

sys.path.insert(0,str(Path(__file__).resolve().parent))
import anatomy
folder=Path(sys.argv[-1])
folder.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
mat=bpy.data.materials.new("Retratos | cores esculpidas")
mat.use_nodes=True
nt=mat.node_tree
attr=nt.nodes.new("ShaderNodeVertexColor")
attr.layer_name='Color'
principled=nt.nodes.get("Principled BSDF")
nt.links.new(attr.outputs[0],principled.inputs['Base Color'])
principled.inputs['Roughness'].default_value=.62

def color(c):
 if type(c)!=int:return V(c)
 def linear(k):
  t=k/255
  return ((t+.055)/1.055)**2.4 if t>.04045 else t/12.92
 return V([linear((c>>i)&255) for i in [16,8,0]])

def clamp(v):return max(0,min(v,1))
def ease(v):
 t=clamp(v)
 return t*t*(3-2*t)
def bell(x):return exp(-x*x)
def vertex(p,c):
 x,y,z=p
 vs.append((x,-z,y))
 cs.append((*color(c),1))
 return len(vs)-1

def patch(n,m,sample,loop=True,reverse=False):
 rows=[]
 for j in range(m+1):
  row=[]
  for i in range(n+int(not loop)):
   row.append(vertex(*sample(i/n,j/m)))
  rows.append(row)
 for a,b in zip(rows,rows[1:]):
  for i in range(n):
   q=(i+1)%len(a)
   f=[a[i],a[q],b[q],b[i]]
   fs.append(f[::-1] if reverse else f)

def oval(center,r,c,n=10,m=6,slant=0):
 x,y,z=center
 def surface(u,v):
  t=(v-.5)*pi*.998
  dx=r[0]*sin(2*pi*u)*cos(t)
  return (x+dx,y+r[1]*sin(t)+dx*slant,z+r[2]*cos(2*pi*u)*cos(t)),c
 patch(n,m,surface)

def stroke(points,r,c,n=5,tip=.22):
 path=[V(p) for p in points]
 axis=V((0,0,1))
 frames=[]
 for j,p in enumerate(path):
  tangent=(path[min(j+1,len(path)-1)]-path[max(0,j-1)]).normalized()
  if abs(tangent.dot(axis))>.96:axis=V((1,0,0))
  a=tangent.cross(axis).normalized()
  axis=a.cross(tangent).normalized()
  scale=tip+(1-tip)*sin(pi*j/(len(path)-1))**.6
  frames.append((p,a*r*scale,axis*r*scale))
 def ring(u,v):
  p,a,b=frames[round(v*(len(path)-1))]
  return p+a*sin(2*pi*u)+b*cos(2*pi*u),c
 patch(n,len(path)-1,ring)

skinColors=[0xad684c,0xd29a78,0x804b38,0xe0a17e,0x9c6048]
hairColors=[0x27191a,0x583622,0x20191b,0x4d2b20,0x251c19]
for idx in range(5):
 vs,cs,fs=[],[],[]
 girl=idx in (0,3)
 near=idx in (3,4)
 hat=idx==4
 skin=color(skinColors[idx]);hair=color(hairColors[idx])
 tint=skin.lerp(color(0xb9554f),.30)
 lip=skin.lerp(color(0x803d3b),.73 if girl else .54)
 dark=0x341918
 depth=.028
 width=.103 if girl else .107
 def shape(a,y):
  # Sculpt the jaw, cheeks, eye sockets, brow and nasal bridge directly into the head.
  t=(y-1.562)/.139
  rr=sqrt(max(.00001,1-t*t))
  jaw=ease((1.549-y)/.11)
  x=sin(a)*width*rr*(1-jaw*(.11 if girl else -.025))
  z=depth+cos(a)*rr*.119+.029*jaw
  mid=abs(x)
  if cos(a)>0:
   z+=bell((mid-.055)/.024)*bell((y-1.523)/.028)*.007
   z-=bell((mid-.042)/.024)*bell((y-1.557)/.018)*.005
   z+=bell((mid-.043)/.027)*bell((y-1.582)/.012)*.003
   z+=bell(mid/.012)*bell((y-1.544)/.03)*.012
   z+=bell(mid/.014)*bell((y-1.521)/.0135)*.014
   z+=bell((mid-.012)/.008)*bell((y-1.515)/.007)*.008
   z+=.0013*bell(mid/.036)*bell((y-1.485)/.024)
   z-=.0007*bell(mid/.0065)*bell((y-1.502)/.009)
   z+=.0018*bell((mid-.049)/.024)*bell((y-1.517)/.026)
  return x,y,z
 def face(u,v,level=None):
  a=(u-.5)*2*pi
  a=a*(.46+.54*abs(a/pi)**1.4)
  y=1.42301+.27798*v*(.57+.43*v)
  if level:y=level
  x,y,z=shape(a,y)
  # Relaxed, closed smile. Bias the rows themselves to follow the smile,
  # then sample the whole face again so the lighting stays continuous.
  r=abs(x)/(.029 if girl else .031)
  dy=y-1.487
  mouth=ease((1.08-r)/.36) if abs(a)<.65 else 0
  if level and abs(a)<.83:
   lift=(.0063 if girl else .0053)*min(1,r)**2
   y+=lift*ease((1.435-r)/.56)*ease((.016-abs(dy))/.011)
   x,y,z=shape(a,y)
  z+=.0005*mouth*bell(dy/.0048)
  tone=skin.lerp(lip,mouth*bell(dy/.0036)*(.65 if dy>0 else .35))
  tone=tone.lerp(color(0x4b201e),.97*mouth*bell(dy/.00102))
  blush=.54*bell((abs(x)-.058)/.028)*bell((y-1.518)/.022) if abs(a)<1.4 else 0
  shadow=.12*bell((y-1.555)/.016)*bell((abs(x)-.043)/.024) if abs(a)<1.4 else 0
  return (x,y,z),tone.lerp(tint,blush)*(1-shadow-.16*ease((1.475-y)/.049)+.037*bell((y-1.578)/.075)*max(0,cos(a)))
 anatomy.portrait(patch,face,skin,near,girl)
 portrait_size=len(vs)
 def pos(x,y,offset=0):
  radius=shape(pi/2,y)[0]
  return x,y,shape(asin(max(-1,min(1,x/radius))),y)[2]+offset
 def curve(fn,r,c,k=8,n=5,tip=.13):
  stroke([fn(i/k) for i in range(k+1)],r,c,n,tip)
 for s in [-1,1]:
  # Helix, concha, lobe and jewellery.
  cx=s*width
  oval((cx,1.532,.026),(.017,.028,.015),skin)
  oval((cx+s*.005,1.533,.036),(.008,.017,.006),tint*.79,8,5)
  oval((cx,1.519,.033),(.009,.012,.007),skin,8,4)
  if girl:
   oval((cx,1.512,.04),(.004,.004,.004),0xffd779,8,4)
   curve(lambda t:(cx+.009*cos(2*pi*t),1.502+.012*sin(2*pi*t),.04+.004*s*cos(2*pi*t)),.0016,0xf3b648,14,5,1)
  # Eyes follow the curvature of the face. Sculpted upper lids taper into a lash.
  ex=s*.0362;ey=1.554
  wide=.0168 if girl else .016
  def eyePoint(u,v):
   t=2*u-1
   arch=sin(pi*u)**.82
   y=ey+.0018*s*t+arch*(v*(.0128 if girl else .0117)-.0041-.00065*s*t)
   return pos(ex+wide*t,y,.0011+arch*(.00104+.00165*sin(pi*v)))
  # Iris rings follow the exact convex surface of the cornea. Keep the
  # limbal ring sharp even after mesh simplification and 8-bit vertex colour.
  def white(u,v):
   return eyePoint(u,v),color(0xe7ddce)*(.54+.33*sin(pi*v)**.55)
  patch(14,7,white,False)
  brown=color([0x492b1b,0x62402b,0x442d24,0x684128,0x4e301e][idx])
  stops=[(.001,color(0x161414)),(.48,color(0x171311)),(.55,brown*.91),(.84,brown),(1,color(0x241915))]
  def disc(u,v):
   radius,shade=stops[round(v*4)]
   dx=.00815*cos(2*pi*u)*radius-s*.00078
   dy=.00815*sin(2*pi*u)*radius+.0027
   t=.5+.5*dx/wide
   floor=eyePoint(t,0)[1];ceiling=eyePoint(t,1)[1]
   frac=clamp((ey+dy-floor)/(ceiling-floor))
   x,y,z=eyePoint(t,frac)
   return (x,y,z+.00062+.00051*(1-radius)),shade*(1.16-.51*frac)
  patch(22,4,disc,True,True)
  px,py,pz=eyePoint(.42,.73)
  oval((px,py,pz+.00147),(.00175,.00175,.00085),0xfff9ed,8,4)
  for top in (True,False):
   def lid(u,v):
    x,y,z=eyePoint(u,int(top))
    f=sin(pi*u)**.68
    y+=(1 if top else -1)*f*v*(.0068 if top else .0048)
    z=pos(x,y)[2]+.00051+.00112*(1-v)+.00154*f*(1-v*v)
    c=skin.lerp(tint,.29)
    if top:
     c=c.lerp(hair,(1-ease(v*3))*(.93 if girl else .77))
     c*=1-.16*bell((v-.85)/.24)
    else:c*=1-.07*(1-v)
    return (x,y,z),c
   patch(14,6 if top else 3,lid,False,not top)
  def brow(u,v):
   x=ex+s*.022*(2*u-1)
   y=1.573+.0053*sin(pi*u)-.0027*u+(v-.5)*(.0057 if girl else .0075)*(.14+.86*sin(pi*u)**.58)
   return pos(x,y,.00155),hair.lerp(skin,.09+.23*v)
  patch(15,3,brow,False,s<0)
  curve(lambda t:pos(s*(.006+.008*t),1.513-.001*sin(pi*t),.00047),.00099,skin*.44,5)
 # Hairline with sideburns and a low nape. The cap has its own trimmed crown.
 def scalp(u,v):
  a=(u-.5)*2*pi
  f=cos(a)
  floor=1.47+.068*ease((f+.72)/.69)+.089*ease((f-.06)/.55)
  floor-=.024*bell((abs(a)-1.33)/.105)
  if idx==2:floor+=.005*cos(8*a)
  elif not hat:floor+=.006*sin(3*a)+.005*sin(5*a)
  else:floor-=.009
  top=1.702 if hat else 1.718
  theta=asin((floor-1.563)/(top-1.563))
  b=theta+(pi*.499-theta)*v
  fold=.0018*cos(22*a+5*v)+.0016*sin(33*a-2*v) if not hat else 0
  if idx==2:fold=.003*cos(14*a+1.2*sin(v*18))*sin(14*v)+.002*cos(a*9+v*13)
  rr=(.111 if hat else .115)+fold
  x=sin(a)*rr*cos(b)
  y=1.563+(top-1.563)*sin(b)
  z=.022+cos(a)*cos(b)*(rr+.023)
  # Sink the leading edge into the skin rather than leaving a free rim.
  if v<.16:
   px,py,pz=shape(a,y)
   blend=.92*ease(1-v/.16)
   x=x*(1-blend)+px*.975*blend
   z=z*(1-blend)+(depth+(pz-depth)*.975)*blend
  return (x,y,z),hair*(1+fold*83)
 patch(54 if near else 36,17 if near else 13,scalp)
 if girl:
  # Gathered hair, rolled coils and a gold tie.
  cy=1.695 if near else 1.621
  cz=-.083 if near else -.113
  oval((0,cy-.028,cz+.017),(.055,.034,.045),0xc68736,16,7)
  def bun(u,v):
   a=u*2*pi
   b=(v-.5)*pi*.998
   coil=.067+.003*cos(a*9+b*3)+.0015*sin(a*17-b)
   return (coil*cos(b)*sin(a),cy+coil*sin(b)*.93,cz+coil*cos(b)*cos(a)),hair*(1+.17*cos(a*9+b*3))
  patch(36 if near else 24,15 if near else 11,bun)
  for s in (-1,1):
   for j in range(4 if near else 2):
    def strand(t):
     p=V(scalp(.5+s*(.04+j*.047+t*.112),.005+t*.85)[0])
     return p+(p-V((0,1.56,.02))).normalized()*.001
    curve(strand,.003,hair*(1.35+j*.07),10)
 elif not hat and idx!=2:
  # Short brushed locks for the customer, tight waves for the stocker.
  for k in range(7):
   a=(k-3)*.047
   def lock(t):
    p=V(scalp(.5+a+t*.071,.014+t*.65)[0])
    return p+(p-V((0,1.563,.02))).normalized()*.002
   curve(lock,.014 if idx==1 else .009,hair*(1+.16*(k%3)),8,6)
 if hat:
  green=color(0x116655)
  def crown(u,v):
   a=u*2*pi;b=v*pi*.499
   return (.116*cos(b)*sin(a),1.604+.118*sin(b),.021+.14*cos(a)*cos(b)),green*(.98+.06*sin(6*a))
  patch(34,11,crown)
  curve(lambda t:(.115*sin(2*pi*t),1.605,.021+.14*cos(2*pi*t)),.004,color(0x075540),36,5,1)
  oval((0,1.605,.163),(.116,.007,.081),0x096448,24,6)
  oval((0,1.723,.021),(.011,.006,.011),green,8,4)
  oval((0,1.646,.155),(.017,.017,.005),0xffb33c,12,6)
  for s in [-1,1]:
   curve(lambda t:crown(.5+s*.42,t)[0],.0012,color(0x368064),10)
 mesh=bpy.data.meshes.new("Retrato "+str(idx))
 mesh.from_pydata(vs,[],fs)
 mesh.update()
 mesh.materials.append(mat)
 layer=mesh.color_attributes.new(name="Color",type='FLOAT_COLOR',domain='POINT')
 layer.data.foreach_set("color",[val for c in cs for val in c])
 mesh.polygons.foreach_set("use_smooth",[True]*len(fs))
 # Even out specular response across the changing density of the chin rings.
 stride=48 if near else 36
 normals=[v.normal.copy() for v in mesh.vertices]
 weights={}
 for i in range(stride,portrait_size-stride):
  x,d,y=vs[i]
  strength=ease((y-1.425)/.023)*ease((1.51-y)/.022)
  if strength:weights[i]=strength*.30
 for _ in range(7):
  prev=normals.copy()
  for i,w in weights.items():
   normals[i]=(prev[i]*(1-2*w)+(prev[i-stride]+prev[i+stride])*w).normalized()
 mesh.normals_split_custom_set_from_vertices(normals)
 obj=bpy.data.objects.new('Head_'+str(idx),mesh)
 bpy.context.collection.objects.link(obj)
 print(obj.name,2*len(fs),'tris')
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'Retratos.blend'))
bpy.ops.export_scene.gltf(filepath=str(folder/'heads.glb'),export_format='GLB',export_attributes=True,export_vertex_color='ACTIVE',export_all_vertex_colors=True)
