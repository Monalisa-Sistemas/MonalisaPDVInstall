"""Pinpad Monalisa. Reuse the original CAD shell, replacing controls and adding
the cable, mechanical details and privacy rails. Labels live in src/pinpad.js.
Run Blender -b --factory-startup -P tools/pinpad.py -- <art-directory>
Then gltf-transform meshopt <art-directory>/pad-plus.glb public/pad-plus.glb
"""
from pathlib import Path
import bpy,bmesh,sys,math
from mathutils import Vector
from math import pi,sin,cos
folder=Path(sys.argv[-1])
root=Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root/'_src/public/payment.glb'))
base=list(bpy.context.scene.objects)
# Two batches with vertex-dyed dead matte and brushed metal.
surf=[([],[],[]),([],[],[])]
def dye(hex,tone=1):
    return tuple((max(0,(v/255+.055)/1.055)**2.4)*tone for v in ((hex>>16)&255,(hex>>8)&255,hex&255))+(1,)
def local(v):
    return (v[0],-v[2],v[1])
def add(points,fs,c,m=0):
    verts,faces,colors=surf[m]
    start=len(verts)
    verts.extend(points)
    colors.extend([dye(c)]*len(points))
    faces.extend(tuple(i+start for i in f) for f in fs)
shell={
'Molded_graphite_polymer':(0x1c2428,0),
'Deep_black_bezel':(0x10161a,0),
'Satin_graphite_upper_shell':(0x323c41,0),
'Monalisa_amber':(0xfb7a24,1),
'Smoked_aluminium':(0x7a868b,1),
'Soft_grip_rubber':(0x111619,0),
'Display_glass':(0x0b171a,1)}
for ob in base:
    ob.name=ob.name.replace(" ","_")
    if ob.type!='MESH' or ob.name not in shell:continue
    bm=bmesh.new();bm.from_mesh(ob.data);bm.transform(ob.matrix_world)
    gone=[]
    for v in bm.verts:
        if v.tag:continue
        q=[v];v.tag=True
        for w in q:
            for edge in w.link_edges:
                u=edge.other_vert(w)
                if not u.tag:u.tag=True;q.append(u)
        # Remove old buttons and old legends mixed into the amber accent material.
        if ob.name!='Display_glass' and min(p.co.z for p in q)>.329 and min(-p.co.y for p in q)>.02:
            gone+=q
    bmesh.ops.delete(bm,geom=gone,context='VERTS')
    bm.verts.index_update()
    add([tuple(v.co) for v in bm.verts],[tuple(v.index for v in f.verts) for f in bm.faces],*shell[ob.name])
    bm.free()
for ob in base:bpy.data.objects.remove(ob,do_unlink=True)
def block(c,x,y,z,w,h,d,r,steps=2,m=0):
    # Separate the horizontal plan radius and vertical fillet for low-profile keys.
    # Rounded rectangles swept through a vertical fillet. No edge overlap,
    # zero-area bevels or disconnected corners on small keys.
    b=min(r,h*.41,w*.23,d*.23)
    corner=min(w*.47,d*.47,r*1.38)
    points=[];fs=[]
    n=4*(steps+1)
    levels=[(-h/2,b*.48),(-h/2+b*.48,0),(h/2-b,0),(h/2-.29*b,.29*b),(h/2,b)]
    for k,(height,inset) in enumerate(levels):
        radius=corner-inset
        for j,(sx,sz) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
            for step in range(steps+1):
                angle=(j+step/steps)*pi/2
                points.append(local((x+sx*(w/2-corner)+radius*cos(angle),y+height,z+sz*(d/2-corner)+radius*sin(angle))))
        if k:
            for j in range(n):
                q=k*n+j;l=k*n+(j+1)%n
                fs.append((q,l,l-n,q-n))
    fs.extend((tuple(range(n)),tuple(reversed(range(4*n,5*n)))))
    add(points,fs,c,m)
def dial(c,x,y,z,r,h,n=12,m=0):
    points=[local((x+r*cos(2*pi*i/n),y+t*h/2,z+r*sin(2*pi*i/n))) for t in (-1,1) for i in range(n)]
    fs=[tuple(range(n)),tuple(reversed(range(n,2*n)))]
    fs.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
    add(points,fs,c,m)
def line(c,pts,r,n=10,m=0):
    points=[];faces=[]
    axis=Vector((0,1,0));pts=[Vector(p) for p in pts]
    for k,p in enumerate(pts):
        tangent=(pts[min(k+1,len(pts)-1)]-pts[max(k-1,0)]).normalized()
        a=tangent.cross(axis).normalized();axis=a.cross(tangent).normalized()
        for i in range(n):
            angle=i*2*pi/n
            points.append(local(p+r*(axis*cos(angle)+a*sin(angle))))
            if k:
                j=k*n+i;l=k*n+(i+1)%n
                faces.append((j,l,l-n,j-n))
    faces.extend((tuple(range(n)),tuple(reversed(range(len(points)-n,len(points))))))
    add(points,faces,c,m)
