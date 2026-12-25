"""Build Acts - Pilgrims and Pursuers sprite sheets in Blender 4.3.
Run with blender -b -t 3 -P actors.py -- output-directory [pilgrim|tunic|cloak|legion|informer|shade|runner|brute|whisper|town|gear|tools|scene]
The same garments also have a -more sheet, and legion and informer a -fall sheet.
See actors.sh for the transfer into the browser build.
"""
import bpy, sys, os, math, json
from math import sin, cos, sqrt, pi, radians
from mathutils import Vector, Matrix
args=sys.argv[sys.argv.index('--')+1:]
out=args[0]; os.makedirs(out,exist_ok=True)
names=args[1:] or ['pilgrim','tunic','cloak','legion','informer','shade','runner','brute','whisper','town','gear','tools',
    'pilgrim-more','tunic-more','cloak-more','pilgrim-arms','tunic-arms','cloak-arms','legion-fall','informer-fall']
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
# Weathered wool, bleached linen, sun-darkened skin and verdigris.
cloth='BAAC92'; linen='88755C'; skin='A66A4F'; ear='864D39'; skinlight='C78F69'
teal='66513D'; hilite='8C7151'; dark='282A28'; gold='*AE8C58'; bronze='*70513D'
leather='493426'; calf='7B5537'; boot='372F2A'; hair='201B17'; hair2='332720'; ink='161617'
night='3A3B38'; dusk='4A463F'; trim='958372'; black='0F0F10'

def face(m,kind):
    # 24 cm crown to chin. Offset cheekbones, angled brows and a defined nose.
    dead=kind in ('shade','runner','brute','whisper')
    woman=kind in ('widow','whisper')
    scalp='3D372C' if dead else hair
    cheek='8C8771' if dead else skinlight
    brow='574B46' if dead else skin
    # Skull, jaw, ears and deep orbital sockets.
    profile(m,cheek,[(-.109,.028,.039,.037),(-.092,.058,.063,.025),(-.062,.071,.082,.01),(-.027,.078,.093,.003),(.023,.079,.099),(.078,.073,.085,-.007),(.101,.056,.074,-.012),(.119,.02,.033,-.017)],16,.88)
    for s in (-1,1):
        ball(m,brow,(s*.077,-.005,-.022),(.015,.013,.026),n=8)
        ball(m,brow,(s*.036,.084,-.012),(.032,.014,.018),rz(-s*.4))
        ball(m,'241817' if dead else '372623',(s*.035,.092,-.008),(.018,.008,.008),rz(-s*.43),n=8)
        ball(m,scalp,(s*.035,.090,.011),(.032,.011,.008),rz(-s*.38)@ry(-s*.14))
        if dead:ball(m,'BEA38C',(s*.035,.099,-.009),(.006,.004,.005),n=6)
    profile(m,cheek,[(-.051,.013,.012,.092),(-.045,.017,.019,.098),(-.033,.012,.016,.097),(.013,.009,.01,.089)],10)
    ball(m,'472F28' if not dead else '20191A',(0,.087,-.067),(.024,.005,.012 if dead else .004),n=8)
    if dead:
        for s in [-1,1]:
            ball(m,'582E23',(s*.039,.069,-.071),(.015,.008,.022),ry(s*.4),n=8)
        pipe(m,'50211D',(-.006,.085,-.075),(-.017,.067,-.116),.008,.002)
    if woman:
        col='4E4740' if dead else '4E5A5A'
        profile(m,col,[(-.228,.15,.091,-.065),(-.19,.134,.1,-.066),(.018,.107,.094,-.033),(.088,.099,.115,-.015),(.133,.069,.084),(.143,.028,.041)],20,1,.055,.013 if dead else .004)
        for s in (-1,1):
            ball(m,col,(s*.091,.044,-.044),(.027,.047,.134),ry(-s*.14))
            pipe(m,'74685A' if dead else '9F8F6E',(s*.08,.081,.034),(s*.122,.071,-.191),.01,.014)
        ball(m,col,(0,.056,.085),(.1,.065,.047),ry(-.13),n=14)
    else:
        if not dead:
            profile(m,hair2,[(-.123,.031,.034,.052),(-.113,.051,.049,.043),(-.083,.072,.062,.026),(-.065,.076,.061,.015),(-.042,.07,.044,-.002)],14,.84)
            for s in [-1,1]:
                ball(m,hair2,(s*.068,.038,-.05),(.015,.031,.046),ry(s*.23))
                ball(m,hair2,(s*.022,.088,-.065),(.028,.009,.008),ry(s*.19))
                ball(m,hair,(s*.076,.036,.012),(.014,.026,.049),ry(-s*.12))
        # A retreating hairline distinguishes the sick from the living.
        ball(m,scalp,(0,-.024,.052),(.086,.105,.083),n=16)
        for j in range(14):
            a=TAU*j/14; f=cos(a)
            if dead and f>.31:continue
            ball(m,scalp if j%3 else '43382E',(.074*sin(a),.087*f-.013,.025+.044*f+.008*sin(a*3)),(.026,.023,.062+.015*cos(5*a)),rz(-a)@ry(.21)@rx(-.21),n=8)
        if not dead:
            for j in range(5):
                ball(m,hair2 if j in (0,3) else hair,(.031*(j-2),.053+.006*cos(j*3),.089-.008*abs(j-2)),(.026,.041,.054-.011*abs(j-2)),ry(-.9)@rx(-.36),10)
            for j in (-1,0,1):
                ball(m,hair,(-.035+.026*j,.091,.062+.011*j),(.023,.017,.042),ry(-.65),8)

# Each spirit has its own jaw, horn silhouette and shoulder growths.
cinder={'shade':'2E2930','runner':'762C23','brute':'3C2823','whisper':'7A7770'}
coal={'shade':'211F24','runner':'491C1A','brute':'282225','whisper':'45454E'}
def horn(m,pts,colors):
    for i,(a,b) in enumerate(zip(pts,pts[1:])):
        pipe(m,colors[min(i,len(colors)-1)],a[:3],b[:3],a[3],b[3],n=8)
        if i:ball(m,colors[min(i,len(colors)-1)],a[:3],(a[3],a[3],a[3]),n=8)
def hood(m,kind):
    large=kind=='brute'; thin=kind=='whisper'; fast=kind=='runner'
    m=m@Matrix.Diagonal((1.45 if large else 1.21,1.106,1.18,1))
    d=cinder[kind]; bone='AA8968' if not thin else 'D3CFC5'
    flame='!FF3409' if not thin else '!C9D7EF'
    profile(m,d,[(-.116,.027,.032,.061),(-.094,.056,.055,.048),(-.061,.071,.074,.039),(-.034,.091,.099,.004),(.022,.094,.11),(.079,.092,.084,-.011),(.117,.076,.061,-.027),(.143,.034,.042,-.058)],16,.84,.042)
    ball(m,'160E0C',(0,.102,-.066),(.048,.015,.039),n=10)
    for i in (-1,0,1):
        pipe(m,bone,(.026*i,.119,-.044),(.027*i,.119,-.07-.008*abs(i)),.009,.002)
    for x in (-1,1):
        ball(m,black,(x*.036,.097,-.002),(.044,.021,.026),rz(-x*.41)@ry(-x*.31))
        ball(m,flame,(x*.041,.112,-.007),(.032,.011,.013),rz(-x*.39)@ry(-x*.42))
        pipe(m,d,(x*.006,.122,.013),(x*.095,.042,.051),.024,.031)
        pipe(m,d,(x*.077,.061,-.028),(x*.052,.106,-.094),.018,.009)
        pipe(m,bone,(x*.042,.103,-.092),(x*.058,.13,-.042),.015,.002)
        if large:pts=[(.061,0,.069,.069),(.151,.022,.052,.063),(.229,.049,.088,.052),(.269,.063,.164,.029),(.254,.106,.246,.003)]
        elif thin:pts=[(.068,0,.066,.04),(.106,-.034,.117,.034),(.114,-.087,.188,.027),(.089,-.057,.303,.003)]
        elif fast:pts=[(.064,.014,.069,.044),(.113,-.039,.096,.041),(.134,-.158,.121,.031),(.117,-.269,.169,.003)]
        else:pts=[(.056,.011,.076,.049),(.113,.015,.105,.043),(.16,-.031,.176,.031),(.146,-.074,.253,.004)]
        horn(m,[(x*a,b,c,r) for a,b,c,r in pts],['4F392D','79513B',bone,'C4AC86'])
        pipe(m,d,(x*.064,.022,.03),(x*.18,-.042,.068),.024,.002)
    if thin:
        for i in range(-3,4):
            ribbon(m,'7B7976',[(.02*i,-.083,.065,.021,.004),(.038*i,-.09,-.088,.021,.012),(.041*i,-.163,-.218+.053*sin(i),.015,.006),(.046*i,-.22,-.31+.031*cos(i),.004,.003)])
