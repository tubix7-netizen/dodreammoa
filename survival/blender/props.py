"""Mediterranean village miniatures, Blender 4.3+.

Run from the survival directory:
  blender -b -t 3 --factory-startup -P blender/props.py -- /tmp/village.png
  convert /tmp/village.png -quality 92 -define webp:method=6 art/props.webp
Optionally add a .blend output path after the PNG to edit the models in Blender.
PROP_PREVIEW=1 renders a small draft.
"""
import bpy, bmesh, os, random, sys
from math import sin, cos, pi, radians, sqrt
from mathutils import Vector as V, Euler
from functools import lru_cache

argv = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
draft = bool(os.getenv('PROP_PREVIEW'))
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 3 if draft else 32
scene.cycles.max_bounces = 2
scene.cycles.diffuse_bounces = 1
scene.cycles.glossy_bounces = 1
scene.cycles.use_denoising = False
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = .27
scene.world = bpy.data.worlds.new("Salt sky")
scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.38,.47,.69,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value = .68

def sun(name, origin, energy, color, softness):
    lamp=bpy.data.lights.new(name, 'SUN')
    lamp.energy=energy
    lamp.color=color
    lamp.angle = radians(softness)
    obj=bpy.data.objects.new(name, lamp)
    scene.collection.objects.link(obj)
    obj.rotation_euler=(-V(origin)).to_track_quat('-Z','Y').to_euler()

sun('Apricot morning', (3.5,-1.25,4.4), 4.2, (1,.81,.56),14)
sun('Sea fill', (0,3,1.3), .95, (.65,.83,1),32)
sun('Copper rim', (-2,-3,1.8), 2.3, (1,.77,.53),23)
cols,rows,cell=8,7,3.2
scene.render.resolution_x=cols*320
scene.render.resolution_y=rows*320
scene.render.resolution_percentage=45 if draft else 100
camera=bpy.data.cameras.new('Quarter view, 30 degrees')
camera.type='ORTHO'
camera.ortho_scale=cell*cols
scene.camera=bpy.data.objects.new(camera.name, camera)
scene.collection.objects.link(scene.camera)
scene.camera.location=(40,40,40*sqrt(2/3))
scene.camera.rotation_euler=(-scene.camera.location).to_track_quat('-Z','Y').to_euler()
right=V((-1,1,0)).normalized()
near=V((1,1,0)).normalized()
atlas=[]
choice=random.choice
rand=random.uniform
tau=pi*2
sides=(-1,1)
def asset(name, seed=None):
    global group,parent
    random.seed(name if seed is None else seed)
    j,i=divmod(len(atlas), cols)
    atlas.append(name)
    group=bpy.data.collections.new(name)
    scene.collection.children.link(group)
    parent=bpy.data.objects.new(name,None)
    group.objects.link(parent)
    # Foot at 80% of cell height; space the rows on the XY plane.
    parent.location = right * ((i+.5-cols/2)*cell) + near * ((j+.8-rows/2)*cell*2)

@lru_cache(None)
def material(key):
    m=bpy.data.materials.new(key)
    m.use_nodes=True
    rgb = [int(key[j:j+2],16)/255 for j in range(0,6,2)]
    tint=tuple(((x+.055)/1.055)**2.4 if x>.04045 else x/12.92 for x in rgb)+(1,)
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=tint
    m.diffuse_color=tint
    shader.inputs['Roughness'].default_value = .78
    shader.inputs['Specular IOR Level'].default_value=.23
    if key.endswith('m'):
        shader.inputs['Metallic'].default_value=.55
        shader.inputs['Roughness'].default_value=.36
        shader.inputs['Specular IOR Level'].default_value=.45
    if key.endswith('l'):
        shader.inputs['Emission Color'].default_value=tint
        shader.inputs['Emission Strength'].default_value=3.5
    return m

def instance(mesh, loc, rot=None, scale=(1,1,1)):
    obj=bpy.data.objects.new(mesh.name,mesh)
    group.objects.link(obj)
    obj.parent=parent
    obj.location=loc
    obj.scale=scale
    if rot is not None:
        obj.rotation_euler=rot
    return obj

def finish(bm,name,c,smooth=False):
    geo=bpy.data.meshes.new(name)
    if smooth:
        for face in bm.faces: face.smooth=True
    bm.normal_update()
    bm.to_mesh(geo)
    bm.free()
    geo.materials.append(material(c))
    return geo

