"""Original work vehicles in the fictional court, at full model scale."""
from math import pi, cos, sin
import random

from fabric import WEB, TAU, UNITS, Part, group


def wheel(p, x,y,r,s):
    pipe = p.pipe
    n = 10 if WEB else 22
    def disc(key,a,b,r1,r2=None):
        pipe(key, (x+a*s,y,r),(x+b*s,y,r),r1,n,r1 if r2 is None else r2)
    disc('Rubber',-.55,.3,r)
    if not WEB:
        disc('Rubber',.3,.4,r,.91*r)
    disc('Steel',.292,.426,.667*r)
    if WEB:
        return
    disc('Seam',.425,.447,.576*r)
    disc('Silver',.446,.512,.214*r)
    for i in range(6):
        a = i*TAU/6
        p.beam('Silver',(x+.46*s,y+.17*r*cos(a),r+.17*r*sin(a)),
               (x+.475*s,y+.57*r*cos(a+.1),r+.57*r*sin(a+.1)),.105,.166)
    for i in range(10):
        a,b = i*pi/10,(i+1)*pi/10
        p.beam('Rubber',(x+.44*s,y+1.105*r*cos(a),r+1.105*r*sin(a)),
               (x+.44*s,y+1.105*r*cos(b),r+1.105*r*sin(b)),.148,.22)


def cabin(p, paint, half, front, back, belt, height, slope, rear_slope, van=False):
    top = half-(.36 if van else .64)
    pts = [(-half,front,belt),(half,front,belt),(half,back,belt),(-half,back,belt),
           (-top,front+slope,height),(top,front+slope,height),
           (top,back-rear_slope,height),(-top,back-rear_slope,height)]
    p.add(pts, [(4,5,6,7),(2,3,7,6)], paint if van else 'Spandrel')
    p.add(pts, [(0,1,5,4),(1,2,6,5),(3,0,4,7)], 'Spandrel')
    p.box(paint,0,(front+slope+back-rear_slope)/2,height+.052,top*2+.16,
          back-rear_slope-front-slope+.2,.21)
    for s in (-1,1):
        for a,b in ((front,front+slope),(back,back-rear_slope),(front+4.9,front+5.1)):
            p.beam(paint if a!=front+4.9 else 'Char',(s*half,a,belt),(s*top,b,height),.23,.33)
        p.box('Rubber',s*half,front+1.31,belt+.375,1.46,.25,.19)
        p.box('Char',s*(half+.71),front+1.26,belt+.52,.39,.97,.64)
        if not WEB:
            p.box('Mirror',s*(half+.71),front+1.765,belt+.52,.36,.068,.6)
            p.box('Silver',s*half,(back+front)/2,belt+.054,.1,back-front,.087)
        if van:
            p.face(paint,[(s*(half+.05),front+4.8,belt),(s*(half+.05),back,belt),
                          (s*(top+.05),back-rear_slope,height),(s*(top+.05),front+5,height)])


