"""Prepare the optional CC0 environment and surfaces, and OFL sign type."""
import argparse
from hashlib import sha256
from pathlib import Path
from urllib.request import Request, urlopen

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

STUDIO = Path(__file__).resolve().parents[1] / '.local' / 'blender'
BASE = 'https://dl.polyhaven.org/file/ph-assets/'
PAVING = BASE+'Textures/jpg/2k/aerial_asphalt_01/aerial_asphalt_01_'
SKY = 'kloofendal_overcast_puresky'
FILES = {
    'asphalt-Diffuse.jpg': (PAVING+'diff_2k.jpg', 'a85ce28b8e6ed90acb0234832969b27f5b73fe055a0d5b94f34fc2943d319fb5'),
    'asphalt-Rough.jpg': (PAVING+'rough_2k.jpg', '20fdcdc9fc2a3efef83fd8a3453d2bc0a8543ee3ebb2badf148e4c142704eeff'),
    'asphalt-nor_gl.jpg': (PAVING+'nor_gl_2k.jpg', 'cb7e5b75ff47ad672ab820f71b77566419b612e52e7791c5ed90a7fa27b71807'),
    SKY+'.hdr': (BASE+'HDRIs/hdr/4k/'+SKY+'_4k.hdr', '77ade807bd208195073a51b970dea574fa70cd80cf666aeedf5cd416ab5c8abd'),
    'archivo.ttf': ('https://raw.githubusercontent.com/google/fonts/main/ofl/archivo/Archivo%5Bwdth,wght%5D.ttf',
                    '0e094a7d3c7c4c25cf1310c4b30014f1dae9332220b1c2c88f4fa996f0b05053'),
}


def prepare(folder):
    folder.mkdir(parents=True, exist_ok=True)
    for name, (url, digest) in FILES.items():
        dest = folder / name
        if dest.is_file():
            data = dest.read_bytes()
        else:
            req = Request(url, headers={'User-Agent': 'Boundary materials/1.0'})
            with urlopen(req, timeout=80) as response:
                data = response.read()
        if sha256(data).hexdigest() != digest:
            raise ValueError(f'{name} changed. Review its source and licence before using it.')
        if not dest.exists():
            dest.write_bytes(data)
        print(name, 'verified')
    font = TTFont(folder/'archivo.ttf', recalcTimestamp=False)
    instance = instantiateVariableFont(font, {'wght':740, 'wdth':90}, updateFontNames=False)
    instance.save(folder/'signs.ttf')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--folder', type=Path, default=STUDIO)
    prepare(parser.parse_args().folder)
