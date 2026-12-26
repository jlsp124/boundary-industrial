"""Generate editable sources, camera plates and the web model from one schedule."""
import argparse
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).parent.resolve()))
from fabric import WEB, WORK, surfaces
from architecture import buildings
from court import hardscape
from studio import rig, aim, expose, VIEWS


def arguments():
    parser = argparse.ArgumentParser()
    parser.add_argument('--web', action='store_true')
    parser.add_argument('--fleet', action='store_true')
    parser.add_argument('--landscape', action='store_true')
    parser.add_argument('--save', action='store_true')
    parser.add_argument('--sky',choices=['mist','cloud','snow'])
    parser.add_argument('--rotation', type=float, default=0)
    parser.add_argument('--mask',action='store_true')
    parser.add_argument('--open-door', action='store_true')
    parser.add_argument('--workshop', action='store_true')
    parser.add_argument('--vacant', action='store_true', help='Show the workshop shell without the joinery fit-out')
    parser.add_argument('--sunset', action='store_true')
    parser.add_argument('--evening', action='store_true')
    parser.add_argument('--views', nargs='*', choices=VIEWS, default=[])
    parser.add_argument('--samples', type=int, default=5)
    parser.add_argument('--size', type=int, nargs=2, default=[900, 540])
    parser.add_argument('--film',choices=['wide','tall'])
    parser.add_argument('--frames',type=int,default=145)
    parser.add_argument('--only',type=int,nargs='*')
    parser.add_argument('--resume',action='store_true')
    parser.add_argument('--pass-name', default='proof')
    return parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])


def main():
    args = arguments()
    if args.vacant and not args.workshop:
        raise ValueError('--vacant requires --workshop')
    if sys.platform == 'win32':
        # Leave interactive work responsive during long CPU renders.
        import ctypes
        kernel = ctypes.windll.kernel32
        kernel.SetPriorityClass(ctypes.c_void_p(-1), 0x4000)  # BELOW_NORMAL
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    surfaces()
    buildings(args.open_door or args.workshop, args.workshop)
    hardscape()
    if args.fleet:
        from vehicles import fleet
        fleet()
    scene = bpy.context.scene
    if WEB:
        bpy.ops.export_scene.gltf(
            filepath=str(WORK / 'court.glb'), export_format='GLB',
            export_materials='NONE', export_vertex_color='ACTIVE',
            export_active_vertex_color_when_no_material=True,
            export_animations=False, export_extras=True, export_yup=True,
            export_texcoords=False, export_normals=True, export_cameras=False,
            export_lights=False, export_apply=True)
        return
    if args.landscape:
        from planting import planting
        planting()
    camera = rig(scene, args.samples, args.size, args.sunset, args.sky, args.rotation,
                 args.pass_name if args.mask else None)
    if args.workshop:
        from workshop import joinery
        joinery(args.vacant)
    if args.evening:
        from evening import close_up
        close_up(scene)
    if args.film:
        from flight import sequence
        return sequence(scene,args)
    aim(camera, *VIEWS[args.views[0] if args.views else 'approach'])
    if args.save:
        bpy.ops.file.pack_all()
        bpy.ops.wm.save_as_mainfile(filepath=str(WORK/(args.pass_name+'.blend')), compress=True)
    for name in args.views:
        aim(camera, *VIEWS[name])
        expose(scene, WORK / args.pass_name / (name+'.png'))


if __name__ == '__main__':
    main()
