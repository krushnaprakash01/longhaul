import assert from 'node:assert/strict'
import {Scene} from '../vendor/three.module.min.js'
import {highway} from '../src/world/highway.js'
import {branch,centre,period,starts,cities} from '../src/world/route.js'
import {spawn,step} from '../src/sim/drive.js'
import {obstacles,box,bodies,resolve,overlaps} from '../src/sim/contact.js'
import {dispatch,accept,recover,updateJob} from '../src/missions/jobs.js'
import {fleet,advance} from '../src/traffic/flow.js'
import {config} from '../src/config.js'

// Stub the sign canvas only. Use the actual world generator for collision placement.
const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8Array(w*h*4)})},{get:(o,k)=>o[k]||(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const walls=obstacles()
const move=highway(new Scene(),walls)
move(0,0)
for(const shift of [-period,0,period]){
  for(const [u,z,kind] of [[33,centre(33)-14,'Shop'],[340,-73,'Depot'],[61,centre(61)+7.5,'Median'],[96,centre(96)-6.25,'Bus'],[34,centre(34)-5.75,'Rickshaw']]){
    assert.equal(walls.find(box(u+shift,z,0,1,1)).kind,kind)
  }
}
for(const i of cities.keys()){
  const test=dispatch(),rig=spawn()
  rig.x=-starts[i]
  assert.ok(accept(test,rig))
  for(const u of [starts[i]+340,starts[i+1]+340]){
    move(-u,0)
    assert.equal(test.target,u)
    assert.equal(walls.find(box(u,-73,0,1,1)).kind,'Depot')
    rig.x=-u;rig.z=branch(u)-3
    updateJob(test,rig)
  }
  assert.equal(test.earned,1200)
}
move(0,0)
const sim=spawn(),prev={...sim}
sim.tail=.6
const trailer=bodies(sim)[1]
assert.equal(resolve(sim,prev,walls,[box(trailer.u,trailer.z,0,2,1,'Traffic')]).part,'Trailer')
assert.equal(resolve(sim,prev,walls,[box(4,0,0,2,1,'Traffic')]).part,'Cab')
assert.equal(sim.speed,0)
const job=dispatch()
assert.ok(accept(job,sim))
const hit={part:'Trailer',kind:'Guardrail'}
updateJob(job,sim,hit);updateJob(job,sim,hit)
assert.equal(job.penalty,150)
assert.equal(recover(job,false).mass,config.truck.tare)
const cars=fleet()
for(let i=0;i<3600;i++)advance(cars,0,bodies(sim))
assert.ok(cars.some(c=>c.lane===0&&c.speed===0&&c.u<0))
for(const c of cars){
 assert.ok(!cars.some(o=>o!==c&&overlaps(o,c)))
 assert.ok(!bodies(sim).some(b=>overlaps(b,c)))
}
console.log('Static and traffic collision checks passed')

// Follow the service roads with the normal steering, loading and traffic simulation.
for(const cruise of [8,10,11,12,14]){
const s=spawn(),mission=dispatch(),flow=fleet()
assert.ok(accept(mission,s))
for(let i=0;i<27500&&mission.phase!=='free';i++){
  if(-s.x>590&&-s.x<starts[1]-100){
    Object.assign(s,{x:-starts[1],z:0,yaw:0,tail:0,steer:0})
    flow.splice(0,flow.length,...fleet(starts[1]))
  }
  const u=-s.x,L=11,old={...s}
  if(i%90===0)move(s.x,s.z)
  const angle=Math.atan2(branch(u+L)-s.z,L)-s.yaw
  const demand=Math.atan(7.4*Math.sin(angle)/L)
  const stopping=mission.target-u<cruise*cruise/(mission.phase==="pickup"?13:8)+1
  advance(flow,u,bodies(s))
  step(s,{gas:!stopping&&s.speed<cruise,brake:stopping,turn:demand/Math.min(.56,Math.atan2(3.1*3.7,s.speed**2))})
  const impact=resolve(s,old,walls,flow)
  if(impact)console.log(old,flow.filter(c=>Math.abs(c.u-u)<20))
  assert.ok(!impact,JSON.stringify({impact,u,z:s.z}))
  const event=updateJob(mission,s,impact)
  if(event){
    console.log(event,Math.round(-s.x),s.mass)
    assert.equal(s.speed,0)
    if(mission.phase==='delivery'){
      assert.equal(s.mass,32500)
      assert.equal(recover(mission,true).mass,32500)
      assert.equal(recover(mission,true,850).x,-850)
    }
  }
}
assert.equal(mission.earned,1200)
assert.equal(mission.completed,1)
assert.equal(s.mass,14500)
assert.ok(accept(mission,s))
assert.equal(mission.target,starts[2]+340)
assert.equal(centre(0),0)
console.log('Mission and repeat checks passed',cruise)
}