def robe(m,kind,ph,amount,lean):
    # A linen garment tied with cord. The dyed tunic has two woven clavi.
    # The mantle is joined across the back and pinned at the right collar.
    cloak=kind=='cloak'; plain=kind=='pilgrim'
    fabric={'pilgrim':'F7F5E9','tunic':'426079','cloak':'B7A57B'}[kind]
    hem=-.35 if plain else -.266
    profile(m,fabric,[(hem,.294,.22),(hem+.04,.294,.22),(.051,.216,.163),(.115,.205,.156),(.182,.208,.166),(.311,.246,.178),(.442,.269,.162),(.498,.205,.146),(.542,.116,.09)],32,.89,.06,.012)
    profile(m,'D7CBB6' if plain else 'CFAD7E',[(hem+.021,.297,.223),(hem+.039,.298,.222)],32,.89,.059,.012)
    profile(m,'D8CFB8' if plain else 'AE8656',[(.50,.175,.144),(.522,.149,.131),(.543,.102,.095)],18,.93,.043)
    profile(m,linen if plain else leather,[(.055,.212,.174),(.067,.216,.177),(.093 if plain else .124,.217,.176)],28)
    for i in (1,-1):
        if plain:
            # Two strands of knotted hemp.
            pipe(m,'98866C',(.087,.171,.069),(.09+.024*i,.21,-.119+.038*i),.013,.009)
        else:
            ribbon(m,'D6B77D',[(i*.134,.141,.486,.023,.002),(i*.124,.175,.367,.021,.006),(i*.102,.167,.155,.019,.005)])
            ribbon(m,'C5A06B',[(i*.104,.174,.05,.018,.002),(i*.139,.198,hem+.03,.022,.006)])
    if plain:
        ball(m,'A68F6C',(.09,.167,.084),(.034,.022,.03))
        return
    block(m,gold,(0,.186,.091),(.048,.013,.035))
    block(m,calf,(.17,.131,.012),(.078,.055,.084))
    block(m,leather,(.17,.158,.045),(.079,.042,.038))
    ball(m,gold,(.17,.201,.03),(.017,.009,.016),n=8)
    if cloak:
        wine='792F27'; red='973F32'
        # Pleats and wind lift in the mantle's trailing edge.
        drift=.086*amount*cos(ph)
        lift=min(.24,.137*amount+.3*abs(lean))
        profile(m,wine,[(-.65+lift,.368,.081,-.263-lift,drift),(-.575+lift,.359,.086,-.258-lift,drift),(-.14,.29,.087,-.22-lift*.3),(.21,.27,.082,-.176),(.46,.318,.12,-.115),(.545,.156,.068,-.085)],32,.75,.125,.022)
        profile(m,red,[(.351,.292,.193),(.413,.316,.211),(.482,.28,.204),(.551,.162,.146)],30,.91,.071,.032)
        ball(m,wine,(0,.015,.513),(.191,.166,.065),ry(.14))
        ball(m,red,(0,.018,.541),(.162,.138,.052),ry(-.19))
        ribbon(m,wine,[(-.207,.138,.468,.08,.034),(-.176,.203,.326,.066,.013),(-.134,.199,.23,.051,.014),(-.129+drift,.186,.116,.031,.01)])
        ball(m,gold,(-.173,.193,.431),(.043,.026,.044))
        ball(m,bronze,(-.173,.21,.431),(.026,.016,.024))
def body(m,kind,phase,amount,lean):
    if kind in ('pilgrim','tunic','cloak'):return robe(m,kind,phase,amount,lean)
    bad=kind not in ('pilgrim','widow','injured','tunic','cloak','legion','informer'); wide=kind=='brute'; w=kind=='whisper'
    blouse={'shade':'26212B','brute':'392A23','runner':'60251F','whisper':'585963','widow':'455654','informer':'4A3F52'}.get(kind,cloth)
    hem=-.65 if w or kind=='widow' else -.31 if bad else -.23
    # Pull the robe clear of the feet as the knees bend in cover.
    tuck=max(0,lean-.14) if kind=='widow' else 0
    hem+=tuck*.52
    hemrad=.32 if w or wide else .282+.115*tuck
    # Quilted tunic, leather straps, metal fastenings, and layered mantle.
    profile(m,blouse,[(hem,hemrad*.97,.21), (hem+.015,hemrad,.216),(.077,.20,.148),(.137,.18,.141),(.337,.24,.161),(.444,.235,.156),(.505,.158,.136)],24,1,.091,.109 if bad else .016)
    if not bad:
        profile(m,linen,[(hem+.02,hemrad,.219), (hem+.043,hemrad,.216)],24,1,.07,.012)
        for s in (-1,1):
            pipe(m,calf,(s*.163,.094,.472), (s*.128,.138,.235),.035,.023)
            pipe(m,leather,(s*.12,.137,.232), (s*.102,.13,.102),.025,.02)
            block(m,gold,(s*.138,.157,.312),(.028,.014,.029))
        pipe(m,leather,(-.16,.12,.393),(.16,.16,.131),.037,.023)
        block(m,calf,(.167,.094,-.016),(.084,.064,.096),ry(-.13))
        block(m,leather,(.167,.126,.016),(.088,.047,.057),ry(-.13))
        ball(m,gold,(.17,.179,.013),(.015,.01,.015),n=8)
    profile(m,leather if not bad else '322920',[(.04,.208,.155),(.06,.214,.164),(.131,.207,.157),(.142,.20,.15)])
    block(m,gold if not bad else bronze,(0,.168,.09),(.059,.014,.044))
    if bad:
        main=coal[kind]
        # Spine plates and swept torn membranes on the shoulder blades.
        for v in (-1,1):
            for j in range(3):
                root=(v*(.145+.05*j),-.054,.478-.027*j)
                tip=(v*(.207+.082*j),-.146-.24*amount,.613-.059*j)
                pipe(m,cinder[kind],root,tip,.059,.005)
            outer=.51 if kind=='shade' else .46 if kind=='whisper' else .35
            for j in range(4):
                y=-.37-.033*j-.09*amount
                z=-.013-.093*j+.055*cos(phase+v)
                ribbon(m,main,[(v*.17,-.11,.321,.092,.036),(v*(outer-.084*j),-.24,.483-.069*j,.09,.066),(v*(outer+.019-.061*j),y+.11,.19-.098*j,.063,.062),(v*(outer-.016-.03*j),y,z,.003,.02)])
            for j in range(3):
                pipe(m,cinder[kind],(v*.031,.202,.419-.084*j),(v*.207,.122,.354-.077*j),.027,.018)
        # Ragged diagonal layers expose the remains of a belt beneath them.
        profile(m,main,[(.272,.245,.174),(.362,.258,.186),(.483,.231,.168),(.557,.138,.112)],22,1,.089,.058)
        pipe(m,'241F1D',(-.177,.121,.46),(.128,.154,.134),.037,.024)
        for s in (-1,1):
            for j in range(3):
                k=.19+.024*j
                ribbon(m,main,[(s*.136,-.083,.438,.081,.01),(s*.173,-.16,.227,.07,.03),(s*k,-.16-.03*j,-.07,.057,.029),(s*(k+.025*cos(phase)), -.22-.05*j-.11*amount,-.41+.074*j+.061*sin(phase+s),.006,.004)])
        for j in range(5):
            x=.117*sin(j*1.32)
            ball(m,'432520',(x,.163-.018*abs(sin(j*1.32)),.24+.094*sin(j*2.17)),(.014+.013*cos(j*2),.013,.067),ry(.21*sin(j)),n=8)
        if wide:
            for j in range(3):
                profile(m,'*5D5349',[(.202+.08*j,.262,.195),(.26+.08*j,.27,.198)],10,.84,.03,.003)
            pipe(m,'261915',(-.171,.153,.37),(.127,.184,.102),.042,.032)
    else:
        sc='545D5A' if kind=='widow' else '3B3146' if kind=='informer' else '69413A'
        profile(m,sc,[(.397,.244,.16),(.434,.257,.166),(.477,.235,.159),(.537,.138,.114)],20,1,.04,.012)
        ball(m,sc,(0,.014,.511),(.164,.145,.062),ry(.15),16)
        ball(m,hilite,(.012,.038,.528),(.15,.131,.047),ry(-.208),16)
        ball(m,sc,(0,.029,.547),(.142,.132,.046),ry(-.18),16)
        block(m,gold,(-.159,.129,.435),(.025,.022,.027),ry(.57))

