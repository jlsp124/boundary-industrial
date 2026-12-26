"""Colour finish and responsive WebP encoding of the original Cycles renders."""
from pathlib import Path
import argparse

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'public' / 'views'
STUDIO = ROOT / '.local' / 'blender'


def finish(image):
    # Keep the white membrane neutral and the dark steel just above black.
    pix = np.asarray(image.convert('RGB'), dtype=np.float32)
    val = pix.mean(axis=2, keepdims=True)
    pix = val + (pix-val)*.94
    shadow = np.maximum(0,1-val/140)
    pix += shadow * np.array([-1,3.5,5],dtype=np.float32)
    pix = (pix-105)*1.043+105
    grain = np.random.default_rng(2157).normal(0,1.32,size=val.shape).astype(np.float32)
    return Image.fromarray(np.clip(pix+grain,0,255).astype(np.uint8))


def encode(source, name, widths, mask):
    ASSETS.mkdir(exist_ok=True,parents=True)
    image = finish(Image.open(source))
    for w in widths:
        w = min(w, image.width)
        out = image.resize((w, round(w*image.height/image.width)),Image.Resampling.LANCZOS)
        out = out.filter(ImageFilter.UnsharpMask(radius=1.25,percent=54,threshold=5))
        out.save(ASSETS / f'{name}-{w}.webp',quality=91,method=5)
    if mask:
        depth = Image.open(source.parent/'title-0001.png').convert('L')
        matte = Image.new('RGBA',depth.size,(255,255,255,0))
        matte.putalpha(depth.point(lambda l: min(255,max(0,(l-62)*2.2))))
        matte.save(ASSETS / f'{name}-mask.webp',lossless=True,method=6)


if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('source', type=Path)
    parser.add_argument('name')
    parser.add_argument('widths', type=int, nargs='+')
    parser.add_argument('--mask',action='store_true')
    args=parser.parse_args()
    encode(args.source, args.name, args.widths, args.mask)
