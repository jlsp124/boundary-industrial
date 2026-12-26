"""Project physical annotation anchors with the same lens as Cycles."""
from pathlib import Path
import json

import numpy as np
from blender.lens import TALL, WIDE, pose

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT/'.local'/'blender'
DATA = json.loads((WORK/'layout.json').read_text(encoding='utf8'))
BAYS = {u['id']:u for u in DATA['units']}


def project(keys, t, ratio):
    eye, target, lens, shift = pose(keys,t)
    def unit(v):
        return v/np.linalg.norm(v)
    look = unit(np.subtract(target,eye))
    right = unit(np.cross(look,[0,0,1]))
    up = np.cross(right,look)

    def uv(p):
        delta = np.subtract(p,eye)
        scale = lens/(36*np.dot(look,delta))
        return [round(float(.5+scale*np.dot(right,delta)),5),
                round(float(.5+ratio*(shift-scale*np.dot(up,delta))),5)]
    return uv


def measure(u, x, y, z):
    return (u['originX']+u['sign']*x,u['frontY']+u['sign']*y,z)


def roof(u):
    return (u['centerX'],u['centerY'],u['clear']+3)


def track(keys, ratio, count=145):
    u = BAYS[DATA['featured']]
    door = u['doorX']-u['doorWidth']/2
    data = []
    for i in range(count):
        uv = project(keys,i/(count-1),ratio)
        data.append([uv(measure(u,door,-.7,z)) for z in (0,u['doorHeight'])] +
                    [uv(measure(u,door+u['doorWidth'],-.7,u['doorHeight'])),
                     uv(measure(BAYS['A05'],BAYS['A05']['entryX'],-3,.1)),
                     uv(measure(BAYS['A05'],BAYS['A05']['doorX'],-28,.1)),
                     uv(roof(BAYS['A05'])),uv(roof(BAYS['B06']))])
    return data


if __name__ == '__main__':
    out = ROOT/'src'/'data'/'tracks.json'
    tracks = {}
    for name, keys, ratio in [('wide',WIDE,1.6), ('tall',TALL,1/2.1)]:
        rows = track(keys,ratio)
        reference = WORK/('Boundary-'+name.title())/'projection.json'
        if reference.is_file():
            for row, check in zip(rows,json.loads(reference.read_text()),strict=True):
                if not np.allclose(row[-2],check['A05'],atol=.0001):
                    raise RuntimeError(f'Check {name} camera alignment at {row[-2]} vs {check["A05"]}')
        # Store each marker only during the relevant part of the shot.
        tracks[name] = {
            'door': [[round(x*10000) for pt in r[:3] for x in pt] for r in rows[:61]],
            'yard': [[round(x*10000) for pt in r[3:5] for x in pt] for r in rows[44:113]],
            'roofs': rows[-1][-2:],
        }
    out.write_text(json.dumps(tracks,separators=(',',':'))+'\n', encoding='utf8')
