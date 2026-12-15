"""Generate five editable, head-independent bodies in Blender 5.3.
Usage (from _v3): blender -b --factory-startup -P tools/characters.py -- <art directory>
Then: gltf-transform meshopt <art directory>/characters.glb public/characters.glb
Coordinates in the design tables are Three.js metres, Y up, face +Z.
Each model is one smooth mesh with vertex-dyed fabrics, not separate articulated solids.
"""
import bpy, bmesh, math, sys
from mathutils import Vector
from pathlib import Path
from math import sin,cos,pi,sqrt
sys.path.insert(0,str(Path(__file__).resolve().parent))
import anatomy
folder=Path(sys.argv[-1])
folder.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
convert=lambda p: (p[0],-p[2],p[1])
def shade(c,s=1):
    return tuple((x/255/12.92 if x<=10 else ((x/255+.055)/1.055)**2.4)*s for x in ((c>>16)&255,(c>>8)&255,c&255))+(1,)
def signpow(v,e):
    return math.copysign(abs(v)**e,v)
def clamp(x):
    return max(0,min(x,1))
def smooth(x):
    t=clamp(x)
    return t*t*(3-2*t)
mat=bpy.data.materials.new("Algodão, couro e sarja • cores por vértice")
mat.use_nodes=True
bsdf=mat.node_tree.nodes.get("Principled BSDF")
attr=mat.node_tree.nodes.new("ShaderNodeVertexColor")
attr.layer_name="Tint"
mat.node_tree.links.new(attr.outputs[0],bsdf.inputs["Base Color"])
bsdf.inputs["Roughness"].default_value=.78

def v(pt,c,lum=1):
    verts.append(convert(pt));colors.append(shade(c,lum))
    y=pt[1]
    if joint.startswith('leg'):
        w=1-smooth((y-.67)/.16)
        f=1-smooth((y-.37)/.125)
        weights.append({'root':1-w,joint:w*(1-f),'shin'+joint[-1]:w*f})
    elif joint.startswith('arm'):
        f=1-smooth((y-1.168)/.17)
        weights.append({'root':1-f,joint:f})
    else:
        weights.append({'root':1})
    return len(verts)-1

def join(rows,cap=True,cycle=True):
    if cap:
        faces.append(tuple(reversed(rows[0])))
        faces.append(tuple(rows[-1]))
    for a,b in zip(rows,rows[1:]):
        for i in range(len(a) if cycle else len(a)-1):
            k=(i+1)%len(a)
            faces.append((a[i],a[k],b[k],b[i]))

# Horizontal cross-sections, using superelliptical profiles for soft leather and folded textiles.
def loft(c,profile,n=16,e=1,fold=0):
    rows=[]
    for k,(y,x,z,a,b,*sh) in enumerate(profile):
        row=[]
        for i in range(n):
            t=2*pi*i/n
            wave=sin(t*5+.4*y)+.5*sin(t*8+8*y)
            f=fold*wave
            row.append(v((x+(a+f)*signpow(sin(t),e),y+f*.48,z+(b+f)*signpow(cos(t),e)),c,(sh[0] if sh else 1)*(1+f*9)))
        rows.append(row)
    join(rows)
def soft(c,x,y,z,a,b,d,bevel=.005,n=12):
    # Dimensions a,b,d. Corner radii decrease at the very top and bottom.
    l=min(bevel,b*.4,a*.36,d*.36)
    loft(c,[(y+sy*b*.5-(l*dy)*sy,x,z,a*.5-l*sh,d*.5-l*sh,fac) for sy,dy,sh,fac in
        [(-1,0,.86,.69),(-1,1,0,.88),(1,1,0,1),(1,0,.86,1.05)]],n,.31)

