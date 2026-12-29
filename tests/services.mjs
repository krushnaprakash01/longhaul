import assert from 'node:assert/strict'
import {Scene} from '../vendor/three.module.min.js'
import {config} from '../src/config.js'
import {trip,updateTrip,fill,atPump,station,toll,topUp,guidance} from '../src/services.js'
import {rainLayer} from '../src/render/rain.js'
import {highway} from '../src/world/highway.js'
import {centre,branch,tangent,starts,sector,local,setRural} from '../src/world/route.js'
import {obstacles,bodies} from '../src/sim/contact.js'
import {step,spawn} from '../src/sim/drive.js'
const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8Array(w*h*4)})},{get:(o,k)=>o[k]||(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const walls=obstacles(),move=highway(new Scene(),walls)
const state=trip()
let pumps=0,gates=0
function clear(u,path){
  const s={x:-u,z:path(u),yaw:tangent(path,u),tail:tangent(path,u-5)}
  for(const body of bodies(s)){
    const hit=walls.find(body)
    assert.ok(!hit,JSON.stringify({at:local(u),sector:sector(u),hit,body}))
  }
}
for(const base of starts.slice(0,-1)){
  const end=starts[sector(base)+1]
  for(let u=base+340;u<end;u=u===base+340?base+10000:u+20000){
    const p=station(u)
    if(!p)continue
    pumps++
    const s=Object.assign(spawn(),{x:-u,z:p.road(u)+p.offset})
    assert.ok(atPump(s))
    const d=trip()
    s.speed=1;assert.match(fill(d,s),/Stop/);s.speed=0
    assert.match(fill(d,s),/180.0/)
    assert.equal(guidance(d,s),'Tank full')
    assert.equal(fill(d,s),'Tank full')
    assert.match(guidance({...d,fuel:0},s),/Fill diesel/)
    assert.equal(d.wallet,config.services.cash-180*config.services.price)
    assert.equal(d.fuel,300)
    move(-u,s.z)
    const path=v=>{
      const f=Math.max(0,Math.min(1,(55-Math.abs(v-u))/38))
      return p.road(v)+p.offset*f*f*(3-2*f)
    }
    for(let v=u-64;v<u+64;v++)clear(v,path)
  }
  for(let u=toll(base);u>0&&u<end-500;u+=60000){
    gates++
    assert.equal(toll(u),u)
    move(-u,centre(u))
    for(let v=u-12;v<=u+12;v++)for(const lane of [0,3.8,11.2,15])clear(v,q=>centre(q)+lane)
    const s={x:-u,z:centre(u),distance:2,speed:6,mass:30000},prev={x:-u+.1,distance:1.9}
    assert.match(updateTrip(state,s,prev,{}),/₹/)
    assert.equal(updateTrip(state,s,prev,{}),'')
    assert.equal(state.tolls,gates)
  }
}
const d=trip(),s=spawn()
d.fuel=0
assert.match(fill(d,s),/Roadside/)
assert.equal(d.fuel,15)
const total=d.tag+d.wallet
topUp(d);assert.equal(d.tag+d.wallet,total)
setRural(true);assert.equal(station(340),null);assert.equal(toll(604),-1);setRural(false)
function brake(rain){
  const s=spawn();s.speed=15
  for(let i=0;i<600&&s.speed;i++)step(s,{rain,brake:true,turn:0})
  return s.distance
}
assert.ok(brake(2)>brake(0))
const canvas={clientWidth:1280,clientHeight:720,getContext:()=>ctx}
const paint=rainLayer(canvas)
for(const low of [true,false]){
  for(const wiper of [0,1,2,3])for(let i=0;i<120;i++)
    paint(s,{wiper,rain:2},true,i>80,i/60,low)
  paint(s,{rain:0,wiper:0},false,false,3,low)
  assert.ok(canvas.hidden)
}
console.log(pumps,'diesel stops,',gates,'tolls, duplicate prevention, wet grip, rain overlay and emergency supply passed')
