"""Build the Pilgrim & the Night Court sprite sheets in Blender 4.3.
Run with blender -b -t 3 -P actors.py -- output-directory [pilgrim|shade|runner|brute|whisper|town|gear|tools|scene]
See actors.sh for the transfer into the browser build.
"""
import bpy, sys, os, math, json
from math import sin, cos, sqrt, pi, radians
from mathutils import Vector, Matrix
args=sys.argv[sys.argv.index('--')+1:]
out=args[0]; os.makedirs(out,exist_ok=True)
names=args[1:] or ['pilgrim','shade','runner','brute','whisper','town','gear','tools']
test='test' in names
if test: names=['test']
W,H=168,200
M=74
anchor=158
C=8
TAU=2*pi
def V(x,y,z): return Vector((x,y,z))
def T(p): return Matrix.Translation(Vector(p))
def R(axis,a): return Matrix.Rotation(a,4,axis)
unit=Matrix.Identity(4)
def rz(a):return R('Z',a)
def rx(a):return R('X',a)
def ry(a):return R('Y',a)
def color(hex):
    def linear(c): return c/12.92 if c<.04045 else ((c+.055)/1.055)**2.4
    return [linear(int(hex[i:i+2],16)/255) for i in (0,2,4)]+[1]
# All parts of one posed figure are joined into one smooth mesh. One instance per facing.
materials={}
def mat(hex):
    if hex in materials: return materials[hex]
    m=bpy.data.materials.new(hex)
    m.use_nodes=True
    f=m.node_tree.nodes.get('Principled BSDF')
    rgb=color(hex[-6:])
    f.inputs['Base Color'].default_value=rgb
    f.inputs['Roughness'].default_value=.36 if hex[0]=='*' else .71
    f.inputs['Metallic'].default_value=.46 if hex[0]=='*' else 0
    f.inputs['Specular IOR Level'].default_value=.36 if hex[0]=='*' else .21
    if hex[0]=='!':
        f.inputs['Emission Color'].default_value=rgb
        f.inputs['Emission Strength'].default_value=4
    materials[hex]=m
    return m

class Sculpt:
    def __init__(self):self.v=[]; self.f=[]; self.mi=[]; self.mats=[]
    def mesh(self,name):
        me=bpy.data.meshes.new(name)
        me.from_pydata(self.v,[],self.f)
        for m in self.mats:me.materials.append(mat(m))
        me.polygons.foreach_set('material_index',self.mi)
        me.polygons.foreach_set('use_smooth',[True]*len(self.mi))
        me.update()
        return me
    def surface(self,rings,m):
        if m not in self.mats:self.mats.append(m)
        prev=None; start=len(self.v); sides=len(rings[0])
        for ring in rings:
            cur=len(self.v)
            self.v.extend(ring)
            if prev is not None:
                for i in range(sides):
                    j=(i+1)%sides
                    self.f.append((prev+i,prev+j,cur+j,cur+i))
            prev=cur
        self.f.append(tuple(range(start+sides-1,start-1,-1))); self.f.append(tuple(range(cur,cur+sides)))
        self.mi.extend([self.mats.index(m)]*(len(self.f)-len(self.mi)))
def powc(x,k):return (abs(x)**k)*(1 if x>=0 else -1)
def profile(m,part,rows,sides=12,k=1,fold=0,rag=0):
    rings=[]
    for row in rows:
        z,rad,dep,*offs=row; y=offs[0] if offs else 0;x=offs[1] if len(offs)>1 else 0
        ring=[]
        for i in range(sides):
            a=TAU*i/sides
            f=1+fold*sin(a*7+.5*z)
            hem=rag*(sin(11*a)+.5*cos(4*a)) if len(rings)<2 else 0
            ring.append(m@V(x+rad*powc(cos(a),k)*f,y+dep*powc(sin(a),k)*f,z+hem))
        rings.append(ring)
    S.surface(rings,part)
def ball(m,part,p,r,rot=unit,n=12,k=1):
    profile(m@T(p)@rot,part,[(powc(sin(a),k)*r[2],powc(cos(a),k)*r[0],powc(cos(a),k)*r[1]) for a in (-1.52,-1.19,-.70,-.27,.27,.70,1.19,1.52)],n,k)
def block(m,part,p,r,rot=unit):ball(m,part,p,r,rot,12,.42)
def pipe(m,part,a,b,r,rb=None,n=10):
    v=Vector(b)-Vector(a); l=v.length; e=rb if rb!=None else r
    rot=v.to_track_quat('Z','Y').to_matrix().to_4x4()
    profile(m@T(a)@rot,part,[(0,r*.9,r*.9),(.03*l,r,r),(.97*l,e,e),(l,.9*e,.9*e)],n)
