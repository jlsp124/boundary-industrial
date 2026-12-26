"""Original camera positions. Positions and targets are expressed in drawing feet."""
import math
from pathlib import Path

import bpy
from mathutils import Vector

from fabric import WORK, FT, link

VIEWS = {
    'approach': ((-327,-15,24),(-151,96,19),34,.034),
    'porch': ((-298,-11,10),(-186,97,16),34,.054),
    'twilight': ((-320,-29,14),(-185,109,18),35,.076),
    'canopy': ((-336,-11,21),(-182,115,21),37,.06),
    'face': ((-271,-16,6),(-190,91,13),30,.052),
    'grove': ((-371,-23,32),(-166,92,2),35,.084),
    'west': ((-355,7,32),(-182,95,13),32,.061),
    'dawn': ((-302,-18,12),(-193,105,21),33,.054),
    'bend': ((-330,4,12),(-173,109,22),37,.057),
    'forest': ((-339,-18,11),(-178,137,15),42,.028),
    'cornerstone': ((-326,-19,12),(-176,138,17),40,.038),
    'range': ((-342,-11,14),(-168,130,15),41,.066),
    'skyline': ((-348,-20,11),(-168,129,13),42,.023),
    'cover': ((-326,-18,10),(-173,145,19),42,.049),
    'mobile': ((-280,-26,9),(-216,88,18),76,.008),
    'shop': ((-283,-35,10),(-212,85,18),72,.007),
    'walk': ((-276,-30,7.5),(-213,84,15),72,-.043),
    'approach2': ((-327,-18,11),(-164,151,20),42,.035),
    'phone': ((-296,-7,10),(-225,91,14),92,.105),
    'phone2': ((-283,-11,7),(-226,89,13),83,.032),
    'phone3': ((-304,-12,12),(-224,98,18),101,.016),
    'phone4': ((-276,-26,9),(-226,87,15),80,.033),
    'trail': ((-329,-14,9),(-168,141,18),44,.054),
    'rise2': ((-350,-76,134),(-70,75,8),32,0),
    'arrival': ((-324,-19,12),(-172,139,20),43,.042),
    'road': ((-323,-23,8),(-176,137,20),45,.035),
    'dolly': ((-323,-20,9),(-198,124,19),39,.046),
    'block': ((-329,4,26),(-182,103,17),36,.087),
    'east': ((-47,-19,17),(-172,90,16),35,.052),
    'turn': ((-269,-26,10),(-190,107,16),32,.048),
    'corner': ((-308,-9,17),(-188,89,18),32,.045),
    'rise': ((-378,-23,75),(-127,70,7),33,.058),
    'overview': ((-605,-525,418),(-2,0,-6),37,.01),
    'southern': ((-275,21,14),(-220,85,16),26,.054),
    'street': ((-352,20,14),(-187,110,18),36,.043),
    'gate': ((-285,-38,16),(-173,91,22),32,.055),
    'entry': ((-253,4,7),(-204,85,12),31,.008),
    'aerial': ((-474,-396,320),(-8,0,4),40,.035),
    'yard': ((-424,2,193),(-52,0,9),29,.035),
    'cross': ((-132,-670,592),(0,0,0),39,.012),
    'work': ((-199,158,10),(-216,86,9),26,0),
    'inside': ((-194,93,7),(-221,149,11),22,0),
}


def rig(scene, samples, size, golden=False, sky_name=None, rotation=0, mask=None):
    scene.unit_settings.system = 'METRIC'
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = .028 if samples > 12 else .075
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = 'OPENIMAGEDENOISE'
    scene.cycles.max_bounces = 5
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 3
    scene.cycles.transmission_bounces = 4
    scene.cycles.transparent_max_bounces = 4
    scene.cycles.sample_clamp_indirect = 4
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.image_settings.compression = 18
    scene.render.film_transparent = True
    scene.render.use_persistent_data = True
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.view_settings.exposure = -.35
    world = bpy.data.worlds.new('Northern daylight')
    world.use_nodes = True
    scene.world = world
    nodes = world.node_tree.nodes
    sky = nodes.new('ShaderNodeTexSky')
    sky.sky_type = 'NISHITA'
    sky.sun_disc = False
    sky.sun_elevation = math.radians(12 if golden else 27)
    sky.sun_rotation = math.radians(127)
    sky.air_density = 1.1
    sky.dust_density = 3 if golden else 1.6
    sky.ozone_density = 1.1
    sky.location = (-540,300)
    world.node_tree.links.new(sky.outputs[0], nodes['Background'].inputs[0])
    nodes['Background'].inputs['Strength'].default_value = .28 if golden else .23
    if sky_name:
        environment(world,sky_name,rotation,golden)
        scene.render.film_transparent = False
    sun_data = bpy.data.lights.new('Low sun', 'SUN')
    sun_data.energy = 5.55 if golden else 6.55
    sun_data.angle = math.radians(1.62)
    sun_data.color = (1,.71,.41) if golden else (1,.864,.684)
    sun = link(bpy.data.objects.new('Low sun', sun_data),'Studio')
    sun.location = (-50,-75,65)
    sun.rotation_euler = Vector((.94,.62,-.31 if golden else -.45)).to_track_quat('-Z', 'Y').to_euler()
    data = bpy.data.cameras.new('Boundary lens')
    data.clip_end = 3000
    data.clip_start = .05
    data.sensor_fit = 'HORIZONTAL'
    scene.camera = link(bpy.data.objects.new('Camera',data),'Studio')
    if 'Horizon' in bpy.data.collections:
        mist(scene, mask)
    return scene.camera


