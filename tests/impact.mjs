import assert from 'node:assert/strict'
import {Scene} from '../vendor/three.module.min.js'
import {config} from '../src/config.js'
import {highway} from '../src/world/highway.js'
import {villageStart,setRural,dirtPath,centre} from '../src/world/route.js'
import {obstacles,bodies,driveTick,overlaps,box} from '../src/sim/contact.js'
import {spawn} from '../src/sim/drive.js'
import {dispatch,accept,updateJob,jobRoad,recover,objective} from '../src/missions/jobs.js'
import {fleet,advance} from '../src/traffic/flow.js'
import {wetRoad} from '../src/render/wet.js'
const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8Array(w*h*4)})},{get:(o,k)=>o[k]||(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const gas={turn:0,gas:true,brake:false}
for(const moving of [true,false]){
  const s=Object.assign(spawn(),{speed:6,yaw:moving?0:-.28})
  const cars=moving?[box(7.24,0,0,4,2,'Traffic')]:[]
  const walls=obstacles()
  if(!moving)walls.add('Rail',0,-2.75,45,.2)
  const job=dispatch()
  job.phase='delivery';job.target=340
  let hits=0
  function tick(input=gas){
    const hit=driveTick(s,{...s},input,walls,cars)
    if(hit)hits++
    updateJob(job,s,hit)
    for(const b of bodies(s))assert.ok(!walls.find(b))
  }
  for(let i=0;i<30&&!hits;i++)tick()
  assert.equal(hits,1)
  const stop=[s.x,s.z,s.distance]
  assert.equal(s.speed,0)
  for(let i=0;i<37;i++)tick()
  assert.deepEqual([s.x,s.z,s.distance],stop)
  cars.length=0
  for(let i=0;i<20;i++)tick({...gas,gas:false})
  assert.deepEqual([s.x,s.z,s.distance],stop)
  for(let i=0;i<240;i++)tick()
  assert.ok(s.x<stop[0]-3,JSON.stringify({hits,s}))
  assert.equal(job.penalty,config.delivery.fine)
  assert.equal(hits,1)
  assert.equal(s.mass,config.truck.tare+config.truck.payload)
}
// A stopped car must not trap the rig when there is room alongside.
{
  const car=box(7.24,0,0,4,2,'Traffic')
  const s=Object.assign(spawn(),{speed:6}),walls=obstacles()
  for(let i=0;i<345;i++){
    driveTick(s,{...s},gas,walls,[car])
    for(const b of bodies(s))assert.ok(!overlaps(b,car))
  }
  assert.ok(-s.x>5,JSON.stringify(s))
}
const view=new Scene(),reflect=wetRoad(view,128)
reflect(0,0);assert.ok(view.children[0].visible)
reflect(villageStart().x,villageStart().z);assert.ok(!view.children[0].visible)
setRural(true);reflect(-150,centre(150));assert.ok(!view.children[0].visible)
reflect(-20,centre(20));assert.ok(view.children[0].visible)
reflect.dispose()
for(const tour of [false,true]){
  setRural(tour)
  const walls=obstacles(),move=highway(new Scene(),walls)
  const s=Object.assign(spawn(),tour?{}:villageStart())
  const cars=fleet(-s.x),job=dispatch()
  if(!tour)assert.ok(cars.some(c=>c.farm&&c.u> -s.x&&c.z===dirtPath(c.u)))
  assert.ok(accept(job,s))
  assert.match(objective(job,s),/Pickup/)
  assert.equal(job.route,tour?'tour':'farm')
  for(let i=0;i<12000&&!job.completed;i++){
    const u=-s.x,L=10
    if(i%60===0)move(s.x,s.z)
    const error=Math.atan2(jobRoad(job,u+L)-s.z,L)-s.yaw
    const demand=Math.atan(7.4*Math.sin(error)/L)
    const brake=job.target-u<s.speed*s.speed/6+1
    const lock=Math.min(.56,Math.atan2(3.1*.72*3.7,s.speed**2))
    advance(cars,u,bodies(s))
    const hit=driveTick(s,{...s},{gas:!brake&&s.speed<7,brake,turn:Math.max(-1,Math.min(1,demand/lock))},walls,cars)
    assert.ok(!hit,JSON.stringify({hit,u}))
    if(updateJob(job,s,hit)&&job.phase==='delivery'){
      const retry=recover(job,false,-s.x)
      assert.equal(retry.mass,config.truck.tare+config.truck.payload)
      assert.equal(retry.z,jobRoad(job,-retry.x))
    }
  }
  assert.equal(job.completed,1)
  assert.equal(job.earned,config.delivery.reward)
}
console.log('Impact hold, release, single fine, reflections and both local deliveries passed')