def ribbon(m,part,stations):
    rings=[]
    for x,y,z,r,s in stations:
        rings.append([m@V(x+r*cos(i*pi/5),y,z+s*cos(i*pi/5)+.015*sin(i*pi/5)) for i in range(10)])
    S.surface(rings,part)
cloth='F9E6B9'; linen='F2D19A'; skin='C77949'; ear='B75234'; skinlight='E69660'
teal='087A83'; hilite='2BC0BA'; dark='113C4C'; gold='*EFB553'; bronze='*AC6835'
leather='6E3220'; calf='9F512B'; boot='462328'; hair='2B1718'; hair2='431F19'; ink='170F1C'
night='232437'; dusk='454457'; trim='67526A'; black='080715'
def face(m,kind):
    # Stylized swept curls, tapered jaw, sculpted beard and brows.
    profile(m,skinlight,[(-.194,.053,.069,.043),(-.164,.136,.127,.032),(-.09,.187,.177,.022),(-.03,.199,.195,.005),(.121,.191,.174),(.181,.128,.123),(.196,.035,.042)],18,.84)
    for s in [-1,1]:
        ball(m,skinlight,(s*.192,0,-.036),(.04,.03,.061))
        ball(m,ear,(s*.201,.023,-.04),(.023,.012,.035))
        ball(m,ink,(s*.091,.184,-.029),(.023,.013,.031),rz(-s*.27))
        ball(m,'FFDEBB',(s*.092,.195,-.019),(.008,.005,.009),n=6)
        ball(m,hair,(s*.101,.185,.024),(.058,.016,.016),rz(-s*.36)@ry(-s*.18))
        ball(m,'C65334',(s*.116,.162,-.066),(.042,.009,.014),rz(-s*.42),n=8)
    ball(m,skinlight,(0,.198,-.06),(.029,.026,.035))
    ball(m,'69342A',(0,.190,-.107),(.042,.012,.01))
    if kind=='widow':
        profile(m,'344578',[(-.27,.27,.179,-.065),(-.23,.265,.167,-.07),(.05,.224,.189,-.053),(.16,.219,.222,-.01),(.225,.158,.179),(.245,.07,.113)],20,1,.055)
        for s in (-1,1):
            ball(m,'354C7D',(s*.19,.1,-.065),(.058,.09,.24),ry(-s*.21))
            ball(m,'B58D4C',(s*.19,.182,-.064),(.018,.018,.22),ry(-s*.22),8)
        ball(m,'45629A',(0,.093,.144),(.216,.162,.087),ry(-.05))
    else:
        profile(m,hair2,[(-.235,.05,.044,.079),(-.219,.1,.088,.054),(-.162,.159,.146,.03),(-.104,.177,.14,.008),(-.087,.174,.113,-.01)],14,.88)
        for s in [-1,1]:
            ball(m,hair2,(s*.165,.077,-.087),(.037,.059,.092),ry(s*.2))
            ball(m,hair2,(s*.042,.183,-.111),(.06,.02,.02),ry(s*.22))
            ball(m,hair,(s*.186,.076,.052),(.043,.066,.111),ry(-s*.21))
        ball(m,hair,(0,-.029,.091),(.228,.219,.182),n=18)
        for j in range(13):
            a=TAU*j/13
            ball(m,hair if j%3 else hair2,(.175*sin(a),.168*cos(a)-.019,.065+.087*cos(a)+.021*sin(a*3)),(.084,.065,.104+.018*cos(5*a)),rz(-a)@ry(.32)@rx(-.31),n=10)
        for j in range(5):
            ball(m,hair2 if j in (0,3) else hair,(.083*(j-2),.123+.01*cos(j*3),.187-.016*abs(j-2)),(.058,.092,.114-.018*abs(j-2)),ry(-.72)@rx(-.37),12)
        ball(m,hair2,(-.011,.207,.12),(.057,.041,.102),ry(-.83))
        ball(m,hair,(-.075,.204,.115),(.06,.034,.096),ry(-.55))

