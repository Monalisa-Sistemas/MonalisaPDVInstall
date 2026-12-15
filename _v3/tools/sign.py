"""Render the editable shop sign with a section of the wooden facade."""
import bpy,math,sys
from mathutils import Vector
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=5
scene.cycles.use_denoising=True
scene.render.resolution_x=1400
scene.render.resolution_y=604
scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new("Crepúsculo")
scene.world.color=(.04,.068,.116)
def slat(x,y,z,w,d,h,color):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z))
 o=bpy.context.object;o.dimensions=(w,d,h)
 mat=bpy.data.materials.new("Fachada")
 mat.diffuse_color=(*color,1)
 o.data.materials.append(mat)
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 b=o.modifiers.new("chanfro","BEVEL");b.width=.01;b.segments=2
slat(0,-.9,5,32,.2,10,(.008,.022,.02))
for i in range(-64,65):
 slat(i*.154,-1.16,5,.106,.21,10,(.22+.05*math.sin(i*7),.086,.036))
for z in [3.42,6.42]:
 slat(0,-1.34,z,32,.82,.25,(.015,.055,.05))
def aim(o):o.rotation_euler=(Vector((0,-1.58,4.91))-o.location).to_track_quat('-Z','Y').to_euler()
for pos,col,power,size in [((-5,-4,8),(1,.63,.32),480,4),((5,-5,6),(.65,.82,1),340,2),((0,-1.7,6.13),(1,.45,.12),105,6),((0,-1.53,3.76),(1,.5,.16),88,6)]:
 bpy.ops.object.light_add(type='AREA',location=pos)
 o=bpy.context.object;o.data.energy=power;o.data.color=col;o.data.shape='RECTANGLE';o.data.size=size;o.data.size_y=.16;aim(o)
bpy.ops.object.camera_add(location=(4.8,-14,3.45))
cam=bpy.context.object;aim(cam);cam.data.lens=41;scene.camera=cam
scene.render.filepath=sys.argv[-1]
bpy.ops.render.render(write_still=True)
