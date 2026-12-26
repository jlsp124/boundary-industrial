"""Rebuild the published photography, camera moves and editable Blender scenes."""
import argparse
import os
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
STUDIO = Path('.local/blender')
SKY = ['--sky','cloud','--rotation','-81']
EXTERIOR = ['--landscape','--fleet',*SKY]
WORKSHOP = ['--workshop','--fleet',*SKY,'--views','joinery','landing']
SHOTS = {
    'wide': ('Boundary-Wide', (2400,1500), 30,
             [*EXTERIOR,'--film','wide','--frames','145','--only','0','144','--mask']),
    'tall': ('Boundary-Tall', (1080,2268), 24,
             [*EXTERIOR,'--film','tall','--frames','145','--only','0','144','--mask']),
    'evening': ('Boundary-Evening', (1560,1664), 23,
                ['--landscape',*SKY,'--evening','--views','evening']),
    'workshop': ('Boundary-Workshop', (1728,1200), 24, WORKSHOP),
    'vacant': ('Boundary-Shell', (1728,1200), 24, [*WORKSHOP,'--vacant']),
    'film-tall': ('Flight-Tall', (760,1596), 7, [*EXTERIOR,'--film','tall','--frames','145']),
    'film-wide': ('Flight-Wide', (1536,960), 7, [*EXTERIOR,'--film','wide','--frames','145']),
}
# Source basename, output basename and responsive widths in pixels.
PLATES = {
    'wide': [('frame-0000','arrival',[1360,1920,2400]),('frame-0144','court',[1360,1920])],
    'tall': [('frame-0000','arrival-tall',[560,820,1080]),('frame-0144','court-tall',[560,820,1080])],
    'evening': [('evening','evening',[650,1180,1560])],
    'workshop': [('joinery','joinery',[240,760,1180,1728]),('landing','landing',[240,760,1180,1728])],
    'vacant': [('joinery','vacant',[760,1180,1728]),('landing','loft',[760,1180,1728])],
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('shots',nargs='+',choices=[*SHOTS,'all'])
    parser.add_argument('--threads',type=int,default=6)
    parser.add_argument('--resume',action='store_true',help='Skip existing frames in an unchanged movie')
    parser.add_argument('--pack-only',action='store_true',help='Encode existing renders and rebuild tracks')
    parser.add_argument('--dry-run',action='store_true',help='List commands without writing files')
    args = parser.parse_args()
    if args.threads<1:
        parser.error('Expected a positive thread count')
    shots = list(SHOTS) if 'all' in args.shots else list(dict.fromkeys(args.shots))

    def run(*arguments):
        command = list(map(str,arguments))
        print(subprocess.list2cmdline(command), flush=True)
        if not args.dry_run:
            subprocess.run(command,cwd=ROOT,check=True)

    run('node','tools/export-layout.mjs')
    if not args.pack_only:
        run(sys.executable,'tools/materials.py')
    for shot in shots:
        name, size, samples, options = SHOTS[shot]
        folder = STUDIO/name
        movie = shot.startswith('film-')
        if not args.pack_only:
            flags = (['--resume'] if args.resume else []) if movie else ['--save']
            run(os.environ.get('BLENDER','blender'),'-b','--factory-startup','--disable-autoexec',
                '-t',args.threads,'--python-exit-code','1','-P','tools/blender/build.py','--',
                '--pass-name',name,*options,*flags,'--size',*size,'--samples',samples)
        if movie:
            run(sys.executable,'tools/film.py',shot[5:],'--source',folder)
        else:
            for source,key,widths in PLATES[shot]:
                mask = ['--mask'] if key.startswith('arrival') else []
                run(sys.executable,'tools/plates.py',folder/(source+'.png'),key,*widths,*mask)
    if any('wide' in key or 'tall' in key for key in shots):
        run(sys.executable,'tools/tracks.py')


if __name__ == '__main__':
    main()