def hood(m,kind):
    b=kind=='brute'; r=kind=='runner'; w=kind=='whisper'
    line={'brute':'*CD8B63','runner':'B14F2C','shade':'705672','whisper':'9966BF'}[kind]
    base={'brute':'391F29','runner':'342132','shade':'252338','whisper':'221A42'}[kind]
    glow={'brute':'!FF2212','runner':'!FF8309','shade':'!FF123C','whisper':'!BC42FF'}[kind]
    profile(m,base,[(-.24,.226,.155,-.058),(-.18,.244,.184,-.047),(.07,.239,.244,-.018),(.19,.206,.206,-.04),(.245,.153,.162,-.087),(.272,.091,.083,-.14),(.259,.014,.02,-.27)],16,1,.068)
    # Sunken cowl with a bright piped lip and a recessed black mask.
    f=m@T((0,.116,.007))@rx(-1.30)
    profile(f,line,[(-.06,.205,.208),(.077,.219,.218),(.094,.21,.216)],16,1,.033)
    profile(f,black,[(.07,.208,.211),(.104,.199,.204),(.123,.14,.178)],16)
    for s in (-1,1):
        ball(f,glow,(s*.08,.007,.135),(.057,.022,.015),rz(-s*.34),10)
        if b or r:
            ball(f,bronze if b else 'B3927A',(s*.102,.074,.114),(.12,.039,.023),rz(s*.33),10)
            pipe(f,bronze if b else 'B3927A',(s*.157,.066,.131),(s*.121,-.136,.093),.05,.008)
        if b:
            pipe(m,'BAA077',(s*.175,-.06,.12),(s*.312,-.079,.21),.085,.048)
            pipe(m,'F1D291',(s*.312,-.079,.21),(s*.346,-.04,.344),.048,.001)
        if w:
            for j in range(3):
                pipe(m,line,(s*(.062+j*.072),.087,.118),(s*(.08+j*.09),.044,.42-j*.083),.05,.005)
    if w:ball(f,glow,(0,.097,.128),(.014,.04,.008),n=8)
    if r:pipe(f,'D1BB99',(0,.055,.135),(0,-.135,.193),.055,.005)
def body(m,kind,phase,amount,lean):
    bad=kind not in ('pilgrim','widow','injured'); wide=kind=='brute'; w=kind=='whisper'; pilgrim=kind=='pilgrim'
    blouse=night if bad else '385381' if kind=='widow' else cloth
    hem=-.59 if w or kind=='widow' else -.25 if bad else -.167
    hemrad=.33 if bad else .268
    # Quilted tunic, leather straps, metal fastenings, and layered mantle.
    profile(m,blouse,[(hem,hemrad*.97,.21), (hem+.015,hemrad,.216),(.077,.20,.148),(.137,.18,.141),(.337,.24,.161),(.444,.235,.156),(.505,.158,.136)],24,1,.07,.073 if bad else .012)
    if not bad:
        profile(m,calf if pilgrim else linen,[(hem+.02,hemrad,.219), (hem+.043,hemrad,.216)],24,1,.07,.012)
        for s in (-1,1):
            pipe(m,calf,(s*.163,.094,.472), (s*.128,.138,.235),.035,.023)
            pipe(m,leather,(s*.12,.137,.232), (s*.102,.13,.102),.025,.02)
            block(m,gold,(s*.138,.157,.312),(.028,.014,.029))
        pipe(m,leather,(-.16,.12,.393),(.16,.16,.131),.037,.023)
        block(m,calf,(.167,.094,-.016),(.084,.064,.096),ry(-.13))
        block(m,leather,(.167,.126,.016),(.088,.047,.057),ry(-.13))
        ball(m,gold,(.17,.179,.013),(.015,.01,.015),n=8)
    profile(m,leather if not bad else '301E32',[(.04,.208,.155),(.06,.214,.164),(.131,.207,.157),(.142,.20,.15)])
    block(m,gold if not bad else bronze,(0,.168,.09),(.059,.014,.044))
    if bad:
        main='43263B' if wide else '28263D' if not w else '443060'
        trimc='*986E5C' if wide else '514357'
        profile(m,main,[(.233,.32,.237,-.036),(.28,.393,.245,-.012),(.446,.325,.198),(.55,.206,.16)],24,1,.09,.056)
        profile(m,trimc,[(.374,.357,.24),(.395,.364,.248),(.515,.236,.174)],20,1,.065,.016)
        for s in (-1,1):
            if wide:
                for j in range(3):
                    pipe(m,bronze,(s*(.2+j*.032),.017-j*.03,.393),(s*(.29+j*.063),-.09,.685-j*.072),.083,.005)
            for j in range(2):
                ribbon(m,main,[(s*.15,-.105,.446,.093,.01),(s*.22,-.193,.282,.088,.07),(s*(.273+.02*sin(phase)), -.23-.12*j,.05,.078,.029),(s*(.25+.03*cos(phase)),-.36-.12*j-.15*amount,-.32+.2*j+.071*sin(phase+s),.007,.004)])
        block(m,'*837485',(0,.247,.348),(.04,.012,.05),ry(.78))
    else:
        sc=teal if pilgrim else '565C93' if kind=='widow' else 'A94432'
        trimc=hilite if pilgrim else linen
        profile(m,sc,[(.332,.275,.209),(.386,.307,.212),(.462,.288,.213),(.514,.211,.192)],20,1,.04,.016)
        ball(m,sc,(0,.038,.497),(.246,.215,.11),ry(.15),16)
        ball(m,trimc,(.017,.056,.512),(.244,.207,.084),ry(-.208),16)
        ball(m,sc,(0,.048,.525),(.235,.23,.092),ry(-.18),16)
        block(m,gold,(-.194,.161,.388),(.047,.04,.049),ry(.65))
        ball(m,'0BE1CF',(-.193,.193,.393),(.025,.022,.026),n=8)
        if pilgrim:
            for s in (-1,1):
                flap=sin(phase*2+s*.66)
                ribbon(m,sc,[(-.12,-.1,.497,.086,.015),(-.23,-.269,.362,.074,.035),(-.242+s*.056,-.35-.126*amount,.197+.1*amount,.071,.01),(-.268+s*.086+.04*cos(phase),-.42-.324*amount,.067+.27*amount+.09*flap,.054,.015),(-.28+s*.1,-.487-.352*amount,.013+.26*amount+.1*flap,.008,.002)])
            # Day satchel with a rolled blanket on top. Extra expedition pack is an equip overlay.
            q=m@T((0,-.199,.253))
            block(q,leather,(0,0,0),(.166,.094,.178))
            block(q,calf,(0,-.047,-.027),(.148,.078,.119))
            block(q,'C97F44',(0,-.061,.06),(.154,.077,.063))
            pipe(q,linen,(-.202,-.034,.152),(.202,-.034,.152),.076)
            for s in (-1,1):
                block(q,leather,(s*.094,-.138,.011),(.021,.012,.086))
                block(q,gold,(s*.094,-.147,-.017),(.028,.014,.024))
                pipe(q,leather,(s*.099,-.034,.152),(s*.136,-.034,.152),.081)

