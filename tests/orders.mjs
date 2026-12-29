import assert from 'node:assert/strict'
import {config} from '../src/config.js'
import {spawn,step,changeDirection} from '../src/sim/drive.js'
import {bodies} from '../src/sim/contact.js'
import {dispatch,updateJob,jobRoad} from '../src/missions/jobs.js'
import {startOrder,hitchHint,tripTick,parkedStraight} from '../src/missions/orders.js'
import {setRural,starts,centre,grade} from '../src/world/route.js'
setRural(false)
let count=0
for(const spec of config.rigs)for(let city=0;city<14;city++){
  Object.assign(config.truck,spec)
  const job=dispatch(),s=spawn()
  assert.ok(startOrder(job,s,city,city%3))
  assert.equal(bodies(s).length,1)
  assert.match(hitchHint(job,s,true),/Reverse/)
  assert.ok(changeDirection(s))
  for(let j=0;j<600;j++){
    const d=s.parked.x-s.x
    const brake=d<.35+s.speed*s.speed*s.mass/(2*config.truck.brakeForce)
    step(s,{gas:!brake,brake,turn:0})
    tripTick(job,s,config.step)
    if(brake&&!s.speed)break
  }
  assert.ok(s.parked)
  assert.match(hitchHint(job,s,true),/Coupled/)
  assert.equal(bodies(s).length,2)
  assert.equal(s.mass,spec.tare+18000)
  assert.equal(job.phase,'delivery')
  assert.match(updateJob(job,s,{part:'Cab',kind:'Wall'}),/credits/)
  s.x=-job.target;s.z=jobRoad(job,job.target);s.tail=.32
  assert.equal(updateJob(job,s), '')
  s.tail=s.yaw=0
  assert.ok(parkedStraight(s))
  assert.match(updateJob(job,s),/Delivered/)
  assert.equal(job.receipt,Math.round(job.order.fee*.875))
  count++
}
console.log(count,'reverse, fifth-wheel latch, damage and destination fixtures passed')

