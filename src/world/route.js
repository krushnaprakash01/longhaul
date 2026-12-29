import {config} from '../config.js'
export const {cities,metres,tile}=config.route
// Stations are projected along -X. Distances are arc lengths on the driving path.
// Fit the bends between the two ramps, keeping 4 m road samples and tile seams.
const ramp=t=>{
  const k=Math.max(0,Math.min(1,Math.min(t-120,560-t)/160))
  return -32*k*k*(3-2*k)
}
let extra=0
for(let t=0;t<560;t+=4)extra+=Math.hypot(4,ramp(t+4)-ramp(t))-4
export const starts=[0]
const marketBend=t=>2.1*(1-Math.cos(t*Math.PI/60))
const fits=metres.map((target,i)=>{
  const span=Math.floor(target*.995/tile)*tile
  starts.push(starts[i]+span)
  // Keep depots and merges fixed. Integrate the market bends separately
  // so the measured bay-to-bay distance stays unchanged.
  const end=i===0?1040:[1,3,5,6,8].includes(i)?2600:560
  function approach(t){
    if(i!==0)return 0
    if(i===0&&t<120)return marketBend(t)
    if(t<=560)return 0
    const a=t<784?(t-560)/224:(t-784)/256
    return (t<784?9:-12)*(1-Math.cos(a*2*Math.PI))
  }
  let entry=560+extra
  // The first bend is before the pickup, so it belongs to the inbound leg.
  if(i===metres.length-1)for(let t=0;t<120;t+=4)entry+=Math.hypot(4,marketBend(t+4)-marketBend(t))-4
  for(let t=560;t<end;t+=4)entry+=Math.hypot(4,approach(t+4)-approach(t))
  const run=span-end,n=Math.round(run/(2000+i*90))
  const slope=[]
  // Blend unequal wavelengths. Solve scale against the same 4 m chords
  // as the road mesh, including the final approach to Shegaon's market.
  const ks=i===cities.length-1
  const bend=t=>{
    const a=(t-end)*2*Math.PI/run
    const pass=config.india.ghats.includes(i)&&t>6000&&t<8400?
      .29*(1-Math.cos((t-6000)*Math.PI/200))*Math.sin((t-6000)*Math.PI/400):0
    if(!ks)return pass+1-Math.cos(n*a)-.37*(1-Math.cos(Math.round(n*1.419)*a))+.148*(1-Math.cos((2*n+3+i)*a))
    return 1-Math.cos(9*a)-.42*(1-Math.cos(16*a))+.22*(1-Math.cos(26*a))+.105*(1-Math.cos(37*a))
  }
  let old=0
  for(let t=end;t<span;t+=4){
    const z=bend(t+4)
    slope.push((z-old)/4)
    old=z
  }
  let lo=0,hi=180
  for(let step=0;step<40;step++){
    const mid=(lo+hi)/2
    let sum=0
    for(const v of slope)sum+=Math.sqrt(1+(mid*v)**2)
    if(entry+run*sum/slope.length<target)lo=mid
    else hi=mid
  }
  const amplitude=(i%2?-1:1)*hi
  const z=t=>t<=end?approach(t):amplitude*bend(t)
  const arc=new Float64Array(span/4+1)
  let prev=0
  for(let j=1;j<arc.length;j++){
    const y=z(j*4)+ramp(j*4)
    arc[j]=arc[j-1]+Math.hypot(4,y-prev)
    prev=y
  }
  return {z,arc}
})
export const period=starts.at(-1)
export const wrap=u=>((u%period)+period)%period
export function sector(u){
  const v=wrap(u)
  let i=0
  while(i<cities.length-1&&v>=starts[i+1])i++
  return i
}
export const local=u=>wrap(u)-starts[sector(u)]
export const start=u=>Math.floor(u/period)*period+starts[sector(u)]
export const next=u=>start(u)+starts[sector(u)+1]-starts[sector(u)]
export const pickup=u=>(local(u)<=65?start(u):next(u))+340
export const city=u=>cities[sector(u)]
export const number=u=>String(sector(u)+1).padStart(2,'0')

