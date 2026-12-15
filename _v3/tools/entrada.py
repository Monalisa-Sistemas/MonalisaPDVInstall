"""Blender 5.3 · shopping trolley and public furniture. Run -b -P tools/entrada.py -- <art dir>."""
from math import sin,cos,pi,tau
from mathutils import Vector as V
from random import Random
from pathlib import Path
import bpy,sys

out=Path(sys.argv[-1])
out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
metal='acbcbc'
silver='d4ded7'
rubber='172622'
petrol='0d5749'
orange='eb702b'
brass='d9aa68'
rng=Random(591)
rand=rng.uniform
def tint(hexcode):
    return tuple(((int(hexcode[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))+(1,)
mat=bpy.data.materials.new('Metal e madeira')
mat.use_nodes=True
vc=mat.node_tree.nodes.new('ShaderNodeVertexColor')
vc.layer_name='Pintura'
shader=mat.node_tree.nodes.get('Principled BSDF')
shader.inputs['Metallic'].default_value=.23
shader.inputs['Roughness'].default_value=.48
mat.node_tree.links.new(vc.outputs['Color'],shader.inputs['Base Color'])
vertices,faces,colors,smoothed=[],[],[],[]
def face(indices,smooth=False):
    faces.append(indices);smoothed.append(smooth)

def rod(a,b,r,c,n=6,capped=False):
    a,b=V(a),V(b)
    axis=(b-a).normalized()
    u=axis.orthogonal().normalized()
    v=axis.cross(u)
    ids=[]
    for origin in [a,b]:
        ring=[]
        for i in range(n):
            ring.append(len(vertices))
            vertices.append(origin+r*(u*cos(tau*i/n)+v*sin(tau*i/n)))
            colors.append(tint(c))
        ids.append(ring)
    if capped:
        face(ids[0][::-1]);face(ids[1])
    for i in range(n):
        face((ids[0][i-1],ids[0][i],ids[1][i],ids[1][i-1]),True)

def box(x,y,z,w,d,h,col,tilt=0):
    m=len(vertices)
    for k in (-1,1):
        for a,b in ((-1,-1),(1,-1),(1,1),(-1,1)):
            vertices.append((x+a*w/2,y+b*d/2+tilt*k*h/2,z+k*h/2))
            colors.append(tint(col))
    for idx in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:
        face([m+i for i in idx])

def finish(name):
    data=bpy.data.meshes.new(name)
    data.from_pydata(vertices,[],faces)
    data.materials.append(mat)
    color=data.color_attributes.new(name='Pintura',type='BYTE_COLOR',domain='POINT')
    for i,c in enumerate(colors):color.data[i].color=c
    for i,p in enumerate(data.polygons):p.use_smooth=smoothed[i]
    data.update()
    item=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(item)
    vertices.clear();faces.clear();colors.clear();smoothed.clear()
    return item

# Real nesting is achieved by tapering both the floor and the wire basket.
def rail(t,s,h):
    return (-.382+.791*t+.035*h*t,s*(.251-.076*t+.018*h),.429+.099*t+h*(.421-.143*t))
for side in [-1,1]:
    s=side
    rod((-.396,s*.264,.202),(.394,s*.165,.194),.016,metal)
    rod((-.404,s*.265,.199),(-.356,s*.264,.447),.016,silver)
    rod((-.35,s*.258,.42),(-.539,s*.271,.991),.017,silver)
    rod((-.539,s*.271,.991),(-.55,s*.258,1.003),.018,metal)
    for j in range(5):
        v=j/4
        rod(rail(0,s,v),rail(1,s,v),.009 if j in [0,4] else .004,silver,5)
    for j in range(14):
        rod(rail(j/13,s,0),rail(j/13,s,1),.0045,metal,4)
    for x,r in [(-.369,.263),(.362,.166)]:
        y=s*r
        rod((x,y,.092),(x,y,.213),.019,metal,6)
        rod((x,y-.027,.073),(x,y+.027,.073),.073,rubber,12,True)
        rod((x,y-.029,.073),(x,y+.029,.073),.041,metal,10,True)
        rod((x,y-.034,.073),(x,y+.034,.073),.017,petrol,7,True)
        box(x,y,.173,.074,.078,.014,rubber)
    # Olive plastic edge guard and front corner bumper.
    rod(rail(.011,s,1),rail(.23,s,1),.013,petrol)
    rod(rail(1,s,.86),rail(1,s,1),.012,orange)
    rod((-.563,s*.269,1.006),(-.563,s*.307,1.006),.029,orange,10,True)
rod((-.563,-.273,1.006),(-.563,.273,1.006),.026,petrol,10)
rod((.393,-.169,.194),(.393,.169,.194),.016,silver)
for i in range(8):
    k=i/7
    rod(rail(1,-1,k),rail(1,1,k),.009 if i in [0,7] else .0045,metal,5)
    rod(rail(k,-1,0),rail(k,1,0),.005,metal,4)
    rod(rail(1,2*k-1,0),rail(1,2*k-1,1),.005,silver,4)
    rod(rail(0,2*k-1,0),rail(1,2*k-1,0),.004,metal,4)
box(-.527,0,.989,.062,.206,.065,petrol)
box(-.56,0,.993,.009,.157,.027,brass)
cart=finish('Trolley')

wood=['ab5c30','b67342','a75e36','9f5427','ae6e44']
for d in (-1,1):
    x=d*9.86
    for t in (-.746,.746):
        for z in (3.66,4.031):
            box(x+t,-z,.214,.082,.079,.428,rubber)
            box(x+t,-z,.017,.123,.114,.034,petrol)
        box(x+t,-3.84,.424,.074,.566,.072,rubber)
        box(x+t,-3.608,.675,.076,.065,.535,petrol,.16)
        box(x+t,-3.954,.525,.044,.04,.199,petrol)
        box(x+t,-3.801,.632,.055,.393,.04,petrol)
    for j in range(5):box(x,-3.648-j*.101,.465,1.826,.091,.044,wood[j])
    for j in range(4):box(x,-3.598+j*.017,.593+j*.102,1.826,.042,.091,wood[j],.16)
    # Cart bays outside the tactile path.
    for z in (2.181,3.053):
        for sx in (4.183,6.194):
            rod((d*sx,-z,0),(d*sx,-z,.559),.023,metal)
            rod((d*sx,-z,0),(d*sx,-z,.043),.058,petrol,9,True)
        rod((d*4.183,-z,.559),(d*6.194,-z,.559),.023,metal,8,True)
        rod((d*4.186,-z,.559),(d*4.512,-z,.559),.026,petrol)
    # Flower boxes, slats, integrated foliage and yellow-orange petals.
    x=d*5.045;y=-5.141
    box(x,y,.21,1.81,.553,.397,petrol)
    for i in range(16):
        box(x+(i-7.5)*.111,y-.281,.219,.103,.018,.356,rng.choice(wood))
    box(x,y,.429,1.847,.605,.059,rubber)
    box(x,y,.465,1.783,.538,.023,'3c2a22')
    for i in range(42):
        p=V((x+rand(-.824,.824),y+rand(-.192,.192),.469))
        for j in range(7):
            a=tau*j/7+i*.97
            u=V((cos(a),sin(a),0));v=V((-sin(a),cos(a),0))
            size=rand(.079,.219)
            tone=rng.choice(['1e693f','487b36','34764c','5a923e','6a9b45'])
            k=len(vertices)
            for pt,col in [(p,'26562f'),(p+u*size*.45+v*.043+V((0,0,.123)),tone),(p+u*size+V((0,0,rand(.099,.261))),tone),(p+u*size*.41-v*.046+V((0,0,.139)),tone)]:
                vertices.append(pt);colors.append(tint(col))
            face([k,k+1,k+2,k+3])
        if i%2==0:
            h=rand(.189,.307);tip=p+V((0,0,h))
            rod(p,tip,.004,'21734a',3)
            for j in range(5):
                a=tau*j/5
                u=V((cos(a),sin(a),.24))
                v=V((-sin(a),cos(a),0))
                k=len(vertices)
                for offset,c in [(V((0,0,0)),'ffad2a'),(u*.037-v*.02,'ffdb73'),(u*.051,'fff1bf'),(u*.037+v*.02,'ffce56')]:
                    vertices.append(tip+offset);colors.append(tint(c if i%3 else 'ff7a32'))
                face([k,k+1,k+2,k+3])
furniture=finish('Plaza')
cart.location=(4.64,-2.62,0);cart.rotation_euler.z=pi
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Entrada.blend'))
cart.location=(0,0,0);cart.rotation_euler.z=0
bpy.ops.export_scene.gltf(filepath=str(out/'entrada.glb'),export_format='GLB',export_vertex_color='ACTIVE')
