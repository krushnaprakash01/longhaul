import assert from 'node:assert/strict'
import {Scene} from '../vendor/three.module.min.js'
import {highway} from '../src/world/highway.js'
import {graph,spur,linkAt,spurHeight,widening,scaleHere,pavement} from '../src/world/network.js'
import {centre,starts,tangent} from '../src/world/route.js'
import {dispatch,accept,updateJob,jobRoad} from '../src/missions/jobs.js'
import {spawn} from '../src/sim/drive.js'
import {bodies,obstacles} from '../src/sim/contact.js'
import {fleet} from '../src/traffic/flow.js'
import {config} from '../src/config.js'
const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8Array(w*h*4)})},{get:(o,k)=>o[k]||(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const walls=obstacles(),scene=new Scene(),move=highway(scene,walls)
const visited=new Set(),queue=['city0']
while(queue.length){
  const id=queue.pop()
  if(visited.has(id))continue
  visited.add(id)
  for(const e of graph.nodes.get(id).out)queue.push(e.b)
}
assert.equal(visited.size,graph.nodes.size)
let km=0,express=0,branches=0
for(const [i,edges] of graph.byLeg.entries())for(const r of edges){
  const a=starts[i]+r.from,b=starts[i]+r.to
  assert.equal(centre(a),spur(a));assert.equal(centre(b),spur(b))
  assert.equal(widening(a+400),r.express?3.8:0)
  const job=dispatch(),s=spawn()
  s.x=-a-1240;s.z=spur(-s.x)+1.55
  assert(accept(job,s));assert.equal(job.route,'yard')
  for(const target of [a+1440,a+3840]){
    assert.equal(job.target,target)
    s.x=-target;s.z=jobRoad(job,target)
    assert(scaleHere(target,s.z))
    updateJob(job,s)
  }
  assert.equal(job.completed,1);assert(job.receipt>0)
  assert.equal(s.mass,config.truck.tare)
  branches++
  if(r.express)express+=(b-a)/1000
  km+=(b-a)/1000
}
for(const i of [0,7]){
  const a=starts[i]+12000,b=starts[i]+linkAt(a).to,s=spawn()
  for(const [lo,hi] of [[a,a+4050],[b-800,b]]){
    for(let u=lo;u<hi;u+=4){
      move(-u,spur(u));s.x=-u;s.z=spur(u)+1.55;s.yaw=tangent(spur,u);s.tail=tangent(spur,u-6)
      for(const part of bodies(s))assert.equal(walls.find(part)?.kind,undefined,'spur '+i+' '+(u-a)+' '+walls.find(part)?.kind)
      if((u-a)%200===0){
        for(const car of fleet(u))assert(!walls.find(car),'traffic '+i+' '+(car.u-a)+' '+walls.find(car)?.kind)
      }
    }
  }
}
assert.equal(spurHeight(starts[7]+14600),32)
assert.equal(pavement(starts[1]+12860),'mud')
assert.equal(pavement(starts[0]+14540),'rough')
console.log(visited.size,'nodes',branches,'alternate links',km.toFixed(1),'station km',express.toFixed(1),'express km')
