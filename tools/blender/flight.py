"""Two camera paths through the same model. Coordinates are in drawing feet."""
import json
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector
from fabric import FT, WORK, UNITS
from studio import aim, expose
from lens import WIDE, TALL, pose

def projections(scene):
    out = {}
    for u in UNITS:
        pos = Vector((u.centerX,u.centerY,u.clear+3))*FT
        x,y,_ = world_to_camera_view(scene,scene.camera,pos)
        out[u.id] = [round(x,5),round(1-y,5)]
    return out


def sequence(scene, args):
    path = WIDE if args.film=='wide' else TALL
    folder = WORK / args.pass_name
    folder.mkdir(parents=True,exist_ok=True)
    total = args.frames-1
    scene.frame_start = 1
    scene.frame_end = total+1
    scene.render.fps = 24
    camera = scene.camera
    anchors = []
    for i in range(total+1):
        aim(camera,*pose(path,i/total))
        anchors.append(projections(scene))
        if args.save:
            for attr in ['location','rotation_euler']:
                camera.keyframe_insert(attr,frame=i+1)
            for attr in ['lens','shift_y']:
                camera.data.keyframe_insert(attr,frame=i+1)
            scene.world.mist_settings.keyframe_insert('start',frame=i+1)
    (folder/'projection.json').write_text(json.dumps(anchors),encoding='utf8')
    if args.save:
        scene.frame_set(1)
        scene.render.filepath = '//'+args.pass_name+'/frame-'
        bpy.ops.file.pack_all()
        bpy.ops.wm.save_as_mainfile(filepath=str(WORK/(args.pass_name+'.blend')),compress=True)
    for i in (args.only if args.only is not None else range(total+1)):
        target = folder / f'frame-{i:04}.png'
        if target.exists() and args.resume:
            continue
        scene.frame_set(i+1)
        aim(camera,*pose(path,i/total))
        expose(scene,target)