def path(c,rail,n=9,axis=(1,0,0)):
    # Parallel-transported oval sections through a bend, including the hand and wrist.
    rows=[]
    u=Vector(axis)
    for i,(x,y,z,a,*data) in enumerate(rail):
        b=data[0] if data else a
        tangent=(Vector(rail[min(i+1,len(rail)-1)][:3])-Vector(rail[max(0,i-1)][:3])).normalized()
        if abs(u.dot(tangent))>.98:
            u=Vector((0,0,1)) if abs(tangent.z)<.9 else Vector((0,1,0))
        w=tangent.cross(u).normalized()
        u=w.cross(tangent).normalized()
        center=Vector((x,y,z))
        rows.append([v(center+u*(cos(2*pi*j/n)*a)+w*(sin(2*pi*j/n)*b),c,data[1] if len(data)>1 else 1) for j in range(n)])
    join(rows)
def cord(c,r,pts,n=6):
    path(c,[(*p,r) for p in pts],n)
def sections(c,x,z,rows,n=16,e=1):
    loft(c,[(y,x,z,a,b) for y,a,b in rows],n,e)
# Voxel-union sculpt guides at fixed physical scale, soften and decimate by error.
cache={}
panels=[]
def peel(start):
    a,b=start
    pts=verts[a:]; polys=[tuple(i-a for i in f) for f in faces[b:]]
    del verts[a:],colors[a:],weights[a:],faces[b:]
    return pts,polys
def mark():return len(verts),len(faces)
def stitch(pieces):
    p,f=[],[]
    for vv,ff in pieces:
        f.extend(tuple(i+len(p) for i in tri) for tri in ff)
        p.extend(vv)
    return p,f
def sculpt(key,data,size,target,iterations):
    if key in cache:return cache[key]
    old=bpy.data.meshes.new('Guia')
    old.from_pydata(data[0],[],data[1]);old.update()
    bm=bmesh.new();bm.from_mesh(old)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(old);bm.free()
    obj=bpy.data.objects.new('Fusão',old)
    bpy.context.collection.objects.link(obj)
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active=obj
    old.remesh_voxel_size=size
    old.use_remesh_preserve_volume=True
    bpy.ops.object.voxel_remesh()
    mod=obj.modifiers.new("Relaxar",'SMOOTH')
    mod.factor=.72;mod.iterations=iterations
    bpy.ops.object.modifier_apply(modifier=mod.name)
    mod=obj.modifiers.new('LOD','DECIMATE')
    mod.ratio=min(1,target/(2*len(obj.data.polygons)))
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bm=bmesh.new();bm.from_mesh(obj.data)
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    islands=[]
    for a in bm.verts:
        if a.tag:continue
        a.tag=True;part=[a]
        for w in part:
            for e in w.link_edges:
                u=e.other_vert(w)
                if not u.tag:u.tag=True; part.append(u)
        islands.append(part)
    islands.sort(key=len,reverse=True)
    if len(islands)>1:
        bmesh.ops.delete(bm,geom=[w for part in islands[1:] for w in part],context='VERTS')
    bm.to_mesh(obj.data);bm.free()
    result=[tuple(q.co) for q in obj.data.vertices],[tuple(f.vertices) for f in obj.data.polygons]
    print("Escultura",key,len(result[0]),"vertices, ilhas",list(map(len,islands)),flush=True)
    bpy.data.objects.remove(obj,do_unlink=True)
    bpy.data.meshes.remove(old)
    cache[key]=result
    return result
