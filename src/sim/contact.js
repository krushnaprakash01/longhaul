import {step} from './drive.js'
import {config} from '../config.js'
import {period,wrap,branch,ghat,centre,rural,corridor,dirtPath,tangent} from '../world/route.js'

// Station u=-x is the forward axis. Each rectangle carries both half extents.
export function box(u,z,angle,length,width,kind){
  return {u,z,c:Math.cos(angle),s:Math.sin(angle),a:length/2,b:width/2,kind}
}
export function bodies(s){
  const u=-s.x
  const nose=config.truck.nose||0
  const front=2+nose/2
  const tractor=box(u+front*Math.cos(s.yaw),s.z+front*Math.sin(s.yaw),s.yaw,6.32+nose,2.5,'Cab')
  if(s.parked)return [tractor]
  return [tractor,
    box(u-5.3*Math.cos(s.tail),s.z-5.3*Math.sin(s.tail),s.tail,13,2.56,'Trailer')
  ]
}
// Separating axes for two oriented boxes, optionally on adjacent route repeats.
export function overlaps(a,b,shift=0){
  const x=b.u+shift-a.u,z=b.z-a.z
  if(Math.abs(x)>a.a+a.b+b.a+b.b||Math.abs(z)>a.a+a.b+b.a+b.b)return false
  const c=Math.abs(a.c*b.c+a.s*b.s),s=Math.abs(a.c*b.s-a.s*b.c)
  return Math.abs(x*a.c+z*a.s)<a.a+b.a*c+b.b*s &&
    Math.abs(z*a.c-x*a.s)<a.b+b.a*s+b.b*c &&
    Math.abs(x*b.c+z*b.s)<b.a+a.a*c+a.b*s &&
    Math.abs(z*b.c-x*b.s)<b.b+a.a*s+a.b*c
}
export function obstacles(){
  const cell=20,grid=new Map(),falling=new Set()
  let recording
  function begin(){recording=[]}
  function end(){
    const entries=recording;recording=null
    return ()=>{for(const [id,item] of entries){const bucket=grid.get(id);falling.delete(item);bucket.delete(item);if(!bucket.size)grid.delete(id)}}
  }
  function add(kind,u,z,length,width,angle=0,impact){
    const item=box(u,z,angle,length,width,kind)
    if(impact)item.breakAt=(speed,dir)=>{
      if(speed<impact.minimum)return false
      item.broken=true
      let elapsed=0
      item.animate=dt=>{
        elapsed+=dt
        const t=Math.min(1,elapsed/impact.duration)
        impact.frame(t,dir,Math.min(1,speed/12))
        if(t===1)falling.delete(item)
      }
      falling.add(item)
      return true
    }
    const reach=Math.hypot(item.a,item.b)+8
    for(let n=Math.floor((u-reach)/cell);n<=Math.floor((u+reach)/cell);n++){
      const id=wrap(n*cell)/cell
      if(!grid.has(id))grid.set(id,new Set())
      grid.get(id).add(item);recording?.push([id,item])
    }
  }
  function find(part){
    const bucket=grid.get(Math.floor(wrap(part.u)/cell))
    if(!bucket)return
    for(const item of bucket){
      if(!item.broken&&overlaps(part,item,period*Math.round((part.u-item.u)/period)))return item
    }
  }
  return {add,find,begin,end,animate(dt){for(const item of falling)item.animate(dt)}}
}
export function resolve(s,previous,barriers,cars){
  for(const body of bodies(s)){
    const p=s.parked
    const parked=p&&box(-p.x-6.7*Math.cos(p.yaw),p.z-6.7*Math.sin(p.yaw),p.yaw,10,2.56,'Trailer')
    const object=barriers.find(body)||cars.find(car=>overlaps(body,car))||(parked&&overlaps(body,parked)?parked:null)
    if(!object)continue
    const speed=Math.abs(s.speed)
    const broken=object.breakAt?.(speed,Math.sign(s.speed*Math.cos(s.yaw))||1)
    // Undo only the last 1/60 s movement so reverse and steering remain available.
    const steer=s.steer
    Object.assign(s,previous,{speed:0,gear:previous.gear<0?-1:1,steer,shift:0})
    return {part:body.kind,kind:object.kind,speed,...(broken?{broken:true}:{})}
  }
}
// Keep the hitch at the impact station. Only assist on throttle, and only
// through clear poses. A moving vehicle gets time to clear the lane first.
function align(s,barriers,cars){
  const u=-s.x, options=rural?[[centre,0],[centre,3.6]]:
    [[centre,0],[centre,3.8],[centre,11.2],[centre,15]]
  if(!rural&&branch(u)<centre(u)-3)options.push([branch,-3])
  if(!rural&&dirtPath(u)<centre(u)-3)options.push([dirtPath,0])
  const error=([road,d])=>Math.abs(road(u)+d-s.z)
  const [road,d]=options.sort((a,b)=>error(a)-error(b))[0]
  const heading=tangent(road,u)
  const turn=a=>{
    const delta=heading-a
    return Math.max(-.011,Math.min(.011,.5*Math.atan2(Math.sin(2*delta),Math.cos(2*delta))))
  }
  const centreZ=road(u)+d
  // Commit to one side of a stopped vehicle instead of oscillating across
  // the lane centre. Never slide indefinitely along a closed road.
  if(s.blocked&&!s.clearSide)s.clearSide=Math.sign(centreZ-s.z)||1
  const dz=s.clearSide||Math.sign(centreZ-s.z)||1
  if(Math.abs(turn(s.yaw))<.0001&&Math.abs(turn(s.tail))<.0001&&!s.blocked)return
  for(const [shift,rotate] of [[0,1],[dz,1],[dz,0],[-dz,1],[-dz,0]]){
    const candidate={...s,z:s.z+shift*.026,yaw:s.yaw+rotate*turn(s.yaw),tail:s.tail+rotate*turn(s.tail)}
    if(Math.abs(candidate.z-s.impactZ)>3.25)continue
    if(candidate.z===s.z&&candidate.yaw===s.yaw&&candidate.tail===s.tail)continue
    if(Math.abs(candidate.yaw-candidate.tail)>config.truck.hitchLimit)continue
    if(bodies(candidate).some(b=>barriers.find(b)||cars.some(c=>overlaps(b,c))))continue
    if(shift&&s.blocked)candidate.clearSide=shift
    Object.assign(s,candidate)
    return
  }
}
// Hold the requested line if a car is overtaking alongside the trailer.
function occupied(s,turn,cars){
  const u=-s.x,offset=s.z-centre(u)
  for(const car of cars){
    if(car.dir!==1||car.farm||(car.lane-offset)*turn<1.45)continue
    const gap=car.u-u,closing=car.speed-s.speed
    const rear=(s.parked?2:12)+car.a+4+Math.max(0,closing)*2.3
    const front=8+(config.truck.nose||0)+car.a+Math.max(0,-closing)*2
    if(gap>=-rear&&gap<=front)return true
  }
  return false
}
export function driveTick(s,prev,input,barriers,cars){
  barriers.animate?.(config.step)
  s.laneBusy=!!(input.ghatAssist&&input.turn&&s.gear>0&&ghat(-s.x)&&occupied(s,input.turn,cars))
  if(s.laneBusy)input={...input,turn:0}
  if(s.hold>0){
    s.hold=Math.max(0,s.hold-config.step)
    step(s,{turn:input.turn,gas:false,brake:true})
    return
  }
  if(s.recovering&&s.assist>0&&input.gas&&!input.brake&&(s.gear<0)===s.backing){
    align(s,barriers,cars)
    s.assist-=config.step
  }
  if(s.margin>0&&input.gas&&!input.brake){
    const trial={...s,z:s.z+s.clearSide*.022}
    if(Math.abs(trial.z-s.impactZ)<3.25&&!bodies(trial).some(b=>barriers.find(b)||cars.some(c=>overlaps(b,c))))s.z=trial.z
    s.margin--
  }
  step(s,input)
  const hit=resolve(s,prev,barriers,cars)
  if(!hit){
    s.blocked=false
    if(Math.abs(s.speed)>1||(s.gear<0)!==s.backing)s.recovering=false
    return
  }
  if(!s.recovering){
    s.margin=0
    s.lastContact=hit.part+' · '+hit.kind
    s.impactZ=s.z
    s.clearSide=0
    s.hold=config.impactPause
    s.assist=hit.kind==='Traffic'?0:.55
    s.recovering=true
    s.backing=s.gear<0
    return hit
  }
  if(input.gas&&!input.brake){
    s.margin=10
    s.blocked=true
    if(input.turn)s.clearSide=Math.sign(input.turn)
    align(s,barriers,cars)
  }
}