@lru_cache(None)
def smooth_mesh(c, n):
    bm=bmesh.new()
    bmesh.ops.create_icosphere(bm,subdivisions=n,radius=1)
    return finish(bm,'Glaze',c,True)

def orb(x,y,z,a,b,d,c,rot=None,n=2):
    return instance(smooth_mesh(c,n),(x,y,z),rot,(a,b,d))

@lru_cache(None)
def timber(w,d,h,c,r):
    bm=bmesh.new()
    bmesh.ops.create_cube(bm,size=1)
    bmesh.ops.scale(bm,vec=(w,d,h),verts=bm.verts[:])
    if r>0:
        bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(r,min(w,d,h)*.46),segments=3,affect='EDGES',profile=.5)
        for face in bm.faces:
            face.smooth=face.calc_area() < .55*min(w*d,d*h,h*w)
    return finish(bm,'Carved',c)

def block(x,y,z,w,d,h,c,r=.018,rot=None):
    return instance(timber(w,d,h,c,r),(x,y,z),rot)

@lru_cache(None)
def lathe(prof,c,n):
    verts=[];faces=[]
    for r,h in prof:
        for i in range(n):
            u=tau*i/n
            verts.append((cos(u)*r, sin(u)*r,h))
    for j in range(len(prof)-1):
        for i in range(n):
            a=i+j*n;b=(i+1)%n+j*n
            faces.append((a,b,b+n,a+n))
    geo=bpy.data.meshes.new('Turned')
    geo.from_pydata(verts,[],faces)
    geo.materials.append(material(c))
    for p in geo.polygons: p.use_smooth=True
    return geo

def turn(x,y,z,prof,c,n=24,rot=None,s=1):
    return instance(lathe(tuple(prof),c,n),(x,y,z),rot,(s,)*3)

def cyl(x,y,z,r,h,c,rot=None,n=24,top=None):
    t=r if top is None else top
    a=min(.012,min(r,t,h)*.21);q=h*.5
    return turn(x,y,z,((.0001,-q),(r-a,-q),(r,-q+a),(t,q-a),(t-a,q),(.0001,q)),c,n,rot)
def rod(p,q,r,c,top=None,n=16):
    u=V(p);v=V(q);w=(u+v)*.5
    return cyl(*w,r,(v-u).length,c,(v-u).to_track_quat('Z','X').to_euler(),n,top)

def loop(x,y,z,r,a,c,rot=None,ratio=1):
    prof=[(r+a*cos(tau*j/10),a*sin(tau*j/10)) for j in range(11)]
    obj=turn(x,y,z,prof,c,28,rot)
    obj.scale.y=ratio
    return obj

def line(pts,r,c):
    crv=bpy.data.curves.new('Weave','CURVE')
    crv.dimensions='3D'
    crv.resolution_u=8
    crv.bevel_depth=r
    crv.bevel_resolution=2
    spline=crv.splines.new('BEZIER')
    spline.bezier_points.add(len(pts)-1)
    for knot,pos in zip(spline.bezier_points,pts):
        knot.co=pos
        knot.handle_left_type=knot.handle_right_type='AUTO'
    crv.materials.append(material(c))
    return instance(crv,(0,0,0))

wood='9c552a';oak='b97438';birch='d69750';dark='62321f';choc='382128'
sand='e4c494';linen='ffe1ad';chalk='fff2ce';blue='24747b';mint='66b0a3';pine='194149'
iron='423c46m';steel='92a3acm';bronze='b65c2bm';gold='ffb337m'
brick='c14c2a';red='972934';peach='e17538';sunny='ffb531';plum='733752'
stone=('ac9480','c9b291','ba9e84','d4bc9c','bda691')
fire='ff9621l';water='368da0'
leaf=('597735','788f39','68873e','8e9941','4e783c')
rotX=(pi/2,0,0);rotY=(0,pi/2,0)

def pitcher(x,y,z,s=1,c=brick,band=linen):
    turn(x,y,z,[(.001,0),(.16,0),(.185,.035),(.19,.085),(.26,.24),(.27,.36),(.24,.46),(.17,.52),(.118,.56),(.114,.635),(.15,.65),(.152,.68),(.129,.7),(.095,.69),(.088,.58),(.001,.54)],c,s=s)
    for h,r,w,k in [(.06,.185,.017,dark),(.27,.264,.012,band),(.32,.269,.023,band),(.367,.267,.009,band),(.633,.125,.015,band)]:
        loop(x,y,z+h*s,r*s,w*s,k)
    for j in sides:
        line([(x,y+j*a*s,z+h*s) for a,h in [(.11,.6),(.265,.615),(.332,.55),(.32,.44),(.24,.37)]],.034*s,c)
    cyl(x,y,z+.594*s,.09*s,.012*s,choc)

