import assert from 'node:assert/strict'
import {Scene} from '../vendor/three.module.min.js'
import {config} from '../src/config.js'
import {highway} from '../src/world/highway.js'
import {grade,starts,cities,journeyEnd,next,city,tracksAt,centre,dirtPath,onDirt,tangent,metres} from '../src/world/route.js'
import {obstacles,bodies} from '../src/sim/contact.js'
import {accept,dispatch} from '../src/missions/jobs.js'
import {spawn} from '../src/sim/drive.js'
const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8Array(w*h*4)})},{get:(o,k)=>o[k]||(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const walls=obstacles(),scene=new Scene(),move=highway(scene,walls)
let routes=0,length=0
for(const i of cities.keys()){
  const start=starts[i],seen=new Set()
  for(let p=start;p<journeyEnd(i);p=next(p))seen.add(city(p))
  assert.equal(seen.size,14)
  assert.ok(journeyEnd(i)<start+starts.at(-1))
  for(const [a,b] of tracksAt(start)){
    routes++
    const first=start+a,last=start+b
    assert.equal(centre(first),dirtPath(first))
    assert.equal(centre(last),dirtPath(last))
    const mid=(first+last)/2
    const s=spawn()
    s.x=-mid;s.z=dirtPath(mid)
    assert.ok(onDirt(mid,s.z))
    const job=dispatch()
    assert.ok(accept(job,s)&&job.route==='farm')
    for(let u=first-20;u<last+20;u+=2){
      s.x=-u;s.z=dirtPath(u);s.yaw=tangent(dirtPath,u);s.tail=tangent(dirtPath,u-6)
      move(s.x,s.z)
      for(const body of bodies(s)){
        const hit=walls.find(body)
        assert.ok(!hit,JSON.stringify({city:cities[i],at:u-start,hit}))
      }
      if(u>=first&&u<last)length+=Math.hypot(2,dirtPath(u+2)-s.z)
    }
  }
}
assert.ok(grade(starts[7]+(starts[8]-starts[7])*.5)<-.04)
assert.ok(grade(starts[8]+(starts[9]-starts[8])*.61)>.01)
console.log(routes,'dirt forks',Math.round(length),'m;',metres.reduce((a,b)=>a+b,0),'m in network')
