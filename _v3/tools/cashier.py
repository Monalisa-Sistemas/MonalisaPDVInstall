"""Blender 5.3 -P tools/cashier.py -- <directory with Retratos.blend>.
The scanner arm and the grasp morph are articulated in cashier.js.
Run gltf-transform meshopt <dir>/cashier.glb public/cashier.glb afterwards.
"""
import sys, bpy, importlib.util
from pathlib import Path

folder = Path(sys.argv[-1])
spec = importlib.util.spec_from_file_location("wardrobe", Path(__file__).with_name("characters.py"))
c = importlib.util.module_from_spec(spec)
spec.loader.exec_module(c)
def walking_customer():
    # Preserve the slightly staggered stance of the stationary customer.
    # We only enable the rig after generating the clothes and the shoes.
    c.walking = True
    rig = c.build(3)
    skin = rig.children[0]
    skin.name = 'SoloSkin'
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    bones = rig.data.edit_bones
    for suffix, sign in [('L', -1), ('R', 1)]:
        thigh, shin = bones['leg'+suffix+'3'], bones['shin'+suffix+'3']
        # The same bind-pose landmarks drive the browser's two-link solver.
        for bone,height,depth in [(thigh,.766,0),(shin,.43,.022+.033*sign)]:
            bone.head = (.107*sign,-depth,height)
            bone.tail = (.107*sign,-depth,height+.14)
        ankle = bones.new('foot'+suffix+'3')
        ankle.parent = shin
        ankle.head = (.107*sign,-.059*sign,.105)
        ankle.tail = (.107*sign,-.059*sign,.175)
    bpy.ops.object.mode_set(mode='OBJECT')
    for suffix in ['L','R']:
        shin = skin.vertex_groups['shin'+suffix+'3']
        ankle = skin.vertex_groups.new(name='foot'+suffix+'3')
        for k,weights in enumerate(c.weights):
            if 'shin'+suffix not in weights:continue
            y = c.verts[k][2]
            # The lower hem follows the ankle through the toe-off and pivot,
            # then the fabric blends back into the calf above the sock.
            if y<.23:
                mix = c.smooth((y-.155)/.075)
                shin.add([k],mix,'REPLACE')
                ankle.add([k],1-mix,'REPLACE')
    return rig

actors = []
for i, palette in [(6,(0xd86644,0x243f5e,0xe0a17e,0xa6422d)),(3, (0xd86644,0x243f5e,0xe0a17e,0xa6422d)),
                   (4, (0x08725b,0x2b363d,0x9c6048,0x063f36))]:
    solo = i == 6
    i = 3 if solo else i
    c.idx = i
    c.shirt, c.pants, c.skin, c.trim = palette
    c.female, c.walking, c.staff = i == 3, False, i == 4
    c.ivory, c.gold = 0xfff4dd, 0xe4ac54
    c.denim = 0x375468 if c.female else 0x31443f
    c.verts,c.colors,c.faces,c.weights,c.panels = [],[],[],[],[]
    c.joint = "root"
    for side in [-1, 1]:
        c.leg(side)
    c.blouse()
    c.idx, c.staff = 0, False
    if not solo: c.sleeve(-1)
    if i == 3:
        c.sleeve(1)
    c.idx, c.staff = i, i == 4
    c.finish_shirt('solo' if solo else 'buyer' if i == 3 else 'cashier')
    body = walking_customer() if solo else c.build(i)
    body.name = 'Solo' if solo else 'Buyer' if i == 3 else 'Operator'
    actors.append(body)
with bpy.data.libraries.load(str(folder/'Retratos.blend'),link=False) as (_, loaded):
    loaded.objects = ['Head_3', 'Head_4']
for obj in loaded.objects:
    bpy.context.scene.collection.objects.link(obj)
    actors.append(obj)
for i,obj in enumerate(actors):
    obj.location.x = [-1,0,1,0,1][i]
    # Facial shading uses precisely spaced colour rings on the mouth and eyelids.
    # Collapsing those edges smears the crease into the chin.
    if i>=3:continue
    if obj.type == 'ARMATURE':obj = obj.children[0]
    mod = obj.modifiers.new('Preview','DECIMATE')
    if i == 0:
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_move_up(modifier=mod.name)
    mod.ratio = min(1, 6600/sum(len(f.vertices)-2 for f in obj.data.polygons))
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'Caixa.blend'))
for obj in actors:
    obj.location.x = 0
bpy.context.view_layer.update()
bpy.ops.export_scene.gltf(filepath=str(folder/'cashier.glb'),export_format='GLB',use_visible=True,
    export_animations=False, export_apply=True, export_vertex_color='ACTIVE',export_yup=True)