def limb(a,b): return T(a)@(b-a).to_track_quat('Z','Y').to_matrix().to_4x4(),(b-a).length

def leg(m,kind,s,wave,lift,run,crouch,strike):
    bad=kind not in ('pilgrim','widow','injured')
    top=V(s*.114,0,.01)
    end=V(s*(.127+.067*strike),wave+s*.174*strike,.105+lift-m.translation.z)
    mid=(top+end)*.5
    dv=end-top
    norm=V(0,-dv.z,dv.y).normalized()
    knee=mid+norm*sqrt(max(.0003,.36**2-dv.length_squared*.25))
    pipe(m,dusk if bad else '674138',top,knee,.116,.084)
    pipe(m,night if bad else boot,knee,end,.079,.071)
    f=m@T(end)@rx(-lift*2)
    ball(f,black if bad else boot,(0,.038,-.018),(.084,.154,.078),k=.72)
    block(f,ink,(0,.045,-.075),(.086,.157,.032))
    if not bad:ball(f,calf,(0,.09,-.026),(.083,.101,.047),k=.71)
    for i in (.21,.33,.78):
        pipe(m,'503445' if bad else calf,knee.lerp(end,i),knee.lerp(end,i+.094),.087-i*.007)
    return end
def arm(m,kind,s,angle,spread,bend,swivel):
    bad=kind not in ('pilgrim','widow','injured')
    c=night if bad else '465894' if kind=='widow' else cloth
    q=m@T((s*.221,0,.396))@rz(swivel)@ry(-s*spread)@rx(angle)
    profile(q,c,[(-.281,.094,.09),(-.26,.097,.094),(-.07,.105,.101),(.039,.089,.09),(.065,.054,.049),(.073,.023,.026)],14,1,.05)
    profile(q,bronze if kind=='brute' else dusk if bad else linen,[(-.287,.092,.092),(-.277,.113,.111),(-.209,.11,.109),(-.199,.09,.088)],12,1,.036)
    if bad:
        ball(q,'614454' if kind=='brute' else '39324A',(0,-.004,-.015),(.146,.145,.113),n=10,k=.78)
    el=q@T((0,0,-.248))@rx(bend)
    pipe(el,trim if bad else skinlight,(0,0,0),(0,0,-.25),.069,.048)
    profile(el,ink if bad else leather,[(-.237,.059,.061),(-.208,.066,.065),(-.108,.078,.079),(-.099,.062,.066)])
    for t in (-.223,-.122):
        pipe(el,'6C5263' if bad else gold,(0,0,t),(0,0,t+.022),.077 if t>-.17 else .067)
    hand=el@T((0,0,-.291))
    ball(hand,dusk if bad else skinlight,(0,0,0),(.06,.074,.076),k=.8)
    if bad:
        for j in range(3):
            pipe(hand,'877387',((j-1)*.039,.017,-.036),((j-1)*.053,.074,-.173+.021*abs(j-1)),.023,.003)
    else:ball(hand,skinlight,(-s*.037,.046,.014),(.029,.051,.033),n=8)
    return hand.translation
