"""Run Blender in background from _v3. Coordinates in metres, front faces -Y."""
import bpy,math,sys,os
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parents[1]
folder=Path(sys.argv[-1])
folder.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
def material(name,c,em=0):
 m=bpy.data.materials.new(name)
 m.use_nodes=True
 p=m.node_tree.nodes.get("Principled BSDF")
 p.inputs['Base Color'].default_value=(*c,1)
 p.inputs['Roughness'].default_value=.38
 if em:
  p.inputs['Emission Color'].default_value=(*c,1)
  p.inputs['Emission Strength'].default_value=em
 return m
ivory=material('Porcelana iluminada',(1,.87,.62),.85)
brass=material('Latão escovado',(.85,.39,.081),.24)
pine=material('Pintura acetinada',(.012,.091,.071))
deep=material('Interior do perfil',(.004,.028,.024))
def box(name,center,size,mat,bevel=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=center)
 o=bpy.context.object;o.name=name;o.dimensions=size
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 o.data.materials.append(mat)
 if bevel:
  b=o.modifiers.new('Borda','BEVEL');b.width=bevel;b.segments=3
 return o
box('Painel',(0,-1.56,4.92),(9.6,.34,2.14),deep,.07)
box('Frente',(0,-1.746,4.92),(9.48,.065,2.035),pine,.03)
for side in [-1,1]:
 box('Filete',(0,-1.80,4.92+side*.958),(9.32,.02,.019),brass)
 box('Filete',(side*4.65,-1.80,4.92),(.018,.02,1.92),brass)
 box('Acabamento',(side*2.03,-1.81,4.31),(1.54,.025,.018),brass)
def word(text,width,z,font,mat,spacing,depth):
 bpy.ops.object.text_add(location=(0,-1.797,z),rotation=(math.pi/2,0,0))
 o=bpy.context.object;o.name=text
 d=o.data;d.body=text;d.align_x='CENTER';d.align_y='CENTER';d.space_character=spacing
 d.font=bpy.data.fonts.load(str(root/'public'/font))
 d.resolution_u=7;d.extrude=depth;d.bevel_depth=.004;d.bevel_resolution=2
 d.materials.append(mat);bpy.context.view_layer.update()
 o.scale*=width/o.dimensions.x
word('Monalisa',5.55,5.08,'SpaceGrotesk-Variable.ttf',ivory,.98,.061)
word('MERCADO',2.12,4.31,'Manrope-Variable.ttf',brass,1.72,.032)
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'Letreiro.blend'))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.convert(target='MESH')
bpy.ops.object.join()
bpy.ops.export_scene.gltf(filepath=str(folder/'front.glb'),export_format='GLB',export_apply=True)