def finish_arm(start,s,bend):
    # Each resulting arm is a single manifold, including the wrist, thumb saddle and finger webs.
    key='phone' if bend and not staff else 'tablet' if bend else 'basket' if idx==3 and s==1 else 'rest'
    source=peel(start)
    if s<0: source=([(-x,y,z) for x,y,z in source[0]],source[1])
    points,fs=sculpt(key,source,.0013 if key=="rest" else .0017,3870,18)
    offset=len(verts)
    for x,mz,y in points:
        z=-mz
        lum=1
        # Nail plates painted into the distal phalanges, no extra meshes.
        for k in range(4):
            if bend:
                edge=.097 if staff else .13
                tip=edge-[.018,.025,.032,.028][k]
                f=((x-tip-.009)/.0075)**2+((y-1.086-k*.023)/.006)**2+((z-(.317 if staff else .332)-.03)/.005)**2
            elif key=='rest':
                level=.698-[.019,.034,.041,.032][k]
                f=((x-.251)/.007)**2+((y-level-.01)/.008)**2+((z-.014-k*.026)/.0065)**2
            else:f=1
            lum+=.31*clamp(1-f)
        v((x*s,y,z),skin,lum)
    faces.extend(tuple(n+offset for n in f) for f in fs)
def neckline(points,fs):
    # Cut one boundary in the fused shoulder surface. Continue that same
    # edge loop up the ribbing so the shirt cannot poke through the collar.
    bm=bmesh.new()
    vs=[bm.verts.new(p) for p in points]
    for face in fs:bm.faces.new([vs[k] for k in face])
    bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),
        plane_co=(0,0,1.35),plane_no=(0,0,1),clear_outer=True,dist=1e-6)
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.0002)
    bm.verts.index_update()
    boundary=[v for v in bm.verts if v.is_boundary]
    first=min(boundary,key=lambda v:abs(v.co.x)+v.co.y)
    loop=[first]
    while True:
        options=[e.other_vert(loop[-1]) for e in loop[-1].link_edges if e.is_boundary and e.other_vert(loop[-1]) not in loop]
        if not options:break
        loop.append(max(options,key=lambda v:v.co.x))
    assert len(loop)==len(boundary) and len(loop)>12, 'Broken neckline'
    result=([tuple(q.co) for q in bm.verts],[tuple(q.index for q in f.verts) for f in bm.faces],[q.index for q in loop])
    bm.free()
    return result

def finish_shirt(key):
    global joint
    points,fs=sculpt(key,stitch(panels),.0035,3900,24)
    if key!="studio":points,fs,seam=neckline(points,fs)
    offset=len(verts)
    for x,mz,y in points:
        joint='arm'+('R' if x>0 else 'L')
        v((x,y,-mz),shirt,.88+.12*smooth((y-.834)/.026)+.015*sin(39*x+11*mz))
        w=(1-smooth((y-1.16)/.177))*smooth((abs(x)-.176)/.051)
        weights[-1]={'root':1-w,joint:w}
    faces.extend(tuple(n+offset for n in f) for f in fs)
    joint='root'
    if key!='studio':
        rows=[[offset+k for k in seam]]
        # Keep the angular spacing of the sculpt to avoid folds at the shoulder.
        angles=[math.atan2(points[k][0]/.178,-points[k][1]/.087) for k in seam]
        for h,a,b,c,tone in [
            (1.356,.142,.083,shirt,1),(1.359,.114,.079,shirt,.94),
            (1.3595,.114,.079,trim,.78),(1.361,.119,.085,trim,.89),
            (1.365,.119,.086,trim,1),(1.383,.096,.082,trim,1),
            (1.386,.093,.08,trim,1),(1.386,.072,.064,trim,.86)]:
            rows.append([v((a*sin(t),h,.001+b*cos(t)),c,tone) for t in angles])
        join(rows,cap=False)
        faces.append(tuple(rows[-1]))
    panels.clear()