def leg(m,kind,s,wave,lift,run,crouch,strike,side=None):
    bad=kind not in ('pilgrim','widow','injured','tunic','cloak','legion','informer')
    top=V(s*.099,0,.01)
    end=V(s*(.104+.072*strike),wave+s*.174*strike,.105+lift-m.translation.z)
    # Lateral steps keep the feet on their own side of the centreline.
    if side!=None:
        end.x=s*(.168+.111*sin(side))
        end.y=.086*s+.023*cos(side)
    mid=(top+end)*.5
    dv=end-top
    norm=V(0,-dv.z,dv.y).normalized()
    knee=mid+norm*sqrt(max(.0003,.403**2-dv.length_squared*.25))
    if kind in ('pilgrim','tunic','cloak','legion'):
        # An inner fold covers the raised thigh as each knee advances.
        lining={'pilgrim':'EAE7DB','tunic':'395169','cloak':'A89569','legion':'84271D'}[kind]
        pipe(m,lining,top,top.lerp(knee,.84),.094,.081)
        pipe(m,skinlight,top.lerp(knee,.84),knee,.074,.069)
        pipe(m,skinlight,knee,end,.067,.049)
        f=m@T(end)@rx(-lift*2)
        ball(f,skinlight,(0,.041,-.032),(.058,.131,.052),k=.83)
        block(f,boot,(0,.041,-.085),(.065,.141,.019))
        for x in [-1,1]:
            pipe(f,leather,(x*.051,.082,-.071),(-x*.016,-.026,.012),.021)
        pipe(f,calf,(-.054,.106,-.033),(.054,.106,-.033),.023)
        for a in (.58,.72,.84):
            pipe(m,leather,knee.lerp(end,a),knee.lerp(end,a+.063),.071-.011*a)
        return end
    pipe(m,coal[kind] if bad else '50463B' ,top,knee,.092,.071)
    pipe(m,night if bad else boot,knee,end,.067,.052)
    f=m@T(end)@rx(-lift*2)
    ball(f,black if bad else boot,(0,.038,-.018),(.062,.134,.068),k=.72)
    block(f,ink,(0,.045,-.075),(.064,.138,.03))
    if not bad:ball(f,calf,(0,.09,-.026),(.063,.086,.045),k=.71)
    for i in (.33,.44,.78):
        pipe(m,'423D36' if bad else calf,knee.lerp(end,i),knee.lerp(end,i+.094),.071-i*.012)
    return end
def arm(m,kind,s,angle,spread,bend,swivel):
    bad=kind not in ('pilgrim','widow','injured','tunic','cloak','legion','informer')
    c=cinder[kind] if bad else {'pilgrim':'F7F5E9','tunic':'426079','cloak':'B7A57B','widow':'465859','informer':'574B60'}.get(kind,cloth)
    q=m@T((s*.211,0,.411))@rz(swivel)@ry(-s*spread)@rx(angle)@Matrix.Diagonal((.80,.80,1.064,1))
    profile(q,c,[(-.281,.094,.09),(-.26,.097,.094),(-.07,.105,.101),(.039,.089,.09),(.065,.054,.049),(.073,.023,.026)],14,1,.05)
    profile(q,bronze if kind=='brute' else dusk if bad else 'ECE5D5' if kind=='pilgrim' else linen,[(-.287,.092,.092),(-.277,.113,.111),(-.209,.11,.109),(-.199,.09,.088)],12,1,.036)
    if bad:
        ball(q,'4F4236' if kind=='brute' else '3D3C36',(0,-.004,-.015),(.106,.108,.09),n=10,k=.78)
    el=q@T((0,0,-.248))@rx(bend)
    pipe(el,cinder[kind] if bad else skinlight,(0,0,0),(0,0,-.25),.069,.048)
    if kind!='pilgrim':
        profile(el,ink if bad else leather,[(-.237,.059,.061),(-.208,.066,.065),(-.108,.078,.079),(-.099,.062,.066)])
        for t in (-.223,-.122):
            pipe(el,'5D5448' if bad else gold,(0,0,t),(0,0,t+.022),.077 if t>-.17 else .067)
    hand=el@T((0,0,-.291))@Matrix.Diagonal((1,1,.83,1))
    ball(hand,cinder[kind] if bad else skinlight,(0,0,0),(.054,.069,.079),k=.8)
    if bad:
        for j in range(3):
            horn(hand,[((j-1)*.031,.016,-.026,.019),((j-1)*.054,.036,-.104,.014),((j-1)*.061,.082,-.167+.021*abs(j-1),.002)],['A28A65','C6AC87'])
    else:ball(hand,skinlight,(-s*.037,.046,.014),(.029,.051,.033),n=8)
    return hand.translation
