"""Modular industrial shells. Parts share a front-left pivot for inspection."""
import math

from fabric import DETAILED, WEB, UNITS, FEATURED, Part, group, lettering, web_number


def curtain_wall(p, u, top):
    """Glazed entry and a two-storey reveal under the projecting rainscreen."""
    b = p.box
    b('Zinc', 11.75, .25, (top+23)/2, 23.5, .65, top-23)
    # Set back the windows behind a deep external frame.
    b('Glass', 11, -.17, 11.9, 17.7, .22, 22.4)
    for i in range(5):
        b('Char', 2.25 + 4.375*i, -.41, 11.88, .21, .33, 22.6)
    for z in (.55, 8.6, 11, 13, 21.4, 23.2):
        b('Char', 11, -.4, z, 17.75, .32, .22)
    b('Spandrel', 11, -.36, 12, 17.6, .11, 1.84)
    b('Spandrel', 11, -.36, 22.3, 17.6, .11, 1.65)
    b('Sill', 11, -.39, .28, 17.8, .44, .56)
    b('Char', 4.7, -.59, 4.35, 5.65, .28, 8.7)
    b('Char', u.entryX, -.64, 4.35, u.entryWidth+.5, .3, 8.7)
    b('Clear', u.entryX, -.82, 4.32, u.entryWidth-.38, .16, 7.86)
    b('Glass', 3.78, -.76, 4.3, 2.3, .21, 7.7)
    b('Silver', u.entryX, -.97, .29, u.entryWidth, .12, .56)
    b('Silver', u.entryX+1.03, -1.04, 3.96, .12, .15, 3.05)
    # Aim the eyebrow at the pedestrian door, leaving the overhead clear.
    b('Char', 10.9, -3.34, 10.35, 21.15, 7.1, .72)
    b('Cedar', 10.9, -3.23, 9.98, 20.6, 6.92, .13)
    b('Silver', 10.9, -6.89, 10.68, 21.24, .09, .08)
    b('Zinc', 1.08, -1.16, top/2, 2.05, 2.83, top)
    b('Zinc', 11.92, -1.15, (top+23.3)/2, 23.85, 2.85, top-23.3)
    b('Cedar', 11.1, -1.52, 23.25, 18.15, 2.1, .15)
    b('Char', 21.95, -1.21, top/2, 4.3, 2.98, top)
    b('Zinc', 22.43, -2.8, top/2, 3.44, .28, top)
    for j in range(5):
        b(('Cedar', 'Larch', 'Pine')[j%3], 20.06+j*.59, -3.08,
          11.9, .3, .66, 23.7)
    b('Sign', 23.92, -3.05, top/2, .36, .4, top+.12)
    b('Zinc', 12.1, -1.32, top+.11, 24.25, 3.51, .27)
    if DETAILED:
        # Keep horizontal joints inside the rainscreen at either clear height.
        for j in range(1, math.ceil((top-.12)/3.8)):
            b('Steel', 1.06, -2.61, j*3.8, 2.04, .05, .043)
        for j in range(51):
            b('Slate' if j%5==0 else 'Char', .34 + j*.454, -2.62, (top+23.4)/2,
              .067, .122, top-23.45)
        for j in range(21):
            b('Char', 1+j, -3.35, 9.89, .046, 6.74, .07)
        for x in (4, 10, 16):
            p.pipe('Light', (x,-5.22,9.85), (x,-5.22,9.94), .26)
        b('Char', 9.83, -.55, 4.28, .48, .22, .89)
        b('Steel', 9.83, -.71, 4.3, .34, .1, .48)
        b('Light', 9.83, -.77, 4.4, .16, .06, .04)
        for x in (4.8, 12.7, 17.25):
            for z in (4.26, 17.2):
                b('Spandrel' if (x+z)%2 < 1 else 'Glass', x, -.312, z, 3.56, .06, 7.33)