def leg(s):
    global joint
    joint='leg'+('L' if s<0 else 'R')
    x=.107*s
    z=0 if walking else (.059 if female else .043)*s
    # A single garment split into two half-waists. Upper inseams and outseams converge at the pelvis.
    waist_start=len(verts)
    n=20
    rows=[]
    for y,inn,out,d,open_,shift,tone in [
        # Fold the hem inwards above the shoe collar (126 mm).
        (.154,.073,.141,.035,0,1,.61),(.150,.051,.163,.057,0,1,.76),
        (.154,.049,.165,.059,0,1,.97),(.164,.049,.165,.059,0,1,1),
        (.167,.052,.162,.056,0,1,.81),(.174,.049,.165,.060,0,1,.97),
        (.23,.044,.169,.068,0,.88,1),(.32,.036,.177,.074,0,.67,1),
        (.393,.043,.17,.065,0,.58,.89),(.413,.035,.177,.071,0,.56,1),
        (.423,.041,.172,.069,0,.56,.84),(.445,.037,.174,.074,0,.54,1),
        (.49,.033,.178,.077,0,.5,1),(.56,.03,.181,.082,0,.4,1),
        (.66,.017,.189,.094,0,.2,1),(.728,.003,.193,.102,0,.035,.96),
        (.745,0,.194,.103,0,0,.93),(.774,0,.194,.107,.66,0,.97),
        (.816,0,.191,.115,1,0,.87),(.872,0,.178,.112,1,0,.74),(.909,0,.16,.108,1,0,.69)]:
        row=[]
        for i in range(n+1):
            t=pi*i/n
            knee=.022*max(0,1-abs(y-.442)*4.6)
            a=inn+(out-inn)*.5*(1-cos(2*t))
            dx=a*(1-open_)+open_*out*sin(t)
            dz=sin(2*t)*(1-open_)+open_*cos(t)
            row.append(v((s*dx,y+.004*sin(2*t)*max(0,1-abs(y-.42)*32),z*shift+knee+dz*d),pants,tone*(.82 if i in (0,n) else 1)))
        rows.append(row)
    join(rows,False,False)
    anatomy.fit_trousers(verts,waist_start,female)
    # Sneaker: continuous heel, padded ankle, toe cap, layered sole and four transverse laces.
    shoe=[0xf9edd3,0x253e5b,0xfff9ee,0xede2d6,0x16252a][idx]
    sole=[0xb06a36,0xe9e0cb,0xbbb9aa,0xe9c4ad,0x121b1e][idx]
    stripe=[0xa85a31,0xeac27a,0x668870,0xd86644,0x466564][idx]
    # Only the sock enters the shoe. Its ends stay inside the shoe and cuff.
    loft(0x293539 if staff else 0xd5cbbc,[(.108,x,z-.006,.038,.040,.70),
        (.128,x,z-.006,.039,.042,.83),(.145,x,z-.005,.040,.042,.96),
        (.172,x,z-.004,.041,.043,.70)],16,.94)
    loft(sole,[(0,x,z+.039,.06,.122),(.006,x,z+.039,.066,.129),(.022,x,z+.039,.066,.129)],16,.69)
    loft(shoe,[(.021,x,z+.039,.065,.129,.84),(.031,x,z+.039,.066,.13),(.038,x,z+.039,.065,.128),(.042,x,z+.039,.061,.124,.85),(.057,x,z+.033,.063,.126),(.074,x,z+.019,.062,.114),(.083,x,z+.009,.06,.098),(.1,x,z-.006,.056,.078),(.119,x,z-.011,.055,.069),(.126,x,z-.012,.052,.065,.8)],16,.72)
    for q in range(3):
        zz=.078+q*.016
        yy=.102-q*.01
        cord(0x5c706f if staff else 0xfbf8e9 if idx==1 else 0xbeb5a7,.0027,[(x-.032,yy-.008,z+zz),(x,yy,z+zz+.005),(x+.032,yy-.008,z+zz)],5)
    cord(stripe,.006,[(x+s*.058,.048,z+.05),(x+s*.064,.064,z+.012),(x+s*.061,.075,z-.016)],7)
    cord(stripe,.004,[(x+s*.058,.046,z+.033),(x+s*.063,.056,z+.012),(x+s*.061,.065,z-.016)],6)
    cord(stripe,.006,[(x-.024,.056,z-.091),(x,.055,z-.095),(x+.024,.056,z-.091)],6)
    cord(sole,.003,[(x+s*.059,.028,z+.103),(x+s*.066,.028,z+.035),(x+s*.063,.028,z+.004),(x+s*.054,.028,z-.041)],6)
    joint='root'

