"""Two camera paths through the same model. Coordinates are in drawing feet."""
import json
import math
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector
from fabric import FT, WORK, UNITS
from studio import VIEWS, aim, expose

# Each key is (progress, eye, look at, lens in mm, lens shift).
WIDE = [
    (0, *VIEWS['arrival']),
    (.15, (-295,-20,17), (-159,138,19), 41, .028),
    (.3, (-279,-32,36), (-133,115,16), 37.5, .019),
    (.46, (-293,-62,89), (-93,87,9), 35, .022),
    (.62, (-345,-119,168),(-51,42,7),31.5,.014),
    (.8, (-436,-266,310),(-15,15,4),30.5,.003),
    (1, (-518,-467,463), (0,4,4),32,0),
]

TALL = [
    (0, *VIEWS['walk']),
    (.15,(-260,-32,14),(-208,87,16),64,.016),
    (.3,(-253,-38,36),(-196,91,16),53,.01),
    (.46,(-293,-56,85),(-156,81,9),42,0),
    (.62,(-368,-62,166),(-99,49,7),34,.015),
    (.8,(-518,-93,280),(-53,9,4),31.5,0),
    (1,(-686,-115,530),(-24,0,0),37,.01),
]


def hermite(a, b, c, d, t):
    """Nonuniform cubic interpolation, flat velocity only at the two ends."""
    start = b[1]
    end = c[1]
    start_v = (end-a[1])/(c[0]-a[0]) if a!=b else 0
    end_v = (d[1]-start)/(d[0]-b[0]) if c!=d else 0
    width = c[0]-b[0]
    u = (t-b[0])/width
    return ((1-3*u*u+2*u**3)*start+(3*u*u-2*u**3)*end+
            (u-2*u*u+u**3)*width*start_v+(u**3-u*u)*width*end_v)


def pose(keys, t):
    cells = [(k,*p,*target,lens,shift) for k,p,target,lens,shift in keys]
    i = next(i for i in range(len(cells)-1) if t<=cells[i+1][0])
    section = [cells[max(0,min(len(keys)-1,i+j))] for j in (-1,0,1,2)]
    values = [hermite(*[(key[0],key[j]) for key in section],t) for j in range(1,9)]
    return values[:3],values[3:6],values[6],values[7]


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
