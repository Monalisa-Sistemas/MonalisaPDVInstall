"""Componentes de caixa Monalisa. Medidas no espaço do monitor, Y para cima no GLB."""
import bpy,sys,math
from pathlib import Path
from math import sin,cos,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
dest=Path(sys.argv[-1])
def finish(name,tint,rough=.4,metal=.1):
 m=bpy.data.materials.new(name)
 m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*tint,1)
 p.inputs['Roughness'].default_value=rough
 p.inputs['Metallic'].default_value=metal
 return m
carbon=finish('Carbono',(.022,.036,.038),.43)
black=finish('Borracha',(.005,.009,.011),.72)
alu=finish('Alumínio',(.45,.48,.47),.27,.86)
steel=finish('Titânio',(.108,.135,.147),.27,.71)
keys=finish('Grafite',(.068,.084,.085),.36)
accent=finish('Tangerina',(.97,.183,.034))
crystal=finish('Ótica',(.018,.006,.013),.138,.44)
group='Tela'
groups={}
def keep(o,mat):
 o.data.materials.append(mat)
 groups.setdefault(group,[]).append(o)
 return o
def box(m,x,y,z,w,h,d,b=.01,seg=3):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-z,y))
 o=bpy.context.object;o.dimensions=(w,d,h)
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if b:
  mod=o.modifiers.new('Arestas','BEVEL');mod.width=min(b,w*.49,h*.49,d*.49);mod.segments=seg;mod.harden_normals=True
  mod=o.modifiers.new('Planos','WEIGHTED_NORMAL');mod.keep_sharp=True
 return keep(o,m)
def pin(m,x,y,z,r,d,rot=0):
 bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=r,depth=d,location=(x,-z,y),rotation=(rot,0,0))
 return keep(bpy.context.object,m)
def cable(points,rad):
 curve=bpy.data.curves.new('Condutor','CURVE');curve.dimensions='3D';curve.resolution_u=6
 curve.bevel_depth=rad;curve.bevel_resolution=2
 s=curve.splines.new('BEZIER');s.bezier_points.add(len(points)-1)
 for a,(x,y,z) in zip(s.bezier_points,points):
  a.co=(x,-z,y);a.handle_left_type='AUTO';a.handle_right_type='AUTO'
 o=bpy.data.objects.new('Cabo',curve);bpy.context.collection.objects.link(o)
 keep(o,black)
# Base, coluna telescópica e carenagem traseira.
box(black,0,.019,-.185,1.51,.037,.807,.017)
box(steel,0,.059,-.185,1.55,.068,.824,.029,5)
box(carbon,0,.095,-.191,1.51,.037,.794,.018)
box(steel,0,.486,-.266,.319,.809,.207,.044,5)
box(carbon,0,.541,-.264,.271,.895,.232,.042)
box(black,0,.814,-.283,.46,.44,.204,.037)
box(carbon,0,1.505,-.157,2.81,1.52,.173,.082,6)
box(steel,0,1.505,-.088,3.332,2.047,.155,.059,6)
box(black,0,1.505,-.042,3.31,2.025,.081,.038,5)
box(carbon,0,.562,-.003,3.294,.138,.024,.011)
box(black,0,.623,.008,3.263,.009,.009,.003)
for x in (-1.49,1.49):
 for y in (.66,2.34):
  pin(black,x,y,-.17,.03,.02,pi/2);pin(alu,x,y,-.18,.019,.006,pi/2)
for i in range(-27,28):
 box(black,i*.048,2.127,-.243,.021,.179,.011,.005,1)
for i in range(5):box(steel,1.061+i*.077,.56,.011,.055,.023,.017,.006)
box(accent,-1.455,.558,.012,.135,.012,.009,.004)
cable([(.09,.85,-.28),(.11,.29,-.417),(.285,.155,-.477),(.321,.034,-.711)],.017)
pin(black,.32,.009,-.71,.107,.018)
# Leitor embutido, janela de vidro e moldura dupla.
group='Leitor'
box(black,0,.028,1.139,1.112,.055,.823,.025)
box(steel,0,.075,1.139,1.119,.101,.831,.046,6)
box(alu,0,.121,1.139,1.048,.026,.776,.012)
box(carbon,0,.134,1.139,1.036,.038,.762,.018,5)
box(black,0,.15,1.12,.898,.014,.586,.006)
box(crystal,0,.157,1.12,.853,.006,.535,.003)
for x in [-.475,.475]:
 for z in [.81,1.46]:
  pin(black,x,.152,z,.018,.005);pin(steel,x,.155,z,.012,.003)
  box(black,x,.157,z,.017,.002,.003,0)
