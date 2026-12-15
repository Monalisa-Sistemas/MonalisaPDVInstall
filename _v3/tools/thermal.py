"""Blender 5.3 -b -P tools/thermal.py -- <art-v3>. Run gltf-transform meshopt on the exported GLB."""
import bpy,sys
from pathlib import Path
from math import pi
bpy.ops.wm.read_factory_settings(use_empty=True)
dest=Path(sys.argv[sys.argv.index('--')+1])
src=Path(__file__).resolve().parents[1]
font=bpy.data.fonts.load(str(src/'public'/'SpaceGrotesk-Variable.ttf'))
font.pack()
# Original checkout.glb envelope (x,y up,z) = [-.990,1.061] x [0,1.693] x [-1.123,1.136].
scene=bpy.context.scene
def material(name,metal,rough):
 m=bpy.data.materials.new(name);m.use_nodes=True
 n=m.node_tree.nodes;b=n['Principled BSDF']
 b.inputs['Metallic'].default_value=metal;b.inputs['Roughness'].default_value=rough
 a=n.new('ShaderNodeVertexColor');a.layer_name='Color';a.location=(-420,250)
 m.node_tree.links.new(a.outputs[0],b.inputs['Base Color'])
 if name=='Pronta':
  b.inputs['Emission Color'].default_value=(.012,.27,.16,1)
  b.inputs['Emission Strength'].default_value=.84
 return m
poly=material('Polímero',.12,.39)
steel=material('Alumínio',.58,.29)
led=material('Pronta',0,.3)
black=0x0b1013; graphite=0x263135; cap=0x384548; trim=0x536365
orange=0xff7929; bone=0xe8e7dc;mint=0x54f5cd
def paint(name,col,m):
 o=bpy.context.object;o.name=name;o.data.materials.append(m)
 def linear(v):return ((v+.055)/1.055)**2.4 if v>.04045 else v/12.92
 c=tuple(linear((col>>i&255)/255) for i in (16,8,0))+(1,)
 attr=o.data.color_attributes.new(name="Color",type="FLOAT_COLOR",domain="POINT")
 attr.data.foreach_set('color',c*len(o.data.vertices))
 return o
def bevel(r,n):
 o=bpy.context.object
 if r:
  mod=o.modifiers.new('Raio de injeção','BEVEL');mod.width=r;mod.segments=n;mod.harden_normals=True
  bpy.ops.object.modifier_apply(modifier=mod.name)
def box(name,col,x,y,z,w,h,d,r=0,n=2,m=poly):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-z,y))
 o=bpy.context.object;o.dimensions=(w,d,h)
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 bevel(r,n)
 return paint(name,col,m)
def cylinder(name,col,x,y,z,r,l,axis='y',m=poly,n=20):
 bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=l,location=(x,-z,y),rotation=dict(x=(0,pi/2,0),z=(pi/2,0,0),y=(0,0,0))[axis])
 return paint(name,col,m)
def label(text,col,x,y,z,width,top=False):
 bpy.ops.object.text_add(location=(x,-z,y),rotation=(0 if top else pi/2,0,0))
 o=bpy.context.object;f=o.data;f.body=text;f.font=font
 f.align_x='CENTER';f.align_y='CENTER';f.resolution_u=3;f.offset=.009;f.extrude=.013
 bpy.context.view_layer.update();o.scale*=width/o.dimensions.x
 bpy.ops.object.convert(target='MESH')
 return paint(text,col,poly)
# Feet and undertray.
for x in (-.77,.77):
 for z in (-.86,.86):
  box('Sapata',black,x,.062,z,.255,.124,.288,.042)
box('Chassi',0x172023,0,.233,0,1.865,.298,2.137,.094,4)
box('Junta inferior',black,0,.362,0,1.907,.088,2.147,.043,3)
box('Gabinete',graphite,0,.737,-.093,1.98,.749,2.060,.111,5)
box('Painel inferior',0x303c40,0,.573,.981,1.973,.422,.282,.087,5)
box('Painel de comando',0x20292d,0,.993,.990,1.978,.26,.27,.052,4)
label('Monalisa',bone,-.424,.998,1.125,.766)
box('Alojamento sinalizador',black,.625,.994,1.124,.343,.084,.019,.009)
box('Pronta',mint,.589,.994,1.132,.214,.034,.008,.003,2,led)
box('Conectada',orange,.741,.994,1.132,.044,.034,.008,.003,2,led)
# Actual stepped paper exit with open mouth, rubber platen, reverse guide and cutter.
box('Fundo da garganta',black,0,.853,.941,1.832,.256,.045,.02)
box('Guia de papel',0x626e72,0,.693,1.016,1.653,.042,.165,.012,2,steel)
cylinder('Rolete',0x253034,0,.741,1.024,.044,1.607,'x',n=24)
for sign in [-1,1]:
 box('Guia lateral',graphite,.912*sign,.815,1.015,.136,.295,.192,.035,3)
 cylinder('Mancal',0x909f9f,.813*sign,.741,1.024,.044,.019,'x',steel,12)
