import assert from 'node:assert/strict'
import {Scene} from '../vendor/three.module.min.js'
import {config} from '../src/config.js'
import {spawn,step} from '../src/sim/drive.js'
import {starts,centre,dirtPath,rise,grade} from '../src/world/route.js'
import {crossing,railwayStop,patrol,stopHere,movingDetails} from '../src/world/india.js'
const base=starts[7],at=base+5360,run={wallet:1000},job={order:{seconds:2100}}
const park=t=>({x:-base-t,z:centre(base+t)-7,fatigue:70,speed:0})
const s=park(4880)
assert.match(stopHere(s,run,job),/Dhaba.*Kanda bhaji \+ chai/)
assert.equal(s.fatigue,50)
assert.match(stopHere(park(4908),run,job),/Hotel/)
assert.equal(job.order.seconds,120)
for(let i=0;i<2;i++)patrol({x:-base-5121,speed:14},{x:-base-5119},run)
assert.equal(run.wallet,0)
const occupied={x:-at,railTime:.999}
assert.ok(crossing(occupied,.02,[]).time<1)
for(const rain of [0,2]){
 const truck={...spawn(),x:76-at,z:centre(at-76)+2}
 let applications=0,last=false
 for(let t=0;t<34;t+=config.step){
  const brake=railwayStop(truck,crossing(truck,config.step,[]))
  if(brake&&!last)applications++
  last=brake
  step(truck,{gas:true,turn:0,rain,brake})
  if(t>18&&t<22)assert.ok(truck.speed===0&&truck.air>=9&&at+truck.x>13)
 }
 assert.equal(applications,1)
 assert.ok(-truck.x>at)
}
assert.equal(rise(base+6600),22)
assert.ok(grade(base+6300)>.057&&grade(base+6900)<-.057)
const scene=new Scene(),draw=movingDetails(scene)
for(let i=0;i<400;i++){
 const u=base+1770+i*.5
 draw({...spawn(),x:-u,z:dirtPath(u),distance:i*.5},i)
}
const marks=scene.getObjectByName('Mud imprints')
assert.equal(marks.count,config.india.marks)
draw({...spawn(),x:-at,railTime:10},10)
assert.equal(marks.count,0)
assert.ok(scene.getObjectByName('Deccan passenger').visible)
console.log('V28 stops, speed check, dry/wet brake hold and restart, grade, tracks and train passed')
