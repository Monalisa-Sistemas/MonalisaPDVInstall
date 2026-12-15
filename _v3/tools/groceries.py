"""Kraft carrier and five groceries, with a free slot for the sixth item.
Run in Blender 5.3 from _v3 with -b --factory-startup -P tools/groceries.py -- <art directory>
Then run gltf-transform meshopt <art directory>/groceries.glb public/groceries.glb
The print atlas is authored separately in src/groceries.js.
"""
import bpy, sys, math
from pathlib import Path
from math import pi,sin,cos,sqrt
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root))
sys.dont_write_bytecode=True
import characters as c
from characters import loft,cord,path,soft,sections,v
c.verts,c.faces,c.weights,c.colors=[],[],[],[]
c.walking=False
c.joint='root'
kraft=0xc38952
ochre=0xd59a5e
cream=0xffecd2
leather=0x78402c
dark=0x865330
# Gussetted sides, corner folds and seam. The inner board supports all five packages.
soft(kraft,0,.022,0,1.294,.044,.81,.008,16)
soft(dark,0,.365,0,1.166,.642,.751,.008,20)
for side in (-1,1):
    x=.633*side
    for j in (-1,1):
        # fold ridge: two creased, slightly sloping leaves per side
        slope=[(x,.012,0),(x,.012,j*.408),(x,.995,j*.408),(x-.019*side,.995,0)]
        a=[v(p,kraft,light) for p,light in zip(slope,[.7,.82,.93,.71])]
        b=[v((xx-.009*side,y,z),kraft,.78) for xx,y,z in slope]
        c.join([a,b])
    soft(ochre,x,.992,0,.024,.043,.826,.004,12)
    z=.407*side
    soft(kraft,0,.516,z,1.302,1.008,.024,.008,20)
    soft(ochre,0,1.012,z,1.314,.039,.033,.005,16)
    soft(0xae6c3b,0,.075,side*.421,1.267,.008,.006,.001)
    for j in (-1,1):
        cord(0xb07441,.003,[(.59*j,.016,side*.421),(.611*j,.183,side*.421),(.611*j,.984,side*.421)],6)
        soft(0xa86e41,.224*j,.937,side*.422,.077,.102,.009,.004)
        path(0x4d2d20,[(j*.224,.933,side*.423,.034),(j*.224,.933,side*.431,.034)],16)
    # Twisted paper handle made of three strands, anchored through reinforced holes.
    for k in range(3):
        rail=[]
        for t in range(66):
            a=t*pi/65
            phase=a*21+2*pi*k/3
            x=.224*cos(a)+.009*cos(phase)
            # Rest the near loop against the outside while the bag is open.
            if side>0:
                x+=.043*cos(a)*sin(a)
                y=.934-.186*sin(a)
                z=.450+.043*sin(a)+.009*sin(phase)
            else:
                y=.934+.392*sin(a)
                z=side*(.447+.131*sin(a)+.009*sin(phase))
            rail.append((x,y,z,.013))
        path([0x754329,0x885436,0x965f38][k],rail,6,axis=(0,0,1))

def pouch(x,z,y,col,accent):
    # Pinched heat seals and curved, softly crinkled grain pouches.
    loft(col,[(.686,x,z,.13,.115,.62),(.708,x,z,.174,.142,.73),(.802,x,z,.18,.151,.93),(y-.277,x,z,.18,.152,1),
        (y-.126,x,z,.178,.151,1),(y-.088,x,z,.17,.123,.9),(y-.058,x,z,.177,.064,1),(y-.032,x,z,.181,.014,.82)],28,.47,.0022)
    soft(accent,x,y-.016,z,.362,.036,.028,.004)
    for k in range(18):soft(cream,x-.166+k*.0195,y-.016,z+.014,.005,.024,.003,.0005,6)
    soft(accent,x,y-.112,z+.155,.257,.013,.004,.001)
    soft(accent,x,y-.267,z+.155,.26,.015,.004,.001)
pouch(-.406,-.188,1.634,0x216277,0xf5b646)
pouch(-.406,.197,1.352,0xa44836,0xeb9c4a)
# Gabled milk carton. Cap and neck are independent rolled profiles.
soft(0xfff4e2,0,.994,.202,.323,.616,.319,.009,16)
soft(0x187a83,0,1.162,.202,.326,.207,.325,.006,16)
loft(0x44b6b4,[(1.296,0,.202,.161,.159),(1.308,0,.202,.16,.156),(1.403,0,.202,.158,.031)],16,.21)
soft(0xece4d3,0,1.42,.202,.318,.042,.036,.003)
path(cream,[(.056,1.332,.287,.049),(.056,1.362,.314,.049),(.056,1.37,.321,.044)],18)
# Pasta carton with folded over-lid, vertical bands and a noodle window.
soft(0xd47623,.407,1.178,-.181,.358,.984,.305,.012,16)
soft(0x8d3123,.407,1.523,-.181,.36,.173,.31,.005,16)
soft(0xffd776,.407,1.659,-.181,.361,.035,.309,.005,16)
for k in range(9):
    x=.319+k*.022
    cord([0xe8a22e,0xf4bd4d,0xffd566][k%3],.008,[(x,1.014,-.028),(x,1.423,-.028)],6)
# Oil bottle: blow-moulded ribbed body, neck, closure, illustrated label.
x=.408
z=.19
oil=0xfda023
t=[(.686,.119,.119),(.698,.146,.146),(.73,.157,.157)]
for k in range(5):
    t.extend([(.76+.047*k,.155,.155),(.786+.047*k,.143,.143)])
t.extend([(1,.151,.151),(1.041,.157,.157),(1.249,.157,.157),(1.277,.147,.147),(1.304,.151,.151),(1.329,.135,.135),(1.383,.082,.082),(1.41,.067,.067),(1.452,.067,.067)])
sections(oil,x,z,t,28)
sections(0xffe58d,x,z,[(1.054,.158,.158),(1.24,.158,.158)],32)
sections(0x336636,x,z,[(1.412,.079,.079),(1.422,.08,.08),(1.429,.072,.072),(1.44,.077,.077),(1.49,.077,.077),(1.495,.072,.072)],24)
for k in range(18):
    angle=k*pi/9
    cord(0x437443,.003,[(x+.076*sin(angle),y,z+.076*cos(angle)) for y in (1.438,1.486)],5)
# Short bottle, so the pasta label remains visible from the front.
for k,(xx,zz,yy) in enumerate(c.verts):
    if xx>.191 and zz<-.010 and yy>1.2:
        c.verts[k]=(xx,zz,1.2+(yy-1.2)*.72)
obj=c.build(5)
obj.name='Compras'
obj.data.name='Sacola e produtos'
bpy.ops.wm.save_as_mainfile(filepath=str(c.folder/'Compras.blend'))
bpy.ops.export_scene.gltf(filepath=str(c.folder/'groceries.glb'),export_format='GLB',export_animations=False,export_vertex_color='MATERIAL',export_yup=True)