def pose(kind,action,t):
    bad=kind in ('shade','runner','brute','whisper')
    run=action=='run' or kind=='runner'
    moving=action in ('walk','run','sneak')
    amount=(1 if run else .58 if action=='walk' else .32) if moving else 0
    ph=t*TAU
    act=action in ('use','pray')
    crawl=.159 if action=='sneak' else .194 if act else 0
    stride=(.363 if run else .283 if not bad else .211)*min(1,amount*1.75)
    wave=sin(ph)*stride
    rise=(.23 if run else .138)*min(1,amount*1.75)
    strike=action in ('cut','chop','push','shoot')
    pelvis=.804-.065*(wave/.36)**2+.024*amount*cos(2*ph)-crawl-.066*strike
    if kind=='whisper':pelvis+=.088+.042*cos(ph)
    lean=.046+.15*amount+1.91*crawl+(.168 if bad else 0)
    roll=.064*amount*cos(ph)+(.065 if bad else 0)
    turn=-.247*amount*sin(ph)
    A={}
    for s in (-1,1):
        if bad:A[s]=(.86+.37*sin(ph*s+s*.72),.28,.41+.24*cos(ph),s*.18)
        else:A[s]=(.085-s*.72*sin(ph)*amount,.257,.68+.39*amount,s*.08)
    if strike:
        if action=='cut':
            turn=-.75+1.27*t;lean=.02+.33*sin(t*pi)
            A[1]=(1.276+.528*sin(t*pi),.12,.38,-.19+t*.77)
            A[-1]=(.37-.42*t,.43,.57,.066)
        elif action=='chop':
            turn=-.48+.66*t;lean=-.11+.66*t
            A[1]=(2.86-1.6*t,.06,.31,.27)
            A[-1]=(2.75-1.5*t,.03,.41,-.24)
        elif action=='push':
            lean=.28
            for s in (-1,1):A[s]=(.96+.84*t,.06,1.55*(1-t),.04*s)
        else:
            turn=.16
            A[1]=(1.57,.01,.08,.22)
            A[-1]=(1.19,.052,1.79,-.46)
    if act:
        for s in (-1,1):A[s]=(1.1+.27*sin(ph+s),.044,.63,.35*s) if action=='use' else (1.16,0,1.56,.48*s)
    if action=='hurt':
        lean=-.236; roll=.189
        A[1]=(.45,.28,.04,.04);A[-1]=(.68,.37,.37,-.13)
    if action in ('wind','hit'):
        lean=-.14 if action=='wind' else .55
        for s in (-1,1):A[s]=(2.11,.29,.52,.27*s) if action=='wind' else (1.93,.076,.17,.14*s)
    if action=='fall':
        lean=-1.51*t;pelvis=.77-.537*t
        for s in (-1,1):A[s]=(.24,.69,.02,0)
    base=T((0,0,pelvis))
    for s in (-1,1):
        leg(base,kind,s,wave*s if action!='fall' else .705*t,max(0,cos(ph)*s)*rise if action!='fall' else .04*t,run,crawl,strike)
    top=base@rz(turn)@ry(roll)@rx(-lean)
    if kind=='brute':top=top@Matrix.Diagonal((1.31,1.13,1,1))
    body(top,kind,ph,amount,lean)
    head=top@T((0,.047 if bad else .018,.725))@rx(lean*.64+.103)@rz(-turn*.56)
    if bad:hood(head,kind)
    else:face(head,kind)
    hands=[arm(top,kind,s,*A[s]) for s in (1,-1)]
    return hands+[head.translation,top@V(0,-.277,.25),top@V(0,.164,.229),top@V(0,.17,.088)]
def light(name,loc,power,tint,softness):
    data=bpy.data.lights.new(name,'SUN')
    ob=bpy.data.objects.new(name,data)
    scene.collection.objects.link(ob)
    ob.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    data.energy=power; data.color=color(tint)[:3]; data.angle=radians(softness)
def anim(kind,action,n,loop=False):return [(kind,action,i/(n if loop else max(1,n-1))) for i in range(n)]
def frames(kind):
    if kind=='test':
        return [('pilgrim','idle',0),('pilgrim','run',.24),('pilgrim','cut',.5)]+[(k,'walk',.24) for k in ['shade','runner','whisper','brute']]+[('widow','idle',0)]
    if kind=='pilgrim':
        return (anim(kind,'idle',1)+anim(kind,'walk',12,True)+anim(kind,'run',12,True)+anim(kind,'sneak',8,True)+
                anim(kind,'cut',7)+anim(kind,'chop',6)+anim(kind,'push',3)+anim(kind,'shoot',1)+
                anim(kind,'use',6,True)+anim(kind,'pray',1)+anim(kind,'hurt',1)+anim(kind,'fall',2)[1:])
    if kind=='town':
        return anim('widow','idle',1)+anim('widow','walk',8,True)+anim('injured','fall',2)[1:]
    return (anim(kind,'idle',1)+anim(kind,'walk',10,True)+anim(kind,'wind',1)+anim(kind,'hit',1)+anim(kind,'hurt',1)+anim(kind,'fall',4)[1:])

