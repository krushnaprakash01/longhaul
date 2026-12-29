import assert from 'node:assert/strict'
import {Scene} from '../vendor/three.module.min.js'
import {config} from '../src/config.js'
import {highway} from '../src/world/highway.js'
import {centre,branch,dirtPath,starts,period,local,onDirt,roadHeight,distance,tangent,setRural} from '../src/world/route.js'
import {obstacles,bodies,resolve} from '../src/sim/contact.js'
import {spawn,step} from '../src/sim/drive.js'
import {accept,dispatch,updateJob} from '../src/missions/jobs.js'
import {fleet,advance} from '../src/traffic/flow.js'
const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8Array(w*h*4)})},{get:(o,k)=>o[k]||(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const scene=new Scene(),walls=obstacles(),move=highway(scene,walls),start=starts.at(-2),{tracks,streams}=config.vidarbha
assert.ok(Math.abs(distance(start+340,period+340)-18500.8)<.01)
for(const [a,b] of tracks){
  for(const t of [a,b])assert.equal(centre(start+t),dirtPath(start+t))
  const u=start+(a+b)/2
  assert.ok(onDirt(u,dirtPath(u))&&!onDirt(u,centre(u)))
  assert.notEqual(roadHeight(u,dirtPath(u)),0)
}
const land=scene.children.find(m=>m.material?.name==='Grass')
for(const [mid,r] of streams){
  const u=start+mid
  move(-u,centre(u))
  const p=land.geometry.attributes.position
  let depth=0
  for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i)+land.position.x+u)<1)depth=p.getZ(i)
  assert.ok(depth< -4)
}
setRural(true);move(0,0);assert.equal(land.geometry.attributes.position.count,4)
setRural(false)
for(const dirt of [false,true]){
  const path=u=>local(u)<560?branch(u):dirt?dirtPath(u):centre(u)
  const s=spawn(),job=dispatch(),flow=fleet(start)
  s.x=-start
  assert.ok(accept(job,s))
  move(s.x,0)
  let worst=0,loops=0,points=0,tiles=0
  for(let i=0;i<170000&&job.phase!=='free';i++){
    const u=-s.x,L=11,old={...s}
    if(i%100===0){move(s.x,s.z);tiles++}
    const error=Math.atan2(path(u+L)-s.z,L)-s.yaw
    const demand=Math.atan(7.4*Math.sin(error)/L)
    const loose=onDirt(u,s.z)
    const speed=loose?8:11
    const stopping=job.target-u<speed*speed/(job.phase==='pickup'?13:8)+1
    advance(flow,u,bodies(s))
    const lock=Math.min(.56,Math.atan2(3.1*(loose?.72:1)*3.7,s.speed**2))
    step(s,{gas:!stopping&&s.speed<speed,brake:stopping||s.speed>speed+.35,turn:Math.max(-1,Math.min(1,demand/lock))})
    const hit=resolve(s,old,walls,flow)
    assert.ok(!hit,JSON.stringify({hit,station:u-start,z:s.z,road:path(u)}))
    worst=Math.max(worst,Math.abs(path(u)-s.z))
    if(loose)points++
    updateJob(job,s,hit)
    loops++
  }
  assert.equal(job.completed,1)
  assert.equal(job.penalty,0)
  assert.ok(worst<1&&(!dirt||points>12000))
  assert.equal(scene.children.filter(o=>o.isGroup).length,7)
  console.log(dirt?'All dirt forks':'Direct',Math.round(s.distance),'m',loops,'ticks',points,'gravel ticks',worst.toFixed(2),'max error')
}
