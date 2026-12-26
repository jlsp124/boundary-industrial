"""Close camera vehicle. Local feet, front at -Y, road at Z=0."""
from math import cos, pi, sin, sqrt
from fabric import ASSETS, TAU, Part, material

FRONT, REAR = -6.55, 5.86
RADIUS = 1.38


def surfaces():
    if 'Graphite' in ASSETS:
        return
    material('Graphite','42494d',.235,.68,coat=.63)
    material('Polished','c6cacc',.245,.88,coat=.31)
    material('Anodized','464847',.25,.72)
    material('Grille','151718',.51,.22)
    material('Screen','36454e',.08,.18,transmission=.57,coat=.78)
    material('Privacy','18242b',.09,.22,transmission=.24,coat=.67)
    material('Lens','e3f3ff',.175,.61,coat=.75)
    material('Indicator','ed822e',.21,.21,coat=.71)
    material('Daylight','fff4dc',.3,emission=1.32)


def skin(p, key, rows, flip=False):
    """A sheet of quadrilaterals between adjacent profiles."""
    n = len(rows[0])
    faces = []
    for i in range(len(rows)-1):
        for j in range(n-1):
            a = i*n+j
            f = (a,a+n,a+n+1,a+1)
            faces.append(f[::-1] if flip else f)
    p.add([pt for row in rows for pt in row],faces,key)


def radial(p, key, s, y, dims):
    # One meridian around the axle. First coordinate points outwards.
    skin(p,key,[[(s*x,y+r*cos(a*TAU/48),RADIUS+r*sin(a*TAU/48))
                 for x,r in dims] for a in range(49)],s<0)


def wheel(p, s, y):
    radial(p,'Rubber',s,y,[(2.38,0),(2.38,1.23),(2.44,1.35),(2.51,1.38),
                           (3.19,1.38),(3.27,1.36),(3.33,1.26),(3.354,1.12),
                           (3.34,.97),(3.28,.84),(3.08,.78),(2.84,.71)])
    for x in (2.57,2.86,3.16):
        radial(p,'Grille',s,y,[(x,1.386),(x+.055,1.386)])
    for r in (1.05,1.24):
        radial(p,'Seam',s,y,[(3.354,r),(3.36,r+.015)])
    radial(p,'Anodized',s,y,[(3.036,0),(3.04,.74),(3.19,.75),(3.26,.831),(3.25,.918)])
    radial(p,'Polished',s,y,[(3.27,.843),(3.31,.86),(3.3,.89),(3.24,.91)])
    def axle(key,x1,x2,r):
        p.pipe(key,(s*x1,y,RADIUS),(s*x2,y,RADIUS),r,32)
    axle('Steel',3.054,3.085,.598)
    axle('Anodized',3.08,3.277,.288)
    axle('Polished',3.264,3.29,.19)
    axle('Char',3.286,3.302,.135)
    def point(theta,r,x):
        return (s*x,y+r*cos(theta),RADIUS+r*sin(theta))
    for i in range(6):
        a = i*pi/3
        p.pipe('Silver',point(a,.232,3.27),point(a,.232,3.32),.034,9)
        for d in (-1,1):
            b = a+d*.174
            p.beam('Anodized',point(a,.21,3.19),point(b,.85,3.24),.143,.126)
            p.beam('Polished',point(a,.28,3.255),point(b,.87,3.298),.063,.046)
    for j in range(46):
        ang = TAU*j/46
        p.beam('Rubber',point(ang,1.376,3.06),point(ang+.03,1.342,3.28),.065,.088)


def panel_extent(y):
    # Roll each corner around the lights. Slightly wider front and rear wings.
    corner = max(0,abs(y)-8.71)
    flare = max(0,1-min(abs(y-FRONT),abs(y-REAR))/2.34)
    return 3.245-.425*corner**2+.077*flare


