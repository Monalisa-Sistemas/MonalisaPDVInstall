"""Blender 5.3. Run with -- <art-v3> from _v3. Uses hero.glb for dimensions
and the editable preview label. The web GLB intentionally omits the image."""
from pathlib import Path
from math import sin,cos,pi
import bpy,sys

dest=Path(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(dest/'hero.glb'))
source=next(o for o in bpy.context.scene.objects if o.type=='MESH' and o.active_material and any(node.type=='TEX_IMAGE' for node in o.active_material.node_tree.nodes))
proof=source.active_material
radius=round(source.dimensions.x*.5,6)
height=round(max(source.dimensions),6)
mid=round(source.matrix_world.translation.z,6)
assert abs(radius-.235)<.001 and abs(height-.954)<.001
assert abs(mid-.568)<.001
for o in list(bpy.context.scene.objects):bpy.data.objects.remove(o,do_unlink=True)
label=bpy.data.materials.new('Impressão • textura local')
metal=bpy.data.materials.new('Alumínio estampado')
metal.use_nodes=True
nt=metal.node_tree
bs=nt.nodes.get('Principled BSDF')
attr=nt.nodes.new('ShaderNodeVertexColor');attr.layer_name='Color'
nt.links.new(attr.outputs[0],bs.inputs['Base Color'])
bs.inputs['Metallic'].default_value=.64
bs.inputs['Roughness'].default_value=.29
silver=0xdfe5eb
shadow=0x84949f
edge=0xf4f7fa
ink=0x15479b
orange=0xff6822
amber=0xff9844

def tint(c):
 return tuple(((k/255+.055)/1.055)**2.4 for k in ((c>>16)&255,(c>>8)&255,c&255))+(1,)
def vert(x,y,z,c,uv=(0,0)):
 verts.append((x,-z,y))
 colors.append(tint(c))
 uvs.append(uv)
 return len(verts)-1
def join(a,b,n):
 for i in range(n):
  j=(i+1)%len(a)
  faces.append((a[i],a[j],b[j],b[i]))
def lathe(rows,n,x=0,z=0,depth=1,power=1,lift=0):
 def curve(v):return (-1 if v<0 else 1)*abs(v)**power
 prev=None
 for r,y,c in rows:
  row=[]
  for k in range(n):
   a=k*2*pi/n
   row.append(vert(x+r*curve(sin(a)),y-lift*r*curve(cos(a)),z+r*depth*curve(cos(a)),c))
  if prev:join(prev,row,n)
  prev=row
def build(kind,paint=False):
 mesh=bpy.data.meshes.new(kind)
 mesh.from_pydata(verts,[],faces)
 mesh.update()
 mesh.polygons.foreach_set('use_smooth',[True]*len(faces))
 if paint:
  uv=mesh.uv_layers.new(name='Rótulo')
  for loop in mesh.loops:uv.data[loop.index].uv=uvs[loop.vertex_index]
  mesh.materials.append(proof)
 else:
  color=mesh.color_attributes.new(name='Color',domain='POINT',type='FLOAT_COLOR')
  color.data.foreach_set('color',[k for c in colors for k in c])
  mesh.materials.append(metal)
 o=bpy.data.objects.new(kind,mesh)
 bpy.context.collection.objects.link(o)
 return o

