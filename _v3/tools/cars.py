"""Two original Brazilian city cars. Local axes are X nose, Z up, +Y driver's side.
blender -b --factory-startup --python-exit-code 1 -P tools/cars.py -- <art dir> [render]
"""
from math import sin,cos,tau,pi,sqrt
from mathutils import Vector as V
from pathlib import Path
import bpy,sys

arg=sys.argv[sys.argv.index('--')+1:]
out=Path(arg[0])
out.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
def rgb(h):
    return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))+(1,)
def paint(name,col,rough=.39,metal=.1,emit=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    m.diffuse_color=rgb(col);p.inputs['Base Color'].default_value=m.diffuse_color
    p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
    if rough<.32:p.inputs['Coat Weight'].default_value=.47
    if emit:
        p.inputs['Emission Color'].default_value=m.diffuse_color
        p.inputs['Emission Strength'].default_value=emit
    return m
ocean=paint('Azul profundo','216070',.22,.48)
copper=paint('Cobre solar','e9692e',.255,.46)
trim=paint('Borracha','131b20',.55)
tread=paint('Pneu','1c2022',.75,0)
metal=paint('Alumínio','ced7dc',.19,.72)
chrome=paint('Frisos','afb5bc',.28,.43)
alloy=paint('Grafite','3b454b',.32,.45)
glass=paint('Vidro','6395a3',.137,.165)
glass.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value=.32
leather=paint('Camurça','826249',.67,0)
seat=paint('Tecido','b6946d',.68,0)
screen=paint('Instrumentos','4bd3d3',.28,.1,.4)
white=paint('Lanterna','e5f7ff',.156,.27,1.8)
red=paint('Freio','f52b19',.177,.24,.92)
amber=paint('Indicador','ffa32b',.14,.12,.64)
maroon=paint('Acrílico','731619',.227,.28)
br=paint('Tarja','2349a0')
paper=paint('Placa','f5f3df',.3)
class Model:
    def __init__(self,name):
        self.name=name;self.v=[];self.f=[];self.m=[];self.s=[]
    def patch(self,mat,rows,smooth=True):
        o=len(self.v);w=len(rows[0])
        for j,row in enumerate(rows):
            for i,p in enumerate(row):
                a=len(self.v);self.v.append(p)
                if i and j:
                    self.f.append((a-w-1,a-w,a,a-1));self.m.append(mat);self.s.append(smooth)
    def box(self,mat,x,y,z,dx,dy,dz):
        def ring(h):return [(x+i*dx/2,y+j*dy/2,h) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1),(-1,-1)]]
        a,b=ring(z-dz/2),ring(z+dz/2)
        self.patch(mat,[a,b],False)
        for r in [a,b]:self.patch(mat,[[r[0],r[1]],[r[3],r[2]]],False)
    def finish(self):
        data=bpy.data.meshes.new(self.name)
        data.from_pydata(self.v,[],self.f)
        mats=list(dict.fromkeys(self.m))
        for m in mats:data.materials.append(m)
        tones=data.color_attributes.new(name='Pintura',type='BYTE_COLOR',domain='CORNER')
        for i,p in enumerate(data.polygons):
            p.use_smooth=self.s[i];p.material_index=mats.index(self.m[i])
            for n in p.loop_indices:tones.data[n].color=self.m[i].diffuse_color
        data.update()
        obj=bpy.data.objects.new(self.name,data)
        bpy.context.collection.objects.link(obj)
        print(self.name,'triangles',len(self.f)*2)
        return obj

