"""Grade a Cycles sequence and encode with short seek intervals for scroll."""
import argparse
import hashlib
import json
import subprocess
from pathlib import Path

import av
import imageio_ffmpeg
from PIL import Image
from plates import ROOT, STUDIO, finish

FILMS = ROOT / 'src' / 'assets' / 'film'


def write_index(movie):
    """Index only the single contiguous, zero-reorder H.264 stream we encode here."""
    with av.open(str(movie)) as container:
        stream = container.streams.video[0]
        codec = stream.codec_context
        desc = codec.extradata
        packets = [p for p in container.demux(stream) if p.size]
        if len(container.streams) != 1 or stream.average_rate != 24 or codec.name != 'h264':
            raise ValueError('Expected one 24 fps H.264 track')
        if any(p.dts != p.pts for p in packets):
            raise ValueError('Use -bf 0 to keep decoding order equal to presentation order')
        if any(p.pos + p.size != q.pos for p, q in zip(packets, packets[1:])):
            raise ValueError('Video packets must be contiguous')
        index = {
            'codec': 'avc1.'+desc[1:4].hex(),
            'width': codec.width, 'height': codec.height, 'description': list(desc),
            'keys': [i for i,p in enumerate(packets) if p.is_keyframe],
            'offsets': [p.pos for p in packets]+[packets[-1].pos+packets[-1].size],
            'sha256': hashlib.sha256(movie.read_bytes()).hexdigest(),
        }
        if index['offsets'][-1] != movie.stat().st_size:
            raise ValueError('The stream must use faststart')
    movie.with_suffix('.json').write_text(json.dumps(index,separators=(',',':'))+'\n',
                                          encoding='utf8',newline='\n')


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
    write_index(output)
    print(output, count, 'frames', output.stat().st_size, 'bytes')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('path',choices=['wide','tall'])
    parser.add_argument('--source',type=Path)
    parser.add_argument('--out',type=Path)
    parser.add_argument('--frames',type=int,default=145)
    parser.add_argument('--crf',type=int,default=24)
    parser.add_argument('--interval',type=int,default=8)
    parser.add_argument('--index-only',action='store_true')
    args = parser.parse_args()
    target = args.out or FILMS/('rise-'+args.path+'.mp4')
    if args.index_only:
        write_index(target)
    else:
        encode(args.source or STUDIO/('Flight-'+args.path.title()), target, args.frames, args.crf, args.interval)