def legionary(m,head,action,ph,t,amount,limbs=None):
    # Foot soldier in iron shoulder plates, short madder tunic and a
    # bronze-trimmed helmet with neck guard and cheek plates.
    red='932D21'; iron='*66645D'; rim='*BD9A59'; bright='*A3A29C'
    profile(m,red,[(-.301,.294,.228),(-.271,.294,.225),(.069,.211,.169),(.412,.251,.172),(.508,.179,.146)],28,.96,.071,.017)
    for i in range(-7,8):
        a=i*pi/8
        q=m@rz(a)
        block(q,calf if i%2 else leather,(0,.202,-.066),(.042,.023,.125),rx(.126))
        ball(q,rim,(0,.236,-.154),(.018,.013,.016))
    for j in range(6):
        r=.211+.011*j
        profile(m,iron,[(.088+.058*j,r,.191),(.154+.058*j,r+.003,.193)],18,.81)
        profile(m,bright,[(.09+.058*j,r+.003,.194),(.102+.058*j,r+.004,.195)],18,.81)
    for v in (-1,1):
        pipe(m,leather,(v*.111,.162,.476),(v*.085,.198,.249),.023,.019)
        ball(m,rim,(v*.104,.196,.39),(.027,.016,.027))
    profile(m,leather,[(.031,.231,.192),(.102,.236,.196)],18,.83)
    block(m,rim,(0,.198,.064),(.053,.021,.039))
    profile(m,red,[(.428,.26,.18),(.477,.266,.185),(.535,.155,.14)],19,.92,.05,.012)
    ball(m,red,(0,.014,.526),(.16,.15,.063))
    ribbon(m,red,[(-.169,.159,.45,.06,.02),(-.102,.223,.35,.056,.01),(-.18,.21,.251,.04,.01)])
    # The long curved shield is slung over the back, the empty sheath hangs
    # on the right hip below the sword arm.
    q=m@T((0,-.232,.12))
    for i in range(-4,5):
        a=i*.21
        block(q,'8E2A20' if i%2 else 'A3352A',(.262*sin(a)/.75,-.075*cos(a)+.05,0),(.04,.021,.4),rz(a*.8))
    for z in (-.4,.4):
        for i in range(-4,5):
            a=i*.21;ball(q,rim,(.262*sin(a)/.75,-.079*cos(a)+.05,z),(.038,.024,.021))
    ball(q,rim,(0,-.055,0),(.085,.052,.092))
    for v in (-1,1):
        pipe(q,rim,(0,-.052,v*.09),(0,-.052,v*.31),.019,.007)
        pipe(q,rim,(v*.07,-.05,0),(v*.21,-.022,0),.017,.007)
    pipe(m,leather,(.243,.05,.03),(.262,-.09,-.29),.043,.034)
    for t in (.08,.5,.95):
        p=V(.243,.05,.03).lerp(V(.262,-.09,-.29),t);ball(m,rim,p,(.047,.047,.02))
    face(head,'legion')
    profile(head,iron,[(.029,.113,.128),(.059,.114,.129),(.124,.088,.101),(.161,.037,.052),(.166,.01,.012)],18,.94)
    profile(head,rim,[(.022,.114,.13),(.034,.125,.139),(.052,.119,.132)],18)
    block(head,iron,(0,-.119,.007),(.132,.061,.032),rx(.28))
    block(head,rim,(0,.094,.037),(.104,.055,.012),rx(.081))
    for v in (-1,1):
        block(head,iron,(v*.078,.058,-.053),(.021,.05,.073),ry(v*.184))
        pipe(head,rim,(v*.09,.099,.026),(v*.069,.104,-.108),.009)
        ball(head,rim,(v*.101,.078,-.008),(.012,.024,.022))
    block(head,bronze,(0,0,.164),(.022,.067,.027))
    for i in range(-6,7):
        a=i*.152
        pipe(head,red if i%2 else 'B53827',(0,.068*sin(a),.157),(0,.187*sin(a),.102+.148*cos(a)),.018,.027)
    # Bend both elbows in local space. The sword is lifted behind the ear,
    # comes down across the chest and swings out low on the other side.
    raising=action=='swing'; cutting=action=='cut'
    walking=amount*sin(ph)
    rest=V(.303,.165-.18*walking,-.02+.07*walking*walking)
    high=V(.367,-.06,.705); over=V(.07,.62,.47); low=V(-.235,.43,.1)
    def ease(x):x=max(0,min(1,x));return x*x*(3-2*x)
    if raising:right=rest.lerp(high,ease(t*1.18))
    elif cutting:right=over.lerp(low,ease(t*1.9)) if t<.55 else low.lerp(rest,ease((t-.55)/.45))
    elif action=='wind':right=high.copy()
    elif action=='hit':right=over.copy()
    else:right=rest
    left=V(-.303,.1+.2*walking,-.04+.08*walking*walking)
    if raising:left=left.lerp(V(-.16,.37,.3),ease(t*1.3))
    if cutting:left=V(-.16,.37,.3).lerp(left,ease(t*1.1))
    # Direction of the blade in every phase.
    aim={'idle':V(.12,.86,.36),'high':V(.34,.12,.93),'over':V(-.28,.95,.24),'low':V(-.88,.42,-.22)}
    if raising:way=aim['idle'].lerp(aim['high'],ease(t*1.18))
    elif cutting:way=aim['over'].lerp(aim['low'],ease(t*1.9)) if t<.55 else aim['low'].lerp(aim['idle'],ease((t-.55)/.45))
    elif action=='wind':way=aim['high']
    elif action=='hit':way=aim['over']
    elif action=='fall':way=aim['idle'].lerp(V(.62,.02,-.78),min(1,t*1.6))
    else:way=aim['idle']
    if limbs:
        # Falling and rising move the arms from the shoulder.
        for v in (1,-1):
            angle,spread,bend,swivel=limbs[v]
            q=T((v*.227,0,.423))@rz(swivel)@ry(-v*spread)@rx(angle)
            end=(q@T((0,0,-.31))@rx(bend))@V(0,0,-.31)
            if v>0:right=end
            else:left=end
        way=aim['idle'].lerp(V(.62,.02,-.78),min(1,t*1.6) if action=='knock' else min(1,2.4-2.4*t))
    for v,end in ((-1,left),(1,right)):
        root=V(v*.227,0,.423)
        dv=end-root; pole=V(v*.51,-.24,-.77)
        if v>0 and (raising or action=='wind'):pole=V(.9,-.35,-.2)
        norm=(pole-dv*pole.dot(dv)/dv.length_squared).normalized()
        elbow=(root+end)*.5+norm*sqrt(max(.003,.365**2-.25*dv.length_squared))
        pipe(m,skin,root,elbow,.089,.067)
        pipe(m,red,root,root.lerp(elbow,.7),.112,.098)
        for i in range(3):
            pipe(m,bright if i%2==0 else iron,root.lerp(elbow,-.11+.14*i),root.lerp(elbow,.056+.14*i),.119-i*.003)
        ball(m,iron,(v*.218,0,.424),(.122,.141,.078))
        pipe(m,skinlight,elbow,end,.075,.043)
        pipe(m,leather,elbow.lerp(end,.236),elbow.lerp(end,.81),.08,.057)
        ball(m,skinlight,end,(.058,.064,.053))
    # Short broad sword: bone grip, round pommel, waisted blade with a ridge.
    q=m@T(right)@way.to_track_quat('Z','Y').to_matrix().to_4x4()
    pipe(q,'D9C39A',(0,0,-.085),(0,0,.085),.03,.03)
    ball(q,'B08A52',(0,0,-.118),(.052,.052,.046))
    block(q,'B08A52',(0,0,.105),(.092,.046,.03))
    profile(q,'*C9D2D6',[(.12,.062,.018),(.24,.05,.017),(.42,.06,.016),(.55,.055,.013),(.69,.002,.002)],4)
    profile(q,'*F4F8F8',[(.13,.012,.024),(.5,.012,.021),(.66,.002,.003)],4)
    return [m@right,m@left]
