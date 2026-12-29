import assert from 'node:assert/strict'
import {config} from '../src/config.js'
import {spawn,step} from '../src/sim/drive.js'
import {driverMotion} from '../src/cameras/view.js'
import {starts,centre,tangent,rise} from '../src/world/route.js'
const dt=config.step
function stop(rain){
 const s={...spawn(),speed:50/3.6,gear:6}
 for(let i=0;i<600&&s.speed;i++)step(s,{turn:0,brake:true,rain})
 assert.equal(s.speed,0)
 return s.distance
}
const dry=stop(0),wet=stop(2)
assert.ok(wet>dry&&wet<40)
const test={...spawn(false),speed:17,gear:6}
for(let i=0;i<20;i++)step(test,{turn:1,rain:2})
assert.ok(test.lean>0&&test.lateral>1)
for(let i=0;i<12;i++)step(test,{turn:1,rain:2,brake:true})
assert.ok(test.lateral<1.1&&test.pitch>0)
console.log('50 km/h loaded stops (m), dry / heavy rain',dry,wet)
for(const city of config.india.ghats){
 const start=starts[city]+6000,s={...spawn(),x:-start,z:centre(start),yaw:tangent(centre,start),tail:tangent(centre,start),speed:9,gear:5}
 const cam=driverMotion()
 let drift=0,travel=0,err=0
 for(let i=0;i<24000&&-s.x<start+2400;i++){
  const u=-s.x,aim=Math.atan2(centre(u+13)-s.z,13)
  const lock=Math.min(config.truck.steeringLimit,Math.atan2(config.truck.lateralLimit*.77*config.truck.wheelbase,s.speed**2))
  const turn=Math.max(-1,Math.min(1,2*config.truck.wheelbase*Math.sin(aim-s.yaw)/(13*lock)))
  step(s,{turn,gas:s.speed<9,brake:s.speed>10,rain:2},dt)
  cam.advance(s)
  const head=cam.frame(1,s)
  assert.ok(Object.values(head).every(Number.isFinite))
  drift=Math.max(drift,Math.abs(centre(-s.x)-s.z))
  travel=Math.max(travel,Math.abs(head.y))
  err=Math.max(err,Math.abs(s.heave-rise(-s.x)))
  assert.ok(!s.limited&&Math.abs(s.pitch)<.13)
 }
 console.log('Wet ghat',city,'progress, lane error, seat travel, height error (m)',-s.x-start,drift,travel,err)
 assert.ok(-s.x>=start+2400&&drift<1.5&&travel>.001&&travel<=config.dynamics.seatTravel&&err<.065)
}