def body(p, trim, paint):
    axles = (FRONT, REAR)
    span = {round(-9.64+i*19.28/42,4) for i in range(43)}
    for y in axles:
        span.update(y-1.584*cos(j*pi/24) for j in range(25))
    span.update((-9.58,-9.47,-9.25,-9.05,3.81,9.05,9.25,9.47,9.58))
    span = sorted(span)
    for s in (-1,1):
        sections = []
        for y in span:
            near = min(abs(y-v) for v in axles)
            bottom = 1.36+sqrt(1.585**2-near**2) if near<=1.585 else 1.23
            w = panel_extent(y)
            fall = max(0,-y-4.91)*.067
            row = [(-.18,bottom),(-.08,bottom+.085),(-.066,bottom+.16),
                   (-.039,3.23-fall*.25),(.03,3.47-fall*.55),(.018,3.59-fall*.58),
                   (-.012,3.636-fall*.63),(-.035,3.93-fall),(-.18,4.032-fall)]
            sections.append([(s*(w+dx),y,z) for dx,z in row])
        skin(p,paint,sections,s<0)
        for y in axles:
            wheel(trim,s,y)
            fender = []
            for i in range(29):
                theta = max(0,min(1,(i-1)/26))*pi
                row = []
                for r,offset in ((1.545,-.14),(1.56,.085),(1.635,.138),(1.765,.046),(1.82,-.045)):
                    v = y-r*cos(theta)
                    z = RADIUS+r*sin(theta) if 0<i<28 else 1.215
                    row.append((s*(panel_extent(v)+offset),v,z))
                fender.append(row)
            skin(p,'Char',fender,s<0)
            trim.box('Rubber',s*3.075,y+1.595,.94,.65,.095,.93)
        trim.box('Char',3.085*s,-.34,1.286,.32,8.88,.237)
        trim.box('Grille',3.29*s,-.34,1.018,.77,8.445,.175)
        trim.box('Anodized',3.66*s,-.34,1.012,.075,8.32,.105)
        for j in (-2.34,1.61):
            trim.box('Rubber',3.49*s,j,1.126,.539,3.27,.058)
            trim.box('Steel',2.809*s,j,.975,.97,.28,.16)
        # Breaks between the wings, doors and independent cargo box.
        for y in (-4.31,-.025,3.33,3.763):
            x = panel_extent(y)
            trim.beam('Grille',(s*(x-.06),y,1.40),(s*(x-.02),y,3.30),.037)
            trim.beam('Grille',(s*(x+.024),y,3.30),(s*(x+.025),y,3.63),.036)
            trim.beam('Grille',(s*(x+.01),y,3.63),(s*(x-.032),y,3.976),.035)
        for y in (-.586,2.795):
            trim.box('Grille',s*3.266,y,3.39,.088,.894,.217)
            trim.box(paint,s*3.345,y,3.403,.149,.806,.124)
            trim.box('Steel',s*3.416,y,3.426,.026,.568,.04)
        trim.box('Grille',s*3.259,-4.794,3.326,.091,.698,.436)
        for j in range(3):
            trim.box('Steel',s*3.318,-4.79,3.197+j*.125,.048,.565,.036)
        trim.box('Char',s*3.056,6.48,4.041,.33,5.43,.122)
        trim.box('Steel',s*3.046,6.48,4.102,.071,5.19,.036)
    # Deep wheel wells, chassis and closed tonneau.
    trim.box('Grille',0,0,1.438,4.794,18.79,1.024)
    trim.box('Grille',0,.04,2.677,4.74,18.813,1.47)
    trim.box('Char',0,6.44,3.891,6.07,5.733,.236)
    for i in range(17):
        trim.box('Grille',0,3.86+i*.319,4.013,5.92,.041,.026)