# Recessed panel, sculpted elastomer caps and positive spacing at each socket.
for i in range(15):
    x=(i%3-1)*.346
    z=.153+.185*(i//3)
    c=[0xda3940,0xffbf28,0x25a861][i%3] if i>=12 else 0x445159
    block(0x141a1d,x,.353,z,.318,.025,.174,.011,2)
    block(c,x,.38,z,.295,.065,.15,.032,4)
# Intermediate optical border, main OLED protected by a smoke glass lip.
block(0x0f181d,0,.364,-.52,1.081,.036,.775,.017,3)
block(0x122024,0,.384,-.52,1.024,.012,.726,.006,2,1)
for s in [-1,1]:
    # Low privacy cheeks at the two sides of the keypad.
    block(0x20282e,s*.548,.361,.514,.059,.138,1.005,.029,4)
    # Raise the metal inlay above the cheek (.430), including after Meshopt.
    block(0x4a565c,s*.548,.427,.514,.026,.016,.927,.007,2,1)
    # Grooved rubber flank, recessed speaker holes.
    for i in range(9):
        block(0x121b1e,s*.623,.223,-.34+i*.058,.009,.071,.022,.004,1)
    for z in (-.98,.995):
        x=s*.493
        dial(0x10151a,x,.366 if z<0 else .356,z,.029,.011,14)
        dial(0xa2a8a6,x,.373 if z<0 else .362,z,.020,.007,14,1)
        block(0x30393b,x,.377 if z<0 else .366,z,.025,.003,.006,.001,1)
        block(0x30393b,x,.377 if z<0 else .366,z,.006,.003,.025,.001,1)
# Recess for smart card, narrow stainless lip and guide.
block(0x0c1013,0,.166,1.125,.893,.069,.017,.008,2)
block(0xaab6b8,0,.201,1.131,.885,.009,.016,.004,2,1)
block(0x050a0b,0,.16,1.134,.832,.031,.006,.002,1)
for i in range(-4,5):
    block(0x12191b,i*.057,.372,-1.019,.027,.012,.044,.005,2)
for i in range(4):
    block(0x63edac if i==0 else 0x24302f,-.385+i*.057,.371,-.958,.044,.015,.026,.006,2)
# Wire exits to rear grommet, outside the monitor foot and kraft bag envelopes.
cable=[]
for k in range(33):
    t=k/32
    a,b,d,e= [(1-t)**3,3*(1-t)**2*t,3*(1-t)*t*t,t**3]
    cable.append((-.27*d-.42*e,.147*a+.152*b+.039*d+.043*e,-1.198*a-1.53*b-1.54*d-1.72*e))
line(0x172022,cable,.029,12)
line(0x151a1a,[(0,.147,-1.06),(0,.147,-1.312)],.054,14)
for i in range(5):
    z=-1.135-i*.038
    line(0x313c40,[(0,.147,z),(0,.147,z-.018)],.06-i*.0015,12)
dial(0x475157,-.42,.02,-1.72,.131,.04,24,1)
dial(0x0a1010,-.42,.039,-1.72,.096,.004,24)
# Normals are smooth at moulded edges, sharp on flat metal faces.
for i,(vs,fs,colors) in enumerate(surf):
    data=bpy.data.meshes.new(['Carcaça e teclado','Acabamento metálico'][i])
    data.from_pydata(vs,[],fs);data.update()
    bm=bmesh.new();bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    for f in bm.faces:f.smooth=True
    for e in bm.edges:
        if e.calc_face_angle(0)>.779:e.smooth=False
    bm.to_mesh(data);bm.free()
    tint=data.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
    tint.data.foreach_set('color',[v for col in colors for v in col])
    mat=bpy.data.materials.new(['Polímero','Alumínio escovado'][i]);mat.use_nodes=True
    p=mat.node_tree.nodes.get('Principled BSDF')
    node=mat.node_tree.nodes.new('ShaderNodeVertexColor');node.layer_name='Color'
    mat.node_tree.links.new(node.outputs[0],p.inputs['Base Color'])
    p.inputs['Metallic'].default_value=.64 if i else .12
    p.inputs['Roughness'].default_value=.29 if i else .58
    data.materials.append(mat)
    ob=bpy.data.objects.new(data.name,data);bpy.context.collection.objects.link(ob)
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'Pinpad.blend'))
bpy.ops.export_scene.gltf(filepath=str(folder/'pad-plus.glb'),export_format='GLB',export_vertex_color='MATERIAL',export_animations=False)
