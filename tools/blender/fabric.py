"""Shared modelling vocabulary. Drawings use feet, Blender and glTF use metres."""
import math
import os
import sys
import json
from pathlib import Path
from types import SimpleNamespace

import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / '.local' / 'blender'
DATA = json.loads((WORK / 'layout.json').read_text(encoding='utf8'))
UNITS = [SimpleNamespace(**u) for u in DATA['units']]
FEATURED = next(u for u in UNITS if u.id == DATA['featured'])
FT = DATA['foot']
WEB = '--web' in sys.argv
DETAILED = not WEB
TAU = 2 * math.pi
ASSETS = {}
COLLECTIONS = {}
SWATCHES = {}
FONTS = {}


def rgb(code):
    def linear(c):
        return c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4
    return tuple(linear(int(code[i:i+2], 16)/255) for i in (0, 2, 4))


def collection(name):
    if name not in COLLECTIONS:
        col = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(col)
        COLLECTIONS[name] = col
    return COLLECTIONS[name]


def link(obj, parent):
    (collection(parent) if isinstance(parent, str) else parent).objects.link(obj)
    return obj


def group(name, parent, position=(0, 0, 0), angle=0):
    obj = bpy.data.objects.new(name, None)
    obj.empty_display_size = .3
    obj.location = Vector(position) * FT
    obj.rotation_euler.z = math.radians(angle)
    return link(obj, parent)


def material(name, colour, rough=.55, metal=0, variance=0, scale=1, bump=0,
             grain=(1, 1, 1), emission=0, transmission=0, coat=0):
    """Real-world noise frequencies prevent stretching when a bay is widened."""
    colour = rgb(colour)
    SWATCHES[name] = colour
    if WEB:
        return
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = (*colour, 1)
    nodes, lines = mat.node_tree.nodes, mat.node_tree.links
    shader = nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*colour, 1)
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Roughness'].default_value = rough
    shader.inputs['Coat Weight'].default_value = coat
    if transmission:
        shader.inputs['Transmission Weight'].default_value = transmission
        shader.inputs['IOR'].default_value = 1.48
    if emission:
        shader.inputs['Emission Color'].default_value = (*colour, 1)
        shader.inputs['Emission Strength'].default_value = emission
    if variance or bump:
        tex = nodes.new('ShaderNodeTexCoord')
        tex.location = (-1150, 80)
        vector = nodes.new('ShaderNodeVectorMath')
        vector.operation = 'MULTIPLY'
        vector.inputs[1].default_value = grain
        vector.location = (-955, 100)
        lines.new(tex.outputs['Object'], vector.inputs[0])
        if variance:
            noise = nodes.new('ShaderNodeTexNoise')
            noise.location = (-730, 260)
            noise.inputs['Scale'].default_value = scale
            noise.inputs['Detail'].default_value = 5
            noise.inputs['Roughness'].default_value = .71
            lines.new(vector.outputs[0], noise.inputs[0])
            ramp = nodes.new('ShaderNodeValToRGB')
            ramp.location = (-470, 260)
            for stop, p, v in zip(ramp.color_ramp.elements, [.23, .77], [1-variance, 1+variance]):
                stop.position = p
                stop.color = tuple(t*v for t in colour) + (1,)
            lines.new(noise.outputs['Fac'], ramp.inputs[0])
            lines.new(ramp.outputs[0], shader.inputs['Base Color'])
        if bump:
            fine = nodes.new('ShaderNodeTexNoise')
            fine.location = (-710, -110)
            fine.inputs['Scale'].default_value = 52
            fine.inputs['Detail'].default_value = 3
            lines.new(vector.outputs[0], fine.inputs[0])
            relief = nodes.new('ShaderNodeBump')
            relief.location = (-430, -110)
            relief.inputs['Distance'].default_value = bump
            relief.inputs['Strength'].default_value = .38
            lines.new(fine.outputs['Fac'], relief.inputs['Height'])
            lines.new(relief.outputs['Normal'], shader.inputs['Normal'])
    ASSETS[name] = mat
    return mat


