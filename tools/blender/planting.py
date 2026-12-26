"""Seeded, reusable spruce, aspen and ground cover with no external assets."""
from math import sin, cos, pi
import random

import bpy
from mathutils import Vector, noise

from fabric import FT, TAU, Part, material, link

Z = Vector((0,0,1))
R = random.Random(2157)


def polar(a):
    return Vector((cos(a),sin(a),0))


def spray(part, start, axis, width, droop, count, shades):
    """Horizontal combs of needles with bowed tips, following a bough."""
    right = axis.cross(Z).normalized()
    for i in range(count):
        k = (i+R.random())/count
        span = width*(1-k*.82) * R.uniform(.67,1.27)
        loc = start + axis*k - Z*droop*sin(pi*k)
        direction = 1 if i%2 else -1
        tip = loc + right*span*direction + axis.normalized()*(span*.57) - Z*span*R.uniform(-.32,.75)
        wide = axis.normalized()*span*.43
        high = Z*span*.32
        key = R.choice(shades)
        part.face(key, [loc-wide*.6, tip-wide*.24, tip+wide*.26+high*.45, loc+wide])
        if i%2 == 0:
            part.face(key, [loc-high*.85,tip+Z*span*.38,loc+high*1.74])
        if width > .7 and i%3 == 0:
            part.face(R.choice(shades), [loc+wide*.45,tip+wide*.2-Z*span*.33,tip+high,loc+high*.4])


def conifer(index, height, girth, detail):
    p = Part('White spruce '+str(index),'Trees')
    p.pipe('Trunk',(0,0,0),(0,0,height),height*.009,8,height*.0008)
    levels = [11, 17, 25][detail]
    bare = R.uniform(.055,.23)
    dark = ['Shade','Fir','Fir','Bough']
    light = ['Fir','Bough','Bough','Tip']
    if index%3 == 0:
        light = dark
    for i in range(levels):
        t = i/levels
        z = height*(bare+(1-bare)*t)
        n = R.randint(5,8)
        a0 = i*2.395
        for j in range(n):
            a = a0 + TAU*j/n + R.uniform(-.26,.26)
            radius = height*girth*(1-t)**.72*R.uniform(.62,1.17)
            axis = polar(a)*radius + Z*radius*(t*.53+R.uniform(-.43,.24))
            start = Vector((0,0,z+height*R.uniform(-.01,.015)))
            end = start+axis
            shades = light if R.random() < .31 + .5*t else dark
            if detail == 0:
                width = polar(a+pi*.5)*(.5*radius)
                base = start+Z*height*.165
                p.face(R.choice(shades), [base,end+width,end-Z*radius*.22,end-width])
                p.face(R.choice(shades), [base,end,start-Z*radius*.72])
                continue
            if detail == 2:
                p.pipe('Trunk',start,end,.013*radius,4,.003*radius)
            sag = radius*.135
            spray(p,start,axis,radius*.35,sag,10 if detail==1 else 18,shades)
            if detail == 2:
                for k in range(6):
                    t0 = .07+.125*k
                    joint = start+axis*t0-Z*sag*sin(pi*t0)
                    ray = polar(a+(-1)**k*R.uniform(.52,1.12))
                    ray = (ray-Z*R.uniform(-.36,.42))*radius*(.51-.33*t0)
                    spray(p,joint,ray,radius*.144,.085*radius,9,shades)
    return p.finish(unwrap=False)


def aspen(index, height, fall):
    p = Part('Aspen '+str(index),'Trees')
    origin = Vector((0,0,0))
    leader = Vector((.05,-.011,.89))*height
    p.pipe('Sill',origin,leader,height*.008,8,height*.00089)
    shades = ['Aspen','Tip','Bough','Tip'] if not fall else ['Gold','Tip','Reed','Aspen']
    for j in range(24):
        f = j/24
        loc = leader*(.27+.69*f)
        a = j*2.42
        length = height*(.15+.12*sin(f*pi))*(1-.63*f)*R.uniform(.6,1.2)
        top = loc+(polar(a)+Z*R.uniform(.5,1.26))*length
        p.pipe('Trunk',loc,top,height*.0037,5,height*.0006)
        for i in range(8):
            fork = loc.lerp(top, R.uniform(.32,1))
            stem = fork+(polar(a+R.uniform(-1.6,1.6)) + Z*R.uniform(.36,1.29))*height*.071
            p.pipe('Trunk',fork,stem,.047,4,.008)
            color = R.choice(shades)
            for k in range(69):
                sphere = polar(R.random()*TAU)*R.random()**.48 + Z*R.uniform(-.7,1)
                base = stem+sphere*height*.059
                size = R.uniform(.011,.025)*height
                axis = polar(R.random()*TAU)
                side = axis.cross(Z).normalized()*size*.49
                end = base+(axis+Z*R.uniform(-.83,.94))*size
                p.face(color if k%3 else R.choice(shades),
                       [base,base.lerp(end,.46)+side,end,base.lerp(end,.55)-side+Z*size*.17])
    return p.finish(unwrap=False)


