"""Blender 5.3 · seeded, editable street planting. Run -b -P tools/trees.py -- <art folder>."""
import bpy
import sys
from pathlib import Path
from random import Random
from math import sin, cos, pi
from mathutils import Vector as V

out = Path(sys.argv[-1])
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = Random(3739)
rand = rng.uniform
up = V((0, 0, 1))
tau = pi*2
def horizontal(a):
    return V((cos(a), sin(a), 0))

def color(hex_code, k=1):
    return tuple(min(1, ((int(hex_code[i:i+2],16)/255+.055)/1.055)**2.4*k) for i in [0,2,4])+(1,)

mat = bpy.data.materials.new('Luz filtrada')
mat.use_nodes = True
shader = mat.node_tree.nodes.get('Principled BSDF')
tone = mat.node_tree.nodes.new('ShaderNodeVertexColor')
tone.layer_name = 'folhagem'
mat.node_tree.links.new(tone.outputs['Color'],shader.inputs['Base Color'])
shader.inputs['Roughness'].default_value=.74

class Plant:
    def __init__(self):
        self.points=[]
        self.faces=[]
        self.tints=[]
        self.blades=[]

    def vertex(self,p,c,uv=(.5,.5)):
        self.tints.append(c)
        self.points.append(p)
        self.blades.append(uv)
        return len(self.points)-1

    def stem(self,path,radii,n=6):
        axis = (path[-1]-path[0]).normalized()
        tangent = axis.orthogonal().normalized()
        normal = axis.cross(tangent)
        bark = [rng.choice(['70452e','674128','82593b','57402e']) for _ in range(n)]
        for j,(p,r) in enumerate(zip(path,radii)):
            ring = []
            for i in range(n):
                a=tau*i/n
                offset=tangent*cos(a)+normal*sin(a)
                ring.append(self.vertex(p+offset*r,color(bark[i],.72+offset.x*.24)))
            if j:
                for i in range(n):
                    self.faces.append((prev[i-1],prev[i],ring[i],ring[i-1]))
            prev=ring

    def leaf(self,p,angle,length,width,rise,tint,bend,tone,steps=3):
        # Blade coordinates drive the gently curving outline in the browser. The tip drapes back down.
        tangent=horizontal(angle)
        lateral=horizontal(angle+pi/2)
        tilt=rand(-.46,.46)
        start=self.vertex(p,color(tint,tone*.45),(.5,0))
        for j in range(1,steps+1):
            t=j/steps
            q=p+tangent*length*t + up*(rise*t-bend*t*t)
            if j==steps:
                end=self.vertex(q,color(tint,tone*1.35),(.5,1))
                self.faces.append((prev[0],end,prev[-1]))
                break
            w=width*sin(t*pi)**.69
            a=self.vertex(q-(lateral+up*tilt)*w,color(tint,tone*.81),(0,t))
            b=self.vertex(q+(lateral+up*tilt)*w,color(tint,tone),(1,t))
            if j==1: self.faces.append((start,a,b))
            else: self.faces.append((prev[0],a,b,prev[-1]))
            prev=(a,b)

    def finish(self,name):
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(self.points,[],self.faces)
        channel=mesh.color_attributes.new(name='folhagem',type='BYTE_COLOR',domain='POINT')
        for i,c in enumerate(self.tints):channel.data[i].color=c
        leaf=mesh.attributes.new(name='_BLADE',type='FLOAT_VECTOR',domain='POINT')
        for i,(u,v) in enumerate(self.blades):leaf.data[i].vector=(u,v,0)
        mesh.materials.append(mat)
        for poly in mesh.polygons:poly.use_smooth=True
        mesh.update()
        obj=bpy.data.objects.new(name,mesh)
        bpy.context.collection.objects.link(obj)
        print(name,sum(len(f)-2 for f in self.faces),'triangles')

tree=Plant()
trunk=[V((x,y,h)) for x,y,h in [(0,0,.52),(.02,.008,.82),(-.035,.02,1.52),(.02,0,2.14),(.13,.04,2.77),(.095,.13,3.42),(-.03,.17,4.1),(.02,.22,4.85)]]
tree.stem(trunk,[.152,.106,.093,.087,.071,.059,.041,.012],10)
greens=['336740','416e32','5c8031','7e9d3b','497d45','367556','587f32','628442']
for i in range(13):
    angle=i*2.399
    direction=horizontal(angle)
    lateral=horizontal(angle+pi/2)
    width=rand(.86,1.29)*(1-.65*(i/13)**2)
    j=3+i//4
    origin=trunk[j].lerp(trunk[j+1],i%4/4)
    elbow=origin+direction*width*.45+up*rand(.32,.63)+lateral*rand(-.16,.16)
    crown=origin+direction*width+up*rand(.91,1.37)
    tree.stem([origin,elbow,crown],[.051,.033,.012],6)
    for limb in range(4):
        a=angle+(limb-1.5)*1.24
        fork=elbow.lerp(crown,rand(.38,.81))
        center=crown+horizontal(a)*rand(.31,.49)+up*rand(-.17,.44)
        tree.stem([fork,center],[.018,.005],4)
        base=rng.choice(greens)
        for cluster in range(6):
            b=cluster*2.399+angle
            node=center+horizontal(b)*rand(.09,.37)+up*rand(-.28,.38)
            tree.stem([center,node],[.009,.003],3)
            for k in range(4):
                # A gradient from shadowy, mature leaves to warm sunlit tips.
                leaf_tint=rng.choice([base,base,rng.choice(greens)])
                tree.leaf(node,b+k*1.571,rand(.263,.443),rand(.077,.136),
                          rand(.032,.382),leaf_tint,rand(.07,.262),
                          rand(.65,1.25)*max(.43,min(1.49,(node.z-2)/2.11)))
tree.finish('Canopy')
shrub=Plant()
for i in range(16):
    a=i*2.399
    p=horizontal(a)*rand(.16,.416)+up*.58
    for j in range(8):
        height=rand(.47,.852)
        shrub.leaf(p,a+j*2.399,rand(.21,.395),rand(.049,.082),height,
                   rng.choice(['17634b','618d41','518b39','328353','799435','8caa44','3c6d35']),
                   height*rand(.34,.84),rand(.64,1.39),6)
shrub.finish('Border')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Jardim.blend'))
bpy.ops.export_scene.gltf(filepath=str(out/'trees.glb'),export_format='GLB',export_vertex_color='ACTIVE',export_attributes=True)
