"""Render the hiding place atlas with the same camera, light and materials as the village.
From survival/ run
    blender -b -t 3 --factory-startup -P blender/nook.py -- /tmp/nook.png
    magick /tmp/nook.png -quality 94 -define webp:method=6 art/nook.webp
An optional second argument after the PNG saves an editable Blender scene.
"""
from pathlib import Path
# Reuse the village workshop through its last primitive, before the first asset.
workshop = Path(__file__).resolve().with_name("props.py")
exec(compile(workshop.read_text(encoding="utf-8").split("# 01 · Home")[0],str(workshop),"exec"))
cols,rows=3,1
scene.render.resolution_x,scene.render.resolution_y=320*cols,320
camera.ortho_scale=cell*cols
scene.cycles.samples=4 if draft else 48

def hanging_robe():
    # The pleats spread and twist gently toward the hem.
    cols,rows=25,13
    points=[];faces=[]
    def pleat(s,t):
        a=s*tau*2.6+t*.87
        return (.201+.031*cos(a)+.047*t*t, -.132+(s-.5)*(.21+.094*t),1.44-t*1.056+.018*sin(a)*t)
    for j in range(rows):
        for i in range(cols):
            points.append(pleat(i/(cols-1),j/(rows-1)))
            if i*j:
                k=j*cols+i
                faces.append((k,k-cols,k-cols-1,k-1))
    mesh=bpy.data.meshes.new('Linen robe')
    mesh.from_pydata(points,[],faces)
    mesh.materials.append(material(chalk))
    for p in mesh.polygons:p.use_smooth=True
    instance(mesh,(0,0,0))
    for t in (.84,.88):
        line([pleat(i/(cols-1),t) for i in range(cols)],.012,blue)

def wardrobe(shut):
    asset("Quiet" if shut else "Door ajar", "Cedar")
    for i in sides:
        for j in sides:
            block(.244*i,j*.435,.081,.113,.118,.16,dark)
        block(-.02,i*.487,.887,.584,.073,1.45,wood)
        block(.281,i*.482,.88,.067,.089,1.426,oak)
        for z in (.257,1.525):
            orb(.324,i*.482,z,.021,.02,.02,gold)
    block(-.26,0,.886,.069,.924,1.39,dark)
    for x in (-.224,.212):block(x,.519,.891,.065,.046,1.32,oak)
    for x in (-.127,.003,.131):block(x,.518,.89,.12,.028,1.31,wood)
    for z in (.27,1.53):block(-.011,.533,z,.48,.05,.063,oak)
    for z,w,d,h,c in [(.133,.719,1.096,.087,dark),(.19,.704,1.066,.068,oak),
                        (1.605,.723,1.126,.072,dark),(1.67,.777,1.177,.076,birch)]:
        block(.018,0,z,w,d,h,c)
    for j in range(5):block(-.273+.147*j,0,1.707,.141,1.115,.027,choice([oak,"be7f47"]),.007)
    # Vertical front doors hinge outward. The left leaf closes when occupied.
    for i in sides:
        x,y=.301,i*.438
        angle=i*(.63 if not shut and i==-1 else 0)
        r=(0,0,angle)
        def loc(u,v,z):
            return x+u*cos(angle)-v*sin(angle),y+u*sin(angle)+v*cos(angle),z
        def plank(u,v,z,w,d,h,t):
            block(*loc(u,v,z),w,d,h,t,.012,r)
        plank(0,-i*.218,.9,.069,.423,1.334,dark)
        for j in range(3):
            plank(.035,-i*(.093+.124*j),.88,.027,.119,1.187,choice([wood,"a3572b","8c4124"]))
        for q in (.035,.401):plank(.047,-i*q,.898,.053,.065,1.314,oak)
        for z in (.296,.805,1.505):plank(.046,-i*.216,z,.053,.34,.073,oak)
        for z in (.36,1.413):
            plank(.077,-i*.094,z,.023,.174,.045,iron)
            orb(*loc(.088,-i*.143,z),.016,.017,.016,gold)
        if i==1:
            block(*loc(.079,-i*.329,.974),.029,.117,.128,bronze,.012,(pi/4,0,0))
            orb(*loc(.109,-i*.329,.971),.044,.041,.041,gold)
            loop(*loc(.122,-i*.329,.909),.067,.017,gold,rotY)
    # Often visible from the landing above the house.
    for j,c in enumerate((blue,linen)):
        block(-.091,.18,1.754+.078*j,.36,.55,.091,c,.049)
        for y in (.297,.335):block(-.091,y,1.757+.078*j,.366,.019,.096,mint if not j else "9d492a",.009)
    if shut:
        # A corner of the robe caught in the seam.
        block(.358,.004,.362,.054,.085,.289,chalk,.027,(.041,-.116,0))
        block(.397,.001,.237,.139,.104,.053,sand,.026)
    else:
        rod((.177,-.427,1.446),(.177,.432,1.446),.029,oak)
        hanging_robe()

wardrobe(False)
wardrobe(True)
asset('Under the bed','bed')
table(bed=True)
# Only the linen hem and a sliver of the travel bag project beyond the rail.
orb(.239,.06,.085,.216,.563,.087,choc)
for j in range(3):
    orb(.441,-.029+.067*j,.044,.163-.031*j,.065,.043,linen if j==0 else chalk,(0,.086,.098))
line([(.519,-.061,.057),(.502,.012,.059),(.48,.089,.065)],.01,blue)
block(.394,.302,.078,.144,.18,.116,dark,.053)
block(.438,.302,.078,.089,.04,.115,bronze,.02)
# Pull the edge of the woven blanket down over the open rail.
fold=[(.29,.57),(.382,.586),(.435,.574),(.47,.52),(.486,.409),(.487,.24),(.512,.11)]
def wrap(i,j):
    x,z=fold[j]
    a=i*.68
    return (x+.016*sin(a),-.36+.92*i/21,.028*sin(a*.67+j*.28)+z)
points=[];faces=[]
for j in range(len(fold)):
    for i in range(22):
        points.append(wrap(i,j))
        if i*j:
            k=len(points)-1
            faces.append((k,k-1,k-23,k-22))
cloth=bpy.data.meshes.new("Woven cover")
cloth.from_pydata(points,[],faces)
cloth.materials.append(material(blue))
for f in cloth.polygons:f.use_smooth=True
instance(cloth,(0,0,0))
for i in (1,2,17,18):
    line([wrap(i,j) for j in range(len(fold))],.012,linen)
line([wrap(i,len(fold)-1) for i in range(22)],.018,mint)
for i in range(3):
    orb(.52,-.34+i*.04,.067,.112,.067,.064,linen if i==2 else chalk,(0,.136,-.21))
scene.render.filepath=str(Path(argv[0] if argv else "nook.png").resolve())
if len(argv)>1:bpy.ops.wm.save_as_mainfile(filepath=str(Path(argv[1]).resolve()),compress=True)
bpy.ops.render.render(write_still=True)