def coffret(mode,opened=False):
    bright=mode=='holy'
    body={'chest':wood,'wchest':pine,'holy':'e18525m','cavebox':'815239'}[mode]
    trim=gold if bright or mode=='chest' else steel if mode=='wchest' else iron
    for a in sides:
        block(0,.33*a,.065,.58,.115,.13,iron if not bright else bronze)
    block(0,0,.294,.61,.91,.42,dark,.04)
    for i in range(3):
        block(0,0,.167+.13*i,.628,.936,.116,body,.012)
    for a in sides:
        block(0,.33*a,.286,.652,.085,.44,trim)
        for h in [.14,.43]: orb(.33,.33*a,h,.024,.021,.022,linen if bright else bronze)
    for h in [.106,.48]: block(0,0,h,.664,.96,.058,trim)
    if not opened:
        block(0,0,.566,.673,.972,.158,body,.066)
        for j in sides:
            block(0,.33*j,.572,.683,.092,.184,trim,.05)
        block(.345,0,.479,.05,.184,.21,trim)
        cyl(.374,0,.473,.039,.02,choc,rotY)
        if bright:
            block(0,0,.642,.28,.28,.049,red,.02,(0,0,pi/4))
            orb(0,0,.678,.092,.092,.066,blue)
            for a in sides:
                for b in sides:
                    orb(a*.224,b*.33,.658,.05,.05,.055,gold)
    else:
        block(0,0,.513,.535,.845,.008,choc)
        block(-.326,0,.769,.159,.976,.614,body,.06,(0,-.20,0))
        block(-.247,0,.781,.044,.789,.433,dark,.02,(0,-.20,0))
        for j in sides: block(-.314,.333*j,.773,.189,.086,.619,trim,.04,(0,-.20,0))

def cabinet(kind):
    block(-.22,0,.68,.09,1.03,1.32,dark)
    for i in range(6):
        block(-.166,-.4+i*.16,.68,.028,.151,1.18,choice([wood,'814525',dark]),.008)
    for a in sides:
        block(0,a*.473,.676,.54,.092,1.33,wood)
        block(.255,a*.466,.68,.072,.097,1.254,oak)
        for z in (.16,.53,.91,1.29):
            orb(.298,a*.468,z,.019,.021,.02,gold)
    for z in (.143,.522,.9,1.287):
        block(.013,0,z,.556,1.03,.077,oak)
    block(0,0,1.36,.624,1.123,.088,birch,.032)
    block(0,0,.094,.591,1.087,.091,dark)
    for i,z in enumerate((.188,.567,.945)):
        for j,y in enumerate((-.275,0,.273)):
            if kind=='scrollbox':
                for q,r in [(y-.062,z+.07),(y+.062,z+.07),(y,z+.172)]:
                    cyl(.092,q,r,.064,.377,choice((linen,sand,chalk)),rotY)
                    cyl(.282,q,r,.033,.01,dark,rotY)
                    cyl(.168,q,r,.065,.042,red,rotY)
            elif kind=='smith':
                if i==1:
                    for k in (-1,1):
                        rod((.05,y+.06*k,z),(.15,y+.08*k,z+.32),.03,birch)
                        block(.15,y+.08*k,z+.265,.202,.079,.111,steel)
                else:
                    for k in range(3):block(.07,y,z+.051+k*.095,.30,.206,.089,choice([iron,steel,'69697dm']))
            elif kind=='carp':
                if i==1:
                    if j==0:
                        for k in range(3):block(.108,0,z+.042+k*.094,.246,.774,.084,choice([birch,oak,sand]))
                else:
                    cyl(.079,y,z+.119,.115,.33,wood,rotY)
                    cyl(.248,y,z+.119,.089,.009,sand,rotY)
            else:
                if (i+j)%2: pitcher(.075,y,z,.404,choice([pine,brick,blue]))
                else:
                    cyl(.07,y,z+.068,.116,.132,choice([oak,sand]),top=.137)
                    for k in range(4):
                        orb(.07+.069*sin(pi/2*k),y+.073*cos(pi/2*k),z+.142,.067,.067,.066,choice([brick,sunny,peach,'81933c']))
    if kind=='shelf': pitcher(-.01,.27,1.4,.414,blue)
    elif kind=='carp':block(.031,0,1.465,.206,.88,.126,oak)

