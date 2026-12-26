"""Aprons, pedestrian routes, visitor parking islands and perimeter drives."""
import math

from fabric import DETAILED, WEB, Part, UNITS, lettering


def hardscape():
    site = Part('Court_Roads')
    b = site.box
    b('Asphalt',0,0,-1.83,601,445,3.3)
    if not WEB:
        b('Asphalt',-358,0,-1.8,119,65,3.25)
    b('Grass',0,0,-2.38,748,480,3.81)
    for y in (-222.4,222.4):
        b('Sill',0,y,.042,601,1.08,.61)
    if WEB:
        for x in [-337,337]:
            b('Asphalt',x,0,-1.8,74,65,3.25)
        model_trees()
    else:
        b('Asphalt',377,0,-1.8,153,65,3.25)
        b('Asphalt',445,0,-1.78,43,1650,3.23)
        b('Asphalt',-388,0,-1.86,57,1670,3.13)
        for i in range(-18,19):
            b('Safety',445,i*44,-.134,.32,18,.04)
            b('Safety',-388,i*44,-.26,.35,18,.04)
    for u in UNITS:
        x, y, w, s = u.originX, u.frontY, u.width, u.sign
        a = x+s*w/2
        b('Apron',a,y-s*17,-.56,w-.078,34,.94)
        b('Sill',a,y-s*17,-.111,w,33.99,.027)
        if DETAILED:
            for j in (1, 2):
                b('Sill',x+s*w*j/3,y-s*17,-.076,.043,34,.031)
            b('Sill',a,y-s*19,-.068,w,.052,.037)
        drive = x+s*u.doorX
        start = x+s*u.entryX
        b('Precast',x+s*11.62,y-s*5.95,.012,22.64,11.94,.31)
        for i in (-1,1):
            b('Stripe',drive+i*(u.doorWidth/2+1.7),y-s*17.66,-.055,.31,29.94,.031)
        if DETAILED:
            for j in range(5):
                b('Sill',x+s*(1.1+j*5),y-s*6,.175,.055,11.81,.032)
            for j in range(6):
                b('Stripe',start,y-s*(13.5+j*3.14),-.05,5.36,.84,.022)
            b('Steel',drive,y-s*33.58,-.061,u.doorWidth+3,.58,.074)
            for j in range(-15,16):
                b('Seam',drive+j*.47,y-s*33.58,-.017,.17,.46,.032)
        b('Apron',x+s*w/2,y+s*(u.depth+3.15),-.44,w,6.29,.86)
        b('Stripe',a,y-s*43,-.138,10,.31,.043)
    # Sixteen metre buffer between parked vehicles and the grade doors.
    for side in (-1,1):
        for x in (-267, 267):
            b('Stripe',x,side*92,-.137, .34, 31,.044)
            for j in (-1,1):
                b('Stripe',x+j*1.69,side*106,-.13,.43,7,.055,-side*j*.49)
        for mid in (-180,-60,60,180):
            for i in range(11):
                x = mid+(i-5)*9.5
                b('Stripe',x,side*13,-.13,.35,18,.052)
                if i:
                    b('Precast',x-4.75,side*5.31,.18,5.9,.83,.65)
            b('Stripe',mid,side*4.13,-.12,95,.34,.064)
            if abs(mid)==60:
                x = mid + (42.75 if mid<0 else -42.75)
                b('Blue',x,side*14,-.112,6,6,.029)
                if DETAILED:
                    # Clear access aisle beside the end stall.
                    for j in range(6):
                        b('Stripe',x+9.5*(1 if mid<0 else -1),side*(5+j*2.8),
                          -.125,7.4,.31,.049,.47)
                    accessible_symbol(site,x,side*14,side)
    site.finish(.012)
    bank = Part('Court_Islands')
    for mid in (-180,-60,60,180):
        bank.box('Precast',mid,0,.13,98,7.18,.69)
        bank.box('Earth',mid,0,.43,97.11,6.39,.21)
        for s in (-1,1):
            x = mid+s*51.14
            bank.box('Precast',x,0,.14,6.65,41.6,.7)
            bank.box('Grass',x,0,.47,5.87,40.87,.28)
            for t in (-1,1):
                bank.pipe('Precast',(x,t*20.8,-.2),(x,t*20.8,.491),3.323,16)
                bank.pipe('Grass',(x,t*20.8,.489),(x,t*20.8,.601),2.927,16)
    for x in (-319,319):
        for y in (-128,128):
            bank.box('Sill',x,y,-.4,36.8,193,1.93)
            bank.box('Grass',x,y,.4,35.96,192.15,.55)
    for sx in (-1,1):
        for sy in (-1,1):
            y = sy*143
            bank.box('Sill',sx*252,y,.37,20,63,1.1)
            bank.box('Precast',sx*252,y,.92,20.4,63.4,.25)
            bank.box('Earth',sx*252,y,1.04,19.1,62.1,.15)
    bank.finish(.02)
    lighting = Part('Court_Lights')
    for x in (-180,-60,60,180):
        lighting.pipe('Sill',(x,0,0),(x,0,2.9),.99)
        lighting.pipe('Zinc',(x,0,2.9),(x,0,26.5),.32,10,.19)
        for s in (-1,1):
            lighting.beam('Char',(x,0,25.55),(x,s*4.5,26.39),.23)
            lighting.box('Zinc',x,s*5.8,26.45,1.72,3.73,.39)
            lighting.box('Light',x,s*5.8,26.23,1.56,3.42,.09)
    lighting.finish(.016)