def loading(p, u, roof, open_door):
    b = p.box
    x, w, h = u.doorX, u.doorWidth, u.doorHeight
    left, right = x-w/2, x+w/2
    lintel = h+1.5
    # No solid wall across the grade opening.
    b('Precast', (23.5+left)/2, .4, roof/2, left-23.5, .79, roof)
    b('Precast', (u.width+right)/2, .4, roof/2, u.width-right, .79, roof)
    b('Precast', x, .4, (h+roof)/2, w+.02, .79, roof-h)
    b('Sill', (23.5+left)/2, -.05, 1.12, left-23.5, .16, 2.24)
    b('Sill', (u.width+right)/2, -.05, 1.12, u.width-right, .16, 2.24)
    span = u.width-24
    mid = u.width-span/2
    b('Bone', mid, -.21, (roof+lintel)/2, span, .42, roof-lintel)
    b('Pale', mid, -.18, roof+.47, span, .54, 1.05)
    b('Silver', mid, .23, roof+1.04, span, 1.53, .15)
    for edge in (left, right):
        b('Char', edge, -.17, h/2, .33, .55, h)
        b('Silver', edge, .83, h/2, .28, .22, h)
        post = edge-.97 if edge == left else edge+.97
        p.pipe('Safety', (post,-2.04,0), (post,-2.04,3.98), .29, 8 if WEB else 14)
        if DETAILED:
            for z in (3.1, 3.57):
                p.pipe('Char', (post,-2.04,z), (post,-2.04,z+.16), .296)
            p.pipe('Steel', (post,-2.04,.035), (post,-2.04,.14), .51)
            b('Steel', edge, 1.2+w/2, h+1.52, .19, w+.65, .27)
    b('Char', x, -.18, h+.18, w+.5, .56, .47)
    b('Zinc', x, -.65, h+.65, w+1.28, 1.69, .31)
    if open_door:
        b('Steel', x, h/2+1, h+1, w, h, .36)
    else:
        b('Slate', x, .51, h/2, w-.12, .25, h-.04)
        for i in range(1, int(h/2)):
            b('Seam', x, .36, i*2, w-.15, .1, .076)
            if DETAILED:
                for j in (.55, 1, 1.45):
                    b('Steel', x, .35, i*2-j, w-.19, .064, .033)
        for i in range(int(w//3)):
            n = int(w//3)
            xx = x-w/2+(i+.5)*w/n
            b('Char', xx, .22, 7, w/n-.34, .21, 1.42)
            b('Mirror', xx, .09, 7, w/n-.68, .11, 1.03)
        b('Rubber', x, .28, .14, w, .27, .26)
    high = roof-3.34
    b('Char', x, -.54, high, w+1.4, .25, 4.37)
    b('Glass', x, -.695, high, w+1, .16, 3.92)
    for dx in (-.25, 0, .25):
        b('Char', x+(w+1)*dx, -.88, high, .23, .3, 4.23)
    for xx in (24.33, u.width-.25):
        b('Sill', xx, -.48, roof/2+.5, .092, .11, roof+.97)
    b('Char', (left+24)/2, -.84, h+2.19, 1.64, 1.33, .57)
    b('Light', (left+24)/2, -.92, h+1.88, 1.42, .83, .14)
    if DETAILED:
        for i in range(1, int(span/3)):
            b('Sill', 24+span*i/int(span/3), -.44, (roof+lintel)/2, .038, .038, roof-lintel)
        for z in (2.26, 8, 14):
            for a, c in [(24.1, left), (right, u.width)]:
                b('Sill', (a+c)/2, -.02, z, c-a, .076, .047)
        b('Seam', mid, -.38, lintel, span, .22, .085)


def side(p, u, far, top):
    """Insulated tilt walls, rainscreen joints and tall west-end identification."""
    x = u.width-.275 if far else .275
    direction = 1 if far else -1
    b = p.box
    d = u.depth
    b('Precast', x, d/2, top/2, .54, d-.08, top)
    if not (u.last if far else u.first):
        return
    outside = x + direction*.32
    b('Sill', outside, d/2, 1.08, .26, d, 2.16)
    for i in range(1, 8):
        b('Slate', outside, i*d/8, top/2, .14, .081, top)
    for z in (7.5, 15, 22.5):
        b('Sill', outside, d/2, z, .135, d, .08)
    b('Zinc', outside, 15.7, top/2, 1.68, 32.3, top+2.5)
    b('Zinc', outside, 15.7, top+1.3, 1.94, 32.75, .24)
    b('Spandrel', outside+direction*.9, 8.42, 11.86, .31, 16.25, 22.37)
    for i in range(5):
        b('Char', outside+direction*1.1, .42+i*4, 11.76, .41, .21, 22.74)
    for z in (.55, 8.6, 11, 13, 21.4, 23.2):
        b('Char', outside+direction*1.13, 8.45, z, .48, 16.3, .22)
    b('Char', outside+direction*.29, 8.38, 10.32, 3.8, 17.13, .75)
    b('Sign', outside+direction*.92, 31.7, (top+1.1)/2, .23, .5, top+1.03)
    b('Zinc', outside, (d+31.86)/2, top-2.28, .47, d-31.88, 4.6)
    if DETAILED:
        for j in range(32):
            b('Char', outside+direction*.84, 16.96+j*.45, (top+1.2)/2, .19, .094, top+1.16)
        for i in range(3):
            b('Char', outside+direction*.39, 43+i*18, top-5.6, .94, 1.4, .44)
            b('Light', outside+direction*.42, 43+i*18, top-5.88, .78, 1.2, .16)
    angle = 90 if far else -90
    lettering(u.building, 'Pale', outside+direction*1.19, 24.15, 16.33, 10.8,
              p.folder, p.parent, angle, .09)
    lettering('BOUNDARY', 'Zinc', outside+direction*.3, (d+31)/2, 13.72, 4.38,
              p.folder, p.parent, angle, .1)


def shell(u, parent, folder, open_door=False):
    def part(name):
        return Part(u.id+'_'+name, folder, parent)
    w, d, h = u.width, u.depth, u.clear
    top = h + 4.45
    p = part('Floor')
    p.box('Slab', w/2, d/2, -.46, w, d, .92)
    if DETAILED:
        for i in range(1,5):
            p.box('Sill', w/2, d*i/5, .004, w, .035, .009)
        for i in range(1,3):
            p.box('Sill', w*i/3, d/2, .004, .035, d, .009)
    p.finish()
    p = part('Facade')
    curtain_wall(p, u, top+1.25)
    loading(p, u, top-.79, open_door)
    if WEB:
        web_number(p, u.id, 11, -2.89, top-1.93, 3.0)
    else:
        lettering(u.id, 'Pale', 11, -2.89, top-1.93, 3.0, folder, parent)
    lettering(u.id, 'Stripe', u.entryX, -1.02, 6.7, .57, folder, parent)
    p.finish(.012)
    p = part('Walls')
    side(p, u, False, top)
    side(p, u, True, top)
    p.box('Bone', w/2, d-.29, top/2, w-1.05, .58, top)
    p.box('Zinc', w/2, d+.1, top-2.34, w, .54, 4.72)
    p.box('Char', w-6, d+.01, 3.76, 4.32, .86, 7.51)
    p.box('Slate', w-6, d+.49, 3.63, 3.88, .19, 7.22)
    p.box('Char', w-6, d+1.12, 8.26, 5.42, 2.55, .4)
    p.box('Light', w-6, d+1.1, 8, 3.82, .65, .15)
    if DETAILED:
        for z in (7.7,15.4,23.1):
            p.box('Sill',(w-9)/2,d+.021,z,w-9,.065,.058)
        for xx in range(5, w, 7):
            p.box('Sill', xx, d-.01, top/2, .09, .29, top)
        for xx in (2.14,w-2.14):
            p.pipe('Steel',(xx,d+.64,1.03),(xx,d+.64,top-.18),.27)
    p.finish(.018)
    p = part('Structure')
    for i in range(5):
        y = 1.15+(d-2.3)*i/4
        for x in (1.02, w-1.02):
            p.box('Steel', x, y, h/2, .46, .54, h)
            if DETAILED:
                for dx in (-.24,.24):
                    p.box('Slate', x+dx, y, h/2, .098, .78, h)
                p.box('Zinc', x, y, .16, 1.19, 1.06, .3)
        for z in (h+.2,h+2.16):
            p.box('Steel', w/2, y, z, w-1.24, .42, .38)
        for j in range(16):
            p.beam('Galvanized', (1.11+(w-2.22)*j/16,y,h+.21+(j%2)*1.96),
                   (1.11+(w-2.22)*(j+1)/16,y,h+2.17-(j%2)*1.96), .159)
    if DETAILED:
        for x in range(3,w,5):
            p.box('Silver',x,d/2,h+2.46,.31,d-.9,.3)
        for x in (w*.25, w*.76):
            for y in (d*.36,d*.67,d*.86):
                p.box('Char', x, y, h+.13, .85, 7.82, .27)
                p.box('Bright', x, y, h-.03, .8, 7.75, .09)
        p.pipe('Red',(2,1,h-.12),(2,d-1,h-.12),.13)
    p.finish(.019)
    if u.mezzanine:
        mezzanine(part('Mezzanine'), u)
    rooftop(part('Roof'), u)


def mezzanine(p, u):
    w,d,z = u.mezzWidth,u.mezzDepth,u.mezzLevel
    b = p.box
    b('Slab', w/2, d/2, z-.41, w, d, .82)
    for x in (1.1, w-.46):
        for y in (1.2, d-.5):
            b('Zinc', x,y,u.underMezz/2, .6,.6,u.underMezz)
        b('Steel', x,d/2,z-.9,.56,d,.2)
    for y in (d/2, d-.4):
        b('Steel', w/2,y,z-.9,w,.36,.2)
    # Open landing overlooking the working floor.
    for h in (1.55, 3.59):
        b('Char', w-.16, d/2, z+h,.18,d,.16)
        b('Char', (w+5.7)/2, d-.12, z+h,w-5.7,.18,.16)
    for i in range(7):
        b('Char',w-.16,.25+(d-.5)*i/6,z+1.81,.16,.16,3.62)
        b('Char',5.64+(w-5.8)*i/6,d-.12,z+1.81,.16,.16,3.62)
    n = 20
    sx = u.stairX
    for i in range(n):
        b('Slate',sx+u.stairWidth/2, d+(i+.5)*u.stairRun/n,
          z*(1-i/n)-.115,u.stairWidth,u.stairRun/n+.08,.23)
    for x in (sx, sx+u.stairWidth):
        p.beam('Zinc',(x,d,z-.28),(x,d+u.stairRun,.16),.34,.51)
        p.beam('Safety',(x,d,z+3.5),(x,d+u.stairRun,3.5),.15)
        for i in range(5):
            b('Char',x,d+i*u.stairRun/4,z*(1-i/4)+1.65,.13,.13,3.59)
    p.finish(.014)


def rooftop(p, u):
    w,d,z = u.width,u.depth,u.clear+2.9
    b = p.box
    b('Roof',w/2,d/2,z-.24,w-.18,d-.5,.48)
    for x in (.26,w-.26):
        b('Bone',x,d/2,z+.63,.52,d,1.24)
        b('Silver',x,d/2,z+1.52,.7,d+.15,.18)
    b('Silver',w/2,d-.19,z+1.62,w,1.37,.18)
    if DETAILED:
        for y in range(6, int(d), 9):
            b('Slab', w/2,y,z+.012,w-.74,.075,.025)
        for x in (w*.15,w*.75):
            p.pipe('Zinc',(x,d-7,z),(x,d-7,z+.18),.87)
            p.pipe('Steel',(x,d-7,z),(x,d-7,z+2.2),.41)
            p.pipe('Char',(x,d-7,z+2.05),(x,d-7,z+2.26),.64)
    x,y = w*.68,d*.63
    b('Zinc',x,y,z+.36,8.05,12.21,.74)
    b('Galvanized',x,y,z+1.84,7.35,11.65,2.78)
    b('Pale',x,y,z+3.26,7.62,11.89,.24)
    b('Slate',x,y-5.9,z+1.81,6.97,.23,2.36)
    for dy in (-2.6,2.6):
        p.pipe('Zinc',(x,y+dy,z+3.35),(x,y+dy,z+3.54),1.94,12 if WEB else 28)
        if DETAILED:
            p.pipe('Steel',(x,y+dy,z+3.5),(x,y+dy,z+3.74),.46)
            for k in range(7):
                b('Steel',x,y+dy,z+3.62,.06,3.74,.085,k*math.pi/7)
    if DETAILED:
        for j in range(8):
            b('Steel',x,y-6.04,z+.88+j*.29,6.91,.29,.093)
    for i in (1,2):
        y = d*i/3
        b('Steel',w*.26,y,z+.38,5,9,.74)
        b('Clear',w*.26,y,z+.83,4.55,8.55,.18)
        b('Silver',w*.26,y,z+.95,4.63,.23,.15)
    p.finish(.023)


def buildings(open_door=False, interior=False):
    for u in UNITS:
        if interior and u.building==FEATURED.building and u.id!=FEATURED.id:
            continue
        folder = 'Building '+u.building
        parent = group('Unit_'+u.id, folder, (u.originX,u.frontY,0), u.rotation)
        parent['unit'] = u.id
        parent['footprintSqFt'] = u.ground
        parent['upperSqFt'] = u.mezzanine
        shell(u, parent, folder, open_door and u.id == FEATURED.id)
