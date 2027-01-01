import assert from 'node:assert/strict'
import {dispatch,updateJob} from '../src/missions/jobs.js'
import {contract,tripTick} from '../src/missions/orders.js'
import {spawn,step} from '../src/sim/drive.js'
import {parkRig} from '../src/world/depot.js'
import {routeSaving,spur,graph,itinerary} from '../src/world/network.js'
import {branch,centre,starts,local} from '../src/world/route.js'
import {trip,updateTrip} from '../src/services.js'
import {bodies,obstacles} from '../src/sim/contact.js'
import {highway} from '../src/world/highway.js'
import {Scene} from '../vendor/three.module.min.js'
const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8Array(w*h*4)})},{get:(o,k)=>o[k]||(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const walls=obstacles(),move=highway(new Scene(),walls)
const s=spawn(),run=trip()
for(let i=0;i<14;i++){
  parkRig(s,i);move(s.x,s.z)
  assert(s.off&&!s.speed)
  for(const part of bodies(s))assert(!walls.find(part),'Blocked bay '+i+' '+walls.find(part)?.kind)
}
assert(routeSaving(12000)>0)
for(const f of graph.feeders){
  const base=starts[graph.feeders.indexOf(f)]
  assert.equal(spur(base+f.from),centre(base+f.from))
  assert.equal(spur(base+f.to),centre(base+f.to))
}
parkRig(s,0)
const order=contract(0,0),job={...dispatch(),order,target:order.dest,phase:'delivery'}
const atStart=itinerary(job,s)
s.off=false
const road=u=>{
  const t=local(u),d=Math.min(1,Math.max(0,(Math.abs(t-340)-20)/90))
  return branch(u)-3*(1-d*d*(3-2*d))
}
// Pure pursuit at 60 Hz, no station skips. No dynamic traffic in this test.
const prev={}
let tiles=0
for(let i=0;i<360000&&job.phase==='delivery';i++){
  const u=-s.x,dist=job.target-u,approach=local(u)<620||dist<310,L=approach?9:17
  const target=Math.min(approach?8:17,Math.sqrt(Math.max(0,(dist-1.7)*5.2)))
  const angle=Math.atan2(road(u+L)-s.z,L)-s.yaw
  const demand=Math.atan(7.4*Math.sin(angle)/L)
  const keys={gas:s.speed<target-.06,brake:target===0||s.speed>target+.25,turn:demand/Math.min(.56,Math.atan2(3.1*3.7,s.speed**2))}
  Object.assign(prev,s)
  tripTick(job,s,1/60);step(s,keys);updateTrip(run,s,prev,keys)
  if(i%6===0){
    if(tiles!==Math.floor(u/200)){tiles=Math.floor(u/200);move(s.x,s.z)}
    for(const part of bodies(s))assert(!walls.find(part),'Collision '+u+' '+walls.find(part)?.kind)
  }
  updateJob(job,s)
  assert(dist>-10,'Missed bay '+JSON.stringify({dist,z:s.z,speed:s.speed}))
}
assert.equal(job.completed,1);assert(job.receipt>0)
console.log(atStart,'→',order.place,'driven metres',s.distance,'pay',job.receipt,'fuel left',run.fuel,'seconds left',order.seconds)