# Whole-body motion, written as key poses and blended in between:
# time, pelvis height, lean, turn, roll, nod, right foot (y, lift), left foot,
# right arm (angle, spread, bend, swivel), left arm.
# A positive lean goes forward. Feet are measured from the pelvis.
MOTION={
 # The toe catches, the hands go out, the body lands on its chest, then it
 # gathers itself: palms, knees, one foot, both feet.
 'tumble':[
  (0,.845,.30,.10,.05,-.1,(-.40,.13),(.24,0),(.75,.55,.75,.1),(1.05,.62,.6,-.1)),
  (.09,.76,.72,.16,.09,-.3,(-.60,.20),(.02,0),(1.65,.50,.35,.1),(1.95,.62,.25,-.1)),
  (.17,.53,1.12,.10,.06,-.5,(-.68,.24),(-.42,.05),(1.95,.32,.20,.05),(2.15,.42,.15,-.05)),
  (.25,.25,1.44,.05,.03,-.45,(-.66,.42),(-.70,.20),(2.25,.42,.55,.1),(2.55,.45,.35,-.1)),
  (.33,.20,1.53,.03,.03,.1,(-.74,.16),(-.78,.05),(2.45,.55,.95,.1),(2.70,.55,.60,-.1)),
  (.41,.19,1.55,.02,.02,.2,(-.78,0),(-.785,0),(2.45,.60,1.05,.1),(2.70,.60,.70,-.1)),
  (.55,.19,1.54,.02,.02,0,(-.78,0),(-.785,0),(2.20,.55,1.45,.1),(2.45,.50,1.20,-.1)),
  (.67,.27,1.16,.02,.02,-.35,(-.66,0),(-.75,0),(1.12,.22,.30,.05),(1.18,.22,.26,-.05)),
  (.77,.45,1.16,0,0,-.35,(-.42,0),(-.50,0),(1.10,.16,.12,.05),(1.12,.16,.10,-.05)),
  (.86,.47,.62,.10,.02,-.15,(.24,0),(-.46,0),(.95,.10,.75,.05),(.60,.20,.30,-.05)),
  (.94,.70,.40,.08,.02,0,(.17,0),(-.30,.02),(.50,.16,.60,.05),(.25,.22,.40,-.05)),
  (1,.86,.10,0,0,0,(.05,0),(-.08,0),(.05,.16,.36,.08),(0,.16,.34,-.08))],
 # Struck: the head snaps back, one foot catches the weight.
 'reel':[
  (0,.86,-.18,-.18,.12,-.2,(.08,0),(-.10,0),(.55,.42,.30,.04),(.80,.45,.55,-.1)),
  (.35,.80,-.30,-.32,.19,-.3,(.24,.05),(-.32,0),(.72,.58,.42,.04),(1.05,.55,.80,-.1)),
  (.7,.79,.18,-.18,.10,.1,(.17,0),(-.33,0),(.70,.22,1.35,.3),(.55,.32,.95,-.2)),
  (1,.85,.12,-.05,.03,0,(.06,0),(-.15,0),(.30,.18,.80,.15),(.20,.20,.55,-.1))],
 # A hand to the mouth, and the head tips back.
 'sip':[
  (0,.875,.06,.04,0,.1,(.03,0),(-.05,0),(1.02,.02,1.75,.55),(.10,.16,.42,-.08)),
  (1,.88,-.03,.02,0,-.34,(.03,0),(-.05,0),(1.38,.02,1.92,.58),(.12,.17,.45,-.08))],
 # The strength goes: knees, then the side, then still.
 'drop':[
  (0,.83,-.12,-.12,.10,-.2,(.06,0),(-.12,0),(.60,.30,1.5,.45),(.40,.36,.60,-.1)),
  (.2,.64,.26,-.10,.08,.2,(-.02,0),(-.20,0),(.72,.16,1.7,.5),(.30,.30,.45,-.1)),
  (.42,.45,.20,-.08,.03,.4,(-.40,0),(-.44,0),(.50,.12,1.2,.4),(.05,.22,.20,-.1)),
  (.6,.43,.52,-.18,.16,.5,(-.42,0),(-.46,0),(.35,.18,.60,.2),(.30,.30,.20,-.1)),
  (.78,.27,1.25,-.32,.26,.3,(-.58,.04),(-.62,0),(1.30,.38,.30,.1),(1.50,.50,.35,-.1)),
  (.9,.20,1.53,-.36,.22,.1,(-.62,.05),(-.76,0),(2.05,.75,.75,.1),(.60,.42,.30,-.1)),
  (1,.19,1.56,-.38,.20,.25,(-.60,0),(-.775,0),(2.15,.80,.95,.1),(.30,.36,.25,-.1))],
 # Down to both knees, hands folded, head bowed.
 'kneel':[
  (0,.80,.16,0,0,.1,(.08,0),(-.10,0),(.75,.08,1.05,.30),(.75,.08,1.05,-.30)),
  (.35,.58,.30,.04,0,.2,(.18,0),(-.36,0),(.95,.03,1.35,.42),(.95,.03,1.35,-.42)),
  (.7,.45,.16,0,0,.35,(-.40,0),(-.42,0),(1.10,0,1.55,.48),(1.10,0,1.55,-.48)),
  (1,.44,.24,0,0,.62,(-.41,0),(-.42,0),(1.12,0,1.62,.49),(1.12,0,1.62,-.49))],
 # Thrown on the back: heels skid, seat, shoulders, a small bounce, limp.
 'knock':[
  (0,.83,-.26,-.14,.10,-.3,(.12,0),(-.05,0),(.70,.45,.40,.05),(.95,.50,.40,-.05)),
  (.16,.70,-.52,-.18,.12,-.25,(.40,.05),(.22,0),(1.35,.70,.35,.05),(1.55,.80,.30,-.05)),
  (.34,.38,-.80,-.14,.08,.35,(.62,.16),(.52,.03),(1.10,.85,.30,.05),(1.30,.95,.25,-.05)),
  (.48,.22,-1.36,-.10,.05,.45,(.60,.40),(.62,.22),(1.75,.95,.25,.05),(1.50,1.05,.25,-.05)),
  (.6,.20,-1.56,-.08,.04,-.2,(.66,.26),(.70,.10),(1.10,1.15,.25,.05),(.85,1.15,.25,-.05)),
  (.72,.21,-1.46,-.07,.05,.25,(.72,.05),(.62,.03),(.16,1.10,.22,.05),(.14,1.0,.20,-.05)),
  (1,.19,-1.55,-.06,.05,.1,(.775,0),(.50,0),(-.04,1.02,.10,.05),(-.02,.52,.16,-.05))],
 # Back on the feet: elbows, seat, a hand on the ground, one knee.
 'rise':[
  (0,.19,-1.55,-.06,.05,.1,(.775,0),(.50,0),(-.04,1.02,.10,.05),(-.02,.52,.16,-.05)),
  (.2,.21,-1.12,-.04,.06,.45,(.74,0),(.46,0),(-.55,.35,.95,.05),(-.45,.35,.85,-.05)),
  (.4,.23,-.30,.04,.05,.3,(.66,0),(.42,0),(-.30,.40,.20,.05),(.55,.24,.45,-.05)),
  (.6,.42,.72,.12,.06,-.1,(.24,0),(-.30,0),(.62,.22,.12,.05),(.80,.16,.70,-.05)),
  (.8,.63,.52,.08,.03,-.05,(.22,0),(-.24,0),(.55,.18,.55,.05),(.45,.20,.50,-.05)),
  (1,.86,.09,0,0,0,(.05,0),(-.08,0),(.05,.16,.36,.08),(0,.16,.34,-.08))]}
