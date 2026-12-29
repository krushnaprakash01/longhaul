import assert from 'node:assert/strict'
import {centre,branch,period,starts,cities,metres,distance,local,next} from '../src/world/route.js'
import {spawn,step} from '../src/sim/drive.js'
for(const fn of [centre,branch]){
  for(let u=-period;u<period;u++){
    assert.equal(fn(u),fn(u+period))
    assert.ok(Math.abs(fn(u+1)-fn(u))<.6)
  }
}
for(const start of starts){
  for(const d of [120,560])assert.equal(branch(start+d),centre(start+d))
}
for(const i of cities.keys()){
  const a=starts[i]+340,b=starts[i+1]+340
  let length=0
  for(let u=a;u<b;u+=4)length+=Math.hypot(4,branch(u+4)-branch(u))
  console.log(cities[i],length)
  assert.ok(Math.abs(length-metres[i])<.01)
  assert.ok(Math.abs(distance(a,b)-length)<.01)
  assert.equal(next(a)+340,b)
  assert.equal(local(a),340)
}
assert.equal(next(-1),0)
// Closed-loop test driver, separate from the playable input code.
for(const route of [centre,branch]){
  const s=spawn()
  let worst=0,tail=0
  for(let i=0;i<120000&&-s.x<20000;i++){
    const u=-s.x,L=11
    const steer=Math.atan2(route(u+L)-s.z,L)-s.yaw
    const demand=Math.atan(2*3.7*Math.sin(steer)/L)
    step(s,{gas:s.speed<12,turn:demand/Math.min(.56,Math.atan2(3.1*3.7,s.speed**2))})
    worst=Math.max(worst,Math.abs(route(-s.x)-s.z))
    tail=Math.max(tail,Math.abs(route(-s.x-9.6*Math.cos(s.tail))-(s.z-9.6*Math.sin(s.tail))))
    assert.ok(!s.limited)
  }
  console.log(route.name,-s.x,worst,tail)
  assert.ok(-s.x>=20000&&worst<1&&tail<1.5)
}