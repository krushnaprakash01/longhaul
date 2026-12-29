import assert from 'node:assert/strict'
import {spawn,step,changeDirection} from '../src/sim/drive.js'
import {config} from '../src/config.js'
const gas={gas:true,turn:0}
function measure(loaded){
  const s=spawn(loaded)
  let ticks=0
  while(s.speed<50/3.6 && ++ticks<3600)step(s,gas)
  assert.ok(ticks<3600)
  assert.ok(s.gear>1)
  assert.equal(changeDirection(s),false)
  s.speed=50/3.6
  const start=s.distance
  for(let i=0;i<600&&s.speed;i++)step(s,{brake:true,turn:0})
  assert.equal(s.speed,0)
  return {seconds:ticks*config.step,metres:s.distance-start}
}
const full=measure(true), empty=measure(false)
console.table({full,empty})
assert.ok(full.seconds>empty.seconds&&full.metres>empty.metres)
const s=spawn()
for(let i=0;i<240;i++)step(s,{gas:true,turn:1})
assert.ok(s.yaw>s.tail && s.tail>0 && s.z>0)
for(let i=0;i<600;i++)step(s,gas)
assert.ok(Math.abs(s.yaw-s.tail)<.001)
const r=spawn()
assert.ok(changeDirection(r))
for(let i=0;i<600;i++)step(r,{gas:true,turn:-1})
assert.ok(r.x>0&&r.limited&&r.speed===0)
assert.ok(Math.abs(r.yaw-r.tail)<=config.truck.hitchLimit)
assert.ok(changeDirection(r))
for(let i=0;i<3600;i++)step(r,gas)
assert.equal(r.gear,8)
assert.equal(r.speed,config.truck.maxSpeed)
console.log('Drive checks passed')