def surfaces():
    material('Precast', 'b8b5a9', .75, 0, .26, 1.25, .0018, (2, 2, .65))
    material('Sill', '878478', .7, 0, .28, 3, .002)
    material('Pale', 'e8e8df', .48, .15, .08, 2)
    material('Bone', 'dedbd0', .57, .09, .08, 2)
    material('Zinc', '313739', .4, .48, .18, 2, .0003, (5, 5, .5))
    material('Slate', '505658', .41, .38, .15, 1.1)
    material('Steel', '747a78', .37, .62)
    material('Silver', 'b2b4b2', .31, .67)
    material('Galvanized', 'a7a8a0', .51, .52, .26, 6, .001)
    material('Char', '202425', .36, .35, .13, 3)
    material('Seam', '10171b', .69)
    material('Rubber', '1b1c1c', .73, 0, .09, 4)
    material('Glass', '8ea5b4', .047, .68, transmission=.19, coat=.52)
    material('Spandrel', '526b7b', .076, .59, coat=.66)
    material('Mirror', '72929d', .09, .78, coat=.72)
    material('Clear', '99aeb4', .097, .19, transmission=.68, coat=.45)
    material('Light', 'ffcf92', .38, emission=4)
    material('Bright', 'fff4e2', .43, emission=7)
    material('Sign', 'ff581a', .36, .11, emission=.08)
    material('Safety', 'eca42b', .38, .22)
    material('Cedar', 'ab6939', .54, 0, .42, 4, .001, (10, 8, .6))
    material('Pine', 'cf945d', .54, 0, .3, 3, .001, (11, 11, .5))
    material('Larch', 'c07c42', .5, 0, .36, 4, .001, (8, 8, .8))
    material('Slab', 'a6a69f', .42, .05, .3, .87, .001, coat=.12)
    material('Roof', 'c8c9c0', .72, 0, .17, 1.2, .0007)
    material('Apron', 'b2afa8', .69, 0, .46, 1.57, .004)
    material('Asphalt', '454647', .425, 0, .73, 2.86, .009)
    material('Worn', '626263', .65, 0, .46, 1.4, .0034)
    material('Stripe', 'f6f4de', .6, 0, .28, 8, .002)
    material('Blue', '225998', .6)
    material('Red', 'ad3925', .3, .24, coat=.4)
    material('Sand', 'beac90', .34, .29, coat=.5)
    material('Green', '405452', .3, .24, coat=.5)
    material('Black', '242728', .29, .52, coat=.46)
    material('Taillight', 'ce2d1e', .19, .32)
    material('Trunk', '55402c', .81, 0, .55, 2, .004, (6, 6, .5))
    material('Earth', '665138', .88, 0, .76, 1.8, .008)
    material('Grass', '647444', .84, 0, .58, 1.1, .004)
    material('Moss', '555f36', .86, 0, .66, 1.8, .006)
    material('Rock', '8b8374', .83, 0, .58, 1.5, .007)
    material('Shade', '253d31', .78)
    material('Fir', '3d5839', .8)
    material('Bough', '526c43', .82)
    material('Tip', '72864f', .76)
    material('Aspen', '99a64c', .8)
    material('Reed', 'b89d64', .8)
    material('Gold', 'd49a3e', .8)
    if DETAILED and (WORK/'asphalt-Diffuse.jpg').exists():
        pavement()