def tussock(index, reed=False):
    p = Part('Tussock '+str(index),'Ground cover')
    for i in range(120):
        a = R.random()*TAU
        axis = polar(a)
        r = R.uniform(.025,.84)
        h = (2.8 if reed else 1.46)*R.uniform(.51,1.21)*(1-r/2)
        base = axis*r*.87
        tip = axis*(r+.12+.64*r)+Z*h
        width = axis.cross(Z).normalized()*R.uniform(.028,.067)
        middle = base.lerp(tip,.52)+Z*h*.26
        color = R.choice(['Reed','Reed','Gold','Moss'] if reed else ['Tip','Moss','Bough','Grass'])
        p.face(color,[base-width,base+width,middle+width*.8,middle-width*.8])
        p.face(color,[middle-width*.8,middle+width*.8,tip])
        if reed and i%11 == 0:
            p.pipe('Reed',middle,tip+Z*.5,.043,3,.007)
    return p.finish(unwrap=False)


def pebble(index):
    p = Part('Fractured stone '+str(index),'Ground cover')
    rings = 5
    n = 9
    pts = []
    for i in range(rings):
        a = -pi/2 + pi*i/(rings-1)
        for j in range(n):
            v = polar(TAU*j/n+R.uniform(-.18,.18))*max(.085,cos(a))*R.uniform(.67,1.18)
            pts.append((v.x,v.y*.67,sin(a)*R.uniform(.49,.84)))
    faces=[]
    for i in range(rings-1):
        for j in range(n):
            a,b=i*n+j,i*n+(j+1)%n
            faces.extend([(a,b,b+n),(a,b+n,a+n)])
    faces.extend([tuple(reversed(range(n))),tuple(range((rings-1)*n,rings*n))])
    p.add(pts,faces,'Rock')
    return p.finish(unwrap=False)


def scatter(reference, x,y,z, scale=1):
    obj = bpy.data.objects.new(reference.name, reference.data)
    link(obj, reference.users_collection[0])
    obj.location = Vector((x,y,z))*FT
    obj.rotation_euler.z = R.uniform(-pi, pi)
    obj.scale = (scale, scale, scale*R.uniform(.88,1.18))
    return obj


def planting():
    R.seed(2157)
    near = [conifer(i, R.uniform(36,48), R.uniform(.126,.197),2) for i in range(3)]
    grove = [conifer(i+3,R.uniform(44,62),R.uniform(.122,.193),1) for i in range(5)]
    far = [conifer(i+8,R.uniform(45,70),R.uniform(.12,.18),1) for i in range(4)]
    deciduous = [aspen(i, R.uniform(21,28), i==2) for i in range(3)]
    grasses = [tussock(i,i%2==1) for i in range(4)]
    rock = [pebble(i) for i in range(4)]
    def plant(objects,x,y,z=0,s=1):
        return scatter(R.choice(objects),x,y,z,s)

    for mid in (-180,-60,60,180):
        for dx in (-51.14,51.14):
            for sy in (-1,1):
                plant(deciduous,mid+dx,sy*14,.44,R.uniform(.59,.87))
                for j in range(9):
                    plant(grasses,mid+dx+R.uniform(-1.65,1.65),sy*R.uniform(2,19),.53,R.uniform(.55,1))
        for i in range(35):
            plant(grasses,mid+R.uniform(-46,46),R.uniform(-2,2),.49,R.uniform(.71,1.49))
        for i in range(6):
            plant(rock,mid+R.uniform(-46,46),R.uniform(-2,2),.5,R.uniform(.96,2.14))
    for x in (-319,319):
        for sy in (-1,1):
            for i in range(11):
                plant(near if i%3 else deciduous,x+R.uniform(-9,9),sy*(46+15.7*i),.62,R.uniform(.6,1.1))
            for i in range(62):
                plant(rock if i%5==0 else grasses,x+R.uniform(-15,15),sy*R.uniform(39,218),.55,R.uniform(.7,3.82))
    for sx in (-1,1):
        for sy in (-1,1):
            for i in range(62):
                x = sx*R.uniform(244,260)
                y = sy*R.uniform(114,172)
                plant(rock if i%7==0 else grasses,x,y,1.07,R.uniform(.62,1.63))
            for i in range(3):
                plant(near if i==2 else deciduous, sx*(248+5*(i%2)),sy*(117+22*i),1.08,.4 if i!=2 else 1.18)
    landscape(grove, far, deciduous, near)
    # Edge of the entry lane in the low camera.
    for i in range(121):
        plant(grasses if i%7 else rock, R.uniform(-333,-303),R.uniform(34,53),.65,R.uniform(.6,2.44))
    plant(near,-308,44,.65,.62)
    plant(near,-312,-36,.65,1.53)
    # The source meshes remain linked by their many instances.
    for template in near + grove + far + deciduous + grasses + rock:
        bpy.data.objects.remove(template, do_unlink=True)