def blouse():
    # Shaped seams and slight tension at the waist and chest.
    a=.154 if female else .177
    profile=[(.834,0,0,.192,.129,.69),(.844,0,0,.196,.13,.93),(.852,0,0,.196,.132,1),(.856,0,0,.192,.128,.82),
    (.873,0,0,.193,.132),(.889,0,-.001,.187,.125,.92),(.91,0,0,.192,.126),(.934,0,.001,.18,.121,.96),
    (.978,0,0,a+.013,.117), (1.034,0,0,a,.111),(1.095,0,.003,a+.008,.117),(1.174,0,.007,.189,.138 if female else .126),
    (1.215,0,.009,.197,.142 if female else .131),(1.264,0,.004,.212,.126),(1.297,0,.001,.224,.115),
    (1.32,0,0,.222,.105),(1.341,0,0,.206,.094),(1.356,0,0,.155,.082),(1.371,0,.002,.1,.078),(1.379,0,.003,.08,.068,.86)]
    start=mark()
    loft(shirt,profile,28,.93,.0021)
    panels.append(peel(start))
    if staff:
        # The placket follows the chest up into the collar. The shanks
        # penetrate the fabric slightly even after garment decimation.
        loft(trim,[(y,0,z-.008,.016,.008) for y,z in [
            (1.275,.133),(1.303,.119),(1.324,.109),(1.343,.098),(1.368,.086)]],12,.29)
        for y,z in [(1.344,.098),(1.317,.113),(1.29,.126)]:
            path(ivory,[(0,y,z-.006,.0047),(0,y,z+.003,.0047),(0,y,z+.004,.004)],10)
        soft(trim,.105,1.218,.13,.098,.062,.014)
        soft(ivory,.105,1.219,.14,.085,.047,.005)
        soft(0x078065,.108,1.22,.144,.054,.009,.003)