def pavement():
    """The CC0 aggregate scan supplements the procedural site material."""
    tree = ASSETS['Asphalt'].node_tree
    shader = tree.nodes.get('Principled BSDF')
    link = tree.links.new
    coords = tree.nodes.new('ShaderNodeTexCoord')
    coords.location = (-1430,720)
    scale = tree.nodes.new('ShaderNodeVectorMath')
    scale.operation = 'SCALE'
    scale.inputs['Scale'].default_value = 1/26
    scale.location = (-1210,720)
    link(coords.outputs['UV'],scale.inputs[0])
    def photo(kind,y):
        n = tree.nodes.new('ShaderNodeTexImage')
        n.location = (-970,y)
        n.image = bpy.data.images.load(str(WORK/('asphalt-'+kind+'.jpg')))
        if kind!='Diffuse':
            n.image.colorspace_settings.name = 'Non-Color'
        link(scale.outputs[0],n.inputs[0])
        return n.outputs[0]
    colour = tree.nodes.new('ShaderNodeMixRGB')
    colour.location = (-470,720)
    colour.blend_type = 'MULTIPLY'
    colour.inputs[0].default_value = .91
    colour.inputs[2].default_value = (.43,.465,.457,1)
    link(photo('Diffuse',910),colour.inputs[1])
    link(colour.outputs[0],shader.inputs['Base Color'])
    rough = tree.nodes.new('ShaderNodeMath')
    rough.location = (-370,550)
    rough.operation = 'MULTIPLY'
    rough.inputs[1].default_value = .74
    link(photo('Rough',600),rough.inputs[0])
    link(rough.outputs[0],shader.inputs['Roughness'])
    normal = tree.nodes.new('ShaderNodeNormalMap')
    normal.location = (-610,1040)
    normal.inputs['Strength'].default_value = .75
    link(photo('nor_gl',1240),normal.inputs[1])
    link(normal.outputs[0],shader.inputs['Normal'])


