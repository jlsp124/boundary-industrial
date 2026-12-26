"""Grade a Cycles sequence and encode with short seek intervals for scroll."""
import argparse
import subprocess
from pathlib import Path

import imageio_ffmpeg
from PIL import Image
from plates import ROOT, STUDIO, finish

FILMS = ROOT / 'src' / 'assets' / 'film'


def encode(folder, output, count, quality, key_interval):
    names = [folder/f'frame-{i:04}.png' for i in range(count)]
    if not all(f.is_file() for f in names):
        raise FileNotFoundError(next(f for f in names if not f.is_file()))
    with Image.open(names[0]) as image:
        w,h = image.size
    output.parent.mkdir(exist_ok=True, parents=True)
    tmp = output.with_suffix('.tmp.mp4')
    args = [
        imageio_ffmpeg.get_ffmpeg_exe(), '-loglevel','error','-y',
        '-f','rawvideo','-vcodec','rawvideo','-pix_fmt','rgb24','-s',f'{w}x{h}',
        '-framerate','24','-i','-', '-an','-c:v','libx264','-threads','4',
        '-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
        '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
        '-preset','slow','-crf',str(quality),'-movflags','+faststart',
        '-g',str(key_interval),'-bf','0','-sc_threshold','0', '-map_metadata','-1',str(tmp),
    ]
    with subprocess.Popen(args,stdin=subprocess.PIPE) as proc:
        for name in names:
            with Image.open(name) as image:
                if image.size != (w,h):
                    raise ValueError('Inconsistent camera resolution at '+str(name))
                proc.stdin.write(finish(image).tobytes())
        proc.stdin.close()
        if proc.wait():
            raise RuntimeError('H.264 conversion failed')
    tmp.replace(output)
    print(output, count, 'frames', output.stat().st_size, 'bytes')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('path',choices=['wide','tall'])
    parser.add_argument('--source',type=Path)
    parser.add_argument('--out',type=Path)
    parser.add_argument('--frames',type=int,default=145)
    parser.add_argument('--crf',type=int,default=24)
    parser.add_argument('--interval',type=int,default=8)
    args = parser.parse_args()
    encode(args.source or STUDIO/('film-'+args.path), args.out or FILMS/('rise-'+args.path+'.mp4'),
           args.frames, args.crf, args.interval)
