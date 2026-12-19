"""Six refugee trail landmarks and street life miniatures. Render from survival/:
blender -b -t 3 --factory-startup -P blender/districts.py -- /tmp/districts.png
magick /tmp/districts.png -quality 95 art/districts.webp
Optional second argument saves editable scene, e.g. /tmp/trail.blend.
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
cols,rows,cell=4,3,5.0
scene.render.resolution_x=cols*400
scene.render.resolution_y=rows*400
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

def drape(fn, u, v, c, thickness=.024):
    verts=[fn(i/u,j/v) for j in range(v+1) for i in range(u+1)]
    faces=[(k,k+1,k+u+2,k+u+1) for j in range(v) for i in range(u) if (k:=j*(u+1)+i)>=0]
    m=bpy.data.meshes.new("Canvas");m.from_pydata(verts,[],faces)
    m.materials.append(material(c))
    for f in m.polygons:f.use_smooth=True
    o=instance(m,(0,0,0))
    if thickness:
        mod=o.modifiers.new(name='Linen',type='SOLIDIFY')
        mod.thickness=thickness
    return o

def torch(x,y,z):
    cyl(x,y,z+.11,.12,.22,bronze,top=.24)
    cyl(x,y,z+.22,.2,.01,choc)
    loop(x,y,z+.217,.235,.025,gold)
    orb(x,y,z+.31,.127,.127,.165,fire)
    for j in range(5):
        orb(x+rand(-.07,.07),y+rand(-.07,.07),z+rand(.34,.39),.054,.05,rand(.1,.2),choice([fire,'ffb238l']),rot=(rand(-.34,.34),.24,0))

def vine(x,y,z,h):
    pts=[(x+.085*sin(9*t/12),y+.043*cos(14*t/12),z-h*t/12) for t in range(13)]
    line(pts,.017,'496224')
    for i,(a,b,d) in enumerate(pts):
        orb(a+(.06 if i%2 else -.06),b,d,.131,.056,.055,choice(leaf),rot=(0,rand(-.7,.7),rand(-.51,.51)))

def pennant(x,y,h,c):
    cyl(x,y,h/2,.044,h,dark)
    orb(x,y,h+.033,.095,.095,.111,gold)
    def flag(u,v):return (x+.115*sin(6*u+v)*u,y+.882*u,h-.12-.484*v+.1*sin(3.8*u))
    drape(flag,18,5,c)
    for t in [.08,.86]:
        drape(lambda u,v:tuple(a+.018 if i==0 else a for i,a in enumerate(flag(u,t+v*.058))),18,2,sand)
    for t in [-.09,-.14]:loop(x,y,h+t,.047,.014,gold)

# Public notice stand: pinned and curling scraps and an open reed pen jar.
asset('00 • Market notices')
for s in sides:
    y=.96*s
    block(0,y,1.22,.154,.154,2.44,dark)
    for i in range(2):block(0,y,.111+i*.191,.52-.08*i,.52-.08*i,.23,stone[i],.04)
    for i in range(3):loop(0,y,1.89+.06*i,.114,.03,linen)
    orb(0,y,2.57,.109,.109,.133,bronze)
    block(.166,y*.87,1.18,.1,.1,1.367,birch)
for i in range(5):
    block(0,0,.89+.253*i,.16,1.875,.244,[wood,oak,wood,wood,oak][i])
for z in [.719,2.063]:block(0,0,z,.295,2.235,.12,dark)
for j in sides:
    block(.246*j,0,2.336,.655,2.69,.144,blue if j>0 else pine,.035,(0,j*.413,0))
    block(.542*j,0,2.197,.118,2.72,.09,gold)
    for i in range(10):
        block(.264*j,-1.305+.284*i,2.424,.629,.039,.044,mint,.012,(0,j*.413,0))
block(0,0,2.513,.124,2.84,.104,bronze)
for i,(y,z,w,h) in enumerate([(-.51,1.62,.425,.57),(.0,1.45,.484,.825),(.517,1.61,.419,.519),(.55,1.11,.384,.321),(-.53,1.122,.473,.317)]):
    drape(lambda u,v:(.139+.035*cos(6*u+2*v)+.042*v*v,y+w*(u-.5)-.054*v,z+h*(.5-v)-.037*u),9,7,[linen,sand,chalk][i%3])
    cyl(.206,y,z+h*.373,.052,.029,red,rotY)
    for j in range(3):block(.201,y-.026,z+h*(.113-.203*j),.008,w*rand(.432,.784),.024,dark)
pitcher(.562,.832,0,.721,blue)
for i in range(6):rod((.572,.833,.398),(.564+rand(-.1,.1),.83+rand(-.16,.16),rand(.833,1.024)),.015,birch)
pennant(-.224,-1.043,3.223,red)

# Merchant's wagon with one detached wheel, hooped canvas and spilled jars.
asset('01 • Merchant wagon')
def wheel(x,y,z,r,flat=False):
    def pt(a,d):return (x+cos(a)*d,y+sin(a)*d if flat else y,z if flat else z+sin(a)*d)
    for j in range(10):rod((x,y,z),pt(j*tau/10,r),.043,birch,top=.034)
    rot=None if flat else rotX
    loop(x,y,z,r-.037,.075,wood,rot)
    loop(x,y,z,r+.029,.023,iron,rot)
    cyl(x,y,z,.148,.249,oak,rot);cyl(x,y,z,.077,.335,iron,rot)
wheel(0,-.797,.646,.596);wheel(.905,1.008,.144,.603,True)
for j in range(7):block(0,(j-3)*.186,.608-j*.04,2.082,.19,.131,oak)
for j in range(3):
    for s in sides:block(0,s*.634,.61-.147*s+.148*j,2.101,.082,.131,wood if j%2 else oak)
for x in [-.94,.94]:
    for s in sides:
        block(x,.693*s,.711-.146*s,.121,.102,.685,dark)
        block(x,.693*s,.92-.146*s,.133,.112,.076,bronze)
for s in sides:rod((-.807,.424*s,.416),(-1.668,.442*s,.081),.065,wood)
def awning(t,v):
    a=t*pi
    return (-1.093+2.161*v,.733*cos(a),.816-.162*cos(a)+1.02*sin(a)+.071*cos(tau*v*2))
for j in range(9):
    drape(lambda u,v:awning(u,(j+v)/9),26,4,[red,linen,red,brick,linen,red,brick,linen,red][j])
for v in [0,.49,1]:line([awning(j/12,v) for j in range(13)],.035,dark)
for i,(x,y,s,c) in enumerate([(.792,-.254,1.12,blue),(1.36,-.46,.884,brick),(1.395,.077,.613,blue)]):pitcher(x,y,.403 if not i else 0,s,c)
for i in range(8):orb(1.223+rand(-.13,.323),rand(-.813,-.521),.124,.108,.082,.093,choice([peach,sunny,red]))
# Former city gate, now broken standing stones.
asset('02 • Watch ruins')
for i in range(3):
    for j in range(3):
        block(.601*(i-1),.846*(j-1),.091,.592,.836,.204,choice(stone),.039)
for s in sides:
    x=-.223;y=s*.82;h=1.272 if s>0 else 2.612
    block(x,y,.351,.85,.852,.304,stone[0],.05)
    for z,r,c in [(.551,.49,sand),(.654,.421,linen),(h,.39,sand),(h+.113,.441,linen)]:cyl(x,y,z,r,.106,c)
    cyl(x,y,(.693+h)/2,.321,h-.693,stone[1],top=.273)
    for i in range(14):
        a=i*tau/14
        rod((x+.323*cos(a),y+.323*sin(a),.66),(x+.272*cos(a),y+.272*sin(a),h),.045,stone[3])
    block(x,y,h+.25,.885,.889,.201,stone[0],.045)
    block(x,y,h+.383,.98,.925,.104,sand,.028)
torch(-.224,.813,1.714)
block(-.221,-.629,3.171,.881,1.463,.253,stone[1],.039)
for y in [-.841,-.626,-.42,-.251,-.08]:vine(.269,y,3.276,rand(.335,1.113))
for j in range(13):
    x=rand(.443,1.112);y=rand(-1.115,.74)
    block(x,y,.168,.288,.373,.323,choice(stone),.053,(rand(-.243,.288),rand(-.412,.232),rand(-1,1)))
vine(.28,.911,1.732,.62)
# Listing fishing boat with patched sail, lines, seats and fishing floats.
asset('03 • Stranded skiff')
def hull(s,u,v):
    t=u*2-1
    return (1.753*t,s*(.352+.374*v)*(1-t*t),.066+.693*v+.229*t*t+.174*t**6+.16*s*v*(1-t*t))
for s in sides:
    for j in range(6):
        drape(lambda u,v:hull(s,u,(j+v*.967)/6),28,2,[dark,wood,oak,blue,blue,linen][j],.052)
    line([hull(s,j/16,1) for j in range(17)],.059,wood)
    for x in (-1.05,-.37,.37,1.05):
        line([hull(s,x/3.506+.5,v/5) for v in range(6)],.041,dark)
block(0,0,.328,2.231,.587,.146,dark)
for x in [-.872,.943]:block(x,0,.651,.283,1.011,.117,oak)
rod((-.052,0,.259),(-.325,0,3.215),.062,oak)
rod((-.225,-.326,2.756),(-.225,1.55,2.414),.047,wood)
def sail(u,v):
    return (-.207+.247*sin(u*pi)*sin(v*pi),-.12+u*(1.543-.159*v),2.75-.264*u-1.486*v+.099*sin(29*u)*v**7+.224*sin(3*u)*v)
for j in range(6):
    drape(lambda u,v:sail((j+u)/6,v),8,16,red if j==4 else [chalk,linen][j%2])
for s in sides:line([(-.296,0,2.993),(s*.852,0,1.801),(s*1.736,0,1.021)],.017,sand)
for i in range(3):loop(.923,0,.764+.041*i,.169,.03,sand)
pitcher(.423,.289,.298,.671)
for j in range(7):
    u=.485+j*.034
    orb(*hull(1,u,.75-.3*sin(j*pi/6)),.084,.091,.091,sunny if j%2 else brick)
asset('04 • Weaver camp')
for s in sides:
    rod((s*1.024,0,0),(s*1.024,0,2.208),.062,wood)
    for j in sides:
        rod((s*1.046,0,1.865),(s*1.186,j*1.418,.056),.021,sand)
        rod((s*1.186,j*1.418,.056),(s*1.186,j*1.45,.238),.049,dark)
    for j in range(13):
        def canvas(u,v):
            t=(v+j)/13
            return ((t-.5)*2.367,s*(.014+1.1*u),1.945-1.858*u-.129*sin(u*pi)-.123*sin(pi*t)+.031*cos(t*44))
        drape(canvas,15,5,mint if j in [2,10] else linen if j in [1,11] else blue)
    drape(lambda u,v:(1.129+.124*cos(5*u)*v,s*(1.1*u+.466*(1-u)*v),1.959*(1-u)*(1-v)+.066),12,8,mint)
rod((-1.363,0,2),(1.364,0,2),.063,oak)
block(.304,0,.028,2.621,1.264,.053,red)
for x in [1.36,1.424,1.531]:block(x,0,.059,.031,1.264,.009,linen)
for i in range(2):cyl(-.31,.011,.224+.294*i,.148,.771,brick if i else sunny,rotX)
pitcher(1.471,-.737,0,1.047,brick)
pitcher(1.286,-1.053,0,.667,linen,wood)
pennant(-1.133,-.429,2.729,red)
asset('05 • Vineyard')
for s in sides:
    for j in sides:
        rod((s*.614,j*1.067,0),(s*.63,j*1.078,2.48),.081,wood)
        for i in range(3):loop(s*.633,j*1.071,2.033+i*.065,.104,.036,sand)
    block(.618*s,0,2.286,.15,2.643,.144,oak)
for i in range(5):block(0,(i-2)*.594,2.394,1.68,.119,.116,birch)
for i in range(25):
    x=rand(-.78,.812);y=rand(-1.23,1.162);z=rand(2.39,2.596)
    for j in range(6):
        orb(x+rand(-.214,.243),y+rand(-.214,.214),z+rand(-.1,.104),rand(.134,.304),.216,.131,choice(leaf),(rand(-1,1),rand(-.8,.8),rand(-.9,.9)))
for i in range(8):
    x=.704 if i<5 else rand(-.633,.401);y=-.916+i*.467 if i<5 else 1.164
    length=rand(.427,1.071)
    vine(x,y,2.542,length)
    for j in range(10):
        a=j*tau/3.44
        orb(x+.061*sin(a)+.074,y+.083*cos(a),2.716-length-.043*j,.082,.083,.086,choice([plum,'4a275b','924474']))
pitcher(.618,.018,0,1.526)
pitcher(.284,.617,0,.807,plum)
for s in sides:
    pts=[(.61+.133*cos(t),1.07*s+.133*sin(t),t*.19) for t in range(14)]
    line(pts,.037,'422321')
# Street corner pottery and flower beds.
def flowers(x,y,z,h,k):
    for i in range(k):
        t=i*2.4;r=rand(.151,.353)
        a=x+cos(t)*r;b=y+sin(t)*r;d=z+rand(h*.57,h)
        rod((x,y,z),(a,b,d),.017,'597735')
        orb((x+a)*.5,(y+b)*.5,(z+d)*.5,.253,.074,.062,choice(leaf),(0,-.714,t))
        c=choice([red,'ca3253','f74436','ffa96d',linen])
        for j in range(5):
            orb(a+.046*cos(j*tau/5),b+.046*sin(j*tau/5),d,.055,.049,.061,c)
        orb(a,b,d+.024,.04,.039,.051,sunny)
asset('06 • Geraniums')
pitcher(0,0,0,1.442,brick,sand)
flowers(0,0,.924,.613,20)
asset('07 • Oil beacon')
block(0,0,.088,.6,.6,.173,stone[2])
for h,r in [(.213,.287),(.328,.252),(1.573,.24),(1.683,.27)]:cyl(0,0,h,r,.108,stone[1])
cyl(0,0,.92,.189,1.274,stone[3],n=10,top=.144)
for z in [.448,1.436]:loop(0,0,z,.186,.033,bronze)
torch(0,0,1.709)
asset('08 • Barley and lentils')
for x,y,z,c in [(-.29,.179,.901,sand),(.31,.1,.735,linen),(.025,-.329,.665,birch)]:
    orb(x,y,z*.424,.321,.293,z*.459,c,n=3)
    cyl(x,y,z*.771,.191,z*.335,c,top=.271)
    loop(x,y,z*.938,.237,.044,c)
    for j in range(49):
        t=j*2.4;r=.027*sqrt(j)
        orb(x+cos(t)*r,y+sin(t)*r,z*.948+.065-.293*r,.04,.039,.035,choice([sunny,oak,sand] if x<0 else [brick,wood,red]))
asset('09 • Wildflowers')
flowers(0,0,.021,.481,11)
flowers(-.318,.141,.018,.59,6)
asset('10 • City standard')
block(0,0,.107,.434,.423,.211,stone[2],.04)
cyl(0,0,1.428,.077,2.572,oak)
rod((0,-.496,2.547),(0,.497,2.547),.043,bronze)
drape(lambda u,v:(.115+.064*sin(8*u+v*2),.766*(u-.5),2.53-1.413*v+.31*abs(2*u-1)*v),15,9,red)
for y in [-.335,.334]:block(.174,y,1.961,.067,.053,1.145,sunny)
block(.213,0,1.961,.059,.326,.326,gold,.012,(pi/4,0,0))
block(.247,0,1.961,.041,.168,.168,red,.012,(pi/4,0,0))
cyl(0,0,2.846,.112,.302,gold,top=.008)
asset('11 • Resting sheep')
for x,y in [(-.339,.257),(-.274,-.304),(.371,.237),(.36,-.269)]:
    cyl(x,y,.142,.084,.279,dark)
orb(0,0,.366,.713,.432,.36,linen,n=3)
for j in range(32):
    t=j*2.4
    a=rand(-.514,.515);b=.301*sin(t);d=.389+.284*cos(t)
    orb(a,b,d,.204,.181,.158,choice([sand,linen,chalk]))
orb(.573,.049,.644,.218,.213,.246,dark)
orb(.761,.112,.567,.177,.169,.173,wood)
for s in sides:
    orb(.571,.049+s*.23,.714,.082,.184,.074,dark,(s*-.49,0,0))
    orb(.709,.049+s*.148,.72,.041,.041,.042,choc)
    loop(.532,.037+s*.191,.777,.138,.051,sand,rotX)
orb(.571,.012,.845,.192,.168,.073,linen)
assert len(atlas)==cols*rows
scene.render.filepath=os.path.abspath(argv[0] if argv else 'districts.png')
if len(argv)>1:bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(argv[1]),compress=True)
bpy.ops.render.render(write_still=True)