def gear(i):
    m=unit
    silver='*CADBE1'; steel='*7D96B5'; shade='32546B'
    # Origins are the projected sockets of the posed figure.
    if i==0:
        profile(m,steel,[(.017,.253,.254),(.033,.272,.267),(.117,.26,.26),(.242,.201,.201),(.315,.098,.099),(.333,.013,.013)],20)
        profile(m,gold,[(.017,.269,.268),(.047,.281,.271),(.071,.272,.268)],20)
        profile(m,silver,[(.077,.272,.267),(.143,.256,.253),(.254,.194,.191),(.323,.102,.106),(.343,.023,.032)],20,.92,.033)
        for s in (-1,1):
            block(m,steel,(s*.219,.07,-.038),(.039,.119,.127),ry(-s*.163))
            ball(m,gold,(s*.254,.083,.01),(.024,.055,.048))
        block(m,gold,(0,.261,.078),(.068,.031,.064),ry(pi/4))
        block(m,teal,(0,.291,.078),(.04,.017,.036),ry(pi/4))
        ball(m,'A93532',(0,-.07,.331),(.053,.277,.121),rx(.42),n=14)
        ball(m,'FF8B4E',(0,-.093,.394),(.033,.234,.043),rx(.38))
    elif i==1:
        profile(m,steel,[(-.117,.13,.029),(-.035,.183,.038),(.091,.196,.032),(.115,.17,.021)],12,.56)
        for s in (-1,1):
            ball(m,silver,(s*.079,.023,.064),(.114,.028,.072),ry(-s*.093),k=.73)
            pipe(m,gold,(s*.164,.051,.08),(0,.052,.008),.014,.021)
        for j in range(2):block(m,silver,(0,.027,-.021-.062*j),(.148-.021*j,.019,.029))
        block(m,gold,(0,.061,.043),(.035,.016,.046),ry(.54))
    elif i==2:
        block(m,leather,(0,-.034,-.01),(.233,.14,.211))
        block(m,calf,(0,-.114,-.047),(.214,.086,.121))
        block(m,'BC6F3A',(0,-.159,.067),(.213,.082,.103))
        pipe(m,teal,(-.252,-.081,.205),(.252,-.081,.205),.08)
        for s in (-1,1):
            pipe(m,gold,(s*.141,-.081,.205),(s*.175,-.081,.205),.085)
            block(m,leather,(s*.13,-.239,.012),(.029,.018,.116))
            block(m,gold,(s*.13,-.261,-.02),(.034,.018,.032))
    elif i==3:
        q=m@rz(.827)@rx(-pi/2)
        for j,(r,c) in enumerate([(.337,bronze),(.325,gold),(.281,dark),(.245,teal),(.159,bronze),(.128,gold)]):
            pipe(q,c,(0,0,j*.016-.031),(0,0,j*.016+.025),r,n=24)
        for j in range(10):
            ball(q,silver,(.302*cos(j*pi/5),.302*sin(j*pi/5),.047),(.015,.015,.013),n=6)
        block(q,gold,(0,0,.107),(.032,.236,.014))
        block(q,gold,(0,.057,.107),(.206,.027,.014))
        ball(q,silver,(0,0,.117),(.067,.067,.053))
    elif i==4:
        block(m,gold,(0,.002,0),(.176,.028,.044))
        block(m,bronze,(0,.04,0),(.066,.026,.056),ry(.786))
        block(m,'*FFE78E',(0,.069,0),(.045,.025,.045),ry(.785))
        block(m,'087E7F',(0,.09,0),(.023,.019,.023),ry(.785))
    elif i==5:
        profile(m,bronze,[(-.063,.077,.078),(-.034,.126,.116),(.033,.127,.105),(.06,.086,.079)])
        profile(m,gold,[(.055,.109,.109),(.072,.12,.12)])
        pipe(m,leather,(0,0,.058),(0,0,.115),.034)
    elif i==6:
        pipe(m,leather,(0,0,-.157),(0,0,.278),.043,.061)
        pipe(m,black,(0,0,.234),(0,0,.39),.052,.09)
        for j in range(2):pipe(m,bronze,(0,0,.241+.064*j),(0,0,.274+.064*j),.083)