def vehicle(hatch):
    body=copper if hatch else ocean
    model=Model('Vento' if hatch else 'Aruna')
    patch,box=model.patch,model.box
    L=2.104 if hatch else 2.318
    axles=[-1.338,1.305] if hatch else [-1.365,1.395]
    # The shoulder surface follows the wheel arches, from sill to belt line.
    stations=[-L,-L+.033,-L+.111,-L+.265]
    for axle in axles:
        stations+=[axle-.406]+[axle-.376*cos(i*pi/10) for i in range(11)]+[axle+.406]
    stations+= [L-.265,L-.111,L-.033,L];stations.sort()
    def half(x):
        q=max(0,abs(x)-L+.265)
        return .92-.265+sqrt(max(0,.265**2-q*q))
    def arch(x):
        delta=min(abs(x-a) for a in axles)
        return .329+sqrt(max(0,.376**2-delta**2)) if delta<.377 else .195
    def belt(x):
        return .919-.045*x-.068*(max(0,x-1.37)**2)-.046*max(0,abs(x)-L+.3)/.3
    # Split the usable sheet metal between the wheel cut-outs. Weight the
    # straight sill more than the wider shoulder above the rear wheel.
    left,right=axles[0]+.436,axles[1]-.436
    steps=[i*1.395/17 for i in range(18)]
    rear_edge=axles[0]+.436*cos(steps[-1])
    center=(left+right)*.5+(rear_edge-left)*.15
    # Both handles sit one palm plus half a pull ahead of their own latch.
    grips=[rear_edge+.183,center+.18]
    contour=[(0,.032),(.14,.009),(.56,.008),(.82,-.002),(.94,.018),(1,.064)]
    for d in [-1,1]:
        rows=[]
        for x in stations:
            w=half(x)
            bottom=arch(x);top=belt(x)
            rows.append([(x,d*(w-delta),bottom+(top-bottom)*p) for p,delta in contour])
        patch(body,rows)
        for axle in axles:
            patch(trim,[[(axle+r*cos(i*pi/12),d*(half(axle)-.019),.329+r*sin(i*pi/12)) for i in range(13)] for r in [.329,.374]])
    box(trim,0,0,.188,2*L-.19,1.638,.077)
    for d in [-1,1]:
        sill=(axles[0]+axles[1])/2
        span=axles[1]-axles[0]-.807
        box(trim,sill,d*.861,.193,span,.059,.085)
        box(chrome,sill,d*.895,.214,span-.022,.012,.01)
    # Convex deck and hood. Subtle creases converge towards the grille.
    def hood(x,u):return (x,u*(half(x)-.064),belt(x)+.045*(1-u*u))
    rear=-1.962 if hatch else -1.694
    for span in [[x for x in stations if x<rear]+[rear], [1.131]+[x for x in stations if x>1.131]]:
        patch(body,[[hood(x,u) for u in [-1,-.84,-.73,-.41,0,.41,.73,.84,1]] for x in span])
    patch(body,[[hood(x,u) for u in [-1,-.95,-.87]] for x in [rear,-1.19,-.68,0,1.131]])
    patch(body,[[hood(x,u) for u in [1,.95,.87]] for x in [rear,-1.19,-.68,0,1.131]])
    # Continuous cabin floor and firewall, below the clear space at the windows.
    box(trim,-.241,0,.396,2.94,1.52,.077)
    box(trim,1.076,0,.647,.099,1.496,.45)
    box(trim,-1.529,0,.636,.162,1.48,.546)
    box(trim,(rear-1.15)/2,0,.921,-rear-1.15,1.58,.079)
    box(trim,.932,0,.837,.445,1.551,.142)
    box(alloy,.717,0,.848,.045,1.581,.044)
    box(trim,.717,0,.947,.074,.326,.159)
    box(trim,.676,0,.958,.013,.282,.107)
    for side in [-1,1]:
        for row in range(3):
            patch(screen if side>0 else amber, [[(.664,side*(.011+.111*t),.981-.027*row+.01*u) for t in [0,1]] for u in [0,1]])
    box(trim,.425,0,1.253,.048,.217,.062)
    box(chrome,.397,0,1.253,.013,.192,.044)
    box(trim,.419,0,1.308,.027,.021,.127)
    box(trim,.689,.416,.904,.095,.404,.104)
    box(screen,.638,.415,.914,.01,.264,.032)
    box(alloy,.263,0,.528,1.07,.193,.213)
    box(trim,.056,0,.689,.391,.173,.129)
    box(chrome,.392,0,.681,.055,.055,.127)
    for sign in [-1,1]:
        box(trim,-.326,sign*.812,.679,2.337,.095,.358)
        box(leather,-.314,sign*.753,.741,1.907,.063,.071)
    def cushion(x,y,z,depth,width,thickness,tilt,mat):
        # Elliptical rim with shoulder rolls. Thickness and tilt follow the backrest.
        def rim(r,h):
            return [(x+depth*r*cos(tau*i/8)-h*tilt,y+width*r*sin(tau*i/8),z+h*thickness) for i in range(9)]
        patch(mat,[rim(r,h) for r,h in [(.41,-1),(.91,-.73),(1,-.14),(.904,.57),(.66,.89),(.01,1)]])
    for y in (-.37,.37):
        for x in (-.172,-.981):
            box(trim,x+.145,y,.474,.429,.459,.133)
            cushion(x+.19,y,.562,.284,.295,.067,0,leather)
            cushion(x,y,.797,.107,.277,.294,.068,leather)
            cushion(x+.06,y,.794,.067,.201,.257,.062,seat)
            for a in (-1,1):
                box(chrome,x-.064,y+a*.092,1.095,.017,.017,.113)
            cushion(x-.075,y,1.15,.102,.155,.094,.013,seat)
    # Steering column, three spokes and the leather rim, with a slight rake.
    box(trim,.592,.404,.823,.248,.086,.073)
    box(trim,.478,.404,.851,.058,.271,.033)
    box(trim,.468,.404,.786,.039,.033,.139)
    box(alloy,.464,.404,.849,.041,.098,.067)
    def steering(a,b):
        y,z=(.156+.018*cos(b))*cos(a),(.156+.018*cos(b))*sin(a)
        return (.479+.018*sin(b)+z*.34,.404+y,.85+z)
    patch(trim,[[steering(i*tau/15,j*tau/5) for j in range(6)] for i in range(16)])

    for d in [-1,1]:
        patch(alloy,[[tuple(V(hood(x,d*(u+a)))+V((0,0,.008))) for x,u in [(1.156,.83),(L-.61,.749),(L-.26,.683)]] for a in [-.006,.006]])
    for end in [-1,1]:
        x=L*end;w=half(x)
        patch(body,[[(x,d*(w-delta),.195+(belt(x)-.195)*p) for d in [-1,-.5,0,.5,1]] for p,delta in [(0,.032),(.14,.009),(.56,.008),(.82,-.002),(.94,.018),(1,.064)]])
        patch(body,[[(x,u*(w-.064),belt(x)) for u in [-1,-.5,0,.5,1]],[hood(x,u) for u in [-1,-.5,0,.5,1]]])
    # Cabin. Windscreen and backlight wrap into the quarter windows.
    h=1.377 if hatch else 1.321
    def pillar(end,t):
        base=1.131 if end>0 else (-1.962 if hatch else -1.694)
        cap=.314 if end>0 else (-1.36 if hatch else -.854)
        return base*(1-t)+cap*t
    def corner(end,t,u):
        x=pillar(end,t)
        return (x+end*(.091+.022*t)*(1-u**4),u*(.817-.178*t),(.021+belt(pillar(end,0)))*(1-t)+h*t+(.023+.053*t)*(1-u**4))
    def window(t,u):
        x=pillar(-1,t)*(1-u)+pillar(1,t)*u
        base=pillar(-1,0)*(1-u)+pillar(1,0)*u
        return (x,.817-.178*t+.045*t*sin(pi*u),(belt(base)+.021)*(1-t)+h*t+.043*t*sin(pi*u))
    for end in [-1,1]:
        patch(trim,[[tuple(V(corner(end,0,u))+V((0,0,-back))) for u in [-1,-.92,-.73,-.39,0,.39,.73,.92,1]] for back in [0,.098]])
        for start,finish,mat in [(0,.077,trim),(.077,.46,glass),(.46,.941,glass),(.941,1,trim)]:
            patch(mat,[[corner(end,t,u) for u in [-1,-.92,-.73,-.39,0,.39,.73,.92,1]] for t in [start,finish]])
    for d in [-1,1]:
        def side(t,u,offset=0):
            x,y,z=window(t,u)
            return (x,d*(y+offset),z)
        def b_pillar(t,sign):
            target=center-.142*t+sign*.053
            return (target-pillar(-1,t))/(pillar(1,t)-pillar(-1,t))
        ranges=[(0,0),(.146,.196),*(tuple(b_pillar(t,k) for t in [0,1]) for k in [-1,1]),(.961,.92),(1,1)]
        for a,b,mat in zip(ranges,ranges[1:],[body,glass,trim,glass,body]):
            def span(t):return [side(t,v[0]*(1-t)+v[1]*t) for v in [a,b]]
            patch(mat,[span(t) for t in [0,.077,.46,.941,1]])
        for t0,t1,mat in [(0,.023,metal),(.023,.054,trim),(.917,.949,trim),(.949,.965,chrome),(.965,1,body)]:
            patch(mat,[[side(t,u,.006) for u in [0,.14,.51,.95,1]] for t in [t0,t1]])
        for start,end in [(.146,.196),(.961,.92)]:
            patch(trim,[[side(t,start*(1-t)+end*t+offset,.005) for offset in [-.006,.006]] for t in [.043,.077,.46,.941]])
        patch(body,[[side(0,u),tuple(V(side(0,u))+V((0,0,-.089)))] for u in [0,.14,.29,.47,.65,.85,1]])
    # Crown follows a shallow arch rather than a flat roof panel.
    x0,x1=pillar(-1,1),pillar(1,1)
    def roof(t,u):
        return (x0*(1-t)+x1*t+.113*(2*t-1)*(1-u**4),
                u*(.639+.045*sin(pi*t)),
                h+.076*(1-u**4)+(.043+.029*(1-u*u))*sin(pi*t))
    cross=[-1,-.92,-.73,-.39,0,.39,.73,.92,1]
    patch(body,[[roof(t,u) for u in cross] for t in [0,.058,.186,.35,.54,.729,.866,.954,1]])
    if hatch:
        def wing(t,u):
            x,y,z=roof(0,u)
            return (x-.104*t*(1-.74*u**4),y,z-.009+.015*t+.017*sin(pi*t))
        patch(body,[[wing(t,u) for u in cross] for t in [0,.36,1]])
        patch(trim,[[tuple(V(wing(1,u))-V((0,0,k))) for u in cross] for k in [.00,.039]])
        patch(red,[[tuple(V(wing(1,u))-V((.004,0,k))) for u in [-.29,0,.29]] for k in [.005,.021]])
    # Swept light signatures bend around each corner.
    for d in [-1,1]:
        for end in [-1,1]:
            def arc(z):
                rise=.075 if end>0 else .062
                corner=[((L+.013)*end,d*.299,z),((L+.013)*end,d*.66,z+.016),((L-.026)*end,d*(half(L-.033)+.013),z+.041),((L-.105)*end,d*(half(L-.111)+.013),z+.058),((L-.265)*end,d*.934,z+rise)]
                if end<0 and hatch:corner.append(((L-.41)*end,d*.931,z+rise+.034))
                return corner
            low=.523 if end>0 else .721
            if end>0:
                layers=[(0,.021,trim),(.021,.048,white if hatch else chrome),(.048,.082,alloy if hatch else white),(.082,.106,white)]
            elif hatch:
                layers=[(0,.032,maroon),(.032,.078,red),(.078,.109,maroon),(.109,.122,red)]
            else: layers=[(0,.024,red),(.024,.063,maroon),(.063,.089,red)]
            for a,b,mat in layers:patch(mat,[arc(low+a),arc(low+b)])
        # Project each shut line onto the exact faceted wheel-arch / shoulder panel.
        # The surface is piecewise planar between the same x stations as the body.
        def skin(x,z,lift=.003):
            a,b=next((a,b) for a,b in zip(stations,stations[1:]) if a<=x<=b)
            t=(x-a)/(b-a)
            sill=arch(a)*(1-t)+arch(b)*t
            waist=belt(a)*(1-t)+belt(b)*t
            p=max(0,min(1,(z-sill)/(waist-sill)))
            (lo,l),(hi,r)=next((a,b) for a,b in zip(contour,contour[1:]) if a[0]<=p<=b[0])
            inset=l+(r-l)*(p-lo)/(hi-lo)
            return (x,d*(half(x)-inset+lift),z)
        def joint(path):
            edges=[]
            for i,(x,z) in enumerate(path):
                a,b=path[max(0,i-1)],path[min(len(path)-1,i+1)]
                dx=b[0]-a[0];dz=b[1]-a[1]
                fac=.0047/sqrt(dx*dx+dz*dz)
                edges.append([skin(x-k*dz,z+k*dx) for k in [-fac,fac]])
            patch(trim,edges)
        def top(x,start):
            a,b=next((a,b) for a,b in zip(stations,stations[1:]) if a<=x<=b)
            t=(x-a)/(b-a)
            bottom=arch(a)*(1-t)+arch(b)*t
            return [(x,bottom+p*(belt(x)-bottom)) for p,_ in contour if bottom+p*(belt(x)-bottom)>start+.001]
        arc=[(axles[0]+.436*cos(a),.329+.436*sin(a)) for a in steps]
        x,z=arc[-1]
        joint([(left,.282)]+arc+top(x,z))
        joint([(center,.257)]+top(center,.257))
        joint([(right,.282)]+top(right,.282))
        joint([(left,.282),(left+.008,.266),(left+.031,.257),(right-.031,.257),(right-.008,.266),(right,.282)])
        for x in [rear_edge,center,right]:
            patch(trim,[[skin(x+eps,belt(x+eps)),(x+eps,d*.827,belt(x+eps)+.009),(x+eps,d*.821,belt(x+eps)+.022)] for eps in [-.0047,.0047]])
        # Dark thumb wells bounded by a bevel, painted bar and satin accent.
        for x in grips:
            z=belt(x)-.165
            def oval(scale,h):
                return [skin(x+.113*scale*cos(tau*i/12),z+scale*.042*sin(tau*i/12),h) for i in range(13)]
            patch(body,[oval(1.03,.007),oval(.895,.013)])
            patch(trim,[oval(.895,.013),oval(.71,.004),oval(.007,.004)])
            def pull(dz,h):
                return [skin(x+.106*u,z+dz,h*(1-.665*u**4)) for u in [-1,-.78,-.5,0,.5,.78,1]]
            patch(body,[pull(-.013,.021),pull(-.009,.036),pull(.014,.035),pull(.019,.019)])
            patch(metal,[pull(.006,.038),pull(.012,.037)])
        # Mirror stalk, contoured body and glass.
        box(trim,.821,d*.881,.984,.09,.211,.041)
        def circle(x,w,r):return [(x,d*(.991+w*cos(i*tau/12)),1.023+r*sin(i*tau/12)) for i in range(13)]
        patch(body,[circle(.768,.106,.058),circle(.815,.125,.069),circle(.889,.103,.054),circle(.923,.01,.008)])
        patch(chrome,[circle(.762,.104,.054),circle(.753,.001,.001)])
    box(trim,L+.009,0,.568,.027,.622,.085)
    if hatch:box(red,-L-.017,0,.838,.014,.608,.012)
    box(metal,L+.029,0,.587,.015,.602,.011)
    patch(trim,[[(L+.016,y*w,z) for y in [-1,1]] for z,w in [(.244,.701),(.368,.616),(.477,.483)]])
    for i in range(4):
        box(alloy,L+.022,0,.265+i*.047,.013,1.277-i*.082,.012)
    for d in [-1,1]:
        box(trim,L-.038,d*.707,.384,.094,.142,.103)
        box(white,L+.013,d*.707,.396,.011,.097,.014)

    # Lower valances, recessed rear plate and a polished sill under the tailgate.
    box(trim,-L-.012,0,.231,.034,1.321,.073)
    box(alloy,-L-.032,0,.211,.016,.782,.017)
    box(chrome,-L-.01,0,.609,.012,.442,.013)
    box(trim,L+.005,0,.209,.059,1.351,.046)
    for d in [-1,1]:
        box(trim,-L-.017,d*.457,.264,.034,.298,.046)
        box(red,-L-.036,d*.457,.265,.008,.226,.016)
    for e in [-1,1]:
        box(trim,e*(L+.039),0,.419,.024,.456,.146)
        box(paper,e*(L+.054),0,.419,.011,.421,.124)
        box(br,e*(L+.062),0,.471,.006,.425,.026)
    # Alloy rims with tapered, swept spokes, steel insert and tire shoulder.
    for axle in axles:
        for d in [-1,1]:
            angles=[tau*i/24 for i in range(25)]
            def ring(y,r):
                path=[(axle+r*cos(a),d*y,.336+r*sin(a)) for a in angles]
                assert all(abs((x-axle)**2+(z-.336)**2-r*r)<1e-8 for x,y,z in path)
                return path
            patch(tread,[ring(y,r) for y,r in [(.708,.316),(.747,.336),(.899,.336),(.941,.314),(.946,.231)]])
            patch(metal,[ring(.946,.231),ring(.95,.21)])
            patch(alloy,[ring(.941,.21),ring(.933,.001)])
            patch(chrome,[ring(.964,.055),ring(.965,.001)])
            count=5 if hatch else 8
            for i in range(count):
                a=i*tau/count
                def spoke(r,w,s):return [(axle+r*cos(a+b+s),d*.956,.336+r*sin(a+b+s)) for b in [-w,w]]
                patch(metal,[spoke(.042,.333,0),spoke(.117,.177,.033),spoke(.217,.084,.176)])
    return model.finish()

