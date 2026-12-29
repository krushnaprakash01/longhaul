import assert from 'node:assert/strict'
import {centre,remaining,roadHeight,setRural,tangent} from '../src/world/route.js'
import {spawn,step} from '../src/sim/drive.js'
import {fleet,advance} from '../src/traffic/flow.js'
import {bodies,overlaps} from '../src/sim/contact.js'
setRural(true)
assert.equal(Math.round(remaining(0)),4917)
assert.equal(remaining(4800),0)
assert.equal(roadHeight(46,centre(46)),.12)
assert.ok(roadHeight(137,centre(137)+1)<-.06)
function at(u){
  const s=spawn()
  s.x=-u;s.z=centre(u);s.yaw=s.tail=tangent(centre,u);s.speed=5
  return s
}
const s=at(40)
let front=0,rear=0
for(let i=0;i<240;i++){
  step(s,{turn:0})
  if(Math.abs(s.pitch)>.005&&!front)front=i
  if(s.trail>.01&&!rear)rear=i
}
assert.ok(front&&rear>front)
const cars=fleet(),truck=bodies(spawn())
assert.equal(cars.length,10)
for(let i=0;i<2400;i++){
  advance(cars,0,truck)
  for(const c of cars){
    assert.ok(Number.isFinite(c.speed))
    assert.ok(!truck.some(b=>overlaps(c,b)))
    assert.ok(!cars.some(b=>b!==c&&overlaps(c,b)))
  }
}
const paved=at(65),loose=at(110)
// Compare the full stop, including chamber fill and rolling resistance.
for(const rig of [paved,loose]){
  step(rig,{brake:true,turn:0})
  assert.ok(rig.chamber>0&&rig.chamber<1)
  for(let i=0;i<180&&rig.speed;i++)step(rig,{brake:true,turn:0})
  assert.equal(rig.speed,0)
}
assert.ok(loose.distance>paved.distance)
console.log('Paved and loose stops from 5 m/s',paved.distance,loose.distance)
setRural(false)
assert.equal(roadHeight(46,0),0)
console.log('Village route, suspension, braking and AI passed')
