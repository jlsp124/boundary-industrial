"""Last light. Use the same court, with the entrance and loading luminaires on."""
from math import radians

import bpy
from mathutils import Vector

from fabric import FEATURED, UNITS, FT, link, Part


def aim_light(unit, name, xyz, direction, watts, spread, temperature):
    data = bpy.data.lights.new(name, 'SPOT')
    data.color = temperature
    data.energy = watts
    data.spot_size = radians(spread)
    data.spot_blend = .87
    data.shadow_soft_size = .125
    obj = link(bpy.data.objects.new(name, data), 'Evening')
    obj.parent = bpy.data.objects['Unit_'+unit.id]
    obj.location = Vector(xyz)*FT
    obj.rotation_euler = Vector(direction).to_track_quat('-Z', 'Y').to_euler()


def close_up(scene):
    scene.view_settings.exposure = -.125
    sun = bpy.data.lights['Low sun']
    sun.energy = .9
    sun.color = (1,.54,.31)
    tree = scene.world.node_tree
    lift = next(n for n in tree.nodes if n.type=='MAP_RANGE')
    lift.inputs['To Min'].default_value = .163
    lift.inputs['To Max'].default_value = .51
    tint = tree.nodes.new('ShaderNodeVectorMath')
    tint.operation = 'MULTIPLY'
    tint.location = (-132,160)
    tint.inputs[1].default_value = (.48,.69,1)
    bg = tree.nodes['Background']
    tree.links.new(bg.inputs[0].links[0].from_socket,tint.inputs[0])
    tree.links.new(tint.outputs[0],bg.inputs[0])
    mist = next(n for n in scene.node_tree.nodes if n.type=='MIX_RGB')
    mist.inputs[2].default_value = (.17,.23,.32,1)
    for name, power in [('Light',25), ('Sign',.21)]:
        shader = next(n for n in bpy.data.materials[name].node_tree.nodes if n.type=='BSDF_PRINCIPLED')
        shader.inputs['Emission Strength'].default_value = power
    for u in UNITS:
        for x in (4,10,16):
            aim_light(u,'Entrance',(x,-5.22,9.66),(0,.25,-1),112,104,(1,.63,.35))
        x = (u.doorX-u.doorWidth/2+24)/2
        aim_light(u,'Apron',(x,-.99,u.doorHeight+1.72),(.22,-.32,-1),365,124,(1,.82,.62))
        for x in (8,14):
            aim_light(u,'Number',(x,-3.3,23.4),((11-x)*.18,.19,1),95,134,(1,.70,.46))

    u = FEATURED
    office = Part('Task light', 'Evening', bpy.data.objects['Unit_'+u.id])
    for y in (4,12):
        for x in (6,15):
            office.box('Bright',x,y,22.4,6,.44,.17)
            aim_light(u,'Office',(x,y,22.2),(0,.23,-1),274,137,(1,.73,.48))
    office.finish()
    glazing=bpy.data.materials['Glass'].node_tree.nodes.get('Principled BSDF')
    glazing.inputs['Transmission Weight'].default_value=.74
    glazing.inputs['Metallic'].default_value=.27
    glazing.inputs['Base Color'].default_value=(.63,.72,.81,1)