def handtool(i):
    steel='*A0BFC9'; shine='*D4F8FD'; blade='*566883'; hilt='*D99C43'
    m=rx(-pi/6)
    def shaft(a,b,r,col,r2=None):
        pipe(m,col,(a,0,0),(b,0,0),r,r2)
    def rod(a,b,r,col,r2=None):
        pipe(m,col,(a[0],0,a[1]),(b[0],0,b[1]),r,r2)
    def grip():
        shaft(-.133,.099,.046,leather)
        for x in (-.118,-.08,-.042,.076):
            shaft(x,x+.019,.053,hilt)
    # stick, hammer, axe, staff, sword, ehud, goad, jaw, bow, sling
    if i in (0,1,2,3,6):
        L=[.804,.578,.85,1.015,0,0,1.147][i]
        shaft(-.555 if i in (3,6) else -.145,L,.046,calf,.041)
        grip()
        shaft(L-.162,L-.126,.055,hilt)
        if i==0:
            shaft(.557,.816,.054,'88512A',.076)
            shaft(.65,.678,.072,leather)
            shaft(.695,.727,.072,leather)
            rod((.711,0),(.767,.088),.041,calf,.022)
        if i==1:
            block(m,blade,(.54,0,0),(.077,.073,.184))
            for side in (-1,1):
                block(m,steel,(.54,0,.147*side),(.091,.088,.052))
            shaft(.463,.647,.059,bronze)
            ball(m,gold,(.54,-.067,0),(.03,.021,.034))
        if i==2:
            q=m@T((.744,0,0))
            profile(q,steel,[(-.211,.198,.011),(-.148,.149,.035),(-.036,.084,.068),(.036,.087,.068),(.092,.127,.051),(.115,.128,.049)],14,.49)
            profile(q,shine,[(-.24,.234,.009),(-.179,.187,.021),(-.143,.167,.033)],14,.56)
            block(q,blade,(0,0,.135),(.119,.047,.043))
            block(q,bronze,(0,0,.007),(.063,.079,.089))
            ball(q,gold,(0,-.08,.019),(.04,.016,.04),n=10)
        if i==3:
            last=(1.014,0)
            for j in range(1,12):
                a=j*pi/8.6
                p=(1.014+.102*sin(a),.109*(cos(a)-1))
                rod(last,p,.041,'BE7E42'); last=p
            for t in (.93,.97):shaft(t,t+.026,.05,gold)
            shaft(-.569,-.504,.052,bronze)
        if i==6:
            shaft(1.033,1.165,.063,bronze)
            shaft(1.147,1.324,.067,steel,.001)
            shaft(-.568,-.498,.05,bronze)
    elif i in (4,5):
        holy=i==4;L=1.159 if holy else .607
        q=m@ry(pi*.5)
        profile(q,'*FFE289' if holy else steel,[(.099,.069,.029),(.229,.092,.026),(L*.817,.046,.021),(L,.001,.001)],4)
        profile(q,'!FFE885' if holy else shine,[(.151,.025,.031),(L*.822,.014,.024),(L-.049,.001,.001)],4)
        grip()
        block(m,gold if holy else bronze,(.127,0,0),(.046,.058,.157),ry(.024))
        for s in [-1,1]:
            rod((.124,.111*s),(.18,.184*s),.042,gold,.019)
        ball(m,teal,(.128,-.051,0),(.04,.026,.043))
        ball(m,gold,(-.14,0,0),(.062,.058,.058))
    elif i==7:
        rod((-.114,.004),(.269,-.026),.042,linen,.066)
        rod((.269,-.026),(.6,.013),.076,cloth,.088)
        rod((.6,.007),(.658,-.144),.068,linen,.041)
        ball(m,cloth,(.635,0,.062),(.082,.061,.071))
        for j in range(5):
            x=.235+j*.071
            rod((x,.019),(x+.016,.105+j*.005),.028,'FFFFE5',.021)
    elif i==8:
        for s in [-1,1]:
            last=(0,0)
            for j in range(1,10):
                p=(.261*(cos(.171*j)-1),s*.532*sin(.15*j))
                rod(last,p,.041-.0024*j,calf if j not in (4,5,9) else gold)
                last=p
        rod((0,-.106),(0,.106),.056,leather)
        rod((last[0],-.516),(last[0],.516),.011,cloth)
    else:
        for s in (-1,1):rod((0,0),(.401,s*.051),.019,leather)
        ball(m,calf,(.424,0,0),(.096,.058,.066))
        ball(m,'817579',(.421,-.029,.03),(.066,.055,.068))