cars=[vehicle(False),vehicle(True)]
def emblem(obj,text,x,z,width,material):
    bpy.ops.object.text_add(location=(x,0,z),rotation=(pi/2,0,pi/2 if x>0 else -pi/2))
    tag=bpy.context.object
    tag.parent=obj
    tag.data.body=text
    tag.data.align_x='CENTER';tag.data.align_y='CENTER'
    tag.data.resolution_u=2
    tag.data.materials.append(material)
    bpy.context.view_layer.update()
    tag.scale*=width/tag.dimensions.x
    bpy.ops.object.convert(target='MESH')
    layer=tag.data.color_attributes.new(name='Pintura',type='BYTE_COLOR',domain='CORNER')
    for v in layer.data:v.color=material.diffuse_color
for i,obj in enumerate(cars):
    L=2.104 if i else 2.318
    emblem(obj,'V E N T O' if i else 'A R U N A',-L-.017,.774,.479,metal)
    for d in [-1,1]:
        emblem(obj,'MLV7B26' if i else 'MLA3C26',(L+.063)*d,.406,.35,trim)
    bpy.ops.object.select_all(action='DESELECT')
    for item in [obj,*obj.children]:item.select_set(True)
    bpy.context.view_layer.objects.active=obj
    bpy.ops.object.join()
