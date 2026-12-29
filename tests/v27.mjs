import assert from 'node:assert/strict'
import {spawn,step,shiftGear,gearLabel,changeDirection} from '../src/sim/drive.js'
import {config} from '../src/config.js'
import {views} from '../src/cameras/view.js'
import {Scene,Group,Vector3} from '../vendor/three.module.min.js'
const tick=(s,n,input={})=>{for(let i=0;i<n;i++)step(s,{turn:0,...input})}
for(const spec of config.rigs){
  Object.assign(config.truck,spec)
  const s=spawn()
  s.manual=true
  tick(s,360,{gas:true})
  assert.equal(s.gear,1)
  assert.ok(s.rpm<2300)
  for(let i=2;i<=8;i++){
    assert.equal(shiftGear(s,1),'M'+i)
    assert.equal(shiftGear(s,1),'Shifting')
    tick(s,100)
    if(i<8){
      let n=0
      while(s.rpm<1530&&n++<3600)tick(s,1,{gas:true})
      assert.ok(n<3600,spec.name)
    }
  }
  s.speed=25
  assert.match(shiftGear(s,-1),/Slow down|M7/)
  s.gear=4;s.shift=0
  assert.match(shiftGear(s,-1),/Slow down/)
  s.speed=0
  assert.ok(changeDirection(s))
  assert.equal(gearLabel(s),'R')
  tick(s,90,{gas:true})
  assert.ok(s.speed<0)
  assert.ok(!changeDirection(s))
}
Object.assign(config.truck,config.rigs[0])
const coast=Object.assign(spawn(),{speed:50/3.6,gear:6,manual:true})
const eb={...coast,retarder:true}
tick(coast,360);tick(eb,360)
console.log('3 seconds from 50 km/h, coast vs engine brake',coast.speed*3.6,eb.speed*3.6)
assert.ok(eb.speed<coast.speed&&eb.retarding>0)
tick(eb,1,{gas:true});assert.equal(eb.retarding,0)
tick(eb,1,{brake:true});assert.ok(eb.chamber>0&&eb.chamber<1)
tick(eb,15,{brake:true});assert.equal(eb.chamber,1)
const air=eb.air
tick(eb,20);assert.equal(eb.chamber,0);assert.ok(eb.air>air)
const scene=new Scene(),cab=new Group(),passes=[]
scene.add(cab)
let bound=null
const renderer={shadowMap:{autoUpdate:true},getRenderTarget:()=>bound,setRenderTarget:t=>bound=t,
  render(root,camera){
    if(bound)passes.push([bound,camera.position.clone(),camera.getWorldDirection(new Vector3())])
    assert.equal(camera.layers.isEnabled(2),!bound)
  }}
const camera=views(renderer,scene,cab,{clientWidth:1280,clientHeight:720})
camera.preview(false)
const draw=()=>camera.draw(0,0,0,0,{x:0,y:0,z:0,pan:0,pitch:0,roll:0})
let now=1000
const clock=globalThis.performance
try{
  globalThis.performance={now:()=>now}
  draw();assert.equal(passes.length,0)
  camera.toggle(1);draw()
  assert.equal(passes.length,2)
  assert.notEqual(passes[0][0],passes[1][0])
  assert.ok(passes[0][1].z>0&&passes[1][1].z<0)
  assert.ok(passes[0][2].z>0&&passes[1][2].z<0)
  for(let j=1;j<=120;j++){now+=1000/120;draw()}
  assert.ok(passes.length<=14&&passes.length>=12)
  for(let j=1;j<passes.length;j++)assert.notEqual(passes[j][0],passes[j-1][0])
  assert.equal(bound,null);assert.ok(renderer.shadowMap.autoUpdate)
  camera.toggle(2);const n=passes.length;now+=300;draw();assert.equal(passes.length,n)
  console.log(n-2,'scheduled rear passes plus two initial renders')
}finally{globalThis.performance=clock}
console.log('Seven manual transmissions, reservoir, engine brake and alternating rear cameras passed')