for name in names:
    W,H,M,anchor,C=168,200,74,158,8
    bpy.ops.wm.read_factory_settings(use_empty=True); materials.clear()
    scene=bpy.context.scene; scene.render.engine='CYCLES'
    scene.cycles.samples=6 if test else 14
    scene.cycles.max_bounces=1;scene.cycles.use_denoising=False
    scene.cycles.use_adaptive_sampling=False
    scene.cycles.use_light_tree=False
    scene.render.film_transparent=True
    scene.view_settings.view_transform='Khronos PBR Neutral'
    scene.view_settings.exposure=-.13
    scene.world=bpy.data.worlds.new('Skylight'); scene.world.use_nodes=True
    bg=scene.world.node_tree.nodes.get('Background')
    bg.inputs['Color'].default_value=color('CBD7FF')
    bg.inputs['Strength'].default_value=.85
    light('Sunset',(-.76,-.57,1),3.9,'FFE6C5',22)
    light('Skylight',(.3,-.68,.76),1.2,'D8E4FF',28)
    light('Edge',(.48,.994,.65),5,'FFD288',17)
    if name=='scene':
        # A compact, editable contact sheet; meshes have disconnected components
        # for selecting garments and accessories via Select Linked in Edit Mode.
        cast=[('pilgrim','idle',0),('widow','idle',0),('injured','hurt',0),('shade','walk',.2),
              ('runner','walk',.25),('brute','wind',0),('whisper','idle',0)]
        for i,(role,motion,phase) in enumerate(cast):
            S=Sculpt();pose(role,motion,phase)
            ob=bpy.data.objects.new(role,S.mesh(role))
            scene.collection.objects.link(ob)
            ob.matrix_world=T(((i-3)*1.42,0,0))@rz(pi-.42)
        for i,item in enumerate(['stick','hammer','axe','staff','sword','ehud','goad','jaw','bow','sling']):
            S=Sculpt();handtool(i)
            ob=bpy.data.objects.new(item,S.mesh(item))
            scene.collection.objects.link(ob)
            ob.matrix_world=T(((i%5-2)*2.2-.39,-1.5-i//5*.9,.14))@rx(-pi/3)
        for i,item in enumerate(['helmet','breastplate','pack','shield','belt','lamp','torch']):
            S=Sculpt();gear(i)
            ob=bpy.data.objects.new(item,S.mesh(item))
            scene.collection.objects.link(ob)
            ob.matrix_world=T(((i-3)*1.223,3.62,.48))@rz(pi-.57)
        camera=bpy.data.cameras.new('Ensemble')
        camera.type='ORTHO';camera.clip_end=500;camera.ortho_scale=11.5
        cam=bpy.data.objects.new('Camera',camera);scene.collection.objects.link(cam);scene.camera=cam
        cam.location=V(0,-cos(pi/6),sin(pi/6))*24+V(0,0,.65)
        cam.rotation_euler=(pi/3,0,0)
        scene.render.resolution_percentage=100
        scene.render.resolution_x=1920;scene.render.resolution_y=816
        scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
        scene.name='The Pilgrim and the Night Court'
        for screen in bpy.data.screens:
            for area in screen.areas:
                if area.type=='VIEW_3D':
                    view=area.spaces.active
                    view.region_3d.view_perspective='CAMERA'
                    view.overlay.show_overlays=False
                    view.shading.color_type='MATERIAL'
        for material in materials.values():
            material.diffuse_color=color(material.name[-6:])
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'actors.blend'),compress=True)
        continue
    specs=frames(name)
    if name=='gear':
        W=H=104; anchor=52; M=92
        specs=[('gear','gear',i) for i in range(7)]
    if name=='tools':
        W,H,M,anchor,C=224,128,104,64,5
        specs=[('tools','tools',i) for i in range(2)]
    rows=len(specs); hw=W/M; hh=H/M
    anchors=[]
    for row,params in enumerate(specs):
        if name=='tools':
            for col in range(C):
                S=Sculpt()
                handtool(row*C+col)
                ob=bpy.data.objects.new('tool',S.mesh('tool'))
                scene.collection.objects.link(ob)
                ob.matrix_world=T(((col-2)*hw-(W/2-70)/M,((rows*.5-row)-anchor/H)*hh*2,0))
            continue
        S=Sculpt()
        points=gear(row) if name=="gear" else pose(*params)
        if name=='pilgrim':anchors.append([round(v*1000) for p in points for v in p])
        mesh=S.mesh('_'.join((params[0],params[1],str(row))))
        for col in range(8):
            ob=bpy.data.objects.new(mesh.name+'_%02d'%col,mesh)
            scene.collection.objects.link(ob)
            ob.matrix_world=T(((col-3.5)*hw,((rows*.5-row)-anchor/H)*hh*2,0))@rz(pi-col*pi/4)
    camera=bpy.data.cameras.new('Iso')
    camera.type='ORTHO';camera.clip_end=500;camera.ortho_scale=max(C*hw,rows*hh)
    cam=bpy.data.objects.new('Camera',camera);scene.collection.objects.link(cam);scene.camera=cam
    cam.location=V(0,-cos(pi/6),sin(pi/6))*220
    cam.rotation_euler=(pi/3,0,0)
    scene.render.resolution_percentage=100
    scene.render.resolution_x=C*W;scene.render.resolution_y=rows*H
    scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
    scene.render.filepath=os.path.join(out,'actors-'+name+'.png')
    if anchors:
        with open(os.path.join(out,'actors-pins.json'),'w') as f:json.dump(anchors,f,separators=(',',':'))
    bpy.ops.render.render(write_still=True)
