"""Blender 5.3 · Monalisa fruit stand, metric, looking down +Y from the aisle."""
import bpy,sys
from pathlib import Path
from random import Random
from math import sin,cos,tau
from mathutils import Vector as V

out=Path(sys.argv[-1])
out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
rng=Random(148)
rand=rng.uniform
verts,faces,colors,uvs,smooth=[],[],[],[],[]
def add(p,col,k=1,uv=(.99,.99)):
    colors.append(tuple(min(1,((int(col[i:i+2],16)/255+.055)/1.055)**2.4*k) for i in (0,2,4))+(1,))
    verts.append(p)
    uvs.append((*uv,0))
    return len(verts)-1

def face(ids,soft=False):
    faces.append(ids)
    smooth.append(soft)

def box(center,dims,col,slope=0):
    idx=len(verts)
    x,y,z=center
    w,d,h=[v*.5 for v in dims]
    for c in [-1,1]:
        for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]:
            add((x+a*w,y+b*d,z+c*h+b*d*slope),col,.865+c*.135)
    for f in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:
        face([i+idx for i in f])

def placard(x,y,z,w,h,row):
    idx=[]
    for a,b in [(0,0),(1,0),(1,1),(0,1)]:
        idx.append(add((x+w*(a-.5),y,z+h*(b-.5)),'ffffff',1,(.012+.976*a,(row+.96-.92*b)/8)))
    face(idx)

def leaf(x,y,z,a,length,width,bend,col):
    ids=[]
    for f,l,h in [(0,0,0),(.43,-width,.014),(1,0,bend),(.43,width,.021)]:
        ids.append(add((x+cos(a)*f*length-sin(a)*l,y+sin(a)*f*length+cos(a)*l,z+h),col,.7+.56*f))
    face(ids)

def fruit(x,y,z,r,h,col,style,segments=8):
    angle=rand(0,tau)
    tone=rand(.78,1.13)
    rings=[]
    # Contours give tomatoes flattened lobes, pears a neck and oranges a round shoulder.
    profile={
      'pear':[(.62,-.84),(1,-.38),(.74,.23),(.36,.86)],
      'tomato':[(.72,-.76),(1,-.05),(.85,.67),(.47,.91)],
      'orange':[(.58,-.81),(.97,-.26),(.97,.26),(.58,.81)],
      'melon':[(.72,-.73),(1,0),(.72,.73)],
      'avocado':[(.7,-.79),(1,-.21),(.61,.66)],
    }[style]
    for width,q in profile:
        ring=[]
        for i in range(segments):
            a=i*tau/segments+angle
            rad=width*r*(1+.049*cos(4*a) if style=='tomato' else 1)
            bend=.21*r*(q+1) if style in ['pear','avocado'] else 0
            tint='8dab46' if style=='melon' and i%2==0 else col
            ring.append(add((x+rad*cos(a)+bend*cos(angle),y+rad*sin(a)+bend*sin(angle),z+q*h),tint,tone*(.8+.33*q)))
        rings.append(ring)
    for a,b in zip(rings,rings[1:]):
        for i in range(segments):face([a[i-1],a[i],b[i],b[i-1]],True)
    top=add((x,y,z+h*(.76 if style=='tomato' else 1)),col,tone*.85)
    for i in range(segments):face([rings[-1][i-1],rings[-1][i],top],True)
    if style=='tomato':
        for i in range(4):leaf(x,y,z+.85*h,angle+i*tau/4,.059,.015,.005,'487330')
    if style=='pear':
        x+=.36*r*cos(angle);y+=.36*r*sin(angle)
        box((x,y,z+h),(.013,.041,.029),'70512b')
        leaf(x,y,z+h,angle,.076,.025,.024,'397630')
    if style=='orange' and rng.random()<.48:
        leaf(x,y,z+h,angle,.086,.031,.01,'316636')

# Powder-coated plinth with inset skirting and alternating timber battens.
box((0,0,.08),(4.08,1.63,.16),'152b25')
box((0,0,.414),(4.255,1.742,.579),'0e5643')
for i in range(27):
    box(((i-13)*.155,-.877,.379),(.139,.019,.435),rng.choice(['97512a','9e582e','a05b2c','ae6638']))
box((0,-.882,.406),(1.9,.033,.326),'104b3b')
placard(0,-.9,.406,1.844,.294,5)
box((0,0,.644),(4.3,1.8,.074),'e2b570')
box((0,0,.696),(4.276,1.784,.029),'342216')
# Two sloped wooden crates per column. Raised rear row makes the produce readable at aisle height.
for k,kind in enumerate(['pear','orange','tomato','avocado','melon']):
    x=.86*(k-2)
    for tier in (0,1):
        center=tier*.883-.44
        h=.763+tier*.206
        box((x,center,h-.073),(.847,.87,.147),'764222',.147)
        box((x,center,h),(.795,.818,.024),'57331d',.147)
        for d in [-1,1]:
            box((x+d*.407,center,h+.045),(.032,.863,.163),'bf803c',.147)
            for j in range(2):
                box((x,center+d*.415,h+d*.061+.004+j*.065),(.841,.031,.055),['bf7737','e1a658'][j])
        n=3 if kind=='melon' else 4
        for i in range(n):
            for j in range(n):
                a=x+(.763/n)*(i-(n-1)*.5)+rand(-.006,.006)
                b=center+(.767/n)*(j-(n-1)*.5)+rand(-.006,.006)
                rad=(.375/n)*rand(.894,1.01)
                height=[.115,.093,.083,.112,.106][k]
                z=h+(b-center)*.147+height*.83
                fruit(a,b,z,rad,height,['9dbb42','ff9219','e5351e','487234','377436'][k],kind,12 if kind=="melon" else 9 if tier==0 else 7)
    box((x,-.888,.726),(.57,.038,.192),'27281c')
    placard(x,-.91,.726,.55,.169,k)

mesh=bpy.data.meshes.new('Banca de feira')
mesh.from_pydata(verts,[],faces)
channel=mesh.color_attributes.new(name='luz',type='BYTE_COLOR',domain='POINT')
for i,c in enumerate(colors):channel.data[i].color=c
uv=mesh.attributes.new(name='_STICKER',type='FLOAT_VECTOR',domain='POINT')
for i,coords in enumerate(uvs):uv.data[i].vector=coords
for i,poly in enumerate(mesh.polygons):poly.use_smooth=smooth[i]
mat=bpy.data.materials.new('Madeira, frutas e folhagens')
mat.use_nodes=True
tone=mat.node_tree.nodes.new('ShaderNodeVertexColor')
tone.layer_name='luz'
shader=mat.node_tree.nodes.get('Principled BSDF')
mat.node_tree.links.new(tone.outputs['Color'],shader.inputs['Base Color'])
shader.inputs['Roughness'].default_value=.6
mesh.materials.append(mat)
mesh.update()
obj=bpy.data.objects.new('Produce',mesh)
bpy.context.collection.objects.link(obj)
print('Triangles',sum(len(f)-2 for f in faces))
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Hortifruti.blend'))
bpy.ops.export_scene.gltf(filepath=str(out/'produce.glb'),export_format='GLB',export_vertex_color='ACTIVE',export_attributes=True)