box('Lâmina',0xafbcbd,0,.862,1.078,1.61,.034,.025,.004,2,steel)
verts=[];faces=[]
for i in range(65):
 x=(i-32)*.0246
 verts.extend([(x,-1.086,.848),(x+.0123,-1.086,.830),(x+.0246,-1.086,.848)])
 faces.append((3*i,3*i+1,3*i+2))
mesh=bpy.data.meshes.new('Serrilha');mesh.from_pydata(verts,[],faces)
obj=bpy.data.objects.new('Serrilha',mesh);scene.collection.objects.link(obj);bpy.context.view_layer.objects.active=obj
paint('Serrilha',0xcad5d6,steel)
# Lid cut line, top service door, feed switch and display.
box('Junta da tampa',black,0,1.107,-.012,1.937,.083,2.153,.041)
box('Tampa superior',cap,0,1.362,-.002,1.98,.491,2.235,.111,5)
box('Junta da bobina',black,-.142,1.589,-.039,1.543,.090,1.841,.044,3)
box('Portinhola',0x414f52,-.142,1.609,-.039,1.512,.130,1.807,.064,4)
box('Pega',graphite,-.14,1.673,.715,.548,.017,.063,.008)
box('Pega interna',black,-.14,1.681,.715,.46,.007,.031)
box('Console',0x172124,.766,1.603,.297,.267,.047,1.092,.023,3)
for j in range(3):
 box('Indicador',mint if j==0 else 0x445252,.766,1.627,-.095+j*.092,.105,.01,.029,.004,2,led if j==0 else poly)
for i in range(2):
 z=.359+.3*i
 cylinder('Anel',0x627275,.766,1.635,z,.108,.021,'y',steel,26)
 cylinder('Botão',graphite,.766,1.651,z,.091,.027,'y',poly,26)
 if i==0:
  cylinder('Ligar',bone,.766,1.665,z,.048,.002)
  cylinder('Ligar',graphite,.766,1.667,z,.037,.002)
  box('Ligar',graphite,.766,1.668,z-.041,.039,.002,.047)
  box('Ligar',bone,.766,1.669,z-.038,.012,.002,.050)
 else:
  for k in [-1,1]:
   o=box('Avançar',bone,.766+k*.02,1.665,z,.018,.002,.069)
   o.rotation_euler.z=k*.78
# Side release, cooling fins and captive fixings.
for sign in [-1,1]:
 box('Rebaixo',0x151f22,.988*sign,.738,-.429,.017,.446,.973,.008)
 for i in range(12):
  z=-.847+i*.076
  box('Respiro',black,.997*sign,.738,z,.009,.332,.039,.004,1)
  box('Aleta',cap,1*sign,.738,z+.024,.012,.322,.012)
 for z in [-.83,.85]:
  cylinder('Parafuso',trim,.992*sign,.49,z,.033,.01,'x',steel,12)
  cylinder('Allen',black,1*sign,.49,z,.017,.009,'x',poly,6)
box('Encaixe',black,.992,.909,.621,.034,.368,.542,.016)
box('Liberação da tampa',orange,1.024,.909,.621,.063,.295,.458,.031,3)
for j in range(5):
 box('Friso',0xffaa54,1.055,.843+j*.033,.621,.012,.014,.251,.005,1)
bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath=str(dest/'Termica.blend'))
bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active=scene.objects[0]
bpy.ops.object.join()
o=bpy.context.object;o.name='Termica'
scene.cursor.location=(0,0,0)
bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
bpy.ops.export_scene.gltf(filepath=str(dest/'thermal.glb'),export_format='GLB',export_texcoords=False,export_vertex_color='MATERIAL',export_animations=False)