BOX_FACES = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4),
             (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
CORNERS = [(-1,-1,-1), (1,-1,-1), (1,1,-1), (-1,1,-1),
           (-1,-1,1), (1,-1,1), (1,1,1), (-1,1,1)]


class Part:
    """Batch small parts into named controllable meshes, retaining surface assignments."""
    def __init__(self, name, folder='Court', parent=None):
        self.name, self.folder, self.parent = name, folder, parent
        self.v, self.f, self.keys = [], [], []

    def add(self, points, faces, key):
        base = len(self.v)
        self.v.extend(points)
        self.f.extend(tuple(i+base for i in face) for face in faces)
        self.keys.extend([key]*len(faces))

    def face(self, key, points):
        self.add(points, [tuple(range(len(points)))], key)

    def box(self, k, x, y, z, w, d, h, angle=0):
        if min(w, d, h) <= 0:
            raise ValueError(f'{self.name}: invalid box {k} {w} {d} {h}')
        a, b, c = w/2, d/2, h/2
        if angle:
            co, si = math.cos(angle), math.sin(angle)
            vs = [(x+i*a*co-j*b*si, y+i*a*si+j*b*co, z+m*c) for i,j,m in CORNERS]
        else:
            vs = [(x+i*a, y+j*b, z+m*c) for i,j,m in CORNERS]
        self.add(vs, BOX_FACES, k)

    def beam(self, k, start, end, w, d=None):
        start, end = Vector(start), Vector(end)
        axis = end-start
        rot = axis.to_track_quat('Z','Y').to_matrix()
        mid = (start+end)/2
        self.add([tuple(mid + rot @ Vector((a*w/2, b*(d or w)/2, c*axis.length/2)))
                  for a,b,c in CORNERS], BOX_FACES, k)

    def pipe(self, k, start, end, r, n=10, r2=None):
        start, end = Vector(start), Vector(end)
        rot = (end-start).to_track_quat('Z','Y').to_matrix()
        points = [tuple(p + rot @ Vector((radius*math.cos(i*TAU/n), radius*math.sin(i*TAU/n), 0)))
                  for p,radius in [(start, r), (end, r2 if r2 is not None else r)] for i in range(n)]
        faces = [(i, (i+1)%n, n+(i+1)%n, n+i) for i in range(n)]
        faces.extend([tuple(reversed(range(n))), tuple(range(n,2*n))])
        self.add(points, faces, k)

    def finish(self, bevel=0, unwrap=True):
        if not self.v:
            return None
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata([(x*FT,y*FT,z*FT) for x,y,z in self.v], [], self.f)
        mesh.update()
        obj = link(bpy.data.objects.new(self.name, mesh), self.folder)
        obj.parent = self.parent
        if WEB:
            # One vertex-coloured primitive per controllable layer in the GLB.
            colors = mesh.color_attributes.new(name='Surface', type='BYTE_COLOR', domain='CORNER')
            data = []
            for face, key in zip(self.f, self.keys):
                data.extend([*SWATCHES[key], 1]*len(face))
            colors.data.foreach_set('color', data)
            mesh.color_attributes.active_color = colors
        else:
            slots = {key: i for i, key in enumerate(dict.fromkeys(self.keys))}
            for key in slots:
                mesh.materials.append(ASSETS[key])
            mesh.polygons.foreach_set('material_index', [slots[key] for key in self.keys])
            if unwrap:
                # Box projection, one UV repeat per metre.
                uv = mesh.uv_layers.new(name='Metres')
                coords = []
                for poly, face in zip(mesh.polygons, self.f):
                    i = max(range(3), key=lambda j: abs(poly.normal[j]))
                    a,b = [(1,2), (0,2), (0,1)][i]
                    for v in face:
                        coords.extend((self.v[v][a]*FT, self.v[v][b]*FT))
                uv.data.foreach_set('uv', coords)
            if bevel:
                mod = obj.modifiers.new('Edge glint', 'BEVEL')
                mod.width = bevel * FT
                mod.segments = 2
                mod.limit_method = 'ANGLE'
                mod.use_clamp_overlap = False
                mod.harden_normals = True
                normal = obj.modifiers.new('Planar normals', 'WEIGHTED_NORMAL')
                normal.keep_sharp = True
        self.v.clear()
        self.f.clear()
        self.keys.clear()
        return obj


def typeface(s, height):
    data = bpy.data.curves.new('Lettering ' + s, 'FONT')
    data.body = s
    data.align_x = 'CENTER'
    data.align_y = 'CENTER'
    data.resolution_u = 2 if WEB else 5
    font_path = WORK / 'signs.ttf'
    if font_path.exists():
        if 'signs' not in FONTS:
            FONTS['signs'] = bpy.data.fonts.load(str(font_path))
        data.font = FONTS['signs']
    data.size = height * FT * 1.43
    data.space_character = .96
    return data


def web_number(p, s, x, y, z, height):
    """Bake only the visible front of the unit sign into its existing facade mesh."""
    data = typeface(s,height)
    data.fill_mode = 'FRONT'
    obj = link(bpy.data.objects.new('Stencil '+s,data),p.folder)
    bpy.context.view_layer.update()
    mesh = obj.to_mesh()
    mesh.calc_loop_triangles()
    points = [(x+v.co.x/FT,y,z+v.co.y/FT) for v in mesh.vertices]
    faces = [tuple(t.vertices) for t in mesh.loop_triangles if t.normal.z>0]
    if not faces:
        raise RuntimeError('No sign geometry for '+s)
    p.add(points,faces,'Pale')
    obj.to_mesh_clear()
    bpy.data.objects.remove(obj,do_unlink=True)
    bpy.data.curves.remove(data)


def lettering(s, mat, x, y, z, height, folder, parent=None, angle=0, depth=.036):
    if WEB:
        return
    data = typeface(s, height)
    data.extrude = depth * FT
    data.bevel_depth = .006 * FT
    obj = link(bpy.data.objects.new('Mark ' + s, data), folder)
    data.materials.append(ASSETS[mat])
    obj.parent = parent
    obj.location = Vector((x,y,z))*FT
    obj.rotation_euler = (math.pi/2, 0, math.radians(angle))
    return obj