export let rural=false
export function setRural(value){rural=value}
export const villages=['Lindenau','Bergwald','Moosbach','Talheim']
export const village=u=>villages[(Math.floor(u/1200)%4+4)%4]
export const stretch=u=>(u%600+600)%600
export const gravel=u=>rural&&stretch(u)>=96&&stretch(u)<444
export const pits=[[137,1],[192,-1],[281,2.6],[362,1],[409,4.6]]
export function bump(t){return Math.abs(t-46)<2?.06*(1+Math.cos((t-46)*Math.PI/2)):0}
export const corridor=u=>!rural&&(u>=0&&u<period?u:wrap(u))>=starts.at(-2)
const {tracks,trackWidth}=config.vidarbha
const bypasses=config.route.bypasses.map(row=>[row])
export const tracksAt=u=>rural?[]:bypasses[sector(u)]||tracks
export function forkAt(t,tracks=config.vidarbha.tracks){
  for(let i=0;i<tracks.length;i++)if(t>=tracks[i][0]&&t<=tracks[i][1])return i
  return -1
}
export function trackOffset(t,tracks=config.vidarbha.tracks){
  const i=forkAt(t,tracks)
  if(i<0)return 0
  const [from,to,width]=tracks[i],p=(t-from)/(to-from)
  const k=Math.min(1,(t-from)/240,(to-t)/240)
  return -k*k*(3-2*k)*(width+9*Math.sin((i+2)*Math.PI*p)+5*Math.sin(9*Math.PI*p))
}
export const dirtPath=u=>centre(u)+trackOffset(local(u),tracksAt(u))
export function onDirt(u,z){
  if(rural)return false
  const d=z-centre(u)
  const delta=d-trackOffset(local(u),tracksAt(u))
  return d< -4&&delta>=-trackWidth/2-.5&&delta<=(workZone(u)?6:trackWidth/2+.5)
}
export function ghat(u){
  if(rural)return false
  const t=local(u)
  return t>=6000&&t<=8400&&config.india.ghats.includes(sector(u))
}
export function rise(u){
  return ghat(u)?11*(1-Math.cos((local(u)-6000)*Math.PI/600)):0
}
export function roadHeight(u,z){
  if(ghat(u)){
    // Spatial surface profile sampled by each wheel, stationary when parked.
    const t=local(u)-6000,fade=Math.min(1,t/12,(2400-t)/12)
    return rise(u)+fade*(.009*Math.sin(t*.47)+.004*Math.sin(t*1.37+z*.82)+.003*Math.cos(t*2.35-z*.4))
  }
  if(!rural){
    if(inTunnel(u)){
      const seam=Math.abs((u+8)%16-8)
      return seam<.45?.006*(1+Math.cos(Math.PI*seam/.45)):0
    }
    if(!onDirt(u,z))return 0
    const t=local(u)
    return .011*Math.sin(t*2.7+z)+.006*Math.sin(t*6.1-z*.9)+.015*Math.cos(t*.78)
  }
  const d=z-centre(u)
  if(d< -1.8||d>5.4)return 0
  const t=stretch(u)
  if(!gravel(u))return bump(t)
  let h=.008*Math.sin(u*4.5+d)+.006*Math.sin(u*8-d)
  for(const [at,side] of pits)if(Math.abs(t-at)<1)
    h-=.084*Math.max(0,1-((t-at)/.92)**2-((d-side)/.57)**2)
  return h
}
export function centre(u){
  if(rural){
    const a=u*Math.PI/300
    const sector=(Math.floor(u/600)%8+8)%8
    return [27,-31,14,-21,36,-18,25,-26][sector]*(1-Math.cos(a))+
      [8,4,-12,-9,-4,10,-8,5][sector]*(1-Math.cos(2*a))
  }
  const i=sector(u)
  return fits[i].z(wrap(u)-starts[i])
}
export const branch=u=>centre(u)+(rural?0:ramp(local(u)))
export function tangent(fn,u){return Math.atan(fn(u+.5)-fn(u-.5))}
export function distance(a,b){
  if(b<a)return -distance(b,a)
  function at(u){
    const i=sector(u),s=local(u)/4,k=Math.floor(s),arc=fits[i].arc
    return arc[k]+(arc[k+1]-arc[k])*(s-k)
  }
  let result=at(b)-at(a)
  for(let u=start(a);u<start(b);u=next(u))result+=fits[sector(u)].arc.at(-1)
  return result
}
export const format=d=>Math.abs(d)>=1000?(d/1000).toFixed(2)+' km':Math.round(d)+' m'

// Arc length at the same four-metre spacing as the road mesh.
let tourArc
export function remaining(u){
  if(!tourArc){
    tourArc=[0]
    for(let x=4;x<=4800;x+=4)tourArc.push(tourArc.at(-1)+Math.hypot(4,centre(x)-centre(x-4)))
  }
  const i=Math.max(0,Math.min(1199,Math.floor(u/4)))
  return tourArc.at(-1)-tourArc[i]-(tourArc[i+1]-tourArc[i])*(u/4-i)
}

export function villageStart(){
  const u=starts.at(-2)+config.vidarbha.villageStart
  const yaw=tangent(dirtPath,u)
  return {x:-u,z:dirtPath(u),yaw,tail:yaw}
}
export function workZone(u){
  if(rural)return
  const i=sector(u)
  return config.route.works.includes(i)?config.route.bypasses[i]:undefined
}
export function inTunnel(u,margin=0){
  if(rural)return false
  const span=config.route.tunnels[sector(u)]
  if(!span)return false
  const t=local(u)
  return t>=span[0]-margin&&t<span[1]+margin
}
export function forkHint(u,z){
  if(rural)return ''
  const t=local(u),dirt=onDirt(u,z)
  const works=workZone(u)
  if(works&&t>=works[0]-250&&t<works[0]+160&&!dirt)
    return t<works[0]?'Roadworks · Right diversion in '+Math.ceil(works[0]-t)+' m':'↗ Road closed · Follow amber arrows'
  if(inTunnel(u))return 'Tunnel · Headlights on · 50 km/h'
  for(const [a,b] of tracksAt(u)){
    if(t>=a-160&&t<a)return 'Dirt road ↗  '+Math.ceil(a-t)+' m'
    if(t>=a&&t<a+69&&!dirt)return '↗ Dirt road · Follow yellow arrows'
    if(dirt&&t>b-155&&t<b)return 'Merge left · Check traffic'
  }
  return ''
}

// Smooth the sampled terrain slope. Stations remain in horizontal road coordinates.
export function grade(u){
    if(ghat(u))return rise(u+.5)-rise(u-.5)
  if(rural)return 0
  const i=sector(u),span=starts[i+1]-starts[i],p=local(u)*9/span
  const j=i*9+Math.floor(p),a=p%1,h=config.route.elevations
  return 6*a*(1-a)*(h[(j+1)%h.length]-h[j])*9/span
}
export function journeyEnd(i){
  return (i===0?starts.at(-2):period+starts[i-1])+620
}