def landscape(grove, far, deciduous, near):
    """Continuous land beyond the model. Camera space is reserved in the west drive."""
    terrain = Part('Northern foothills','Horizon')
    def elevation(x, y):
        lane = min(abs(x+388), abs(x-445))
        t = max(abs(x)-337,abs(y)-241)
        if lane < 39 or abs(y)<32 or (abs(y)<247 and abs(x)<380):
            return -.45
        k = min(1,max(0,(t-5)/160),max(0,(lane-39)/48))
        h = noise.fractal(Vector((x*.0024,y*.0024,.812)),.76,2.05,5)
        return -.44 + k*(14 + h*27 + max(0,t*.06))
    n = 136
    points = []
    faces = []
    for i in range(n+1):
        x = (i-n/2)*20
        for j in range(n+1):
            y = (j-n/2)*20
            points.append((x,y,elevation(x,y)-.53))
            if i<n and j<n:
                k = i*(n+1)+j
                faces.append((k,k+n+1,k+n+2,k+1))
    terrain.add(points,faces,'Moss')
    terrain.finish(unwrap=False)
    for _ in range(6100):
        x, y = R.uniform(-1150,1150), R.uniform(-1150,1150)
        t = max(abs(x)-337,abs(y)-235)
        if t < 1 or min(abs(x+388),abs(x-445))<43 or (abs(y)<37 and abs(x)<441):
            continue
        if t < 105:
            group = near if R.random()<.26 else grove
        elif t < 256:
            group = grove
        else:
            group = far
        if t<211 and R.random()<.22:
            group = deciduous
        scatter(R.choice(group),x,y,elevation(x,y)-4,R.uniform(.6,1.35))
    for _ in range(1210):
        x,y = R.uniform(-640,640),R.uniform(-580,580)
        t = max(abs(x)-344,abs(y)-246)
        if t < 0 or min(abs(x+388),abs(x-445))<43 or (abs(y)<37 and abs(x)<450):
            continue
        scatter(R.choice(grove),x,y,elevation(x,y)-2,R.uniform(.57,1.14))
    for sy in (-1,1):
        for i in range(42):
            x,y = -316+i*15.5, sy*R.uniform(236,267)
            scatter(R.choice(grove if i%3 else near),x,y,-1,R.uniform(.65,1.33))
    # Irregular wooded ridgelines at progressively cooler aerial depths.
    for i,(r,h,swatch) in enumerate([(1320,177,'394f4a'),(1870,279,'4f6669'),(2830,426,'687b81'),(4230,750,'81949b')]):
        key = 'Haze'+str(i)
        mat = material(key, swatch, .97, variance=.82, scale=.068, emission=.28)
        shader = mat.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Specular IOR Level'].default_value = .12
        peaks = Part('Range '+str(i+1),'Horizon')
        pts, fs = [], []
        count,rows = 1196,25
        for j in range(count):
            a = TAU*j/count
            p = polar(a)
            shape = noise.fractal(Vector((p.x*3.3,p.y*3.3,i+4.5)),.98,2.08,7)
            for step in range(rows):
                t = step/(rows-1)
                radius = r*(.735+.331*t)
                crease = noise.fractal(Vector((p.x*10,p.y*10,t*1.4+4*i)),.88,2.09,6)
                edge = max(.002,1-abs(t-.79)*1.21)
                z = h*(.79+.31*shape+.083*crease+.101*sin(6*a+i*2.61))*edge**.76
                pts.append((radius*p.x,radius*p.y,z+R.uniform(-3,4)-6))
                if step:
                    k,l = j*rows+step,((j+1)%count)*rows+step
                    fs.append((k-1,k,l))
                    fs.append((k-1,l,l-1))
        peaks.add(pts,fs,key)
        obj = peaks.finish(unwrap=False)
        obj.visible_shadow = False
        obj.visible_diffuse = False
        obj.visible_glossy = False