def table(bench=False,bed=False):
    h=.339 if bed else .37 if bench else .596
    d=.832 if bed else .405 if bench else .729
    w=1.37 if bed else 1.085
    for a in sides:
        for b in sides:
            block(a*(d/2-.083),b*(w/2-.082),h/2,.116,.11,h,dark)
        block(a*(d/2-.073),0,h-.119,.079,w-.09,.154,wood)
    n=2 if bench else 4
    for i in range(n): block((i+.5-n/2)*d/n,0,h,d/n-.008,w,.093,choice([oak,'ac6331','c0783d']))
    if bed:
        for a in sides:
            for b in sides: block(a*.35,b*.636,.292,.126,.132,.584 if b==1 else .788,wood,.04)
        block(0,-.64,.504,.74,.084,.31,oak)
        block(0,0,.451,.839,1.302,.188,sand,.089)
        block(0,-.433,.576,.579,.313,.159,chalk,.078,(0,0,.045))
        block(0,.21,.479,.877,.906,.181,blue,.076)
        block(0,-.208,.557,.87,.121,.079,mint,.034)
        for t in (.402,.476):
            line([(-.44,.0+t,.44),(-.423,t,.553),(0,t,.574),(.422,t,.55),(.442,t,.452)],.015,linen)
        for q in range(10): block(-.374+.083*q,.659,.442,.028,.044,.108,linen)
    elif not bench:
        block(0,-.163,.65,.76,.246,.014,red)
        for x in sides:block(.364*x,-.163,.592,.021,.25,.14,red)
        pitcher(-.13,-.237,.663,.49,brick)
        cyl(.108,.214,.676,.183,.048,linen)
        for j in sides: orb(.11+j*.068,.21,.721,.069,.128,.056,birch,(0,0,.25))
# 01 · Home
asset('chest');coffret('chest')
asset('open');coffret('chest',True)
asset('wchest');coffret('wchest')
asset('holy');coffret('holy')
asset('cavebox');coffret('cavebox')
asset('jar');pitcher(0,0,0,1.29)
asset('jug');pitcher(.1,-.048,0,1.15,blue);pitcher(-.23,.247,0,.696)
asset('bed');table(bed=True)
# 02 · Workshops
for kind in ('shelf','smith','carp','scrollbox'):
    asset(kind);cabinet(kind)
asset('table');table()
asset('bench');table(bench=True)
asset('anvil')
cyl(0,0,.194,.375,.39,dark,n=12,top=.293)
cyl(0,0,.229,.349,.064,iron,n=12,top=.338)
block(0,0,.437,.51,.683,.131,iron)
block(0,0,.56,.348,.406,.233,iron)
block(0,0,.689,.445,.791,.152,iron)
block(0,0,.765,.447,.8,.047,steel)
rod((0,.37,.695),(0,.735,.748),.131,iron,.025)
rod((.03,-.12,.818),(.402,.132,.82),.03,oak)
block(.067,-.102,.84,.2,.1,.117,steel,.012,(0,0,2.13))
asset('logs')
for y,z in [(-.31,.158),(0,.158),(.31,.158),(-.155,.425),(.155,.425),(0,.692)]:
    h=rand(.872,1.03)
    cyl(0,y,z,.154,h,choice([wood,dark]),rotY,15)
    cyl(h/2,y,z,.129,.018,sand,rotY)
    loop(h/2+.012,y,z,.071,.012,oak,rotY)
    cyl(0,y,z,.158,.075,birch,rotY)
# 03 · Hearth & water
asset('oven')
for i in range(10):
    a=i*tau/10
    block(.406*cos(a),.406*sin(a),.129,.242,.25,.26,choice(stone),.038,(0,0,a))
turn(0,0,.201,[(.001,0),(.516,0),(.49,.28),(.413,.471),(.295,.586),(.148,.66),(.125,.785),(.092,.785),(.084,.62)],'bb5b34')
loop(0,0,.253,.497,.032,linen)
loop(0,0,.991,.139,.037,brick)
block(.49,0,.345,.063,.414,.273,choc,.031)
cyl(.476,0,.469,.206,.087,choc,rotY)
for j in range(7):
    a=pi*j/6
    block(.475,.245*cos(a),.431+.245*sin(a),.137,.146,.114,choice(stone),.021,(a,0,0))