# Weapon work: a lunge, a quick stab, a two-handed pound, a rising cut, a low
# reaping stroke and a full two-handed swing. .3 is the wind-up, .55 contact.
MOTION.update({
 'lunge':[(0,.80,.10,-.45,0,0,(-.18,0),(.16,0),(.15,.2,1.3,-.1),(1.05,.05,.75,-.5)),
          (.3,.79,.0,-.92,.03,.05,(-.27,0),(.12,0),(-.5,.2,1.5,-.1),(1.3,.03,.4,-.6)),
          (.55,.70,.46,.42,0,-.2,(-.40,.02),(.38,0),(1.5,.04,.08,.1),(1.05,.1,1.0,-.3)),
          (.74,.71,.43,.38,0,-.18,(-.39,.02),(.37,0),(1.44,.05,.14,.1),(1.0,.1,1.05,-.3)),
          (1,.80,.12,-.3,0,0,(-.18,0),(.16,0),(.35,.2,1.25,-.1),(.9,.08,.9,-.45))],
 'stab': [(0,.80,.12,-.2,0,0,(.10,0),(-.14,0),(.3,.15,1.4,0),(.55,.16,1.2,-.15)),
          (.3,.80,.05,-.7,.03,0,(.04,0),(-.17,0),(-.55,.14,1.85,0),(.95,.12,1.2,-.3)),
          (.55,.74,.32,.62,0,-.12,(.34,0),(-.30,.02),(1.52,.02,.03,.12),(-.1,.32,.95,-.1)),
          (1,.80,.12,-.15,0,0,(.12,0),(-.14,0),(.45,.15,1.3,0),(.5,.16,1.2,-.15))],
 'pound':[(0,.81,.02,-.15,0,0,(-.10,0),(.14,0),(1.6,.06,1.3,.15),(1.5,.05,1.45,-.3)),
          (.33,.87,-.26,-.22,0,.2,(-.12,0),(.16,.05),(2.9,.04,1.15,.14),(2.85,.04,1.2,-.24)),
          (.55,.73,.60,.08,0,-.15,(-.24,.03),(.32,0),(1.42,.03,.16,.12),(1.36,.03,.26,-.3)),
          (.76,.64,.84,.10,0,-.25,(-.26,.04),(.33,0),(.98,.03,.12,.12),(.94,.03,.2,-.3)),
          (1,.79,.18,-.1,0,0,(-.12,0),(.18,0),(.9,.08,1.1,.1),(.9,.06,1.2,-.3))],
 'rise': [(0,.80,.12,-.3,0,0,(-.08,0),(.14,0),(.3,.2,1.0,-.05),(.6,.16,1.1,-.12)),
          (.32,.65,.50,-.80,.05,.15,(-.16,0),(.24,0),(-.55,.18,.3,-.05),(.9,.16,.9,-.2)),
          (.55,.79,.05,.35,0,.05,(-.18,0),(.26,0),(1.6,.06,.3,.1),(.2,.36,.8,-.1)),
          (.76,.88,-.20,.68,-.05,.2,(-.18,.05),(.24,0),(2.65,.04,.2,.12),(-.2,.42,.7,-.1)),
          (1,.80,.12,-.1,0,0,(-.08,0),(.14,0),(.6,.2,1.0,-.05),(.55,.16,1.1,-.12))],
 'reap': [(0,.76,.22,-.4,0,0,(-.06,0),(.16,0),(.5,.3,.8,-.2),(.6,.16,1.1,-.12)),
          (.3,.62,.46,-1.0,.05,.15,(-.10,0),(.26,0),(.85,.75,.25,-.55),(.8,.2,1.2,-.2)),
          (.55,.59,.58,.08,0,.1,(-.12,0),(.28,0),(1.05,.12,.25,.15),(.3,.42,1.0,-.1)),
          (.78,.63,.44,.86,-.04,.1,(-.12,0),(.26,0),(.95,-.12,.85,.7),(-.25,.5,.8,0)),
          (1,.77,.20,-.1,0,0,(-.06,0),(.16,0),(.5,.25,.95,-.1),(.55,.16,1.1,-.12))],
 'swing2':[(0,.80,.10,-.5,0,0,(-.10,0),(.16,0),(.8,.14,.9,-.2),(1.0,.02,.9,-.5)),
          (.3,.79,.02,-1.22,.06,0,(-.16,0),(.18,0),(1.05,.3,.55,-.35),(1.35,-.16,.4,-.72)),
          (.55,.74,.24,.06,0,0,(-.24,.02),(.30,0),(1.42,.04,.1,.1),(1.38,.03,.24,-.34)),
          (.8,.79,.08,1.16,-.06,0,(-.18,.05),(.28,0),(1.3,-.14,.5,.55),(1.05,.26,.6,.2)),
          (1,.80,.10,-.1,0,0,(-.10,0),(.16,0),(.7,.14,1.0,-.1),(.9,.04,1.0,-.4))]
})
def motion(action,t):
    keys=MOTION[action]
    for a,b in zip(keys,keys[1:]):
        if t<=b[0]:break
    k=max(0,min(1,(t-a[0])/(b[0]-a[0]))); k=k*k*(3-2*k)
    def mix(p,q):return tuple(mix(x,y) for x,y in zip(p,q)) if isinstance(p,tuple) else p+(q-p)*k
    return mix(a,b)[1:]
def acted(base,kind,feet,amount):
    for s,(y,lift) in zip((1,-1),feet):
        # Keep the ankle within the reach of a straight leg.
        rise=.105+lift-base.translation.z
        reach=sqrt(max(.0001,.80**2-rise*rise)); y=max(-reach,min(reach,y))
        leg(base,kind,s,y,lift,False,0,0)
def pose(kind,action,t):
    bad=kind in ('shade','runner','brute','whisper')
    run=action=='run' or kind=='runner'
    moving=action in ('walk','run','sneak','side','advance','march')
    amount=(1 if run else .58 if action=='walk' else .44 if action=='march' else .32) if moving else 0
    ph=t*TAU
    act=action in ('use','pray')
    crawl=.159 if action=='sneak' else .194 if act else 0
    stride=(.363 if run else .283 if not bad else .211)*min(1,amount*1.75)
    wave=sin(ph)*stride
    rise=(.23 if run else .138)*min(1,amount*1.75)
    strike=action in ('cut','chop','push','shoot') and kind!='legion'
    pelvis=.883-.065*(wave/.36)**2+.024*amount*cos(2*ph)-crawl-.066*strike
    if kind=='whisper':pelvis+=.011*cos(ph)
    lean=.046+.15*amount+1.91*crawl+({'runner':.33,'shade':.24,'whisper':.17,'brute':.18}.get(kind,0))
    roll=.064*amount*cos(ph)+(.065 if bad else 0)
    turn=-.247*amount*sin(ph)
    A={}
    for s in (-1,1):
        if bad:A[s]=((.79 if s==1 else .29)+.24*sin(ph*s+s*.72),.19,.27+.14*cos(ph),s*.14)
        else:A[s]=(-.02-s*.68*sin(ph)*amount,.151,.345+.56*amount,s*.08)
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
    # Loaded stance. Guarded movement plants the lead foot while the chest
    # remains square to the target. The same sequence reverses for retreat.
    side=None
    if action in ('guard','advance','side'):
        step=sin(ph) if moving else 0
        guard=1 if moving else 0
        lean=.142+.041*step
        pelvis=.799+.018*guard*cos(2*ph)
        turn=-.176-.089*step
        roll=.043*step
        wave=.197*step
        rise=.091*guard
        A[1]=(.42+.08*step,.237,1.22-.08*step,-.075)
        A[-1]=(.57-.1*step,.16,1.04+.09*step,-.12)
        if action=='side':
            side=ph
        elif action=='guard':
            side=0
    if action=='watch':
        pelvis=.824;lean=.124;turn=-.219;side=.35
        A[1]=(.64,.26,.91,.15);A[-1]=(.093,.234,1.29,-.31)
    if action=='shelter':
        pelvis=.596;lean=.535;turn=.116;side=.12
        A[1]=(.62,.235,1.93,.32);A[-1]=(.25,.203,1.46,-.26)
    if action=='point':
        # One arm thrown out at whoever was found, the other hand at the mouth.
        lean=.13;turn=-.22;side=.3
        A[1]=(1.52,.03,.06,.12);A[-1]=(1.02,.1,2.05,-.52)
    if action in ('tied','march'):
        # Both wrists bound together in front of the belt, head bowed.
        lean=.2 if action=='tied' else .24
        A[1]=(.52,-.12,.86,.62);A[-1]=(.52,-.12,.86,-.62)
    if action=='hurt':
        lean=-.236; roll=.189
        A[1]=(.45,.28,.04,.04);A[-1]=(.68,.37,.37,-.13)
    if kind=='legion' and action in ('swing','cut'):
        # Weight on the back foot, then a step into the blow.
        k=t if action=='swing' else 1-t
        side=.42*k
        turn=-.34*t if action=='swing' else (-.34+1.02*min(1,t*2)) if t<.5 else .68*(1-(t-.5)*2)
        lean=.046-.1*t if action=='swing' else .3*sin(min(1,t*1.4)*pi)+.05
    if action in ('wind','hit'):
        lean=-.14 if action=='wind' else .55
        for s in (-1,1):A[s]=(2.11,.29,.52,.27*s) if action=='wind' else (1.93,.076,.17,.14*s)
    if action=='fall':
        lean=-1.51*t;pelvis=.77-.537*t
        for s in (-1,1):A[s]=(.24,.69,.02,0)
    nod=0;feet=None
    if action in MOTION:
        pelvis,lean,turn,roll,nod,rf,lf,A[1],A[-1]=motion(action,t);feet=(rf,lf)
    if action=='rest':
        # Breath, and the weight going slowly from one foot to the other.
        pelvis+=.006*cos(ph);lean+=.022*sin(ph);turn=.055*sin(ph);roll=.024*cos(ph);nod=.05*sin(ph+.8)
        for s in (-1,1):A[s]=(-.02+.035*sin(ph),.151+.03*sin(ph),.345+.05*cos(ph),s*.08)
    base=T((0,0,pelvis))
    if feet:acted(base,kind,feet,amount)
    else:
      for s in (-1,1):
          leg(base,kind,s,wave*s if action!='fall' else .705*t,max(0,cos(ph)*s)*rise if action!='fall' else .04*t,run,crawl,strike,side)
    top=base@rz(turn)@ry(roll)@rx(-lean)
    top=top@Matrix.Diagonal((1.08 if kind=='brute' else .86,.91 if kind=='brute' else .81,1.1,1))
    if kind!='legion':body(top,kind,ph,amount,lean)
    # Neck and head are independent of the mantle and its width.
    pipe(top,cinder[kind] if bad else skin,(0,0,.498),(0,.043,.636),.083,.071)
    head=top@T((0,.079 if bad else .039,.652))@rx(lean*.64- (.073 if bad else .002))@rz(-turn*.68)@rx(-nod)
    head=head@Matrix.Diagonal((1.07,1.26,1,1))
    if kind=='legion':return legionary(top,head,action,ph,t,amount,A if feet else None)
    if action=='fall' and kind=='runner':head=head@Matrix.Diagonal((.96,.71,.94,1))
    if bad:hood(head,kind)
    else:face(head,kind)
    if kind=='informer':
        # A deep hood that shades the eyes, a cape over the shoulders, a purse.
        plum='3A2F45';edge='6D5A78'
        profile(head,plum,[(-.135,.118,.092,-.052),(-.06,.112,.112,-.036),(.03,.11,.118,-.024),(.1,.097,.108,-.02),(.155,.058,.074,-.03),(.19,.018,.03,-.062)],20,1,.03,.004)
        for v in (-1,1):
            pipe(head,edge,(v*.088,.072,-.1),(v*.092,.088,.04),.02,.02)
            pipe(head,edge,(v*.092,.088,.04),(v*.03,.1,.125),.02,.019)
        pipe(head,edge,(-.034,.1,.124),(.034,.1,.124),.019)
        block(head,'1D1722',(0,.083,.045),(.074,.012,.036))
        profile(top,plum,[(.17,.33,.235),(.215,.325,.232),(.36,.295,.205),(.48,.225,.165),(.545,.13,.112)],24,1,.05,.03)
        profile(top,edge,[(.165,.334,.239),(.187,.334,.239)],24,1,.05,.03)
        ball(top,'8A6A3C',(-.2,.13,-.03),(.066,.056,.074));ball(top,gold,(-.2,.135,.035),(.038,.034,.018))
        for v in (-1,0,1):ball(top,gold,(-.2+.026*v,.185,-.03+.014*abs(v)),(.014,.01,.014),n=8)
    hands=[arm(top,kind,s,*A[s]) for s in (1,-1)]
    if action in ('tied','march'):
        mid=(hands[0]+hands[1])*.5
        for k in (-1,0,1):pipe(Matrix.Identity(4),'C9A46A',mid+V(-.13,.01,.035+.03*k),mid+V(.13,.01,.035+.03*k),.026)
    return hands+[head.translation,top@V(0,-.24,.25),top@V(0,.164,.229),top@V(0,.17,.088)]