def cabin(p, trim, paint):
    # Each course holds the height, sill width, A pillar, C pillar and top camber.
    courses = [(3.82,3.172,-5.035,3.685,.33),(4.058,3.133,-4.827,3.663,.31),
               (4.314,3.097,-4.58,3.65,.265),(5.897,2.762,-2.916,3.426,.21),
               (6.017,2.693,-2.747,3.345,.178),(6.149,2.613,-2.505,3.228,.115)]
    fractions = [i/10 for i in range(-10,11)]
    def map_point(course,f,front):
        z,w,a,b,k = courses[course]
        v = (a-k*(1-f*f)) if front else (b+.052*(1-f*f))
        return (f*w,v,z+.059*(1-f*f))
    for front in (True,False):
        for i,key in enumerate((paint,'Grille','Screen' if front else 'Privacy','Grille',paint)):
            skin(p,key,[[map_point(c,q,front) for q in fractions] for c in (i,i+1)],front)
    roof = []
    for f in fractions:
        a = map_point(-1,f,True)
        b = map_point(-1,f,False)
        roof.append([a,(f*2.65,-2.14,6.193+.119*(1-f*f)),(f*2.674,.38,6.215+.127*(1-f*f)),
                     (f*2.66,2.94,6.173+.12*(1-f*f)),b])
    skin(p,paint,roof)
    for x in (-2.146,-1.20,1.20,2.146):
        trim.box(paint,x,.952,6.279-.013*abs(x),.11,3.92,.086)
    trim.box('Char',0,3.29,6.115,1.995,.28,.207)
    trim.box('Taillight',0,3.431,6.111,1.264,.031,.131)
    # Real windshield reveals a dashboard, wheel and front seat silhouettes.
    trim.box('Grille',0,-4.162,4.014,5.94,1.692,.32)
    trim.box('Char',0,-1.622,3.908,5.96,7.94,.183)
    trim.box('Grille',0,2.521,4.146,5.923,.735,1.078)
    trim.box('Char',0,-2.613,5.875,.25,.2,.421)
    trim.box('Grille',0,-2.622,5.666,1.016,.266,.332)
    for s in (-1,1):
        trim.box('Grille',1.55*s,-.813,4.196,1.879,.587,1.389)
        trim.box('Char',1.55*s,-.737,5.028,1.051,.524,.679)
        trim.box('Grille',1.55*s,2.5,4.914,.974,.375,.571)
        rows = []
        for z,w,a,b,_ in courses:
            inset = .18 if z<4 else .32 if z<5 else .195
            rows.append([(s*w,a,z),(s*(w+.041),a+inset,z),(s*(w+.042),a+inset+.086,z),
                         (s*(w+.047),-.2,z),(s*(w+.051),.182,z),(s*(w+.023),b-.55,z),
                         (s*(w+.026),b-.421,z),(s*w,b,z)])
        for i in range(len(rows)-1):
            for j,zone in enumerate((paint,'Grille','Screen','Grille','Privacy','Grille',paint)):
                key = zone if 1<=i<=2 else 'Grille' if i==3 else paint
                skin(p,key,[row[j:j+2] for row in rows[i:i+2]],s>0)
        for j in (0,1,6,7):
            for a,b in zip(rows,rows[1:]):
                trim.beam(paint if j in (0,7) else 'Grille',a[j],b[j],.087,.076)
        trim.beam('Anodized',(3.189*s,-4.33,4.046),(3.18*s,3.27,4.044),.062)
        trim.beam('Grille',(2.743*s,-2.565,6.048),(2.739*s,3.159,6.027),.089)
        trim.beam(paint,(2.635*s,-2.426,6.154),(2.63*s,3.243,6.154),.136)
        # Folded mirrors, glazed backing and slender signal.
        trim.beam('Grille',(3.08*s,-3.781,4.062),(3.76*s,-3.555,4.354),.227,.21)
        trim.box('Char',3.779*s,-3.571,4.521,.785,.698,.608,-s*.13)
        trim.box(paint,3.769*s,-3.71,4.686,.804,.548,.337,-s*.13)
        trim.box('Mirror',3.808*s,-3.226,4.529,.714,.071,.498,-s*.13)
        trim.box('Lens',3.933*s,-3.962,4.515,.449,.046,.052,-s*.13)
    for x in (-2.264,.02):
        trim.beam('Grille',(x,-4.723,4.339),(x+1.877,-4.753,4.432),.046)
    # Bulged centre panel, subtle swages above the wheel arches and folded leading lip.
    rows = []
    for y,z in [(-9.665,3.358),(-9.608,3.603),(-9.432,3.747),(-8.83,3.827),
                (-7.7,3.893),(-6.21,3.98),(-5.394,4.037),(-4.831,4.096)]:
        w = panel_extent(y)
        shoulder = max(.19,min(1,(y+9.5)*.59))
        pts = [(0,z+.082),(1.216,z+.079),(1.438,z+.013),(1.874,z+.018),
               (w-.635,z+.075*shoulder),(w-.316,z+.083*shoulder),
               (w-.111,z-.042),(w-.073,z-.216)]
        rows.append([(x,y+.0225*x*x,h) for x,h in pts])
    for s in (-1,1):
        skin(p,paint,[[(s*x,y,z) for x,y,z in row] for row in rows],s>0)
    trim.box('Grille',0,-5.012,4.114,5.224,.411,.112)