def model_trees():
    """The paper model uses a single batched canopy on the actual planting beds."""
    import random
    rng = random.Random(2157)
    p = Part('Court_Trees')
    def fir(x, y, h):
        p.pipe('Trunk',(x,y,.5),(x,y,h*.7),.47,6,.32)
        for j in range(4):
            z = h*(.17+j*.164)
            r = h*(.169-.024*j)
            top = (x,y,min(h,z+h*.36))
            angles = [math.tau*i/12 + j*.31 for i in range(12)]
            ring = [(x+math.cos(a)*r*(1-.29*(i%2)),y+math.sin(a)*r*(1-.29*(i%2)),
                     z+rng.uniform(-1,1)) for i,a in enumerate(angles)]
            for i,pt in enumerate(ring):
                p.face(rng.choice(['Bough','Fir','Shade','Fir'] if j<3 else ['Bough','Tip']),
                       [pt,ring[(i+1)%len(ring)],top])
                p.face('Shade',[ring[(i+1)%len(ring)],pt,(x,y,z+.8)])
    def aspen(x, y, h):
        p.pipe('Trunk',(x,y,.5),(x,y,h*.81),.31,6,.18)
        shade = rng.choice(['Aspen','Aspen','Gold','Tip'])
        for j in range(3):
            a = j*2.09
            xx,yy = x+math.cos(a)*1.5,y+math.sin(a)*1.5
            z = h*.56+j*1.89
            p.pipe(shade,(xx,yy,z-4),(xx,yy,z),1.98,7,4.16)
            p.pipe(shade,(xx,yy,z),(xx,yy,z+5.7),4.16,7,1.2)
    for mid in (-180,-60,60,180):
        for dx in (-51.14,51.14):
            for sy in (-1,1):
                aspen(mid+dx,sy*14,rng.uniform(15,22))
    for sign in (-1,1):
        for side in (-1,1):
            for i in range(10):
                x = sign*319 + rng.uniform(-7,7)
                y = side*(48+i*18)
                if i%4:
                    fir(x,y,rng.uniform(29,49))
                else:
                    aspen(x,y,rng.uniform(20,26))
            fir(sign*248,side*161,38)
            aspen(sign*251,side*115,18)
    p.finish()


def accessible_symbol(p,x,y,side):
    s = side
    for i in range(8):
        a = .68*math.pi+i*.185*math.pi
        b = a+.185*math.pi
        p.beam('Stripe',(x+s*(-.36+1.26*math.cos(a)),y+s*(-.81+1.26*math.sin(a)),-.068),
               (x+s*(-.36+1.26*math.cos(b)),y+s*(-.81+1.26*math.sin(b)),-.068),.26,.026)
    p.pipe('Stripe',(x-.56*s,y+1.73*s,-.083),(x-.56*s,y+1.73*s,-.05),.48)
    p.box('Stripe',x-.44*s,y+.43*s,-.059,.34,1.43,.024)
    p.box('Stripe',x+.26*s,y-.15*s,-.059,1.73,.34,.024)
    p.box('Stripe',x+1.38*s,y-.97*s,-.059,.36,1.91,.024,.43)
