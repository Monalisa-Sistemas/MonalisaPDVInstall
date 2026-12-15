"""Five edited portraits on their wardrobe rigs. Run after heads.py and characters.py.
blender -b --factory-startup -P tools/people-studio.py -- <art directory> [draft]
"""
import bpy, sys
from pathlib import Path
from mathutils import Vector, Matrix
from math import pi, sin, cos
args=sys.argv[sys.argv.index("--")+1:]
dest=Path(args[0])
draft='draft' in args
bpy.ops.wm.open_mainfile(filepath=str(dest/'Figurino.blend'))
scene=bpy.context.scene
with bpy.data.libraries.load(str(dest/'Retratos.blend'),link=False) as (source,loaded):
 loaded.objects=[s for s in source.objects if s.startswith('Head_')]
for head in loaded.objects:scene.collection.objects.link(head)
bodies=[bpy.data.objects['Corpo'+str(i)] for i in range(5)]
heads=[bpy.data.objects['Head_'+str(i)] for i in range(5)]
# The in-store reaching arm is replaced with the artist's matching relaxed pose.
arm=bpy.data.objects["Braco3Estudio"]
arm.hide_render=False
arm.hide_set(False)
arm.hide_viewport=False
bpy.context.view_layer.update()
for i,x,y,rot,headRot,h in [
 (1,-1.53,.29,.86,-.37,1.027),(0,-.76,.005,-.26,.23,.976),
 (4,0,-.21,.08,-.08,1.035),(3,.73,0,-.65,.29,1.003),(2,1.56,.27,-.68,.30,1.014)]:
 actor=bpy.data.objects.new('Retrato em estúdio '+str(i),None)
 scene.collection.objects.link(actor)
 root=bodies[i].parent or bodies[i]
 root.parent=actor;root.location=(0,0,0)
 heads[i].parent=actor
 heads[i].rotation_euler.z=headRot
 if i==3:arm.parent=actor;arm.location=(0,0,0)
 actor.location=(x,y,.002)
 actor.rotation_euler.z=rot
 actor.scale=(h,h,h)
 # Give the head a subtle tilt around the base of its neck.
 neck=Vector((0,-.015,1.46))
 heads[i].rotation_euler.x=[.005,-.056,.27,.016,.029][i]
 heads[i].rotation_euler.y=[-.054,-.023,-.025,.048,.014][i]
 heads[i].location=neck-heads[i].rotation_euler.to_matrix()@neck
 if i in [1,0]:
  for s,d in [('L',1),('R',-1)]:
   bone=root.pose.bones['arm'+s+str(i)]
   bone.rotation_mode='XYZ';bone.rotation_euler.x=d*(-.144 if i==1 else .19)
   if i==1 and s=='L':bone.rotation_euler.x=.06
   hip=root.pose.bones['leg'+s+str(i)]
   hip.rotation_mode='XYZ'
   hip.rotation_euler.x=d*(.096 if i==1 else -.08)
   hip.rotation_euler.z=-d*(.051 if i==1 else .058)
   hip.rotation_euler.y=-d*.128
   shin=root.pose.bones['shin'+s+str(i)]
   shin.rotation_mode='XYZ'
   shin.rotation_euler.x=0

def blend(x):
 t=max(0,min(1,x))
 return t*t*(3-2*t)

def forearm(obj,side,angle,cross=0):
 # Rotate the forearm about the elbow and taper the displacement at the joint.
 elbow=Vector((side*.241,.01,1.016))
 group=obj.vertex_groups.get("arm"+("L" if side<0 else "R")+obj.name[-1])
 for v in obj.data.vertices:
  if group and not any(g.group==group.index and g.weight>.97 for g in v.groups):continue
  x,y,z=v.co
  if side*x<.187 or z<.63 or z>1.113:continue
  w=blend((1.099-z)/.137)
  R=Matrix.Rotation(cross*w,3,'Z') @ Matrix.Rotation(angle*w,3,'X')
  v.co=elbow+R@(v.co-elbow)
forearm(bodies[1],-1,-2.31,.392)
forearm(bodies[0],1,-.20)
forearm(arm,-1,-.41,-.06)
bpy.context.view_layer.update()
deps=bpy.context.evaluated_depsgraph_get()
for i,body in enumerate(bodies):
 ev=body.evaluated_get(deps)
 if i in [0,1]:
  # Flatten the soles in a resting pose, fading the offset up to the shins.
  h=ev.matrix_world.to_scale().z
  posed=[(ev.matrix_world@v.co).z for v in ev.data.vertices]
  for v,zpos in zip(body.data.vertices,posed):
   factor=blend((.34-v.co.z)/.19)
   if factor:v.co.z+=factor*(v.co.z*h-zpos)/h
  body.data.update()
  bpy.context.view_layer.update()
  ev=body.evaluated_get(deps)
 low=min((ev.matrix_world@v.co).z for v in ev.data.vertices)
 bpy.data.objects['Retrato em estúdio '+str(i)].location.z+=.001-low
