import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {GLTFLoader} from '../vendor/GLTFLoader.js'
import {villageStart,onDirt,setRural,forkHint,starts,centre,dirtPath} from '../src/world/route.js'
import {config} from '../src/config.js'
import {bodies} from '../src/sim/contact.js'
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
assert.ok(!html.includes('id="farmDrive"')&&html.includes('id="splash"'))
const glb=readFileSync(new URL('../assets/models/longhaul.glb',import.meta.url))
GLTFLoader.prototype.loadAsync=function(){return this.parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'')}
const ctx=new Proxy({getExtension:()=>null,createImageData:(w,h)=>({data:new Uint8Array(w*h*4)}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})})
const nodes=new Map()
function el(key){
  if(!nodes.has(key))nodes.set(key,{getContext:()=>ctx,clientWidth:1280,clientHeight:720,
    selectedIndex:0,value:'0',firstChild:{},classList:{toggle(){},remove(){}},setAttribute(){},add(){},replaceChildren(){}})
  return nodes.get(key)
}
globalThis.document={body:el('body'),getElementById:el,querySelector:el,querySelectorAll:()=>[],createElement:()=>el(Symbol())}
globalThis.location={hash:''}
globalThis.screen={width:1280,height:720}
globalThis.devicePixelRatio=1
globalThis.matchMedia=()=>({matches:false})
globalThis.Option=class {}
globalThis.window={addEventListener(){}}
globalThis.FakeRenderer=class {
  extensions={has:()=>false}
  coordinateSystem=2000
  xr={enabled:false}
  getRenderTarget(){return null}
  getActiveCubeFace(){return 0}
  getActiveMipmapLevel(){return 0}
  shadowMap={}
  setRenderTarget(){}
  setAnimationLoop(){}
  setSize(){}
  render(scene){scene.updateMatrixWorld()}
}
// Run the actual menu handlers and fixed-step update with no GPU or audio device.
const entry=new URL('../src/main.js',import.meta.url)
const source=readFileSync(entry,'utf8').replace(/from '([.][^']+)'/g,(_,s)=>"from '"+new URL(s,entry).href+"'")
  .replaceAll('new T.WebGLRenderer','new FakeRenderer')
  .replace('const sound=mixer()', 'const sound={levels:{},set(){},play(){},drive(){},pause(){}}')
  +'\nexport {scene,frame,action,s,walkTime,job,barriers,end,finished,paused,camera,cars,period,run,lights}'
const game=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64')).catch(e=>{throw Error(e.message)})
const mob=game.scene.getObjectByName('Pedestrians')
el('origin').value=String(starts.length-2);el('origin').onchange()
game.action('drive')
assert.equal(game.s.x,-starts.at(-2)-340)
Object.assign(game.s,villageStart())
game.frame(100)
assert.ok(onDirt(-game.s.x,game.s.z))
for(const b of bodies(game.s))assert.equal(game.barriers.find(b),undefined)
assert.ok(mob.visible&&mob.count>0&&mob.count<=mob.instanceMatrix.count)
const poses=()=>mob.instanceMatrix.array.slice(0,mob.count*16)
const initial=poses()
game.frame(195)
assert.notDeepEqual(poses(),initial)
game.action('pause')
const paused=poses(),clock=game.walkTime
game.frame(8000);game.frame(9000)
assert.equal(game.walkTime,clock)
assert.deepEqual(poses(),paused)
game.action('restart')
assert.equal(game.s.x,-starts.at(-2)-340)
Object.assign(game.s,villageStart())
game.action('job')
assert.equal(game.job.phase,'pickup')
assert.equal(game.job.route,'farm')
game.frame(9200)
game.action('job')
assert.equal(game.job.phase,'free')
game.s.x=-game.end+.55
game.s.z=centre(-game.s.x)
game.frame(9300);game.frame(9400)
assert.ok(game.finished&&el('resume').hidden)
game.action('returnHome')
assert.equal(game.finished,false)
assert.equal(game.s.x,-starts.at(-2)-340)
assert.ok(el('job').hidden!==true)
el('tour').selectedIndex=1;el('tour').onchange()
game.action('drive')
assert.equal(game.s.x,0)
game.action('pause');game.action('returnHome')
assert.ok(el('job').hidden!==true&&el('tour').selectedIndex===1)
setRural(false)
for(const [a,b] of config.vidarbha.tracks){
  const u=starts.at(-2)+a
  assert.match(forkHint(u-100,centre(u-100)),/100 m/)
  assert.match(forkHint(u+48,centre(u+48)),/arrows/)
  assert.ok(onDirt(u+90,dirtPath(u+90)))
}
console.log('Connected Sonwadi road, NPC animation and pause, reset, return to both routes and fork hints passed')

