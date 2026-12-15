"""Bake a single continuous cast for the entire aisle next to Figurino.blend & Retratos.blend.
blender -b --factory-startup -P figurantes.py -- /path/to/art-v3
gltf-transform meshopt /path/to/art-v3/figurantes.glb public/figurantes.glb
"""
import bpy,bmesh,sys
from pathlib import Path
from mathutils import Vector
folder=Path(sys.argv[-1])
bpy.ops.wm.open_mainfile(filepath=str(folder/'Figurino.blend'))
with bpy.data.libraries.load(str(folder/'Retratos.blend'),link=False) as (source,loaded):
    loaded.objects=[s for s in source.objects if s.startswith('Head_')]
for obj in loaded.objects:bpy.context.scene.collection.objects.link(obj)
def reduce_to(obj,target,filter_size):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active=obj
    bm=bmesh.new()
    bm.from_mesh(obj.data)
    remove=[]
    for v in bm.verts:
        if v.tag:continue
        queue=[v];v.tag=True
        for w in queue:
            for edge in w.link_edges:
                n=edge.other_vert(w)
                if not n.tag:
                    queue.append(n);n.tag=True
        dim=[max(q.co[k] for q in queue)-min(q.co[k] for q in queue) for k in range(3)]
        if max(dim)<filter_size or sorted(dim)[1]<filter_size*.16:remove+=queue
    bmesh.ops.delete(bm,geom=remove,context='VERTS')
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    bm.to_mesh(obj.data);bm.free()
    mod=obj.modifiers.new('Distância','DECIMATE')
    mod.ratio=min(1,target/len(obj.data.polygons))
    mod.use_collapse_triangulate=True
    while obj.modifiers[0]!=mod:
        bpy.ops.object.modifier_move_up(modifier=mod.name)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    print(obj.name,len(obj.data.polygons),'triangles',flush=True)
for i in range(5):
    body=bpy.data.objects['Corpo'+str(i)]
    head=bpy.data.objects['Head_'+str(i)]
    root=body.parent or body
    root.location=(0,0,0)
    head.data.color_attributes['Color'].name='Tint'
    head.data.materials.clear()
    head.data.materials.append(body.data.materials[0])
    # One immutable silhouette per actor. Keep the lead portrait untouched
    # and preserve small accessories, tablet, sleeve edges and shoe colours.
    reduce_to(body,6200 if i==3 else 3850,.009)
    if i!=3:reduce_to(head,2600,.004)
    if i<2:
        vg=head.vertex_groups.new(name='root'+str(i))
        vg.add(list(range(len(head.data.vertices))),1,'REPLACE')
    bpy.ops.object.select_all(action='DESELECT')
    body.select_set(True);head.select_set(True)
    bpy.context.view_layer.objects.active=body
    bpy.ops.object.join()
    body.data.validate(verbose=False)
    body.data.update()
    print(body.name,len(body.data.polygons),'joined')
bpy.ops.export_scene.gltf(filepath=str(folder/'figurantes.glb'),export_format='GLB',use_visible=True,export_animations=False,export_skins=True,export_vertex_color='MATERIAL',export_yup=True)