def ends(p, paint):
    # Gently wrapped grille and upper bumper. No manufacturer badge or plate data.
    b = p.box
    def face(y,z,width,depth,height,key,curve=.175):
        for i in range(-4,4):
            f = (i+.5)/4
            b(key,f*width/2,y+curve*f*f,z,width*.128,depth,height,4*curve*f/width)
    b(paint,0,-9.277,2.266,6.02,.629,2.32)
    b('Grille',0,-9.601,2.691,5.525,.277,1.867)
    face(-9.769,3.551,5.951,.126,.108,'Anodized')
    face(-9.777,1.857,5.996,.187,.187,paint)
    for k in range(8):
        face(-9.762,2.052+k*.196,4.321,.062,.048,'Anodized',.092)
    for j in range(-10,11):
        b('Char',j*.198,-9.729+.0009*j*j,2.769,.042,.058,1.466)
    for z in (2.12,2.961,3.344):
        face(-9.819,z,4.52,.081,.082,'Steel',.108)
    face(-9.772,1.592,6.082,.372,.441,paint)
    face(-9.722,1.233,6.047,.333,.32,'Char')
    b('Grille',0,-9.953,1.472,3.882,.121,.61)
    b('Seam',0,-10.03,1.755,1.115,.062,.541)
    b('Steel',0,-10.058,1.762,.943,.03,.399)
    b('Char',0,9.294,2.631,5.992,.591,2.692)
    b(paint,0,9.578,2.738,5.66,.188,2.278)
    b('Anodized',0,9.704,3.461,1.58,.112,.42)
    b('Grille',0,9.749,3.478,.892,.109,.147)
    b('Rubber',0,9.554,4.026,5.686,.349,.141)
    b('Steel',0,9.65,1.291,6.071,.548,.509)
    b('Char',0,9.681,1.521,5.994,.552,.138)
    b('Grille',0,9.951,1.396,1.37,.089,.586)
    for s in (-1,1):
        a = s*.186
        b('Grille',s*2.592,-9.603,2.851,1.188,.593,1.278,a)
        b('Mirror',s*2.602,-9.836,2.993,1.115,.184,.769,a)
        for x in (2.369,2.759):
            p.pipe('Lens',(s*x,-9.858,3.073),(s*x,-9.966+.19*(x-2.38),3.073),.155,18)
        b('Daylight',2.531*s,-9.962,3.395,1.078,.062,.084,a)
        b('Daylight',3.04*s,-9.865,3.104,.077,.059,.63,a)
        b('Lens',2.68*s,-9.927,2.741,.819,.078,.103,a)
        b('Indicator',3.138*s,-9.361,3.062,.137,.496,.327,a)
        b(paint,2.624*s,-9.726,2.447,1.207,.379,.22,a)
        b('Grille',2.467*s,-9.862,1.554,.71,.154,.304,a)
        b('Mirror',2.486*s,-9.939,1.584,.412,.078,.131,a)
        b('Taillight',2.809*s,9.379,2.883,.717,.643,1.87,-a)
        for z in (2.122,2.76,3.621):
            b('Lens' if z==2.76 else 'Indicator',2.812*s,9.674,z,.59,.102,.116,-a)
        b('Char',2.94*s,9.462,1.324,.542,.726,.448)
        p.pipe('Steel',(s*2.29,7.37,.895),(s*2.29,9.5,.832),.177,16)


def pickup(parent, name, colour):
    surfaces()
    paint = 'Graphite' if colour=='Black' else colour
    panels = Part('Coachwork '+name,'Vehicles',parent)
    trim = Part('Running gear '+name,'Vehicles',parent)
    body(panels,trim,paint)
    cabin(panels,trim,paint)
    ends(trim,paint)
    panels.finish(unwrap=False)
    trim.finish(.019,unwrap=False)