# Save the editable, fully shaded studio separately from the two baked web meshes.
for obj,yaw,x,y in zip(cars,[-.694,.797],[-2.38,2.31],[.44,.08]):
    obj.location=(x,y,.004)
    obj.rotation_euler.z=yaw
def studio():
    stone=paint('Piso','9e9d8d',.34,.12)
    wall=paint('Painel','08382e',.43,.12)
    bronz=paint('Lâmina','8c5034',.5,.06)
    light=paint('Luz indireta','ffb665',.34,.13,4)
    def slab(x,y,z,w,d,h,m):
        bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z))
        obj=bpy.context.object;obj.dimensions=(w,d,h);obj.data.materials.append(m)
    slab(0,1,-.06,120,90,.12,stone)
    slab(0,4.5,3,58,.15,12,wall)
    for i in range(-84,85):
        x=i*.091
        if abs(x)>3.27:slab(x,4.271,3,.066,.132,7,bronz)
    for x in [-3.24,3.24]:
        slab(x,4.199,3,.021,.016,7,light)
    for z in [.19,3]:
        slab(0,4.136,z,21,.019,.021,light)
    def aim(obj,target=(0,0,.805)):obj.rotation_euler=(V(target)-obj.location).to_track_quat('-Z','Y').to_euler()
    scene.world=bpy.data.worlds.new('Estúdio');scene.world.color=(.19,.229,.245)
    for p,col,power,w,h in [((-4,-3,6),(1,.81,.65),548,4.9,1.8),((1,1,6),(.98,.985,1),735,7,.96),((6,-1,4),(.84,.91,1),480,4,1.6),((0,3.55,4),(1,.79,.58),730,6,1),((-1,-6,3),(.79,.89,1),396,4,2.3)]:
        bpy.ops.object.light_add(type='AREA',location=p)
        obj=bpy.context.object;obj.data.energy=power;obj.data.color=col;obj.data.shape='RECTANGLE';obj.data.size=w;obj.data.size_y=h;aim(obj)
    bpy.ops.object.camera_add(location=(.07,-12.19,3.14))
    scene.camera=bpy.context.object;aim(scene.camera);scene.camera.data.lens=47
    scene.render.engine='CYCLES';scene.cycles.samples=9;scene.cycles.use_denoising=True
    scene.render.resolution_x=1512;scene.render.resolution_y=748;scene.render.resolution_percentage=100
    scene.render.filepath=str(out/'Aruna-Vento-Portas-V2.png')