def sleeve(s):
    global joint
    joint='arm'+('L' if s<0 else 'R')
    # Each arm follows a tapered spline with an integrated elbow and wrist.
    bend=staff or (idx==2 and s==1)
    f=lambda x,y,z,a,b:(s*x,y,z,a,b)
    dz=.026 if bend else -.007
    start=mark()
    loft(shirt,[(y,s*x,z,rx,rz) for y,x,z,rx,rz in [
        (1.161,.229,dz,.068,.07),(1.179,.228,dz,.068,.071),
        (1.211,.222,dz*.64,.071,.073),(1.249,.217,dz*.24,.072,.077),
        (1.278,.211,0,.073,.079),(1.299,.205,0,.071,.078),
        (1.318,.197,0,.066,.074),(1.332,.19,0,.058,.065),
        (1.341,.181,0,.047,.051),(1.345,.167,0,.038,.036)]],20)
    panels.append(peel(start))
    loft(trim,[(1.155,s*.230,dz,.071,.074),(1.161,s*.229,dz,.071,.074),(1.172,s*.228,dz,.07,.073)],20)
    skin_start=mark()
    if bend:
        # Palm faces the narrow edge. The front of the device is next to the
        # thumb. Flexed fingertips rest against the rear cover, beyond the bezel.
        edge=.097 if staff else .13
        z=.317 if staff else .332
        x=edge+.022
        path(skin,[f(.226,1.185,.021,.049,.049),f(.231,1.138,.033,.054,.055),f(.241,1.064,.051,.046,.049),
            f(.241,1.035,.073,.047,.046),f(.23,1.022,.106,.047,.048),
            f(.204,1.028,.153,.044,.043),f(x+.034,1.066,.215,.036,.038),
            f(x+.012,1.087,z-.086,.031,.033),f(x+.006,1.104,z-.065,.028,.04),
            f(x+.003,1.112,z-.042,.026,.048),f(x+.006,1.114,z-.018,.024,.046),
            f(x+.007,1.115,z-.005,.020,.043),f(x+.004,1.114,z+.009,.012,.038)],16)
        for k in range(4):
            # Offset knuckles and fingernail tips to avoid the appearance of a fist.
            level=1.081+k*.023
            tip=edge-[.018,.025,.032,.028][k]
            r=[.0089,.010,.0101,.0097][k]
            path(skin,[
                (s*(edge+.026),level,z-.026,r*1.12),
                (s*(edge+.029),level,z-.007,r*1.10),
                (s*(edge+.024),level+.002,z+.012,r*1.18),
                (s*(edge+.016),level+.003,z+.021,r*1.05),
                (s*(edge+.005),level+.004,z+.024,r),
                (s*(tip+.011),level+.005,z+.022,r*.94),
                (s*(tip+.005),level+.005,z+.021,r*.82),
                (s*tip,level+.005,z+.021,r*.42)],10,axis=(0,1,0))
        path(skin,[(s*(edge+.015),1.109,z-.06,.018),
            (s*(edge+.003),1.135,z-.049,.017),
            (s*(edge-.019),1.147,z-.036,.014),
            (s*(edge-.029),1.154,z-.027,.012),
            (s*(edge-.037),1.16,z-.024,.01),
            (s*(edge-.041),1.162,z-.023,.006)],10)
        finish_arm(skin_start,s,True)
        if not staff:
            soft(0x15222b,.086,1.152,z,.088,.165,.017,.007,20)
            soft(0x72b89e,.086,1.152,z-.009,.079,.147,.005,.002)
            soft(0x2c4253,.065,1.211,z+.01,.034,.034,.007,.003,16)
            for lx,ly in [(.058,1.218),(.072,1.204)]:
                path(0x09111f,[(lx,ly,z+.013,.007),(lx,ly,z+.016,.007)],12)
                path(0x4a8f97,[(lx-.001,ly+.001,z+.016,.003),(lx-.001,ly+.001,z+.017,.003)],10)
            path(ivory,[(.074,1.219,z+.013,.0035),(.074,1.219,z+.015,.0035)],8)
    else:
        basket=idx==3 and s==1
        lead=.11 if basket else .033
        w=.242 if basket else .253
        path(skin,[f(.226,1.17,-.008,.058,.055),f(.235,1.108,-.011,.052,.051),f(.242,1.058,-.012,.044,.047),f(.246,1.02,-.011,.041,.042),f(.246,.99,-.008,.043,.044),f(.249,.966,lead*.12,.046,.044),f(.251,.935,lead*.27,.046,.043),f(.248,.885,lead*.56,.039,.038),f(w,.817,lead*.86,.029,.03),f(w,.795,lead,.027,.038),f(w,.778,lead+.003,.028,.047),f(w,.75,lead+.008,.023,.046),f(w,.739,lead+.012,.019,.044),f(w,.728 if not basket else .737,lead+.011,.014,.037)],14)
        for k in range(4):
            z=lead-.024+k*.022
            r=[.009,.0097,.0098,.0096][k]
            q=.698-[.019,.034,.041,.032][k]
            if basket:
                path(skin,[(w+.009,.764,z,r*1.17),(w+.014,.746,z,r*1.06),
                    (w+.013,.731,z,r),(w+.007,.716,z,r),
                    (w-.006,.707,z,r),(w-.021,.709,z,r*.95),
                    (w-.03,.718,z,r*.86),(w-.034,.726,z,r*.46)],9,axis=(0,0,1))
            else:
                # Finger roots converge in the palm, distal sections fan out by 4 mm
                # per digit to keep the relaxed gaps open after voxel union.
                start=z
                z+=(k-1.5)*.0045
                path(skin,[(s*w,.756,start,r*1.22),(s*(w+.004),.731,z,r*1.12),
                    (s*(w+.002),q+.041,z+.002,r*.95),
                    (s*(w-.004),q+.022,z+.006,r*.94),
                    (s*(w-.014),q+.008,z+.01,r*.87),
                    (s*(w-.021),q+.003,z+.011,r*.76),
                    (s*(w-.025),q,z+.011,r*.4)],9,axis=(0,0,1))
        path(skin,[f(w-.012,.78,lead+.021,.019,.019),f(w-.022,.767,lead+.04,.016,.016),
            f(w-.029,.746,lead+.056,.014,.014),
            f(w-.03,.732,lead+.053,.012,.012),f(w-.031,.724,lead+.046,.008,.008)],9)
        finish_arm(skin_start,s,False)
    joint='root'