block(.5,0,.21,.251,.56,.072,'956950')
for j in (-1,0,1): orb(.539,j*.093,.352,.026,.057,.13-.034*abs(j),fire,(j*.19,0,0))
asset('mill')
for z,r,h,c in [(.096,.484,.19,stone[1]),(.213,.441,.042,stone[4]),(.277,.416,.078,dark),(.39,.431,.177,stone[0]),(.47,.396,.034,stone[3])]: cyl(0,0,z,r,h,c)
for i in range(15):
    a=i*tau/15
    block(.292*cos(a),.292*sin(a),.493,.181,.015,.013,stone[2],rot=(0,0,a))
cyl(0,0,.491,.117,.018,dark)
cyl(-.17,.225,.599,.048,.269,wood)
orb(-.17,.225,.739,.063,.063,.043,birch)

asset('press')
cyl(0,0,.16,.604,.28,stone[1]);loop(0,0,.305,.523,.075,stone[0])
cyl(0,0,.313,.457,.026,'666622')
cyl(-.119,0,.64,.346,.204,stone[3],rotY)
cyl(0,0,.64,.132,.257,wood,rotY)
rod((-.269,0,.64),(.696,0,.64),.068,oak)
for i in range(20):
    a=rand(-1.74,1.74);r=rand(.19,.414)
    orb(r*cos(a),r*sin(a),.334,.049,.04,.045,choice(leaf))
pitcher(.328,.551,0,.612,brick)
asset('campfire')
for i in range(11):
    a=i*tau/11
    orb(.44*cos(a),.44*sin(a),.108,.119,.124,rand(.091,.166),choice(stone),(0,.2,a))
cyl(0,0,.035,.382,.061,choc)
for i in range(5):
    a=tau*i/5
    rod((.343*cos(a),.343*sin(a),.102),(.108*cos(a-.55),.108*sin(a-.55),.369),.084,dark,.061)
asset('menorah')
cyl(0,0,.075,.279,.15,bronze,top=.207)
cyl(0,0,.164,.178,.054,gold)
rod((0,0,.172),(0,0,1.26),.062,gold,.042)
for h in (.23,.578,.767,.943):orb(0,0,h,.08,.08,.07,gold)
for j in range(-3,4):
    offs=V((-.146*j,.146*j,0))
    if j:
        line([offs*t+V((0,0,z)) for t,z in [(0,1.118-abs(j)*.212),(.59,1.145-abs(j)*.192),(.948,1.199-abs(j)*.117),(1,1.224)]],.042,gold)
    cyl(offs.x,offs.y,1.232,.044,.13,gold,top=.094)
    orb(offs.x,offs.y,1.369,.038,.041,.086,fire,(0,-.17,0))
asset('well')
for j in range(4):
    for i in range(12):
        a=tau*(i+.5*(j%2))/12
        block(.552*cos(a),.552*sin(a),.075+.145*j,.248 if j==3 else .189,.28,.144,choice(stone),.019,(0,0,a))
cyl(0,0,.369,.49,.032,water)
for k in sides:
    block(0,k*.612,.893,.139,.114,1.74,wood)
    rod((0,k*.612,1.39),(0,k*.277,1.698),.053,oak)
    for h in (.667,1.295,1.622):
        block(0,k*.612,h,.153,.129,.063,iron)
block(0,0,1.745,.189,1.607,.153,oak)
cyl(0,0,1.31,.076,1.56,wood,rotX)
for i in range(7):loop(0,(i-3)*.047,1.313,.081,.026,birch,rotX)
rod((0,0,1.31),(.045,0,1.031),.019,birch)
cyl(0,0,.793,.133,.268,oak,top=.173)
loop(0,0,.873,.161,.021,iron)
loop(0,0,.701,.143,.017,iron)
line([(0,-.142,.916),(.044,0,1.044),(0,.142,.916)],.015,iron)
block(0,.791,1.195,.094,.07,.345,iron)
rod((0,.78,1.056),(0,.94,1.056),.037,wood)
for wet in (True,False):
    asset('barrel' if wet else 'dry')
    turn(0,0,0,[(.001,0),(.316,0),(.374,.357),(.337,.774),(.288,.774),(.288,.24),(.001,.24)],wood)
    for h,r in [(.088,.334),(.64,.356),(.763,.322)]:loop(0,0,h,r,.032,iron)
    cyl(0,0,.727 if wet else .291,.295,.017,water if wet else dark)
    if wet: orb(-.13,0,.737,.014,.125,.008,mint)