studio()
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Automoveis.blend'))
bpy.ops.object.select_all(action='DESELECT')
for obj in cars:
    obj.location=(0,0,0)
    obj.rotation_euler.z=0
    obj.select_set(True)
    print(obj.name,'total triangles',sum(len(p.vertices)-2 for p in obj.data.polygons))
    windows=[poly.index for poly in obj.data.polygons if obj.data.materials[poly.material_index]==glass]
    obj.data.materials.clear()
    obj.data.materials.append(trim)
    obj.data.materials.append(glass)
    for i in windows:obj.data.polygons[i].material_index=1
bpy.ops.export_scene.gltf(filepath=str(out/'cars.glb'),export_format='GLB',export_vertex_color='ACTIVE',export_attributes=True,use_selection=True,export_materials='EXPORT',export_active_vertex_color_when_no_material=True)



if 'render' in arg:
    bpy.ops.wm.open_mainfile(filepath=str(out/'Automoveis.blend'))
    bpy.ops.render.render(write_still=True)
    for obj in bpy.context.scene.objects:
        if obj.name in ['Vento','Aruna']:
            obj.location=(-2.423 if obj.name=='Aruna' else 2.3,0,.004)
            obj.rotation_euler.z=0
    scene=bpy.context.scene
    scene.camera.location=(0,-12.7,1.77)
    scene.camera.rotation_euler=(V((0,0,.77))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
    scene.camera.data.lens=44
    scene.render.resolution_x=1752
    scene.render.resolution_y=565
    scene.render.filepath=str(out/'Aruna-Vento-Portas-V2-Lateral.png')
    bpy.ops.render.render(write_still=True)