def aim(camera, position, target, lens, shift):
    camera.location = Vector(position)*FT
    camera.rotation_euler = (Vector(target)-Vector(position)).to_track_quat('-Z', 'Y').to_euler()
    camera.data.lens = lens
    camera.data.shift_y = shift
    bpy.context.scene.world.mist_settings.start = 43 + max(0, (camera.location.z-13)*1.48)
    bpy.context.view_layer.update()


SKIES = {
    'mist': 'kloofendal_28d_misty_puresky',
    'cloud': 'kloofendal_overcast_puresky',
    'snow': 'snow_field_puresky'
}


def environment(world, name, rotation, golden):
    tree = world.node_tree
    nodes = tree.nodes
    texcoord = nodes.new('ShaderNodeTexCoord')
    texcoord.location = (-1210, 0)
    mapping = nodes.new('ShaderNodeMapping')
    mapping.location = (-960, 0)
    mapping.inputs['Rotation'].default_value[2] = math.radians(rotation)
    env = nodes.new('ShaderNodeTexEnvironment')
    env.image = bpy.data.images.load(str(WORK/(SKIES[name]+'.hdr')))
    env.location = (-720, 0)
    limit = nodes.new('ShaderNodeVectorMath')
    limit.location = (-380, 0)
    limit.operation = 'MINIMUM'
    limit.inputs[1].default_value = (4,4,4)
    rays = nodes.new('ShaderNodeLightPath')
    rays.location = (-370, -340)
    brightness = nodes.new('ShaderNodeMapRange')
    brightness.location = (-106,-200)
    brightness.inputs['To Min'].default_value = .46 if golden else .57
    brightness.inputs['To Max'].default_value = 2.7 if name=='snow' else 2.22
    bg = nodes['Background']
    bg.location = (250, 0)
    nodes['World Output'].location = (510, 0)
    connect = tree.links.new
    connect(texcoord.outputs['Generated'],mapping.inputs[0])
    connect(mapping.outputs[0],env.inputs[0])
    connect(env.outputs[0],limit.inputs[0])
    connect(limit.outputs[0],bg.inputs[0])
    connect(rays.outputs['Is Camera Ray'],brightness.inputs[0])
    connect(brightness.outputs[0],bg.inputs[1])


def mist(scene, mask):
    scene.view_layers[0].use_pass_mist = True
    scene.world.mist_settings.depth = 480
    scene.world.mist_settings.falloff = 'LINEAR'
    scene.use_nodes = True
    nodes = scene.node_tree.nodes
    nodes.clear()
    layers = nodes.new('CompositorNodeRLayers')
    layers.location = (-500, 0)
    ramp = nodes.new('CompositorNodeValToRGB')
    ramp.location = (-220, -110)
    stops = ramp.color_ramp.elements
    stops[1].color = (.69,.69,.69,1)
    for x, v in ((.095,.022),(.32,.14),(.59,.405),(.998,.65)):
        stops.new(x).color = (v,v,v,1)
    stops[len(stops)-1].color = (.495,.495,.495,1)
    mix = nodes.new('CompositorNodeMixRGB')
    mix.location = (120, 0)
    mix.inputs[2].default_value = (.887,1.057,1.183,1)
    output = nodes.new('CompositorNodeComposite')
    output.location = (340, 0)
    connect = scene.node_tree.links.new
    connect(layers.outputs['Mist'],ramp.inputs[0])
    connect(ramp.outputs[0],mix.inputs[0])
    connect(layers.outputs['Image'],mix.inputs[1])
    connect(mix.outputs[0],output.inputs[0])
    if mask:
        # A depth matte lets the real headline slip behind the near roofline.
        gate = nodes.new('CompositorNodeValToRGB')
        gate.location = (-170,-460)
        matte = gate.color_ramp.elements
        matte[0].position = .055
        matte[1].position = .09
        target = nodes.new('CompositorNodeOutputFile')
        target.location = (130,-460)
        target.base_path = str(WORK/mask)
        target.format.file_format = 'PNG'
        target.format.color_mode = 'BW'
        target.file_slots[0].path = 'title-'
        connect(layers.outputs['Mist'],gate.inputs[0])
        connect(gate.outputs[0],target.inputs[0])


def expose(scene, path):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