for i in range(15):box(black,-.323+.019*i,.153,1.462,.009,.005,.037,.002,1)
box(black,.337,.153,1.462,.155,.005,.034,.002,1)
# Teclado compacto com bloco numérico, teclas separadas e Enter destacado.
group='Teclado'
box(black,-.098,.021,.475,1.675,.04,.417,.019)
box(carbon,-.098,.048,.475,1.69,.056,.424,.022,4)
box(black,-.098,.074,.475,1.653,.018,.385,.008)
for j in range(5):
 for i in range(19):
  if j==4 and 3<i<=8:continue
  dx=.085
  x=-.875+i*dx+(.036 if i>=15 else 0)
  space=i==3 and j==4
  group='Caps'
  box(accent if (j,i) in [(4,18),(2,13)] else keys if j>0 and i<14 else carbon,
      x+(.2125 if space else 0),.096,.319+j*.077,.075+(.425 if space else 0),.044,.066,.009,2)
group='Teclado'
cable([(-.744,.041,.268),(-.806,.017,.145),(-.842,.022,-.492),(-.686,.015,-.736),(.293,.02,-.717)],.0095)
group='Mouse'
box(black,1,.009,.451,.454,.016,.511,.008)
# Carcaça contínua com saia recuada, ombros e coroa inclinada.
rings=[(.017,.099,.158,.45),(.022,.105,.165,.45),(.032,.106,.167,.45),(.034,.111,.174,.45),(.041,.114,.18,.45),(.061,.115,.18,.45),(.086,.108,.162,.453),(.108,.094,.137,.463),(.124,.077,.106,.48),(.135,.052,.074,.492),(.141,.028,.04,.501),(.143,.009,.012,.505)]
verts=[];faces=[];n=40
for i,(h,w,d,c) in enumerate(rings):
 for j in range(n):
  a=j*2*pi/n
  verts.append((1+cos(a)*w*(1-.07*sin(a)),-c+sin(a)*d,h))
  if i:
   k=(i-1)*n+j;t=(i-1)*n+(j+1)%n
   faces.append((k,t,t+n,k+n))
faces.extend([tuple(reversed(range(n))),tuple(range(len(verts)-n,len(verts)))])
m=bpy.data.meshes.new("Concha");m.from_pydata(verts,[],faces);m.update()
o=keep(bpy.data.objects.new('Mouse',m),keys);bpy.context.collection.objects.link(o)
o.data.materials.append(black)
for f in m.polygons:f.use_smooth=True;f.material_index=int(f.index<3*n)
cable([(1,y+.001,z-d) for y,w,d,z in rings[4:9]],.002)
bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=(1,-.363,.112))
o=keep(bpy.context.object,black);o.scale=(.02,.045,.014);o.rotation_euler.x=-.27
for f in o.data.polygons:f.use_smooth=True
for j in range(9):
 a=(j-4)*.19
 box(steel,1,.107+.024*cos(a)+.01*sin(a),.364+.037*sin(a),.024,.004,.004,.001)
cable([(1,.042,.28),(.995,.017,.16),(.917,.018,-.554),(.708,.016,-.747),(.355,.017,-.735)],.0095)
# Keep parts editable in the master, then batch by material in the export.
bpy.ops.wm.save_as_mainfile(filepath=str(dest/'Estacao.blend'),compress=True)
# One reusable key mesh for all 90 keycaps. The complete keyboard stays editable above.
for o in groups.pop('Caps'):bpy.data.objects.remove(o,do_unlink=True)
group='Tecla'
box(keys,0,0,0,.075,.044,.066,.009,3)
group='Barra'
box(keys,0,0,0,.5,.044,.066,.009,3)
for name,objects in groups.items():
 bpy.ops.object.select_all(action='DESELECT')
 for o in objects:o.select_set(True)
 bpy.context.view_layer.objects.active=objects[0]
 bpy.ops.object.convert(target='MESH')
 bpy.ops.object.join()
 bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
 bpy.context.object.name=name
bpy.ops.export_scene.gltf(filepath=str(dest/'station.glb'),export_format='GLB',export_animations=False)