labels=[]
for high,name in [(True,'Studio'),(False,'Shelf')]:
 n=80 if high else 20
 verts,colors,uvs,faces=[],[],[],[]
 bottom=mid-height*.5
 rings=[]
 for t in [0,1]:
  row=[]
  for k in range(n+1):
   u=k/n;a=(u-.5)*2*pi
   row.append(vert(radius*sin(a),bottom+height*t,radius*cos(a),0xffffff,(u,t)))
  rings.append(row)
 join(*rings,n)
 printed=build(name+'Label',True)
 labels.append(printed)
 verts,colors,uvs,faces=[],[],[],[]
 # The recessed bottom and rolled rim are one continuous profile.
 lathe([
  (.0001,.042,shadow),(.09,.04,shadow),(.153,.027,silver),(.174,.011,shadow),
  (.179,.003,silver),(.185,0,edge),(.193,.001,edge),(.199,.005,silver),
  (.202,.012,shadow),(.202,.022,shadow),(.201,.028,ink),(.205,.036,ink),
  (.227,.058,ink),(.233,.069,ink),(.235,.081,ink),(.235,bottom,ink)
 ] if high else [(.175,.003,shadow),(.195,0,edge),(.203,.024,silver),(.232,.064,ink),(.235,bottom,ink)],n)
 # Neck, double seam, countersink, shoulder and lid.
 lathe([
  (.235,bottom+height,ink),(.235,1.052,ink),(.233,1.063,ink),
  (.227,1.077,ink),(.201,1.115,0x1d56ad),(.195,1.13,ink),
  (.195,1.137,0x0b2c65),(.199,1.14,shadow),(.205,1.144,silver),
  (.207,1.149,edge),(.207,1.155,edge),(.203,1.16,silver),
  (.197,1.162,edge),(.19,1.16,silver),(.187,1.155,silver),
  (.186,1.146,shadow),(.183,1.138,shadow),(.179,1.136,silver),
  (.175,1.137,silver),(.168,1.145,edge),(.166,1.147,silver),
  (.158,1.149,silver),(.154,1.149,silver),(.15,1.147,shadow),
  (.146,1.148,silver),(.14,1.149,silver),(.0001,1.149,silver)
 ] if high else [(.235,bottom+height,ink),(.23,1.075,ink),(.196,1.127,ink),
 (.196,1.14,shadow),(.206,1.146,edge),(.205,1.159,edge),(.19,1.162,silver),
 (.18,1.143,shadow),(.15,1.149,silver),(.0001,1.149,silver)],n)
 # Scored drinking aperture and backing plate.
 lathe([(.076,1.1491,shadow),(.073,1.15,0x61717e),(.07,1.1513,shadow),(.067,1.151,edge),(.064,1.15,silver),(.0001,1.15,0xbec8cf)] if high else [(.076,1.15,shadow),(.065,1.152,shadow),(.0001,1.151,silver)],36 if high else 12,z=.083,depth=.733)
 # Rolled anodised tab, pressed bridge and rivet.
 lathe([(.039,1.154,0x992d0a),(.052,1.154,orange),(.054,1.156,orange),(.054,1.161,orange),(.052,1.164,amber),(.048,1.163,orange),(.038,1.163,orange),(.036,1.164,amber),(.034,1.161,orange),(.034,1.156,0xb33d0a),(.039,1.154,0x992d0a)] if high else [(.054,1.154,orange),(.054,1.163,amber),(.034,1.163,orange),(.034,1.154,orange)],36 if high else 12,z=-.061,depth=1.11,power=.79,lift=.07)
 lathe([(.05,1.151,orange),(.053,1.154,orange),(.053,1.159,amber),(.049,1.162,orange),(.044,1.161,orange),(.0001,1.161,orange)] if high else [(.05,1.152,orange),(.05,1.16,orange),(.0001,1.16,orange)],28 if high else 10,z=.019,depth=.743,power=.62)
 lathe([(.018,1.148,shadow),(.019,1.162,silver),(.018,1.166,edge),(.016,1.169,silver),(.013,1.169,shadow),(.012,1.167,silver),(.0001,1.167,silver)] if high else [(.018,1.148,shadow),(.018,1.166,edge),(.0001,1.166,silver)],22 if high else 8)
 casing=build(name+'Metal')
 printed.location.x=casing.location.x=0 if high else .63
 # Match the cylinder seam normal to the continuous printed surface.
 normal=[]
 for loop in printed.data.loops:
  x,y,z=printed.data.vertices[loop.vertex_index].co
  normal.append((x/radius,y/radius,0))
 printed.data.normals_split_custom_set(normal)
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(dest/'Latas.blend'))
for o in bpy.context.scene.objects:o.location.x=0
for o in labels:o.data.materials[0]=label
bpy.context.view_layer.update()
bpy.ops.export_scene.gltf(filepath=str(dest/'monstruoso.glb'),export_format='GLB',export_vertex_color='MATERIAL',export_animations=False)