def accessories():
    if idx==0:
        # Crossbody satchel with an asymmetric shoulder strap and small brass clasp.
        leather=0x633422
        cord(leather,.011,[(.019,.941,-.184),(.008,1.036,-.126),(-.035,1.165,-.144),(-.095,1.301,-.113),(-.123,1.358,-.057),(-.131,1.368,0),(-.123,1.354,.071),(-.086,1.283,.127),(-.039,1.206,.158),(.048,1.04,.13),(.134,.931,.096),(.197,.89,.01),(.196,.897,-.11),(.175,.932,-.195)],7)
        soft(leather,.102,.857,-.19,.226,.175,.087,.031,20)
        soft(0x974923,.102,.885,-.232,.223,.097,.036,.016,16)
        soft(gold,.102,.831,-.251,.031,.033,.011,.004)
    if idx in (1,2):
        dark=0x152a37
        for s in [-1,1]:
            path(dark,[(s*x,y,z,.025,.013) for x,y,z in [(.107,1.308,-.17),(.111,1.343,-.092),(.129,1.357,-.047),(.136,1.355,.019),(.132,1.335,.092),(.129,1.28,.112),(.131,1.209,.117),(.157,1.107,.088),(.186,1.019,.016),(.178,.984,-.068),(.085,.983,-.17)]],8)
        soft(dark,0,1.113,-.208,.324,.461,.163,.071,20)
        soft(0x284654,0,1.096,-.261,.317,.423,.13,.061,20)
        soft(dark,0,1.01,-.324,.268,.161,.067,.032,16)
        soft(gold,0,1.177,-.33,.062,.03,.009)
        cord(gold,.003,[(-.106,1.04,-.357),(0,1.04,-.359),(.103,1.04,-.357)])
        cord(dark,.009,[(-.054,1.312,-.195),(-.033,1.36,-.192),(.033,1.36,-.192),(.054,1.312,-.195)])
    if idx==3:
        teal=0x075443
        sea=0x217867
        x=.318
        z=.116
        soft(teal,x,.415,z,.222,.032,.335,.01,12)
        for j in range(3):
            soft(sea,x,.446+j*.042,z,.223+j*.009,.019,.336+j*.012,.005,12)
        for d in (-1,1):
            for k in range(7):
                cord(teal,.006,[(x+d*.105,.411,z+.049*(k-3)),(x+d*.116,.564,z+.05*(k-3))],5)
            for k in range(5):
                cord(teal,.006,[(x+.04*(k-2),.411,z+d*.158),(x+.045*(k-2),.564,z+d*.183)],5)
            path(0x202e30,[(x+d*.12,.553,z,.008),(.232,.713,z+d*.061,.008),(.232,.725,z+d*.061,.008),(.232,.725,z,.008)],7)
        # rolled edge and visible groceries
        cord(teal,.014,[(x+a,.556,z+b) for a,b in [(-.116,-.155),(-.106,-.176),(.106,-.176),(.116,-.155),(.116,.155),(.106,.176),(-.106,.176),(-.116,.155),(-.116,-.155)]],8)
        soft(0xfdb639,x+.026,.542,z+.073,.112,.153,.074)
        soft(ivory,x+.026,.607,z+.073,.115,.02,.075)
        sections(0xe65d25,x+.033,z-.08,[(.477,.041,.041),(.591,.041,.041),(.615,.019,.019),(.623,.019,.019)])
        sections(0xffdb8b,x+.033,z-.08,[(.621,.021,.021),(.634,.021,.021)])
    if staff:
        soft(0x17221e,0,1.133,.317,.194,.131,.021,.008,12)
        soft(0x80c3a3,0,1.133,.304,.171,.11,.006)
        soft(0x496c60,0,1.145,.33,.032,.026,.004)