bpy.context.view_layer.update()


def material(name,c,r=.64):
 m=bpy.data.materials.new(name);m.use_nodes=True
 node=m.node_tree.nodes['Principled BSDF']
 node.inputs['Base Color'].default_value=(*c,1)
 node.inputs['Roughness'].default_value=r
 return m
# Seamless cyclorama with a wide bend.
profile=[(-12,0),(1,0)]
for j in range(1,29):
 a=pi*.5*j/28
 profile.append((1+1.45*sin(a),1.45*(1-cos(a))))
profile.append((2.45,8))
mesh=bpy.data.meshes.new('Fundo em curva')
mesh.from_pydata([(x,y,z) for y,z in profile for x in [-15,15]],[],[(j,j+1,j+3,j+2) for j in range(0,2*len(profile)-2,2)])
for poly in mesh.polygons:poly.use_smooth=True
mesh.materials.append(material("Verde-petróleo",(.006,.052,.049),.42))
back=bpy.data.objects.new('Ciclorama',mesh)
scene.collection.objects.link(back)
scene.world=bpy.data.worlds.new('Estúdio ao amanhecer')
scene.world.color=(.12,.19,.21)
def aim(obj,target):
 obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
def light(name,p,target,col,power,w,h):
 bpy.ops.object.light_add(type='AREA',location=p)
 o=bpy.context.object;o.name=name;o.data.color=col;o.data.energy=power
 o.data.shape='RECTANGLE';o.data.size=w;o.data.size_y=h;aim(o,target)
light('Janela lateral',(-3.2,-3.4,4.26),(0,0,1),(1,.84,.69),460,3.3,3.65)
light('Preenchimento',(3.6,-3.5,2.12),(0,0,1),(.7,.86,1),291,3.3,3)
light('Contorno âmbar',(2.37,1.19,3.22),(.32,-.2,1.47),(1,.66,.34),595,3.25,.52)
light('Contorno de céu',(-2.9,1.48,2.46),(-.71,0,1.4),(.52,.93,1),178,1.11,1.4)
light('Fundo',(0,1.2,.62),(0,2.45,1.4),(.59,1,.83),83,2.5,.78)
bpy.ops.object.camera_add(location=(0,-7.3,1.39))
camera=bpy.context.object;camera.data.lens=65;aim(camera,(0,0,.919));scene.camera=camera
scene.render.engine='CYCLES'
scene.cycles.samples=3 if draft else 12
scene.cycles.max_bounces=4
scene.cycles.use_denoising=True
scene.render.resolution_x=2200
scene.render.resolution_y=1192
scene.render.resolution_percentage=50 if draft else 100
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.filepath=str(dest/('Elenco-estudo.png' if draft else 'Elenco.png'))
if not draft:
 bpy.ops.wm.save_as_mainfile(filepath=str(dest/'Elenco.blend'))
 # A static glTF snapshot, with all armature transforms baked. Keep five named
 # assembly roots for convenient repositioning or inspection in a model viewer.
 bpy.ops.object.select_all(action='DESELECT')
 bpy.context.view_layer.update()
 deps=bpy.context.evaluated_depsgraph_get()
 snapshots=[]
 for i in range(5):
  actor=bpy.data.objects['Retrato em estúdio '+str(i)]
  root=bpy.data.objects.new(('Cliente com bolsa','Cliente com mochila','Cliente com celular','Cliente com cesta','Atendente')[i],None)
  scene.collection.objects.link(root)
  root.matrix_world=actor.matrix_world.copy()
  root.select_set(True)
  snapshots.append(root)
  for original in [bodies[i], heads[i]]+([arm] if i==3 else []):
   posed=original.evaluated_get(deps)
   mesh=bpy.data.meshes.new_from_object(posed, depsgraph=deps, preserve_all_data_layers=True)
   model=bpy.data.objects.new(original.name+' posado',mesh)
   scene.collection.objects.link(model)
   model.parent=root
   model.matrix_basis=actor.matrix_world.inverted()@posed.matrix_world
   model.select_set(True)
   snapshots.append(model)
 bpy.context.view_layer.update()
 bpy.ops.export_scene.gltf(filepath=str(dest/'Elenco.glb'),export_format='GLB',use_selection=True, export_animations=False,export_skins=False,export_vertex_color='MATERIAL',export_yup=True)
 for model in reversed(snapshots):bpy.data.objects.remove(model,do_unlink=True)
bpy.ops.render.render(write_still=True)
