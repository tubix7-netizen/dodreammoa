"""Render eye-level variants of the shared actor meshes.
From survival/, run:
  blender -b -t 5 --factory-startup -P blender/fp-actors.py -- /tmp/eyes
  for name in archer shade runner brute whisper town; do
    convert /tmp/eyes/fp-$name.png -quality 86 -define webp:method=5 art/fp-$name.webp
  done
Use the same command with "close" after the output directory to render
the single fp-close sheet for melee. Convert it with -quality 87.
"""
from pathlib import Path
model = Path(__file__).with_name('actors.py')
exec(compile(model.read_text(encoding="utf-8").split("\nfor name in names:")[0],str(model),"exec"))
# Keep the claws wide on wind-up so the eyes stay visible in close-ups.
actorArm=arm
def arm(m,kind,s,angle,spread,bend,swivel):
    if melee and angle==2.11 and kind in ('runner','shade','whisper','brute'):
        spread=.12
        swivel=-.57*s
        angle=1.93
    return actorArm(m,kind,s,angle,spread,bend,swivel)

# Pair two successive animation frames on each row to stay below 4096px.
actors=['archer','shade','runner','brute','whisper']
for name in args[1:] or ['archer','shade','runner','brute','whisper','town']:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    materials.clear()
    scene=bpy.context.scene
    scene.render.engine='CYCLES'
    scene.cycles.samples=8
    scene.cycles.max_bounces=1
    scene.cycles.use_denoising=False
    scene.cycles.use_light_tree=False
    scene.render.film_transparent=True
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.view_settings.exposure=.36
    scene.world=bpy.data.worlds.new('Plaza')
    scene.world.use_nodes=True
    bg=scene.world.node_tree.nodes.get('Background')
    bg.inputs['Color'].default_value=color('CBD7FF')
    bg.inputs['Strength'].default_value=.72
    light('West light',(-.65,-.55,.8),4.2,'FFECD4',22)
    light('Skylight',(.3,-.68,.76),1.5,'D8E4FF',28)
    light('Edge',(.48,.994,.65),5.5,'FFEACF',17)
    W,H,M,anchor,C=168,152,60,126,16
    specs=frames(name)
    melee=name=='close'
    if melee:
        W,H,M,anchor,C=282,402,180,378,14
        specs=[p for kind in actors for p in frames(kind)[:C]]
        scene.cycles.samples=15
    rows=len(actors) if melee else (len(specs)+1)//2
    hw=W/M; hh=H/M
    for row,params in enumerate(specs):
        S=Sculpt()
        pose(*params)
        mesh=S.mesh(name+'_'+str(row))
        for col in range(1 if melee else 8):
            ob=bpy.data.objects.new(mesh.name+'_%02d'%col,mesh)
            scene.collection.objects.link(ob)
            x=(col+(row%2)*8-7.5)*hw
            z=(rows*.5-row//2-anchor/H)*hh
            if melee:
                x=(row%C+.5-C*.5)*hw
                z=(rows*.5-row//C-anchor/H)*hh
            ob.matrix_world=T((x,0,z))@rz(pi-col*pi/4)
    camera=bpy.data.cameras.new('First person')
    camera.type='ORTHO'
    camera.clip_end=500
    camera.ortho_scale=max(C*hw,rows*hh)
    cam=bpy.data.objects.new('Camera',camera)
    scene.collection.objects.link(cam)
    scene.camera=cam
    cam.location=(0,-220,0)
    cam.rotation_euler=(pi/2,0,0)
    scene.render.resolution_percentage=100
    scene.render.resolution_x=C*W;scene.render.resolution_y=rows*H
    scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
    scene.render.filepath=os.path.join(out,'fp-'+name+'.png')
    bpy.ops.render.render(write_still=True)