def light(name,loc,power,tint,softness):
    data=bpy.data.lights.new(name,'SUN')
    ob=bpy.data.objects.new(name,data)
    scene.collection.objects.link(ob)
    ob.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    data.energy=power; data.color=color(tint)[:3]; data.angle=radians(softness)
def anim(kind,action,n,loop=False):return [(kind,action,i/(n if loop else max(1,n-1))) for i in range(n)]
def frames(kind):
    kind,_,sheet=kind.partition('-')
    if sheet=='fall':return anim(kind,'knock',10)+anim(kind,'rise',8)
    if sheet=='more':return (anim(kind,'tumble',14)+anim(kind,'reel',4)+anim(kind,'sip',2)+
                             anim(kind,'drop',7)+anim(kind,'kneel',5)+anim(kind,'rest',8,True))
    # Rows 120-159: 7 lunge, 5 stab, 7 pound, 7 rise, 7 reap, 7 swing.
    if sheet=='arms':return (anim(kind,'lunge',7)+anim(kind,'stab',5)+anim(kind,'pound',7)+anim(kind,'rise',7)+
                             anim(kind,'reap',7)+anim(kind,'swing2',7))
    if kind=='test':
        return [('pilgrim','idle',0),('pilgrim','run',.24),('pilgrim','cut',.5)]+[(k,'walk',.24) for k in ['shade','runner','whisper','brute']]+[('widow','idle',0)]
    if kind in ('pilgrim','tunic','cloak'):
        return (anim(kind,'idle',1)+anim(kind,'walk',12,True)+anim(kind,'run',12,True)+anim(kind,'sneak',8,True)+
                anim(kind,'cut',7)+anim(kind,'chop',6)+anim(kind,'push',3)+anim(kind,'shoot',1)+
                anim(kind,'use',6,True)+anim(kind,'pray',1)+anim(kind,'hurt',1)+anim(kind,'fall',2)[1:]+
                anim(kind,'guard',1)+anim(kind,'side',10,True)+anim(kind,'advance',10,True))
    if kind=='informer':
        return (anim(kind,'idle',1)+anim(kind,'walk',10,True)+anim(kind,'point',1)+anim(kind,'point',1)+
                anim(kind,'hurt',1)+anim(kind,'fall',4)[1:]+anim(kind,'run',8,True)+anim(kind,'tied',1)+anim(kind,'march',8,True))
    if kind=='town':
        # Keep the original ten rows in place for legacy draws and rescue events.
        return (anim('widow','idle',1)+anim('widow','walk',8,True)+anim('injured','fall',2)[1:]+
                anim('widow','watch',1)+anim('widow','hurt',1)+anim('widow','sneak',8,True)+
                anim('widow','run',8,True)+anim('widow','shelter',1))
    return (anim(kind,'idle',1)+anim(kind,'walk',10,True)+anim(kind,'wind',1)+anim(kind,'hit',1)+anim(kind,'hurt',1)+anim(kind,'fall',4)[1:]+(anim(kind,'swing',8)+anim(kind,'cut',5) if kind=='legion' else []))

