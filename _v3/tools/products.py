"""Perfis unitários. Frente em -Y, altura Z. UV frontal e oclusão de contato por vértice."""
import bpy, math, sys
from pathlib import Path
from math import sin,cos,pi
dest=Path(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
mat=bpy.data.materials.new('Estampa')
mat.use_nodes=True
n=mat.node_tree.nodes.new('ShaderNodeVertexColor')
n.layer_name='Sombra'
mat.node_tree.links.new(n.outputs[0],mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
def product(i,name,profile,polygon=12,kind='round'):
    verts=[];faces=[];coords=[];ao=[]
    for j,row in enumerate(profile):
        z,width,depth=row[:3]
        for k in range(polygon):
            a=2*pi*k/polygon
            x,y=sin(a),-cos(a)
            if kind=='box':
                x,y=[(-.87,-1),(.87,-1),(1,-.83),(1,.83),(.87,1),(-.87,1),(-1,.83),(-1,-.83)][k]
            elif kind=='film':
                x=math.copysign(abs(x)**.62,x)
                y=math.copysign(abs(y)**.54,y)
                y+=.065*sin(k*1.46+j*.76)
            verts.append((x*.5*width,y*.5*depth,z))
            coords.append((.5+.49*x,.01+.98*z))
            ao.append((.48 if z==0 else .86 if z<.09 else 1)*(.78 if z>.72 and j and row[1]>profile[j-1][1] else 1))
            if j:
                v=(j-1)*polygon+k
                u=(j-1)*polygon+(k+1)%polygon
                faces.append((v,u,u+polygon,v+polygon))
    faces.append(tuple(range(len(verts)-polygon,len(verts))))
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    uv=mesh.uv_layers.new()
    col=mesh.color_attributes.new(name='Sombra',type='BYTE_COLOR',domain='POINT')
    for p,v in enumerate(ao):col.data[p].color=(v,v,v,1)
    for f in mesh.polygons:
        f.use_smooth=kind!='box' and len(f.vertices)==4
        for idx in f.loop_indices:
            u,v=coords[mesh.loops[idx].vertex_index]
            uv.data[idx].uv=(u,1-v)
    obj=bpy.data.objects.new('Retail'+str(i),mesh)
    obj['modelo']=name
    obj.location=(1.25*(i%4),1.35*(i//4),0)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(mat)
def round_pack(i,name,rows):
    product(i,name,[(z,d,d) for z,d in rows])
round_pack(0,'Lata de suco',[(0,.85),(.04,.85),(.087,1),(.9,1),(.963,.86),(.966,.91),(1,.91)])
round_pack(1,'Garrafa PET',[(0,.84),(.05,.97),(.16,1),(.22,.94),(.28,.95),(.33,1),(.69,1),(.74,.95),(.81,.74),(.87,.44),(.91,.41),(.915,.51),(1,.51)])
product(2,'Leite longa vida',[(0,.94,.75),(.035,1,.8),(.798,1,.8),(.935,.98,.062),(1,.98,.062)],8,'box')
round_pack(3,'Pote de vidro',[(0,.87),(.048,1),(.817,1),(.86,.83),(.9,.83),(.915,.964),(.982,.964),(1,.88)])
product(4,'Cartucho de cereal',[(0,.95,.45),(.018,1,.47),(.98,1,.47),(1,.95,.45)],8,'box')
product(5,'Pacote de café',[(0,.91,.64),(.052,1,.7),(.46,.93,.7),(.82,1,.69),(.94,.84,.12),(.95,.89,.123),(1,.89,.12)],12,'film')
round_pack(6,'Água mineral',[(0,.91),(.09,.97),(.15,.91),(.19,1),(.24,.91),(.29,1),(.65,1),(.69,.93),(.73,1),(.77,.97),(.86,.46),(.93,.43),(.94,.55),(1,.55)])
product(7,'Biscoito',[(0,1,.08),(.05,1,.07),(.18,.91,.65),(.46,.96,.82),(.75,.95,.72),(.928,.97,.074),(1,1,.07)],12,'film')
product(8,'Distante',[(0,.97,.97),(1,1,1)],6)
bpy.ops.wm.save_as_mainfile(filepath=str(dest/'Produtos.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(dest/'products.glb'),export_format='GLB',export_animations=False)