// Cold load of the full app, including saved traffic and an active job.
const storage=new Map(),events={}
globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}
window.addEventListener=(event,fn)=>events[event]=fn
const restart=async id=>{
  nodes.clear()
  return import('data:text/javascript;base64,'+Buffer.from(source+'\n// '+id).toString('base64')).catch(e=>{throw Error(e.message)})
}
const drive=await restart(1)
el('origin').value='1';el('origin').onchange()
el('rig').selectedIndex=1;el('rig').onchange()
drive.action('delivery');assert.ok(drive.s.off);drive.action('engine')
drive.action('view');drive.action('time');drive.action('weather');drive.action('wiper');drive.action('topUp')
drive.frame(100);drive.frame(162)
Object.assign(drive.s,{x:-starts[1]-340,z:-35})
drive.frame(220)
assert.equal(drive.job.phase,'delivery')
drive.s.speed=6.4;drive.s.tail=.14;drive.s.distance=417
drive.job.penalty=150
events.pagehide()
const next=await restart(2)
assert.ok(next.paused&&next.camera.inside)
assert.equal(next.period,drive.period)
assert.deepEqual(next.run,drive.run)
assert.equal(next.run.rain,1)
assert.equal(next.run.tag,6000)
assert.equal(el('rig').selectedIndex,1)
assert.deepEqual(next.s,drive.s)
assert.deepEqual(next.job,drive.job)
assert.deepEqual(next.cars.map(c=>c.u),drive.cars.map(c=>c.u))
next.frame(800);next.action('resume');next.frame(1000);next.frame(1050)
assert.ok(next.s.x<drive.s.x)
next.action('pause')
const latest=next.s.x
next.action('returnHome')
el('continueDrive').onclick()
assert.equal(next.s.x,latest)
assert.equal(next.job.phase,'delivery')
next.action('weather')
assert.equal(next.run.rain,2)
assert.ok(next.lights)
next.action('lights')
assert.equal(next.lights,false)
next.action('lights')
assert.ok(next.lights)
storage.set('longhaul.journey.1','{oops')
const fresh=await restart(3)
assert.ok(el('continueDrive').hidden&&fresh.job.phase==='free')
console.log('Cold load, pagehide, saved rig, mission, camera, trailer, traffic and malformed storage passed')

fresh.action('order')
assert.ok(fresh.s.parked)
events.pagehide()
const pickup=await restart(4)
assert.deepEqual(pickup.s.parked,fresh.s.parked)
assert.deepEqual(pickup.job.order,fresh.job.order)
pickup.action('resume')
pickup.s.x=pickup.s.parked.x
pickup.job.backed=true
pickup.action('couple')
assert.equal(pickup.job.phase,'delivery')
events.pagehide()
const freight=await restart(5)
assert.equal(freight.s.parked,null)
assert.deepEqual(freight.job,pickup.job)
assert.equal(freight.run.wallet,pickup.run.wallet)
assert.equal(freight.s.mass,pickup.s.mass)
console.log('Manual order and wallet restored before and after hitching')

const {jobRoad}=await import('../src/missions/jobs.js')
const dest=freight.job.target,fee=freight.job.order.fee,wallet=freight.run.wallet
Object.assign(freight.s,{x:-dest,z:jobRoad(freight.job,dest),yaw:0,tail:0,speed:0})
// Place traffic at the destination too, as the streaming system would on arrival.
const {fleet}=await import('../src/traffic/flow.js')
const traffic=fleet(dest)
freight.cars.forEach((car,i)=>Object.assign(car,traffic[i]))
freight.action('resume')
freight.frame(100)
freight.frame(180)
assert.equal(freight.job.phase,'free')
assert.equal(freight.run.wallet,wallet+fee)
events.pagehide()
const paid=await restart(6)
assert.equal(paid.run.wallet,wallet+fee)
assert.equal(paid.job.completed,1)
assert.equal(paid.job.order,undefined)
console.log('Marked destination paid once and persisted on reload')

paid.action('resume')
paid.action('manual')
paid.action('engineBrake')
assert.ok(paid.s.manual&&paid.s.retarder)
paid.s.speed=2
paid.action('shiftUp')
assert.equal(paid.s.gear,2)
events.pagehide()
const shifted=await restart(7)
assert.ok(shifted.s.manual&&shifted.s.retarder&&shifted.s.shift>0)
assert.equal(shifted.s.gear,2)
shifted.action('resume')
shifted.action('view')
shifted.frame(10);shifted.frame(75)
assert.ok(shifted.camera.inside)
console.log('Manual mode, in-progress shift and compression brake survived reload')

for(let i=1;i<=65;i++)shifted.frame(75+i*1000/60)
shifted.action('pause')
const snapshot=el('summary').textContent
assert.match(snapshot,/FPS avg/)
shifted.action('resume')
shifted.frame(7000);shifted.frame(7020)
shifted.action('pause')
assert.equal(el('summary').textContent,snapshot)
console.log('Completed FPS windows survive pause and resume')

const original={x:shifted.s.x,speed:shifted.s.speed,index:shifted.camera.index,angle:shifted.camera.angle}
el('photoOpen').onclick()
el('photoCamera').onclick()
assert.notEqual(shifted.camera.index,original.index)
el('photoClean').onclick()
shifted.frame(8100)
shifted.action('pause')
assert.equal(el('photoBar').hidden,false)
assert.equal(el('postcard').hidden,false)
el('photoBack').onclick()
assert.equal(el('postcard').hidden,true)
assert.deepEqual({x:shifted.s.x,speed:shifted.s.speed,index:shifted.camera.index,angle:shifted.camera.angle},original)
