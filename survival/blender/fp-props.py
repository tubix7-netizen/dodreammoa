"""Render the shared village workshop from a lower, frontal perspective.
From survival/, run:
  blender -b -t 5 --factory-startup -P blender/fp-props.py -- /tmp/fp-props.png
  convert /tmp/fp-props.png -quality 92 -define webp:method=5 art/fp-props.webp
"""
from pathlib import Path
_base=Path(__file__).resolve().parent
model=_base/'props.py'
exec(compile(model.read_text(encoding='utf8').split('scene.render.filepath=')[0],str(model),'exec'))
rows+=1
wardrobeModel=_base/'nook.py'
wardrobeSource=wardrobeModel.read_text(encoding='utf8')
exec(compile(wardrobeSource[wardrobeSource.index('def hanging_robe'):wardrobeSource.index('wardrobe(True)')],str(wardrobeModel),'exec'))
camera=scene.camera
tilt=radians(15)
right=V((-.410,.912,0)).normalized()
near=V((right.y,-right.x,0))
up=V((0,0,1))
camera.location=(near*cos(tilt)+up*sin(tilt))*110
camera.rotation_euler=(-camera.location).to_track_quat('-Z','Y').to_euler()
scene.render.resolution_x=cols*320
scene.render.resolution_y=rows*320
scene.cycles.samples=13
for idx,n in enumerate(atlas):
    j,i=divmod(idx,cols)
    a=bpy.data.objects[n]
    a.location=right*((i+.5-cols/2)*cell)+up*((rows/2-j-.865)*cell/cos(tilt))
    if idx in (7,12,13,28,29):a.rotation_euler[2]=radians(-23)
scene.render.filepath=os.path.abspath(argv[0])
bpy.ops.render.render(write_still=True)