def build(i):
    name='Corpo'+str(i)
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    # Reorient closed sections; open waist surfaces are wound explicitly below.
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    dye=mesh.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
    for c,value in zip(dye.data,colors): c.color=value
    mesh.materials.append(mat)
    for f in mesh.polygons: f.use_smooth=True
    body=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(body)
    if not walking: return body
    arm=bpy.data.armatures.new('Passo'+str(i))
    rig=bpy.data.objects.new('Passo'+str(i),arm)
    bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active=rig
    bpy.ops.object.mode_set(mode='EDIT')
    def bone(key,x,y,h,parent=None):
        a=arm.edit_bones.new(key+str(i))
        a.head=(x,0,y); a.tail=(x,0,y+h)
        a.parent=parent
        return a
    root=bone('root',0,0,.74)
    for s in [-1,1]:
        suffix='L' if s<0 else 'R'
        hip=bone('leg'+suffix,.105*s,.766,.15,root)
        bone('shin'+suffix,.105*s,.43,.16,hip)
        bone('arm'+suffix,.193*s,1.28,.14,root)
    bpy.ops.object.mode_set(mode='OBJECT')
    groups={b.name[:-1]:body.vertex_groups.new(name=b.name) for b in arm.bones}
    for k,values in enumerate(weights):
        for key,w in values.items():
            if w>1.e-5: groups[key].add([k],w,'REPLACE')
    body.parent=rig
    mod=body.modifiers.new('Gesto','ARMATURE');mod.object=rig
    return rig

if __name__ == "__main__":
    models=[]
    for idx,(shirt,pants,skin,trim) in enumerate([
     (0xc66d3b,0x324974,0xad684c,0x914228),
     (0xde9f34,0x446888,0xd29a78,0xaa6128),
     (0x78a087,0xc4a87d,0x804b38,0x426851),
     (0xd86644,0x243f5e,0xe0a17e,0xa6422d),
     (0x08725b,0x2b363d,0x9c6048,0x063f36)]):
        female=idx in (0,3)
        walking=idx<2
        staff=idx==4
        ivory=0xfff4dd
        gold=0xe4ac54
        denim=0x375468 if female else 0x31443f
        verts,colors,faces,weights=[],[],[],[]
        joint='root'
        for s in [-1,1]: leg(s)
        blouse()
        for s in [-1,1]:
            if idx!=3 or s==1: sleeve(s)
        finish_shirt("one" if idx==3 else "fitted" if female else "polo" if staff else "phone_tee" if idx==2 else "tee")
        accessories()
        obj=build(idx)
        obj.location.x=(idx-2)*.83
        models.append(obj)
        if idx==3:
            verts,colors,faces,weights=[],[],[],[]
            sleeve(-1)
            finish_shirt('studio')
            studio=build(6)
            studio.name="Braco3Estudio"
            studio.hide_render=True
            studio.hide_set(True)
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/'Figurino.blend'))
    for obj in models: obj.location.x=0
    bpy.context.view_layer.update()
    bpy.ops.export_scene.gltf(filepath=str(folder/'characters.glb'),export_format='GLB',use_visible=True,export_animations=False,export_skins=True,export_vertex_color='MATERIAL',export_yup=True)
