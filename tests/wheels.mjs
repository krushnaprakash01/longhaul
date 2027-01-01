import assert from 'node:assert/strict'
import {wheelMotion,hubAngle} from '../src/vehicle/truck.js'
import {spawn,step} from '../src/sim/drive.js'
import {config} from '../src/config.js'
const radius=config.truck.radius,dt=config.step
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b)
const wheels=wheelMotion()
const straight={x:0,z:0,yaw:0,tail:0,steer:0}
for(const speed of [0,1,-3,11,25]){
  wheels.reset()
  for(let i=0;i<60;i++)wheels.step(straight,{...straight,x:-speed*dt})
  for(const phase of wheels.save())close(phase*radius,speed)
}
for(const steer of [-.45,.45]){
  const base=config.truck.wheelbase,R=base/Math.tan(steer),angle=.1/R
  wheels.reset()
  wheels.step({...straight,steer},{...straight,steer,x:-R*Math.sin(angle),z:R*(1-Math.cos(angle)),yaw:angle})
  for(const side of [-1,1]){
    const i=(side+1)/2
    const rear=(R-side*1.055)*2*Math.sin(angle/2)
    close(wheels.save()[i+2]*radius,rear)
    close(wheels.save()[i]*radius,rear/Math.cos(hubAngle(steer,side)))
  }
}
const saved=wheels.save()
wheels.reset(0,saved)
wheels.step({...straight,parked:{}},{...straight,parked:{},x:-.1})
assert.deepEqual(wheels.save().slice(6),saved.slice(6))
const run=hz=>{
  const s=spawn(),motion=wheelMotion()
  let tick=0
  for(let frame=1;frame<=12*hz;frame++){
    const at=frame*60/hz
    while(tick<Math.floor(at)){
      const prev={...s}
      step(s,{gas:tick<450,turn:tick<90?1:tick<180?-1:0,brake:tick>=450})
      motion.step(prev,s);tick++
    }
    const a=motion.sample(at-tick).slice()
    assert.deepEqual(a,motion.sample(at-tick))
    assert.ok(a.every(Number.isFinite))
  }
  return [s.x,s.z,s.speed,s.steer,s.gear,...motion.save()]
}
const reference=run(60)
for(const hz of [30,59,90,120,144,150,165,240])assert.deepEqual(run(hz),reference)
console.log('12 hubs, signed distance, stationary trailer, turning, interpolation and 30–240 Hz schedules passed')