def gear(i):
    # Wearable overlays fit the same revised head, chest and pack dimensions.
    scale=[.485,.89,.78,.88,.89,.91,.9][i]
    m=Matrix.Diagonal((scale,scale,scale,1))
    silver='*A3A499'; steel='*636965'; shade='4F5754'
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
        ball(m,'885643',(0,-.093,.394),(.033,.234,.043),rx(.38))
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
        block(m,'7A513A',(0,-.159,.067),(.213,.082,.103))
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
        block(m,'425C56',(0,.09,0),(.023,.019,.023),ry(.785))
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
    elif i==10:   # sickle: short grip, hooked blade with a bright inner edge
        shaft(-.145,.30,.042,calf,.036);grip();shaft(.27,.32,.05,bronze)
        last=(.31,0)
        for j in range(1,13):
            a=j*pi/11.5
            p=(.31+.05*j/12+.235*sin(a),.205*(1-cos(a))-.02*sin(a))
            w=.046*(1-j/13.5)+.006
            rod(last,p,w,steel,w*.92)
            k=((last[0]-.5)*.90+.5,(last[1]-.2)*.88+.2);h=((p[0]-.5)*.90+.5,(p[1]-.2)*.88+.2)
            rod(k,h,w*.62,shine,w*.55)
            last=p
    elif i==11:   # mattock: broad blade one side, pick the other
        shaft(-.40,.98,.043,calf,.05);grip()
        block(m,blade,(.90,0,0),(.074,.072,.08));shaft(.83,.855,.062,bronze)
        rod((.90,-.05),(.86,-.33),.055,steel,.012);rod((.89,-.18),(.862,-.32),.03,shine,.01)
        q=m@T((.90,0,.2))
        block(q,steel,(-.008,0,-.05),(.05,.05,.12));block(q,steel,(-.03,0,.09),(.03,.10,.06));block(q,shine,(-.042,0,.145),(.018,.105,.02))
    elif i==12:   # kitchen knife: straight back, deep belly
        shaft(-.12,.10,.04,calf,.036)
        for x in (-.07,.0,.06):ball(m,gold,(x,-.036,0),(.014,.012,.014),n=8)
        shaft(.09,.125,.046,bronze)
        q=m@ry(pi*.5)@Matrix.Translation((0,0,0))
        # Profile rings are symmetric, so the belly is a second, lower blade.
        profile(q,steel,[(.12,.036,.022),(.16,.05,.02),(.42,.05,.016),(.53,.026,.012),(.60,.001,.001)],4)
        profile(q@T((.034,0,0)),steel,[(.125,.03,.02),(.18,.062,.016),(.40,.058,.013),(.50,.03,.01),(.57,.001,.001)],4)
        profile(q@T((.066,-.006,0)),shine,[(.14,.012,.014),(.20,.03,.012),(.40,.028,.01),(.53,.001,.001)],4)
    elif i==13:   # harpoon: three barbed tines
        shaft(-.55,1.02,.036,calf,.032);grip()
        shaft(.93,1.06,.05,bronze)
        for w in (-1,0,1):
            rod((1.02,0),(1.09,.082*w),.024,blade);rod((1.09,.082*w),(1.33,.088*w),.021,steel,.004)
            rod((1.285,.088*w),(1.225,.088*w+.035*(w or 1)),.013,shine,.003)
        for t in (.84,.88):shaft(t,t+.02,.046,cloth)
    elif i==14:   # threshing fork: forked branch, four wooden prongs
        shaft(-.55,.92,.037,calf,.036);grip()
        shaft(.86,.93,.05,leather)
        for w in (-1.5,-.5,.5,1.5):
            rod((.90,0),(1.03,.088*w),.032,'BE7E42',.028);rod((1.03,.088*w),(1.36,.105*w),.027,'D39A58',.009)
    elif i==15:   # flail: the beater hangs from a leather link at x=.80
        shaft(-.45,.78,.037,calf,.036);grip();shaft(.72,.79,.048,bronze)
        rod((.78,0),(.86,0),.02,leather);rod((.86,0),(1.36,0),.05,'8A5128',.058)
        for t in (.90,1.08,1.29):shaft(t,t+.028,.066,hilt)
    elif i==16:   # soldier's spear: leaf blade and butt spike
        shaft(-.56,1.05,.034,'7A4322',.031);grip();shaft(-.62,-.53,.012,steel,.036)
        shaft(1.0,1.09,.044,bronze)
        q=m@ry(pi*.5)
        profile(q,steel,[(1.07,.02,.022),(1.15,.075,.022),(1.25,.05,.018),(1.41,.001,.001)],4)
        profile(q,shine,[(1.10,.012,.03),(1.24,.012,.022),(1.38,.001,.001)],4)
        for t in (.42,.52):shaft(t,t+.03,.041,cloth)
    elif i==17:   # griddle: long iron handle, shallow round pan
        shaft(-.13,.36,.032,blade,.03);shaft(-.12,.10,.044,leather)
        q=m@T((.62,0,0))@rx(pi*.5)
        profile(q,blade,[(-.035,.20,.20),(-.02,.265,.265),(.03,.285,.285),(.042,.272,.272)],28)
        profile(q,'2E333B',[(.03,.25,.25),(.046,.246,.246),(.05,.20,.20),(.052,.001,.001)],28)
        profile(q,steel,[(.03,.288,.288),(.044,.288,.288),(.05,.27,.27),(.044,.25,.25)],28)
        shaft(.30,.42,.044,steel)
    elif i==18:   # pestle: a heavy double-ended pounder
        shaft(-.40,.74,.05,calf,.05);grip()
        shaft(.44,.62,.055,'8A5128',.094);shaft(.62,.86,.094,'8A5128',.088)
        shaft(.86,.90,.088,'B4773D',.05);shaft(.60,.632,.1,hilt);shaft(-.46,-.38,.07,'8A5128',.055)
    elif i==19:   # oar
        shaft(-.56,.86,.038,calf,.036);grip();shaft(-.60,-.54,.06,'8A5128')
        for t in (.70,.75):shaft(t,t+.026,.047,cloth)
        q=m@T((1.09,0,0))
        block(q,'C28A4C',(0,0,0),(.27,.026,.098));block(q,'DDAE6C',(.0,-.012,0),(.23,.02,.022))
        block(q,'8A5128',(.245,0,0),(.03,.032,.1))
    elif i==20:   # shovel
        shaft(-.45,.86,.037,calf,.036);grip();shaft(.80,.90,.05,bronze)
        q=m@ry(pi*.5)
        profile(q,steel,[(.88,.07,.03),(.95,.125,.03),(1.12,.125,.024),(1.22,.07,.016),(1.28,.004,.004)],14,.7)
        profile(q,shine,[(.98,.014,.04),(1.12,.012,.034),(1.2,.002,.002)],6)
    else:
        for s in (-1,1):rod((0,0),(.401,s*.051),.019,leather)
        ball(m,calf,(.424,0,0),(.096,.058,.066))
        ball(m,'817579',(.421,-.029,.03),(.066,.055,.068))

for name in names:
    W,H,M,anchor,C=168,200,74,158,8
    bpy.ops.wm.read_factory_settings(use_empty=True); materials.clear()
    scene=bpy.context.scene; scene.render.engine='CYCLES'
    scene.cycles.samples=6 if test else (14 if name in ("brute","shade","whisper","gear","tools","town") else 12)
    scene.cycles.max_bounces=1;scene.cycles.use_denoising=False
    scene.cycles.use_adaptive_sampling=False
    scene.cycles.use_light_tree=False
    scene.render.film_transparent=True
    scene.view_settings.view_transform='Khronos PBR Neutral'
    scene.view_settings.exposure=-.18
    scene.world=bpy.data.worlds.new('Skylight'); scene.world.use_nodes=True
    bg=scene.world.node_tree.nodes.get('Background')
    bg.inputs['Color'].default_value=color('CBD7FF')
    bg.inputs['Strength'].default_value=.85
    light('Sunset',(-.76,-.57,1),4.1,'FFECD4',22)
    light('Skylight',(.3,-.68,.76),1.2,'D8E4FF',28)
    light('Edge',(.48,.994,.65),5,'EADAC8',17)
    if name=='scene':
        # A compact, editable contact sheet; meshes have disconnected components
        # for selecting garments and accessories via Select Linked in Edit Mode.
        cast=[('pilgrim','idle',0),('widow','idle',0),('legion','swing',1),('shade','walk',.2),
              ('runner','walk',.25),('brute','wind',0),('whisper','idle',0)]
        cast=[('cloak','walk',.22)]+cast+[('tunic','guard',0)]
        for i,(role,motion,phase) in enumerate(cast):
            S=Sculpt();pose(role,motion,phase)
            ob=bpy.data.objects.new(role,S.mesh(role))
            scene.collection.objects.link(ob)
            ob.matrix_world=T(((i-4)*1.189,0,0))@rz(pi-.42)
        for i,item in enumerate(['stick','hammer','axe','staff','sword','ehud','goad','jaw','bow','sling','sickle','mattock','knife','harpoon','fork','flail','spear','pan','pestle','oar','shovel']):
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
        scene.name='Acts - Pilgrims and Pursuers'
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
    W,H,M,anchor,C=168,200,74,158,8
    specs=frames(name)
    if name=='gear':
        W=H=104; anchor=52; M=92
        specs=[('gear','gear',i) for i in range(7)]
    if name=='tools':
        W,H,M,anchor,C=224,128,104,64,5
        specs=[('tools','tools',i) for i in range(5)]
    rows=len(specs); hw=W/M; hh=H/M
    anchors=[]
    for row,params in enumerate(specs):
        if name=='tools':
            for col in range(C):
                S=Sculpt()
                if row*C+col>20:continue
                handtool(row*C+col)
                ob=bpy.data.objects.new('tool',S.mesh('tool'))
                scene.collection.objects.link(ob)
                ob.matrix_world=T(((col-2)*hw-(W/2-70)/M,((rows*.5-row)-anchor/H)*hh*2,0))
            continue
        S=Sculpt()
        points=gear(row) if name=="gear" else pose(*params)
        if name in ('pilgrim','pilgrim-more','pilgrim-arms'):anchors.append([round(v*1000) for p in points for v in p])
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
        with open(os.path.join(out,{'pilgrim':'actors-pins.json','pilgrim-more':'actors-pins-more.json'}.get(name,'actors-pins-arms.json')),'w') as f:json.dump(anchors,f,separators=(',',':'))
    bpy.ops.render.render(write_still=True)
