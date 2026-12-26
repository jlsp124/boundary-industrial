import type { Unit } from './units.ts'

// Section coordinates are in feet. The source drawing reads from the court towards the rear.
export const exampleHeight = 16
export function clearanceText(unit:Unit,rack:number) {
  const gap = unit.clear-rack
  if (gap<0) return 'The rack extends '+(-gap)+' ft above the nominal clear height.'
  if (gap===0) return 'The rack reaches the structure, with no clearance above.'
  return gap+' ft between the top of the rack and the structure.'
}

const repeat = (n:number,fn:(i:number)=>string) => Array.from({length:n},(_,i)=>fn(i)).join('')
const rect = (x:number,y:number,w:number,h:number,fill='none') =>
  '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'"/>'
const line = (d:string,fill='none') => '<path d="'+d+'" fill="'+fill+'"/>'
const move = (x:number,y:number,body:string) => '<g transform="translate('+x+' '+y+')">'+body+'</g>'
const ink = 'currentColor'
const paper = 'var(--sheet)'
const grey = '#d3d8d2'

// A pallet rack seen in elevation. Only this group changes during a height adjustment.
export function racking(h:number) {
  const lifts = Math.max(1,Math.round(h/5)), step=h/lifts
  const bay=10
  const post=(x:number)=>rect(x,-h,.29,h,ink)+rect(x-.28,-.17,.85,.17,ink)
  let drawing=post(0)+post(bay)+post(2*bay)
  drawing+=repeat(lifts,i=>{
    const z=-step*i
    let stack=rect(.16,z-.32,2*bay,.28,ink)
    if (i===lifts-1 && lifts>1) return stack
    stack+=repeat(4,j=>{
      if (j===1 && i===0) return ''
      const x=.72+j*4.93, end=step-(j===2 ? 2.03 : 1.34)
      return rect(x,z-.8,4,.43)+rect(x+.1,z-.8-end,3.8,end,'#f6d7c4')+
        line('M'+(x+2)+' '+(z-.8-end)+'v'+end)
    })
    return stack
  })
  drawing+=line('M0 '+(-h)+'h20.3')
  return drawing
}

function forklift() {
  // Profile for scale only. No vehicle specification is implied.
  return '<g stroke-width=".13">'+
    line('M.2-1.2V-3q0-.6 .8-.65l1.6-.4h1.6l1 1.75h2.6l.3 1.8h-7Z',grey)+
    line('M2.45-3.95 2.2-6.75h3.52l1.43 4.6h-.36l-1.4-4.25H2.65l.2 2.45Z',ink)+
    line('M3.7-4.7l.4 1.2h1.2M6.23-3.96l.34 1.6M5.9-3.84l.88-.27M2-6.91h3.95')+
    rect(7.78,-8.4,.35,7.7,ink)+rect(8.18,-7.2,.19,6.5,ink)+
    line('M8.5-3.8v3.2h4.2v.1H8.26v-3.3Z',ink)+
    [1.67,6.5].map(x=>move(x,-.91,'<circle r=".86" fill="'+ink+'"/><circle r=".41" fill="'+paper+'"/>')).join('')+
    '</g>'
}

function office(u:Unit) {
  const {mezzDepth:d,mezzLevel:z,stairRun:run}=u
  const steps=20
  return rect(0,-z,d,z-u.underMezz,ink)+rect(d-.72,-z,.5,z,ink)+
    // Balustrade and stair section.
    line('M1 '+(-z-3.4)+'H'+d+'l'+run+' '+z+'v3.4M'+d+' '+(-z)+'l'+run+' '+z)+
    repeat(6,i=>line('M'+(1+i*(d-1)/5)+' '+(-z)+'v-3.4'))+
    repeat(steps,i=>line('M'+(d+run*i/steps)+' '+(-z+z*i/steps)+'h'+run/steps+'v'+z/steps))+
    repeat(3,i=>line('M'+(d+run*i/3)+' '+(-z+z*i/3)+'v-3.4'))+
    move(5,-z,rect(0,-2.76,7,.25,ink)+line('M.35-2.5V0M6.65-2.5V0M3.35-2.8v-.8')+
      rect(2.3,-4.83,2.1,1.34,grey)+line('M9.5-4v2.4H7.7M8.6-1.6V0M7.8-.15h1.8'))
}

export function sectionSVG(u:Unit) {
  const {depth:d,clear:h,underMezz,mezzDepth}=u
  const span=(d-2)/4
  const glass = -Math.min(h-.6,23)
  const frame = repeat(5,i=>move(1+span*i,0,rect(-.21,-h,.42,h,grey)+rect(-.54,-h-2.5,1.08,2.5,ink)))
  const roof = line('M-1 '+(-h-2.6)+'h'+(d+1.6)+'v.34h-'+(d+1.6)+'Z',ink)+
    rect(0,-h-2.2,d,.27,grey)+repeat(5,i=>move(1+span*i,-h,
      rect(-.95,-.31,1.9,.31,ink)+rect(-.95,-2.51,1.9,.33,ink)))+
    repeat(3,i=>move(d*[.36,.67,.86][i],-h-.12,rect(-3.9,0,7.8,.26,grey)))
  const rear = rect(d-.55,-h-4.45,.64,h+4.45,ink)+rect(d-4.3,-7,3.7,7,grey)+
    rect(d-1.05,-3.6,.31,.36,ink)+rect(d-4.5,-8.5,4,.4,grey)
  const entry = rect(-.5,-h-5.68,.84,h+5.68,ink)+rect(-2.6,-h-5.68,2.3,h+5.68+glass,ink)+
    rect(-6.82,-10.72,7.2,.78,ink)+rect(-.74,glass,.86,-glass,grey)+
    [0,8.5,11,13,21.45].map(y=>rect(-.99,-y-.3,1.43,.3,ink)).join('')+
    rect(-1.15,-4.73,.13,2.04,ink)
  const base=rect(-.5,0,d+1,.93,ink)+line('M-10 0h'+(d+21)+'M-6 .4h4.8M-4 .9h2.9')+
    repeat(5,i=>move(1+span*i,0,line('M-1 0v2h-1.5v1h5V2H1V0Z',grey)))
  const measure = (x:number,n:number) => move(x,0,
    line('M0 0v-'+n+'M-.89 .32l1.78-.64M-.89 '+(-n+.32)+'l1.78-.64')+
    '<g transform="translate(0 '+(-n/2)+') rotate(-90)"><rect x="-5" y="-1.7" width="10" height="3.4" stroke="none" fill="'+paper+'"/>'+
    '<text text-anchor="middle" stroke="none" fill="currentColor" y=".77" font-size="2.25">'+n+' ft</text></g>')
  return '<svg viewBox="-10 -36 '+(d+22)+' 41" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke="currentColor" stroke-width=".138" fill="none" stroke-linejoin="round">'+
    '<g class="steel">'+frame+roof+rear+entry+base+(u.mezzanine ? office(u):'')+
    move(d-40.5,0,forklift())+'</g>'+
    '<g class="rack" transform="translate('+(d-26)+' 0)">'+racking(exampleHeight)+'</g>'+
    '<path stroke-dasharray=".84 .59" d="M'+(d-31)+' '+(-h)+'h40"/>'+
    measure(d+6,h)+(u.mezzanine?measure(mezzDepth*.48,underMezz):'')+'</svg>'
}