# 04 · Market
def stand(awning):
    for x in sides:
        for y in sides:
            block(x*.412,y*.581,.868,.085,.089,1.71 if x>0 else 1.977,wood)
            block(x*.412,y*.581,.687,.106,.113,.159,dark)
    block(0,0,.378,.761,1.218,.541,dark)
    for j in range(4):
        block(0,0,.169+j*.134,.797,1.25,.123,choice([oak,wood,'b76d39']))
    block(.02,0,.653,.968,1.344,.081,birch)
    for j in range(7):
        y=(j-3)*.22
        cc=awning if j%2==0 else chalk
        block(0,y,1.778,1.206,.228,.079,cc,.029,(0,.28,0))
        block(.57,y,1.563,.069,.222,.154,cc)
        cyl(.567,y,1.496,.108,.073,cc,rotY)
    block(-.552,0,1.947,.101,1.638,.109,oak)
    for j,c in enumerate((red,'85ac30',sunny)):
        y=.374*(j-1)
        block(.061,y,.742,.537,.342,.092,wood)
        for i in range(9):
            a=tau*i/7
            orb(.062+.175*cos(a),y+.111*sin(a),.812+(i//7)*.088,.073,.068,.079,c)
for j,c in enumerate((red,blue,'ef9326')):
    asset('stall'+str(j));stand(c)
def knapsack(x,y,z,c,s=1):
    orb(x,y,z+.274*s,.368*s,.338*s,.301*s,c,None,3)
    turn(x,y,z,[(.21,.42),(.112,.55),(.108,.613),(.207,.702),(.125,.74),(.001,.644)],c,s=s)
    loop(x,y,z+.564*s,.132*s,.034*s,wood)
    line([(x+a*s,y+b*s,z+h*s) for a,b,h in [(.096,.041,.576),(.269,.111,.452),(.363,.064,.213)]],.023*s,red)
    orb(x+.355*s,y+.064*s,z+.207*s,.043*s,.04*s,.058*s,gold)
asset('bundle');knapsack(.03,.04,0,sand,1.18)
asset('cart')
for k in sides:
    block(k*.299,.258,.429,.096,1.963,.093,wood,.024,(-.258,0,0))
    loop(k*.508,-.093,.359,.319,.051,wood,rotY)
    loop(k*.508,-.093,.359,.358,.028,iron,rotY)
    for j in range(4):
        a=pi*j/4
        block(k*.508,-.093,.359,.053,.647,.042,birch,.018,(a,0,0))
    cyl(k*.516,-.093,.359,.099,.146,iron,rotY)
block(0,-.104,.508,.879,1.127,.111,wood,.02,(-.109,0,0))
for j in range(2):
    for k in sides:
        block(k*.405,-.104,.622+.129*j,.069,1.173,.122,oak,.019,(-.109,0,0))
        block(0,-.106+k*.539,.622+.129*j-.062*k,.842,.065,.122,birch,.019,(-.109,0,0))
knapsack(0,-.298,.574,sand,.971)
pitcher(-.081,.158,.52,.626,brick)
asset('camel')
orb(0,-.134,.359,.422,.749,.328,'b47741',None,3)
for j in sides: orb(.223*j,-.076,.167,.183,.649,.154,oak)
line([(0,.46,.39),(.059,.579,.531),(.127,.735,.423),(.258,.841,.201)],.143,oak)
orb(.265,.879,.202,.148,.235,.126,oak,(.044,0,-.344))
orb(.321,.98,.18,.123,.14,.101,sand)
orb(.392,.845,.242,.014,.035,.016,dark)
orb(.0,-.143,.615,.348,.426,.209,sand)
block(0,-.171,.598,.866,.518,.169,red,.081)
knapsack(0,-.136,.649,sand,.819)
for i in sides: block(.413*i,-.14,.474,.192,.458,.369,wood,.073)
asset('stash')
for i in range(9):
    a=rand(0,tau)
    orb(.324*cos(a),.324*sin(a),.058,.129,.097,.093,choice([wood,'836346','a17b50']))
cyl(0,0,.019,.36,.034,dark)
for k in sides:block(0,0,.141,.688,.087,.049,red,.021,(0,0,.08+k*pi/4))
asset('rock')
for x,y,s in [(.069,-.071,.399),(-.222,.194,.324),(.295,.219,.213),(.414,-.108,.123),(-.154,-.414,.159)]:
    block(x,y,s*.622,1.44*s,1.33*s,1.41*s,choice(stone),.312*s,(rand(-.35,.35),rand(-.43,.43),rand(-.27,.27)))
# 05 · Thickets and scrub
olivecols=['385443','516b49','748d5a','96aa66','b0bd71']
evergreen=['173f35','265738','366441','58783e','84964c']
sage=['38523d','526a42','717f3e','8b9f4f','b9bf62']
emerald=['0d3e31','15654a','2b7640','599036','95ad49']
autumn=['663833','9d4130','c25827','e88432','ffb737']
def cluster(x,y,z,w,d,h,palette,detail=5):
    orb(x,y,z,w*.84,d*.84,h*.799,palette[1],(rand(-.27,.27),0,0))
    seed=rand(0,6)
    for j in range(detail):
        a=seed+j*2.41
        e=j/detail
        k=rand(.76,1.13)
        u=cos(a)*w*(.61-.33*e)
        v=sin(a)*d*(.61-.33*e)
        p=z+(e-.43)*h*1.423
        orb(x+u,y+v,p,w*.57*k,d*.54*k,h*.51*k,palette[min(4,int(e*3.8+rand(0,.94)))],(0,rand(-.54,.31),a))
    for j in range(detail):
        a=rand(0,6.28)
        k=rand(.23,.78)
        orb(x+cos(a)*k*w,y+sin(a)*k*d,z+(.96-k*k*.48)*h,w*.22,d*.132,h*.139,choice(palette[2:]),(rand(0,.7),rand(-.62,.24),a))
def roots(h=.88):
    rod((.01,0,0),(-.083,.022,h),.177,wood,.115)
    for j in range(5):
        a=j*tau/5
        rod((-.047,0,h*.476),(.314*cos(a),.314*sin(a),.027),.119,dark,.034)
    for j in range(11):
        a=j*tau/11
        orb(.269*cos(a),.269*sin(a),.108,.046,.064,rand(.101,.224),choice(leaf),(0,.53,a))
asset('stump')
roots(.372)
cyl(-.083,.022,.386,.143,.027,sand)
loop(-.083,.022,.401,.077,.012,oak)
rod((0,0,.151),(.209,.081,.303),.07,wood,.055)
asset('rocks')
for x,y,s in ((0,0,.472),(.239,-.226,.237),(-.234,.349,.184),(.382,.25,.148)):
    block(x,y,s*.64,s*1.415,s*1.293,s*1.62,choice(['77716a','86796c','a1957e']),s*.399,(rand(-.21,.21),rand(-.51,.43),rand(-.36,.37)))
for col,name in [(olivecols,'bush'),(evergreen,'briar'),(sage,'bloom')]:
    asset(name)
    for x,y,z,w in ((-.054,-.16,.316,.309),(.01,.212,.29,.282),(.218,.081,.231,.251)):
        cluster(x,y,z,w,w*1.297,w*.893,col,9)
    if name=='bloom':
        for j in range(9):
            a=rand(0,6.28)
            orb(.028+.275*cos(a),.28*sin(a),rand(.434,.58),.039,.037,.033,choice([linen,sunny,peach]))
def conifer(x,y,s,p):
    rod((x,y,0),(x,y,s*1.44),s*.126,dark,s*.046)
    for j in range(5):
        a=rand(0,tau)
        z=(.727+j*.36)*s
        w=(.599-j*.087)*s
        cluster(x+cos(a)*.023,y+sin(a)*.035,z,w,w,.594*s,p,11)
    orb(x+.018,y-.019,s*2.382,s*.112,s*.116,s*.327,p[3],(.17,0,0))
asset('cypress');conifer(0,0,1.01,evergreen)
asset('thick');conifer(.219,-.248,.729,emerald);conifer(-.221,.168,.975,evergreen)
asset('wild')
for j in range(5):
    a=tau*j/5
    x,y=.453*cos(a),.431*sin(a)
    rod((0,0,.062),(x,y,.946),.104,dark,.041)
    cluster(x,y,rand(.623,1.167),.585,.528,.557,evergreen,9)
cluster(-.043,.013,1.387,.572,.59,.489,emerald,11)
# 06 · Fruit trees
def broadleaf(palette,scale=1,fruit=None,full=True):
    roots(.89)
    ends=[]
    for j in range(6):
        a=tau*j/6+.33
        x,y=cos(a)*rand(.396,.618)*scale,sin(a)*rand(.44,.601)*scale
        z=(rand(1.42,1.81)+(j%2)*.206)*scale
        mid=(x*.773-.04,y*.756,z*.686)
        rod((-.07,.015,.601),mid,.108,wood,.073)
        rod(mid,(x,y,z),.079,dark,.039)
        cluster(x,y,z,.542*scale,.563*scale,.443*scale,palette,8)
        ends.append((x,y,z))
    cluster(0,-.044,2.06*scale,.686*scale,.697*scale,.556*scale,palette,10)
    if fruit and full:
        for j,(x,y,z) in enumerate(ends):
            for i in range(3):
                a=j*1.55+i*1.68
                X=x+scale*(.302+.28*cos(a));Y=y+scale*(.284+.28*sin(a));Z=z+scale*rand(-.236,.269)
                orb(X,Y,Z,.096,.092,.114 if fruit==plum else .092,fruit)
                orb(X,Y,Z+.087,.027,.026,.027,wood)
                orb(X+.046,Y,Z+.109,.073,.027,.016,palette[4],(0,-.528,a))
for title,cc,color in [('fig',emerald,plum),('olive',olivecols,'35213c'),('pomeg',leaf,red)]:
    for full in (True,False):
        asset(title if full else title+'Bare',title)
        broadleaf(cc,.939,color,full)
for full in (True,False):
    asset('vine' if full else 'vineBare','vino')
    for j in sides:
        rod((.02,.518*j,0),(-.028,.518*j,1.015),.057,wood)
    for z in (.424,.799):
        rod((0,-.613,z),(0,.613,z),.043,birch)
    roots(.62)
    for j in range(-2,3):
        cluster(.01,.241*j,.889,.237,.233,.217,sage,7)
        if full:
            for x,y,z in [(0,-.062,0),(0,.066,0),(.085,0,-.094),(.015,-.003,-.17)]:
                orb(.171+x,j*.241+y,.753+z,.071,.07,.073,'613261')
# 07 · Date palms, canopy variations and empty stalls
for full in (True,False):
    asset('date' if full else 'dateBare','palma')
    for i in range(15):
        h=.069+i*.122
        x=.185*sin(h*1.7)
        cyl(x,0,h,.135-i*.002,.172,wood if i%2==0 else oak,n=12,top=.167-i*.002)
    for j in range(13):
        a=j*2.403
        u=V((cos(a),sin(a),0));v=V((-sin(a),cos(a),0))
        base=V((.038,0,1.794))
        rise=.298+.246*(j%3)
        length=1.16-(j%3)*.144
        pts=[]
        for i in range(12):
            t=i/11
            origin=base+u*(length*t)+V((0,0,rise*(1-(t*1.711-1)**2)-.396*t*t))
            pts.append(origin)
            for sign in sides:
                width=.062+.114*sin(pi*t)
                if i%2==0:
                    p=origin+v*width*sign+u*.065
                    orb(*p,.237-.108*t,.077,.053,choice(emerald[1:]) if j%3==0 else choice(sage[1:]),(0,t*1.15-.32,a+sign*.878))
        line(pts,.025,leaf[2])
    if full:
        for j in range(5):
            a=j*tau/5
            for k in range(8):
                a1=k*tau/6
                orb(.26*cos(a)+.082*cos(a1),.26*sin(a)+.082*sin(a1),1.793-.043*k,.065,.061,.094,choice([peach,sunny,brick]))
asset('oak');broadleaf(sage,.941)
asset('pine');broadleaf(evergreen,.964)
asset('amber');broadleaf(autumn,.934)
asset('elm');broadleaf(emerald,.881)
asset('cedar');conifer(0,0,.918,olivecols)
asset('golden');broadleaf(leaf,.946)
assert len(atlas)==cols*rows
print(atlas,flush=True)
scene.render.filepath=os.path.abspath(argv[0] if argv else "props.png")
if len(argv)>1:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(argv[1]),compress=True)
bpy.ops.render.render(write_still=True)
