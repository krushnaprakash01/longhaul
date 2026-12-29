import {config} from '../src/config.js'
import assert from 'node:assert/strict'
import {Scene} from '../vendor/three.module.min.js'
import {highway} from '../src/world/highway.js'
import {starts,centre,dirtPath,inTunnel,tangent,roadHeight} from '../src/world/route.js'
import {obstacles,bodies,box} from '../src/sim/contact.js'
import {fleet,advance} from '../src/traffic/flow.js'
const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8Array(w*h*4)})},{get:(o,k)=>o[k]||(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const obstaclesHere=obstacles(),scene=new Scene(),move=highway(scene,obstaclesHere)
function check(u,path,lanes){
  move(-u,path(u))
  for(const lane of lanes){
    const state={x:-u,z:path(u)+lane,yaw:tangent(path,u),tail:tangent(path,u-5)}
    for(const b of bodies(state)){
      const object=obstaclesHere.find(b)
      assert.ok(!object,JSON.stringify({u,lane,object}))
    }
  }
}
for(const i of config.route.works){
  const [a,b]=config.route.bypasses[i],base=starts[i]
  const u=base+a+152
  move(-u,centre(u))
  assert.equal(obstaclesHere.find(box(u,centre(u),0,3,1))?.kind,'Diversion')
  for(let p=base+a-20;p<base+b+20;p+=4)check(p,dirtPath,[0,3.8])
  const cars=fleet(u)
  for(let j=0;j<500;j++){
    advance(cars,u,[])
    if(j%20===0)for(const car of cars){
      if(car.u>=u&&car.dir>0)assert.equal(car.z,dirtPath(car.u)+car.lane)
      assert.ok(!obstaclesHere.find(car),JSON.stringify({i,car,hit:obstaclesHere.find(car)}))
    }
  }
}
for(const [i,[a,b]] of Object.entries(config.route.tunnels)){
  for(let u=starts[i]+a;u<starts[i]+b;u+=4){
    assert.ok(inTunnel(u))
    check(u,centre,[0,3.8,11.2,15])
  }
  const seam=Math.ceil((starts[i]+a)/16)*16
  assert.ok(roadHeight(seam,centre(seam))>0)
}
console.log('Traffic and both diversion lanes, tunnel seams and all four traffic lanes passed')

for(let i=1;i<config.route.metres.length;i+=3){
  for(let d=-16;d<=16;d+=4)check(starts[i]+5600+d,centre,[0,3.8,11.2,15])
}
console.log('Crossroad abutment clearance passed')
