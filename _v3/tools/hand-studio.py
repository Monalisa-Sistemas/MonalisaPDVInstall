import bpy,math,sys
from pathlib import Path
from mathutils import Vector
dest=Path(sys.argv[-1])
bpy.ops.wm.open_mainfile(filepath=str(dest/'Mao.blend'))
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.samples=6
scene.cycles.use_denoising=True
scene.render.resolution_x=1120;scene.render.resolution_y=764;scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new("Estúdio")
scene.world.color=(.10,.16,.15)
hand=bpy.data.objects['Pegada']
for o in scene.objects:
 if o.type=='MESH' and o.data.shape_keys:o.data.shape_keys.key_blocks['Segurar'].value=1
bpy.ops.import_scene.gltf(filepath=str(dest/'hero.glb'))
hero=bpy.data.objects.new('Monstruoso',None);scene.collection.objects.link(hero)
for o in list(bpy.context.selected_objects):
 if o.parent is None and o!=hero:o.parent=hero
hero.scale=(.2,.2,.2);hero.location=(0,0,-.122);hero.rotation_euler.z=.71
def mat(c):
 m=bpy.data.materials.new('Acabamento');m.use_nodes=True;m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*c,1);return m
def part(x,y,z,w,d,h,c):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));o=bpy.context.object;o.dimensions=(w,d,h)
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);m=o.modifiers.new('arredondado','BEVEL');m.width=.002;m.segments=4
 o.data.materials.append(mat(c))
part(0,.34,0,3,.1,2,(.009,.086,.072))
part(0,0,-.20,2,1,.03,(.012,.04,.044))
for i in range(2):
 bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=.034 if i else .0305,depth=.032 if i else .254,location=(-.134 if i else -.259,-.004,-.025),rotation=(0,math.pi/2,0))
 o=bpy.context.object
 for poly in o.data.polygons:poly.use_smooth=True
 o.data.materials.append(mat((.014,.085,.083)) if i else hand.data.materials[0])
 m=o.modifiers.new('arredondado','BEVEL');m.width=.003;m.segments=3
def aim(o):o.rotation_euler=(Vector((-.028,0,0))-o.location).to_track_quat('-Z','Y').to_euler()
for pos,col,power,size in [((-.12,-.3,.41),(1,.84,.66),2.7,.27),((.34,-.19,.18),(.70,.87,1),1.35,.27),((-.17,.124,.171),(1,.73,.49),2,.22)]:
 bpy.ops.object.light_add(type='AREA',location=pos)
 o=bpy.context.object;o.data.energy=power;o.data.color=col;o.data.shape='RECTANGLE';o.data.size=size;o.data.size_y=.069;aim(o)
bpy.ops.object.camera_add(location=(.49,-.58,.344))
cam=bpy.context.object;aim(cam);cam.data.lens=74;scene.camera=cam
bpy.ops.wm.save_as_mainfile(filepath=str(dest/'Monstruoso.blend'))
scene.render.filepath=str(dest/'Pegada-5.png')
bpy.ops.render.render(write_still=True)
