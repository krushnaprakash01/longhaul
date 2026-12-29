import assert from 'node:assert/strict'
import {config} from '../src/config.js'
import {spawn,step} from '../src/sim/drive.js'
import {fleet,advance} from '../src/traffic/flow.js'
import {bodies,obstacles,driveTick} from '../src/sim/contact.js'
import {starts,centre,tangent,rise} from '../src/world/route.js'
const original={...config.truck}
let min=Infinity,frames=0
for(const city of config.india.ghats){
  const start=starts[city]+6000,rails=obstacles()
  for(let u=start;u<start+2400;u+=4){
    const a=centre(u),b=centre(u+4)
    for(const offset of [-4.18,7.5])rails.add('Guardrail',u+2,(a+b)/2+offset,Math.hypot(4,b-a)+.05,.19,Math.atan((b-a)/4))
  }
  for(const spec of [config.rigs[0],config.rigs[1]]){
    Object.assign(config.truck,spec)
    const s={...spawn(),x:-start,z:centre(start),yaw:tangent(centre,start),tail:tangent(centre,start),speed:10,gear:5}
    for(let i=0;i<22000&&-s.x<start+2400;i++){
      const t=i%2400,turn=t<350?1:t>=1200&&t<1550?-1:0
      step(s,{turn,gas:s.speed<10.7,brake:s.speed>11.1,rain:2,ghatAssist:true})
      frames++
      for(const b of bodies(s)){
        assert.ok(!rails.find(b),'rail contact '+city+' '+b.kind+' '+(-s.x-start))
        for(const k of [-1,1]){
          const offset=b.z+k*b.a*b.s-centre(b.u+k*b.a*b.c)
          min=Math.min(min,Math.min(7.5-offset,offset+4.18)/Math.hypot(1,Math.tan(tangent(centre,b.u)))-b.b-.095)
        }
      }
    }
    assert.ok(-s.x>=start+2400)
    step(s,{turn:0,ghatAssist:true})
    assert.equal(s.ghatLine,null)
  }
}
Object.assign(config.truck,original)
const u=starts[7]+6040
for(const gear of [1,-1]){
 const s={...spawn(),x:-u,z:centre(u),gear,heave:rise(u)}
 step(s,{turn:1,ghatAssist:gear===-1})
 assert.ok(s.steer>0&&s.ghatLine===null)
}
console.log('V30 wet ghat passes, 2 rigs x 3 routes, ticks and approximate minimum clearance (m)',frames,min)
assert.ok(min>.35)

{
const start=starts[7]+6040,rails=obstacles()
for(let u=start-40;u<start+2400;u+=4){
 const a=centre(u),b=centre(u+4)
 for(const offset of [-4.18,7.5])rails.add('Guardrail',u+2,(a+b)/2+offset,Math.hypot(4,b-a)+.05,.19,Math.atan((b-a)/4))
}
Object.assign(config.truck,config.rigs[0])
for(let delay=0;delay<6;delay+=.5){
const s={...spawn(),x:-start,z:centre(start),yaw:tangent(centre,start),tail:tangent(centre,start),heave:rise(start),trail:rise(start-9.6)}
const cars=fleet(start)
for(const [key,time] of [['',delay],['w',10.3],['d',.55],['w',2.85],['a',2.55],['w',4.4],['a',3.1],['w',5.1],['d',2.25],['w',4.5],['a',2.4],['w',6],['b',3.2]]){
 for(let i=0;i<time*60;i++){
  advance(cars,-s.x,bodies(s))
  const hit=driveTick(s,{...s},{turn:key==='a'?1:key==='d'?-1:0,brake:key==='b',gas:key==='w',rain:2,ghatAssist:true},rails,cars)
  assert.ok(!hit,JSON.stringify({delay,hit}))
 }
}
}

Object.assign(config.truck,original)
console.log('Wet ghat with 12 traffic timings passed')
}