def vehicle(name,kind,paint,location,yaw):
    truck,van = kind=='pickup',kind=='van'
    r = 1.36 if truck else 1.22 if van else 1.13
    w,l = (6.65,18.76) if truck else (6.78,20.12) if van else (6.12,15.72)
    body = 3.8 if truck else 3.52 if van else 3.14
    roof = 6.15 if truck else 8.33 if van else 5.19
    nose = -l/2
    a,b = nose+2.88, l/2-3.34
    front = nose+(3.24 if van else 5.28)
    back = l/2-(5.33 if truck else .48)
    parent = group(name, 'Vehicles',location, yaw)
    if truck and not WEB and name.startswith('Service'):
        from pickup import pickup
        return pickup(parent,name,paint)
    p = Part('Carriage '+name,'Vehicles',parent)
    box = p.box
    box('Rubber',0,0,1.325,w-.71,l-.94,.84)
    # Two shoulder folds, chamfered corners and a narrower lower body.
    z0 = r+.07
    def ring(hw,hl,z):
        return [(-hw+.52,-hl,z),(hw-.52,-hl,z),(hw,-hl+.6,z),
                (hw,hl-.6,z),(hw-.51,hl,z),(-hw+.51,hl,z),(-hw,hl-.6,z),(-hw,-hl+.6,z)]
    pts = ring(w/2-.07,l/2-.18,z0)+ring(w/2,l/2,body-.46)+ring(w/2-.18,l/2-.12,body)
    faces = [(i+(k*8),(i+1)%8+k*8,(i+1)%8+(k+1)*8,i+(k+1)*8) for i in range(8) for k in (0,1)]
    faces += [tuple(range(16,24)),tuple(reversed(range(8)))]
    p.add(pts,faces,paint)
    cabin(p,paint,w/2-.17,front,back,body-.055,roof,1.9 if van else 2.38,
          .38 if truck or van else 1.88,van)
    if truck:
        box('Zinc',0,l/2-2.79,body+.062,w-1,4.84,.16)
        for s in (-1,1):
            box('Rubber',s*(w/2-.39),l/2-2.84,body+.18,.28,4.95,.14)
    if van:
        for y in (-2,2.4,7.1):
            box('Steel',0,y,roof+.54,w+.07,.24,.23)
            for s in (-1,1):
                box('Steel',s*(w/2-.62),y,roof+.32,.18,.24,.43)
        for x in (-1.86,-.21):
            box('Silver',x,1.8,roof+.86,.17,14.62,.4)
        if not WEB:
            for i in range(16):
                box('Steel',-1.02,-5.1+.91*i,roof+.84,1.77,.11,.18)
        box('Char',0,l/2-.23,(body+roof)/2,.062,.24,roof-body)
    box('Steel',0,nose-.04,body-.95,w*.71,.24,1.64)
    box('Char',0,nose-.103,body-1,w*.65,.21,1.45)
    box('Rubber',0,nose-.22,1.39,w-.51,.41,.63)
    box('Steel',0,l/2-.056,1.28,w-.58,.38,.39)
    box('Seam',0,nose-.46,1.52,1.18,.05,.6)
    box('Bone',0,l/2+.036,2.13,1.14,.15,.58)
    if not WEB:
        for j in range(5):
            box('Steel',0,nose-.17,body-1.6+j*.27,w*.609,.043,.042)
    for s in (-1,1):
        x = s*(w/2-.98)
        box('Char',x,nose-.14,body-.77,1.37,.23,.72)
        box('Mirror',x,nose-.255,body-.77,1.14,.14,.48)
        box('Light',x,nose-.35,body-.62,1.06,.094,.085)
        box('Taillight',s*(w/2-.69),l/2-.044,body-.96,.71,.19,1.46 if truck or van else .67)
        box('Rubber',s*(w/2-.032),-.01,1.1,.27,b-a-2*r,.31)
        if not WEB:
            for y in (front+4.25,back-.62):
                box('Char',s*(w/2),y,body-.57,.09,.66,.175)
            for y in (front+.69,front+4.86,back):
                box('Zinc',s*(w/2),y,body-1.31,.04,.043,1.94)
        for y in (a,b):
            wheel(p,s*(w/2-.218),y,r,s)
    if truck:
        box('Char',0,nose-.268,2.61,.82,.13,.34)
        for s in (-1,1):
            box(paint, s*1.56, nose+2.57,3.82,.52,4.82,.102)
            box('Rubber',s*(w/2-.6),.05,1.18,1.14,7.61,.15)
            box('Steel',s*(w/2-.65),l/2-2.53,body+.22,.072,4.4,.12)
    p.finish(.048,unwrap=False)


def fleet():
    for i,(unit,kind,paint,angle) in enumerate([
        ('A01','pickup','Black',-12),('A03','van','Pale',7),('A06','pickup','Black',-12),
        ('A09','van','Sand',180),('B01','pickup','Silver',-12),
        ('B05','van','Bone',0),('B08','pickup','Red',6),('B10','van','Pale',-8)
    ]):
        u = next((u for u in UNITS if u.id==unit), None)
        if not u:
            continue
        vehicle('Service '+unit,kind,paint,
                (u.originX+u.sign*u.doorX, u.frontY-16.5*u.sign, -.066),u.rotation+angle)
    rng = random.Random(416)
    for i,x in enumerate((-180,-60,60,180)):
        for s in (-1,1):
            for j in ([2,7] if WEB else rng.sample(range(1,9),4)):
                kind = rng.choice(['suv','pickup','suv','suv'])
                colour = rng.choice(['Silver','Slate','Pale','Black','Green','Red','Sand'])
                position = (x+9.5*(j-4.5),s*14,-.16)
                angle = rng.choice([0,180])+rng.uniform(-2,2)
                vehicle(f'Visitor {i} {s} {j}',kind,colour,position,angle)
