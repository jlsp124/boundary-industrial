"""Illustrative joinery fit-out. All furnishings are local to the featured shell."""
import math
import random
import bpy
from mathutils import Vector
from fabric import FEATURED as U, FT, Part, material, link, lettering

ROOM = 'Joinery'
R = random.Random(803)


def light(name, pos, size, energy, tone, target=None):
    data = bpy.data.lights.new(name,'AREA')
    data.energy = energy
    data.color = tone
    data.shape = 'RECTANGLE'
    data.size, data.size_y = (x*FT for x in size)
    lamp = link(bpy.data.objects.new(name,data),ROOM)
    lamp.parent = bpy.data.objects['Unit_'+U.id]
    lamp.location = Vector(pos)*FT
    if target:
        lamp.rotation_euler = (Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()


def services(p):
    b = p.box
    # Light escaping the linears and daylight reflected off the inner wall.
    for x in (13.5,40.5):
        for y in (32.4,60.3,77.4):
            light('Strip',(x,y,23.45),(2.3,8.3),338,(1,.947,.86))
    for x in (7.7,18.55):
        light('Bench light',(x,17,10.66),(2,7),112,(1,.865,.69))
        b('Luminaire',x,17,10.88,.61,6.83,.09)
        light('Top light',(x,12,22.83),(2,13),142,(1,.824,.677))
        b('Char',x,12,23.1,.41,12,.33)
        b('Luminaire',x,12,22.9,.34,11.96,.085)
    light('Glazing',(12,.62,6.65),(13,6.4),232,(.84,.94,1),(11,25,2))
    light('Upper glazing',(12,.68,17.32),(14,7.2),210,(.88,.96,1),(10,22,13))
    light('Threshold',(41,1.11,8.9),(13.5,14.5),980,(.91,.96,1),(33,41,2))
    # Ribbed liner above the bottom chord, pipe runs, cable trays and door rails.
    for i in range(72):
        b('Pale',27,.65+i*1.24,26.48,52.8,.31,.36)
    for x in (2.6,29.4,51.6):
        for j in range(3):
            p.pipe('Steel',(x+j*.39,3,22.7),(x+j*.39,87,22.7),.106,9)
        for y in range(4,89,5):
            b('Galvanized',x+.44,y,22.52,1.66,.13,.141)
            b('Galvanized',x+.44,y,23.3,.071,.07,1.51)
    for y in range(3,89,10):
        p.pipe('Red',(1.6,y,23.49),(52,y,23.49),.11,8)
        for x in (5.3,17.3,29.3,41.3,51.3):
            p.pipe('Red',(x,y,23.42),(x,y,23.18),.08,8)
            p.pipe('Silver',(x,y,23.23),(x,y,23.13),.154,8)
    for side in (1.41,52.7):
        b('Sill',side,45,1.42,.13,87,2.78)
        for y in range(7,89,11):
            b('Steel',side,y,12.5,.12,.12,21)
            b('Char',side,y,3.7,.34,.39,.67)
    for j in range(8):
        b('Galvanized',41,2+2*j,16.75,14,.19,.16)
        for x in (34.5,37.6,41,44.4,47.6):
            b('Zinc',x,2+2*j,16.62,.28,.48,.11)
    for x in (33.8,48.2):
        b('Silver',x,9,16.7,.19,16.3,.53)
        for y in (2.01,15.5):
            b('Zinc',x,y,20.35,.19,.21,7.16)
    b('Zinc',41,17.65,17.23,1.89,1.61,1.32)
    p.pipe('Black',(34.1,1.85,16.29),(47.94,1.85,16.29),.26,12)
    for i in range(4):
        b('Silver',32.11+i*.24,1,11.4,.089,.12,21)
    for x in (26.5,30.4):
        b('Steel',x,.99,5.24,3.53,.66,6.63)
        for v in (-.84,.84):
            b('Galvanized',x+v,1.38,5.24,1.64,.13,6.5)
            b('Black',x+v*.18,1.5,5,.11,.19,.67)
            b('Safety',x+v,1.5,7.48,.58,.01,.33)
            for i in range(11):
                b('Zinc',x+v,1.48,2.43+.084*i,1.17,.02,.032)
            p.pipe('Silver',(x+v,.91,8),(x+v,.91,21),.098,10)
    p.pipe('Red',(32.1,1.8,1.86),(32.1,1.8,3.6),.36,16)
    p.pipe('Zinc',(32.1,1.8,3.59),(32.1,1.8,3.85),.194,12)
    b('Red',32.1,1.79,5.4,.94,.079,1.22)
    b('Pale',32.1,1.83,5.34,.25,.083,.64)
    b('Zinc',48,89.36,3.79,4.36,.31,7.55)
    b('Slate',48,89.11,3.63,3.9,.23,7.22)
    b('Steel',48,88.91,3.63,3.7,.29,.24)
    b('Zinc',48,89.2,8.11,2.34,.66,.99)
    b('Luminaire',48,88.86,8.11,2.2,.08,.82)
    for x in (12.4,39):
        b('Char',x,88,19.1,5.2,3.6,4.27)
        for j in range(7):
            b('Silver',x,86.1,17.59+j*.52,4.91,.42,.28)
        for s in (-1,1):
            b('Steel',x+s*2,88,22.2,.18,.25,3.74)
        p.pipe('Galvanized',(x,88,20),(x,88,26.84),.47,11)


def floor_markings(p):
    b = p.box
    for x in (32.45,49.6):
        b('Safety',x,17.1,.015,.29,33.5,.015)
        b('Stripe',x+.32,17.1,.017,.061,33.5,.015)
        for j in range(8):
            b('Safety',x+.48,34+j*2,.017,.29,1.31,.022)
    for x in (7.32,10.7):
        b('Stripe',x,27.3,.014,.17,51,.011)
    b('Stripe',9,53,.014,3.54,.16,.012)


def office(p):
    b = p.box
    # Small glazed drawing room on the optional mezzanine.
    b('Deck',12.1,12.4,12.045,22.7,23.54,.083)
    b('Bone',10.5,15.43,17.1,19.35,.27,10.14)
    b('Zinc',10.48,15.46,22.23,19.86,.74,.46)
    for n in range(11):
        b('Cedar',8.6+n*.71,15.65,17.37,.36,.28,8.88)
    for x in (3.4,7.2,16.9,20.1,23.49):
        b('Char',x,22.1,16.71,.154,.17,9.41)
    for x in (5.31,18.52,21.84):
        b('Office',x,22.1,16.99,3.36,.049,8.86)
    for z in (12.15,19.4,21.47):
        b('Char',13.45,22.09,z,20.26,.16,.15)
    for x in (8.6,14.8,21):
        b('Ply',x,18.56,14.57,5.83,2.33,.17)
        b('Zinc',x,18.72,15.79,2.37,.2,1.31)
        b('Black',x,18.64,15.05,.14,.12,.97)
        b('Char',x,17.06,15.13,1.89,.55,2.41)
        for dx in (-2.51,2.51):
            b('Char',x+dx,18.5,13.25,.11,2.19,2.6)
    for x in (4.4,16.9):
        for i in range(4):
            b('Char',x+i*.7,-.059,17.51,.13,.22,9.41)
    # Bench and organized hardware bins under the deck.
    for i in range(5):
        x = 13.68 + i*2.14
        b('Mill',x,6.52,1.51,2.05,2.91,2.98)
        for j in range(6):
            b('Char',x,8, .42+j*.433,2.02,.18,.36)
            b('Silver',x,8.11,.527+j*.433,1.67,.11,.053)
    b('Ply',17.99,6.5,3.14,11.2,3.33,.25)
    for x in (13.6,20.42):
        b('Pale',x,5,5.76,5.65,.28,4.46)
        for k in range(5):
            for i in range(4):
                z=4.12+i*.87
                b('Zinc',x-2+k,5.32,z,.92,.75,.64)
                b('Stripe',x-2+k,5.7,z,.54,.02,.21)
    for j in range(2):
        for i in range(6):
            b('Box',20.25+j*1.54,18+i*.84,1.86,1.51,.81,3.67)
            b('Tape',20.25+j*1.54,18+i*.84,3.701,.16,.81,.012)


def bench(p,x,y,length,width):
    b = p.box
    for dx in (-length/2+.41,length/2-.41):
        for dy in (-width/2+.31,width/2-.31):
            b('Char',x+dx,y+dy,1.56,.23,.23,2.94)
            b('Black',x+dx,y+dy,.11,.48,.46,.21)
        b('Char',x+dx,y,.46,.24,width-.43,.24)
    for s in (-1,1):
        b('Char',x,y+s*(width/2-.31),2.71,length-.69,.24,.45)
        b('Char',x,y+s*(width/2-.31),.57,length-.69,.24,.21)
    b('Ply',x,y,3.13,length,width,.3)
    b('Deck',x,y,.71,length-.75,width-.58,.15)
    for i in range(6):
        b('Larch',x,y+width/2+.005,3+i*.044,length,.019,.014)


def toolbox(p,x,y,colour):
    b = p.box
    b(colour,x,y,1.91,4.31,2.23,2.87)
    for n in range(6):
        z = .84+n*.406
        b('Char',x,y+1.12,z,4.12,.08,.405)
        for j in (-1,1):
            b(colour,x+j*1.02,y+1.18,z,1.96,.08,.358)
            b('Steel',x+j*1.02,y+1.25,z+.124,1.79,.149,.06)
    b('Black',x,y,3.36,4.37,2.3,.115)
    b('Ply',x,y,3.47,4.11,2.22,.112)
    b('Char',x+2.39,y,2.85,.44,1.84,.1)
    for dx in (-1.67,1.67):
        for dy in (-.86,.86):
            p.pipe('Black',(x+dx-.13,y+dy,.3),(x+dx+.13,y+dy,.3),.29,12)
            p.pipe('Silver',(x+dx-.15,y+dy,.3),(x+dx+.15,y+dy,.3),.115,10)


def racks(p):
    b = p.box
    # The clear delivery lane runs between this storage wall and the router.
    for y in (23,35,47,59,71,83):
        for x in (49.3,52.8):
            b('Mill',x,y,8.75,.35,.33,17.5)
            b('Safety',x,y,1,.45,.41,2.01)
        for j in range(4):
            z=j*4+1
            p.beam('Steel',(49.4,y,z),(52.7,y,z+3.95),.105)
            p.beam('Steel',(49.4,y,z+3.95),(52.7,y,z),.105)
    for y in (29,41,53,65,77):
        for i in range(4):
            z = .62+4.08*i
            for x in (49.3,52.8):
                b('Ochre',x,y,z,.35,11.97,.42)
            b('Steel',51,y,z,3.61,11.68,.15)
            h = z+.27
            if i in (1,2) and R.random()<.86:
                for layer in range(R.randint(1,3)):
                    for j in range(5):
                        yy=y+(j-2)*2.19
                        b('Box' if j%2 else 'Carton',51,yy,h+.51,3.21,2.06,1.01)
                        b('Tape',49.38,yy,h+.56,.043,.2,.94)
                        b('Pale',49.37,yy+.55,h+.55,.05,.62,.42)
                        b('Zinc',49.34,yy+.54,h+.59,.023,.5,.052)
                    h+=1.08
            else:
                for layer in range(R.randint(4,11)):
                    b(R.choice(['Deck','Ply','Cedar','Larch']),51,y,h,3.39,R.uniform(8.9,11.2),.18)
                    h+=.2
                for yy in (-3.7,3.7):
                    b('Mill',51,y+yy,h,3.52,.114,.058)
                    b('Mill',49.25,y+yy,(z+h)/2,.046,.116,h-z)


def router(p):
    b = p.box
    x,y=22,39.75
    b('Mill',x,y,1.73,15,7.2,2.26)
    b('Silver',x,y,2.94,14.77,6.92,.21)
    for i in range(22):
        b('Rubber',x-6.62+i*.63,y,3.06,.55,6.37,.08)
    for side in (-1,1):
        dx,dy=6.8*side,3.46*side
        b('Black',x,y+dy,2.54,15.5,.41,.43)
        b('Silver',x,y+dy,2.71,15.65,.51,.1)
        b('Ochre',x,y+dy,1.07,14.99,.45,.78)
        for j in range(10):
            b('Char',x+dx,y+j*.39-1.78,1.63,.21,.22,1.01)
        for i in (-1,0,1):
            b('Zinc',x+i*6,y+dy,.41,1.27,.88,.8)
            b('Silver',x+i*6,y+dy,.072,1.54,1.14,.12)
        b('Ochre',x+3,y+dy,4.31,2.14,.76,4.05)
        b('Mill',x+3,y+dy*1.107,4.68,1.65,.19,2.81)
        for i in range(7):
            b('Silver',x+3.5,y+dy*1.143,3.68+.34*i,.092,.1,.087)
    b('Ochre',x+3,y,5.86,1.52,7.8,1.36)
    b('Char',x+3,y,6.67,1.71,7.91,.19)
    b('Zinc',x+2.08,y,5.94,.56,2.21,3.21)
    b('Pale',x+1.65,y,5.83,.84,1.83,3.12)
    p.pipe('Steel',(x+1.59,y,3.71),(x+1.59,y,5.11),.57,14)
    b('Ply',x-.45,y+.1,3.22,10.02,4.26,.19)
    # Ribbed flexible dust collection hose and overhead main.
    for i in range(29):
        z=7.25+i*.24
        p.pipe('Slate',(x+1.7,y,z),(x+1.7,y,z+.23),.53 if i%2 else .49,14)
    p.pipe('Silver',(x+1.7,y,14.12),(x+1.7,y,19),.5,18)
    p.pipe('Silver',(x+1.7,y,19),(3.74,y,19),.61,18)
    p.pipe('Silver',(3.74,y,19),(3.74,85,19),.77,18)
    for k in range(6):
        p.pipe('Steel',(x+1.7-k*3,y,19),(x+1.57-k*3,y,19),.69,18)
    for j in range(5):
        p.pipe('Steel',(3.74,y+j*8,19),(3.74,y+j*8+.17,19),.85,18)
        p.beam('Zinc',(3.74,y+j*8,19),(3.74,y+j*8,23.87),.12)
    # Operator station and guarded power switch.
    b('Mill',29.03,44.54,1.97,1.47,1.31,3.87)
    b('Char',29.01,44.63,4.61,2.74,.57,1.88)
    b('Panel',29.01,44.953,4.61,2.45,.063,1.61)
    for j in range(8):
        b('Pale',28.62,44.992,4.11+.116*j,R.uniform(.36,1.19),.021,.04)
    b('Steel',29.04,45.17,3.65,3,1.56,.18)
    for i in range(3):
        p.pipe('Safety' if i==2 else 'Green',(28.37+i*.68,45.41,3.72),
               (28.37+i*.68,45.41,3.92),.146,10)


def project(p):
    b = p.box
    bench(p,18.6,56,13.6,5.55)
    bench(p,20.66,72.3,15.8,6.11)
    # Cabinet carcass, panels laid out for the next assembly and clamps.
    for side in (-1,1):
        b('Ply',17+side*3.33,56,4.78,.15,3.51,2.94)
        b('Deck',17,56,4.8+side*1.43,6.73,3.5,.139)
    b('Larch',17,54.26,4.8,6.63,.13,2.84)
    for i in (-1,1):
        b('Deck',17+1.18*i,56,4.83,.139,3.45,2.72)
    for x in (13.68,16,20.22):
        b('Steel',x,57.98,4.54,.071,.09,4.03)
        for z in (3,6.48):
            b('Ochre',x,57.64,z,.22,1.08,.19)
        p.pipe('Char',(x,57.19,6.38),(x,57.19,7.24),.095)
    for i in range(4):
        b('Ply',22.93,55.55,3.38+i*.22,2.67,3.74,.21)
    for i in range(7):
        b(R.choice(['Ply','Larch','Deck']),19.86,72.2,3.36+i*.18,8.44,4.17,.17)
    b('Char',26.01,56.2,3.03,1.3,1.76,.67)
    b('Steel',26.33,56.2,3.46,1.09,1.08,.62)
    p.pipe('Mill',(25.4,56.2,3.45),(26.9,56.2,3.45),.19,14)
    p.pipe('Char',(26.97,56.2,2.68),(26.97,56.2,4.18),.078,12)
    toolbox(p,28,54,'Ochre')
    toolbox(p,15.5,27,'Mill')
    for y in (53.5,67,80.5):
        for i in range(4):
            z=i*3.42+1.26
            for end in (-1,1):
                b('Mill',2.61,y+end*5.94,z+1.41,.34,.38,3.59)
            b('Ochre',4.49,y,z,.36,12.6,.34)
            for j in (-1,1):
                b('Mill',4.16,y+5.94*j,z,4.28,.46,.33)
            for layer in range(R.randint(5,9)):
                for j in range(4):
                    b(R.choice(['Deck','Cedar','Ply','Larch']),3.11+j*.75,y,z+.31+.234*layer,
                      .71,R.uniform(9.7,12.12),.2)
    # Wrapped stock on dunnage at the edge of the lane.
    for y in (61,75):
        for i in range(4):
            b('Cedar',45.71,y+(i-1.5)*2.53,.29,5.9,.54,.58)
        for j in range(15):
            b(R.choice(['Larch','Deck','Ply']),45.71,y,.67+j*.189,5.41,9.27,.18)
        for i in (-1,1):
            b('Mill',45.71,y+i*3.4,3.428,5.48,.18,.039)
            b('Mill',42.985,y+i*3.4,1.99,.065,.18,2.91)


def joinery(vacant=False):
    assert U.width==54 and U.depth==90, 'Fit-out is specific to the original study bay'
    material('Mill','304745',.39,.44)
    material('Ochre','f05b19',.37,.32,coat=.3)
    material('Ply','dfb675',.43,0,.31,1,.00066,(.53,19,17))
    material('Deck','c49864',.56,0,.39,2,.0011,(.56,12,6))
    material('Carton','b78e5f',.83,0,.25,29,.0012)
    material('Box','c4a376',.8,0,.24,18,.0016)
    material('Tape','b79c69',.26)
    material('Office','d0d5cd',.11,.01,transmission=.92)
    material('Luminaire','fff6df',.33,emission=9.71)
    material('Panel','2d4d5e',.27,.27,emission=.47)
    parent = bpy.data.objects['Unit_'+U.id]
    layers = [('Services',services)]
    if not vacant:
        layers.extend([('Markings',floor_markings),('Loft',office),('CNC',router),
                       ('Receiving',racks),('Assembly',project)])
    for name, build in layers:
        p = Part(name,ROOM,parent)
        build(p)
        p.finish(.021)
    lettering(U.id, 'Zinc', 41, .83, 23.52, 4.83,ROOM,parent,180,.063)
    lettering('BOUNDARY', 'Zinc', 26, 89.23, 15.27, 3.6,ROOM,parent,0,.051)
    scene = bpy.context.scene
    scene.cycles.max_bounces = 7
    scene.cycles.diffuse_bounces = 3
    scene.view_settings.exposure = .68
