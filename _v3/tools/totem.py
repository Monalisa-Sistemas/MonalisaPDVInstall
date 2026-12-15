"""Editable Monalisa checkout. All coordinates are metres in a +Z facing design space.
Run after pinpad.py: blender -b --factory-startup -P tools/totem.py -- <art-directory>
Then gltf-transform meshopt <art-directory>/totem.glb public/totem.glb
"""
from pathlib import Path
import bpy,bmesh,sys
from mathutils import Vector
from math import pi,sin,cos
folder=Path(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
# Keep the same Brazilian pinpad, excluding the countertop-only cable and pass-through.
bpy.ops.import_scene.gltf(filepath=str(folder/'pad-plus.glb'))
pad_parts=list(bpy.context.scene.objects)
def dye(hex,tone=1):
    return tuple((max(0,(v/255+.055)/1.055)**2.4)*tone for v in ((hex>>16)&255,(hex>>8)&255,hex&255))+(1,)
def local(v):return (v[0],-v[2],v[1])
def add(points,polys,c,m=0):
    start=len(vs)
    vs.extend(points)
    colors.extend([dye(c)]*len(points))
    fs.extend(tuple(i+start for i in f) for f in polys)
def start():
    global vs,fs,colors
    vs,fs,colors=[],[],[]
def finish(name,metal=.31,rough=.35):
    data=bpy.data.meshes.new(name)
    data.from_pydata(vs,[],fs);data.update()
    bm=bmesh.new();bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    for f in bm.faces:f.smooth=True
    for e in bm.edges:
        if e.calc_face_angle(0)>.81:e.smooth=False
    bm.to_mesh(data);bm.free()
    tint=data.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
    tint.data.foreach_set('color',[v for col in colors for v in col])
    mat=bpy.data.materials.new(name);mat.use_nodes=True
    p=mat.node_tree.nodes.get('Principled BSDF')
    node=mat.node_tree.nodes.new('ShaderNodeVertexColor');node.layer_name='Color'
    mat.node_tree.links.new(node.outputs[0],p.inputs['Base Color'])
    p.inputs['Metallic'].default_value=metal
    p.inputs['Roughness'].default_value=rough
    data.materials.append(mat)
    ob=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(ob)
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

def front(c,x,y,z,w,h,d,r,n=2):
    k=len(vs)
    block(c,x,0,0,w,d,h,r,n)
    for i in range(k,len(vs)):
        a,b,t=vs[i];vs[i]=local((a,y+b,z+t))
def cube(c,x,y,z,w,h,d):
    pts=[local((x+u*w/2,y+v*h/2,z+r*d/2)) for u in [-1,1] for v in [-1,1] for r in [-1,1]]
    add(pts,[(0,1,3,2),(4,5,7,6),(0,4,5,1),(2,6,7,3),(1,5,7,3),(0,4,6,2)],c)
def disc(c,x,y,z,r,d,n=14):
    line(c,[(x,y,z-d/2),(x,y,z+d/2)],r,n)
def screw(x,y,z,r=.019):
    disc(black,x,y,z,r,.01)
    disc(steel,x,y,z+.006,r*.76,.004)
    cube(dark,x,y,z+.009,r,.003,.002)
    cube(dark,x,y,z+.009,.003,r,.002)
black=0x091516
ink=0x142524
dark=0x202c2f
teal=0x064a46
silver=0xb0bdbb
steel=0x7e8b8a
ceramic=0xeeeade
white=0xfffbf3
edge=0xd9d7cb
gold=0xf78336
mint=0x80f9cc
# Floor mounting with elastomer gasket, brushed metal and accessible anchor bolts.
start()
for side in (-1,1):
    for z in (-.81,.438):
        x=.12+side*.936
        dial(black,x,.019,z,.129,.038,16)
        dial(steel,x,.181,z,.064,.014,14)
        dial(ink,x,.191,z,.041,.014,6)
        dial(silver,x,.20,z,.021,.008,6)
block(ink,.12,.058,-.195,2.346,.075,1.694,.124,4)
block(silver,.12,.105,-.195,2.458,.042,1.777,.117,4)
block(edge,.12,.144,-.195,2.456,.068,1.775,.118,4)
block(black,0,.225,-.415,1.493,.098,1.245,.128,4)
block(steel,0,.277,-.415,1.415,.032,1.165,.126,4)
block(dark,0,.954,-.488,1.342,1.338,.999,.14,5)
front(0x43504f,0,.857,.02,1.23,1.188,.133,.091,4)
front(ceramic,0,.859,.079,1.194,1.155,.099,.077,4)
front(ink,0,.782,.133,1.03,.813,.017,.056,4)
front(edge,0,.78,.143,1.006,.787,.019,.047,4)
for j in range(7):
    for x in [-.16,.16]:
        cube(0x374140,x,.475+.035*j,.156,.242,.015,.01)
        cube(silver,x,.483+.035*j,.16,.244,.003,.004)
for s in (-1,1):
    x=s*.457
    for y in [.435,1.116]:screw(x,y,.156,.015)
    for y in [.548,.963]:front(steel,-.508,y,.154,.027,.114,.021,.006)
    for j in range(7):cube(black,s*.671,.467+.048*j,-.535,.009,.019,.495)
disc(steel,.35,.98,.157,.048,.029,24)
disc(black,.35,.98,.175,.032,.011,24)
disc(silver,.35,.98,.183,.023,.008,16)
cube(black,.35,.98,.188,.007,.032,.007)
front(silver,0,1.088,.16,.425,.067,.023,.032)
front(black,0,1.089,.174,.396,.039,.01,.018)
block(ink,0,1.62,-.502,1.043,.377,.555,.092,3)
block(steel,0,1.788,-.48,.783,.114,.494,.05,3)
finish('Pedestal')
# Layered touchscreen cabinet. The active surface is y=1.65..4.85 and z=.010.
start()
front(dark,0,3.253,-.439,1.932,3.433,.39,.155,4)
front(steel,0,3.232,-.353,2.083,3.56,.184,.135,4)
front(ceramic,0,3.23,-.234,2.167,3.638,.389,.146,6)
front(0x95a09e,0,3.224,-.051,2.037,3.538,.068,.106,5)
front(ink,0,3.224,-.038,2.014,3.515,.073,.098,5)
front(black,0,3.25,-.008,1.874,3.266,.028,.038,4)
front(0x2b3439,0,3.25,.003,1.828,3.222,.008,.015,4)
for s in (-1,1):
    front(steel,s*1.044,3.24,-.039,.028,3.023,.019,.012)
    front(mint,s*1.044,3.24,-.026,.016,2.987,.009,.007)
    for y in [1.56,4.919]:
        screw(s*.914,y,0,.016)
    for k in range(13):
        cube(black,s*1.083,1.925+.048*k,-.242,.006,.019,.167)
    for k in range(9):
        front(black,s*(.443+.036*k),1.554,.002,.018,.041,.011,.008,1)
front(black,0,4.911,.003,.53,.08,.023,.038,4)
disc(steel,0,4.911,.016,.027,.01)
disc(0x0c2334,0,4.911,.022,.022,.006)
disc(0x98c9c6,-.005,4.918,.027,.006,.005,8)
for k in range(5):
    cube(steel,-.173+k*.025,4.911,.014,.01,.026,.006)
front(mint,.143,4.911,.017,.103,.015,.008,.006)
front(dark,0,1.539,.008,.713,.136,.023,.044,3)
front(0x303e3d,0,3.538,-.638,1.499,1.045,.039,.092,4)
for k in range(13):
    cube(black,0,3.114+k*.068,-.659,1.279,.033,.009)
    cube(steel,0,3.129+k*.068,-.668,1.274,.009,.009)
for s in (-1,1):
    for y in [1.908,2.8,4.411]:disc(steel,s*.818,y,-.635,.024,.023)
finish('Touch')

start()
block(ink,0,1.215,.405,.865,.105,.805,.067,3)
block(edge,0,1.297,.46,1.071,.127,.928,.069,4)
block(steel,0,1.353,.46,1.041,.027,.898,.064,4)
block(ink,0,1.373,.60,.864,.061,.538,.046,4)
block(0x475255,0,1.398,.60,.814,.026,.483,.028,3)
block(0x291c28,0,1.412,.60,.75,.014,.44,.027,3)
for s in (-1,1):
    for z in [.385,.797]:dial(steel,s*.392,1.413,z,.009,.009)
    block(silver,s*.475,1.371,.57,.016,.012,.536,.005)
front(ink,0,1.296,.923,.39,.036,.007,.015)
front(mint,0,1.296,.927,.236,.016,.008,.007)
finish('Reader',.26,.24)
# Recessed cutter, lip, lower roller and separate upper and lower doors.
start()
x=-1.53
front(dark,-1.104,1.971,-.273,.466,.423,.415,.055)
front(ceramic,x,1.89,-.17,1.137,.714,.612,.113,5)
front(ink,x,1.89,.118,1.056,.642,.102,.069,4)
front(dark,x,1.985,.194,1.036,.353,.126,.058,4)
front(0x384446,x,1.99,.256,1,.307,.018,.046,3)
front(dark,x,1.644,.194,1.036,.145,.112,.048,4)
front(black,x,1.759,.171,.947,.112,.022,.012)
for s in (-1,1):
    front(steel,x+s*.48,1.759,.214,.056,.121,.083,.012)
    screw(x+s*.453,1.648,.251,.018)
line(steel,[(x-.458,1.731,.202),(x+.458,1.731,.202)],.024,16)
cube(silver,x,1.81,.24,.896,.014,.023)
for i in range(42):
    u=x-.446+i*.021
    add([local((u,1.807,.251)),local((u+.0105,1.789,.251)),local((u+.021,1.807,.251))],[(0,1,2)],steel)
front(ink,x+.335,1.99,.268,.157,.09,.019,.038)
front(mint,x+.335,1.99,.278,.097,.026,.009,.012)
for j in range(6):cube(dark,x-.569,1.784+j*.043,-.197,.008,.012,.265)
finish('Printer',.19,.43)
start()
block(dark,.947,1.024,.033,1.031,.163,.544,.055)
block(ink,1.43,1.082,.394,1.176,.15,.796,.078,3)
block(edge,1.43,1.158,.40,1.356,.108,.958,.071,4)
block(ink,1.43,1.212,.4,1.339,.018,.938,.056,4)
block(silver,1.43,1.23,.4,1.33,.02,.93,.052,4)
for s in [-1,1]:
    cube(steel,1.43+s*.598,1.24,.4,.009,.001,.74)
front(black,1.43,1.16,.879,.347,.045,.013,.02)
front(mint,1.43,1.16,.887,.269,.015,.007,.006)
finish('Tray',.52,.33)
start()
front(ink,1.292,2.927,-.285,.665,.153,.206,.035)
dial(steel,1.56,3.017,-.285,.098,.192)
dial(black,1.56,2.952,-.285,.123,.065)
front(dark,1.56,3.15,-.268,.236,.253,.168,.065)
def on_pad(p):
    x,z,y=p;z=-z
    return local((1.56+.47*x,3.2+.47*(y*cos(.48)-z*sin(.48)),-.06+.47*(z*cos(.48)+y*sin(.48))))
k=len(vs)
block(ink,0,-.056,0,1.043,.143,1.624,.103,4)
block(steel,0,-.143,0,.944,.035,1.493,.084,4)
for j in range(k,len(vs)):vs[j]=on_pad(vs[j])
line(black,[(1.56,3.514,-.541),(1.56,3.563,-.67),(1.56,3.56,-.751),(1.56,3.488,-.781),(1.56,3.156,-.674),(1.56,3.015,-.516),(1.56,2.945,-.353)],.022,8)
for ob in pad_parts:
    if ob.type=='MESH':
        bm=bmesh.new();bm.from_mesh(ob.data);bm.transform(ob.matrix_world)
        attr=bm.verts.layers.float_color.active or bm.verts.layers.color.active
        for v in bm.verts:
            if v.co.y>1.34: v.tag=True
        for _ in range(40):
            for e in bm.edges:
                a,b=e.verts
                if a.tag or b.tag:a.tag=b.tag=True
        bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.tag],context='VERTS')
        bm.verts.index_update()
        base=len(vs)
        loop_attr=bm.loops.layers.float_color.active or bm.loops.layers.color.active
        for v in bm.verts:
            vs.append(on_pad(v.co));colors.append(tuple(v[attr]) if attr else tuple(next(iter(v.link_loops))[loop_attr]))
        fs.extend(tuple(base+v.index for v in f.verts) for f in bm.faces)
        bm.free()
    bpy.data.objects.remove(ob,do_unlink=True)
finish('Terminal',.17,.42)
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'Totem.blend'))
bpy.ops.export_scene.gltf(filepath=str(folder/'totem.glb'),export_format='GLB',export_vertex_color='MATERIAL',export_animations=False)
