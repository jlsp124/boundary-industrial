import { area, foot, type Unit } from './units.ts'

/** Model coordinates are in feet looking in from the shared drive.
 * The plan reads with the drive at the bottom for either building.
 * All SVG values come from the validated numeric schedule. */
export function plan(u: Unit, upper: boolean, metric: boolean) {
  if (!u.mezzanine) upper = false
  const length = (feet: number) => metric ? (feet*foot).toFixed(2)+' m' : feet+' ft'
  const surface = (feet: number) => metric ? (feet*foot*foot).toFixed(1)+' m²' : area(feet)
  const { width:w, depth:d, doorWidth:door, doorX:center, entryX:e, entryWidth:entry } = u
  const { mezzWidth:mw, mezzDepth:md, stairX:sx, stairWidth:sw, stairRun:run } = u
  const stage = upper ? 'Mezzanine' : 'Ground floor'
  const left = center-door/2
  const top = d-md
  const font = upper ? 1.95 : 4.05
  const ink = '#192827', orange = '#cd440f', grey = '#4b5b55'
  const size = upper ? [-8,top-14,mw+16,md+22] : [-17,-15,w+30,d+32]
  const description = u.id+' '+stage+', '+surface(upper ? u.mezzanine : u.ground)+'. '+
    (upper ? length(mw)+' by '+length(md)+' at the front of the unit.' :
      length(w)+' by '+length(d)+', grade door '+length(door)+' wide and '+length(u.doorHeight)+' high.')
  const xml = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+size.join(' ')+'" role="img" aria-label="'+description+'" font-family="Instrument Sans,Arial,sans-serif" fill="'+ink+'">',
    '<defs><pattern id="cut" patternUnits="userSpaceOnUse" width="2.5" height="2.5"><path d="M0 2.5L2.5 0" stroke="#bdc9c1" stroke-width=".25"/></pattern></defs>',
  ]
  const rect = (x:number,y:number,width:number,height:number,fill:string,extra='') =>
    xml.push('<rect x="'+x+'" y="'+y+'" width="'+width+'" height="'+height+'" fill="'+fill+'" '+extra+'/>')
  const line = (path:string, colour=ink, stroke=.3,attr='') =>
    xml.push('<path d="'+path+'" stroke="'+colour+'" stroke-width="'+stroke+'" fill="none" '+attr+'/>')
  const text = (x:number,y:number,value:string,scale=1,fill=ink,weight=520,angle=0) =>
    xml.push('<text text-anchor="middle" transform="translate('+x+' '+y+') rotate('+angle+') scale('+(font*scale/64)+')" font-weight="'+weight+'" font-size="64" letter-spacing="-.025em" fill="'+fill+'">'+value+'</text>')
  function dimensions(width:number, height:number, y:number, topOffset:number, scale:number) {
    const at = y-topOffset
    const x = -scale*6
    const nib = scale*1.3
    line('M0 '+at+' h'+width+' M0 '+(at-nib)+' V'+(y-.5)+' M'+width+' '+(at-nib)+' V'+(y-.5),grey,.25*scale)
    line('M'+x+' '+y+' v'+height+' M'+(x-nib)+' '+y+' H-.5 M'+(x-nib)+' '+(y+height)+' H-.5',grey,.25*scale)
    for (const [a,b] of [[x,y],[x,y+height],[0,at],[width,at]]) {
      line('M'+(a-nib)+' '+(b+nib)+' l'+(2*nib)+' '+(-2*nib),ink,scale*.38)
    }
    text(width/2,at-2.2*scale,length(width))
    text(x-2.2*scale,y+height/2,length(height),1,ink,550,-90)
  }

  if (upper) {
    rect(0,top,mw,md,'#fbfbf8','stroke="'+ink+'" stroke-width=".52"')
    rect(sx,top-6,sw,6,'#fbfbf8','stroke="'+grey+'" stroke-width=".23"')
    for (let i=1;i<7;i++) line('M'+sx+' '+(top-6+i*run/20)+' h'+sw,grey,.12)
    line('M'+sx+' '+top+' h'+sw,'#fbfbf8',.7)
    line('M'+(sx+sw)+' '+top+' H'+mw+' V'+d,orange,.5)
    text(mw/2,top+md*.44,stage)
    text(mw/2,top+md*.58,surface(u.mezzanine),1.16,ink,640)
    dimensions(mw,md,top,9,.51)
    text(mw/2,d+4,'Court side',.82,grey)
  } else {
    rect(0,0,w,d,'#fbfbf8','stroke="'+ink+'" stroke-width="1.1"')
    dimensions(w,d,0,6,1)
    for (let i=0;i<5;i++) {
      const y = 1.15+(d-2.3)*i/4
      for (const x of [1.02,w-1.02]) rect(x-.5,y-.59,1,1.18,ink)
    }
    if (u.mezzanine) {
      rect(0,top,mw,md,'url(#cut)')
      line('M0 '+top+' H'+mw+' V'+d,grey,.48,'stroke-dasharray="1.25 .94"')
      text(mw/2,top+md*.45,'Mezz.',.81)
      text(mw/2,top+md*.61,'above',.81)
      rect(sx,top-run,sw,run,'none','stroke="'+grey+'" stroke-width=".34"')
      for (let i=1;i<20;i++) line('M'+sx+' '+(top-i*run/20)+' h'+sw,grey,.2)
      const a = sx+sw/2
      line('M'+a+' '+(top-run+2)+' V'+(top-2)+' m-1.4 -2.5 l1.4 2.5 1.4 -2.5',orange,.53)
      for (const x of [1.1,mw-.46]) for (const y of [1.2,md-.5]) rect(x-.32,d-y-.32,.64,.64,ink)
    }
    rect(left,d-.7,door,1.4,orange)
    line('M'+left+' '+(d-1)+' v-3.8 h'+door+' v3.8',orange,.32,'stroke-dasharray=".7 .7"')
    rect(e-entry/2,d-.65,entry,1.3,'#fbfbf8')
    line('M'+(e-entry/2)+' '+d+' v-'+entry+' a'+entry+' '+entry+' 0 0 1 '+entry+' '+entry,ink,.35)
    line('M'+(w-8)+' 0 h4',grey,1.16)
    text(w/2,d*.305,stage,.91)
    text(w/2,d*.305+7,surface(u.ground),1.19,ink,650)
    text(w/2,d*.305+13,length(u.clear)+' clear',.82,grey)
    text(e,d+6.75,'Entry',.82,grey)
    text(center,d+6.75,length(door),.9,ink,570)
    text(center,d+11.24,'Grade door',.76,grey)
  }
  xml.push('</svg>')
  return {
    xml: xml.join(''),
    summary: [
      'Total area '+surface(u.total), 'Clear height '+length(u.clear),
      'Ground floor '+surface(u.ground), 'Loading door '+length(door)+' × '+length(u.doorHeight),
      'Mezzanine '+(u.mezzanine ? surface(u.mezzanine) : 'none'), 'Width × depth '+length(w)+' × '+length(d),
    ],
    note: upper ? 'Deck level '+length(u.mezzLevel)+' above the slab. The orange edge marks the guardrail.'
      : 'Grade door '+length(door)+' wide × '+length(u.doorHeight)+' high.'+
        (u.mezzanine ? ' Hatched area has '+length(u.underMezz)+' clearance below the mezzanine.' : ' No mezzanine.'),
    title: u.id+' / '+stage.toLowerCase(),
  }
}
