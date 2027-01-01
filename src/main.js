import {parkRig} from './world/depot.js'
import {studio} from './ui/studio.js'
import {surfaceLevel,roadNote,spur,nextYard,scaleHere,graph} from './world/network.js'
import {movingDetails,patrol,crossing,railwayStop,guidance28,amenity,stopHere} from './world/india.js'
import {rise,tangent,dirtPath,tracksAt,ghat} from './world/route.js'
import {contract,startOrder,marshal,hitchHint,tripTick,clockText,speedLimit} from './missions/orders.js'
import {trip,fill,topUp,atPump,updateTrip,guidance,tankFull} from './services.js'
import {rainLayer,weatherNames,bladeNames} from './render/rain.js'
import {readSave,writeSave} from './save.js'
import {inTunnel,journeyEnd,onDirt,forkHint,remaining,setRural,rural,village,gravel,stretch,starts,cities,city,centre,metres,pickup,next as following,format} from './world/route.js'
import {pedestrians} from './world/people.js'
import {mixer} from './audio/mixer.js'
import {navigatorMap} from './ui/map.js'
import {menu,graphicsProfile,autoTuner} from './ui/menu.js'
import {obstacles,bodies,driveTick} from './sim/contact.js'
import {fleet,advance,indexLanes} from './traffic/flow.js'
import {trafficModels} from './traffic/models.js'
import {dispatch,accept,recover,objective,updateJob,nameOf} from './missions/jobs.js'
import {bay} from './missions/bay.js'
import * as T from '../vendor/three.module.min.js'
import {config} from './config.js'
import {lighting} from './render/lighting.js'
import {truck,wheelMotion} from './vehicle/truck.js'
import {views} from './cameras/view.js'
import {highway} from './world/highway.js'
import {controls,reversePedal} from './input/controls.js'
import {spawn,changeDirection,shiftGear,gearLabel} from './sim/drive.js'

const el=id=>document.getElementById(id)
let canvas=document.querySelector('canvas')
let run=trip()
const rainDraw=rainLayer(el('rain'))
const selection=new URLSearchParams(location.hash.slice(1))
const handheld=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0&&!matchMedia('(any-pointer:fine)').matches
const levels=['Low','Low','High','Ultra']
const storageKey='longhaul.graphics.v1'
let requested=selection.get('quality')
try{requested??=localStorage.getItem(storageKey)}catch{}
let preference=requested==='Auto'||Object.hasOwn(config.presets,requested)?requested:config.preset
const options=antialias=>({antialias,powerPreference:handheld?'default':'high-performance'})
const probe=document.createElement('canvas')
const test=probe.getContext('webgl2',options(false))
let name=''
try{
  const ext=test?.getExtension('WEBGL_debug_renderer_info')
  if(ext)name=test.getParameter(ext.UNMASKED_RENDERER_WEBGL)
}finally{test?.getExtension('WEBGL_lose_context')?.loseContext()}
const [initial,ceiling]=graphicsProfile(name,handheld)
let tune=autoTuner(config.auto,ceiling)
let preset=preference==='Auto'?levels[initial]:preference
let q=config.presets[preset]
const times=Object.keys(config.times)
let period=times.includes(selection.get('time'))?selection.get('time'):config.startTime
const picker=el('quality')
function currentLevel(){return preset==='Low'?(lite.checked?0:1):levels.indexOf(preset)}
function describeQuality(){
  const label=preference==='Auto'?'Auto · '+preset:preset
  picker.textContent=label
  el('activeQuality').textContent=label+' · '+canvas.width+'×'+canvas.height
  el('liteLabel').hidden=preference!=='Low'
}
function changeQuality(value){
  if(value!=='Auto'&&!Object.hasOwn(config.presets,value))return
  if(!paused)mode('pause')
  if(!applyLevel(value==='Auto'?initial:levels.lastIndexOf(value)))return
  preference=value
  tune=autoTuner(config.auto,ceiling)
  try{localStorage.setItem(storageKey,value)}catch{}
  panel.quality(value)
  describeQuality()
  if(panel.mode==='pause')mode('pause')
  if(panel.mode==='home')panel.show('home')
}
function applyLevel(level){
  const value=levels[level]
  if(level===currentLevel())return true
  if(value===preset){lite.checked=level===0;resize();return true}
  // Only replace the WebGL drawing surface when the context's MSAA flag changes.
  // Simulation, controls, camera, traffic, mixer and delivery state stay alive.
  const target=config.presets[value]
  if(q.antialias!==target.antialias){
    const surface=canvas.cloneNode(false)
    const gl=surface.getContext('webgl2',options(target.antialias))
    if(!gl){panel.quality(preference);el('status').textContent='Graphics unavailable';return false}
    const replacement=new T.WebGLRenderer({canvas:surface,context:gl})
    for(const key of ['onpointerdown','onpointermove','onlostpointercapture','ondblclick','onwebglcontextlost'])surface[key]=canvas[key]
    canvas.onwebglcontextlost=null
    renderer.setAnimationLoop(null)
    light.dispose()
    // Release listeners and GPU buffers before uploading the same scene to a new context.
    camera.rebind(replacement,surface)
    scene.traverse(o=>{
      o.geometry?.dispose()
      if(o.isInstancedMesh)o.dispose()
      if(o.material?.isMaterial){
        o.material.map?.dispose()
        o.material.dispose()
      }
    })
    renderer.dispose()
    renderer.forceContextLoss()
    canvas.replaceWith(surface)
    canvas=surface;context=gl;renderer=replacement
    renderer.setAnimationLoop(frame)
  }else light.dispose()
  preset=value;q=target
  setTruckLow(preset==='Low')
  light=lighting(renderer,scene,cab,q)
  light.time(period)
  lite.checked=level===0
  resize()
  return true
}
await window.boot?.(22,'Preparing graphics')
let context=canvas.getContext('webgl2',options(q.antialias))
if(!context)throw Error('WebGL 2 unavailable')
let renderer=new T.WebGLRenderer({canvas,context})
await window.boot?.(38,'Loading truck')
const {scene,cab,pose,writeWheels,styleRig,setTruckLow}=await truck()
setTruckLow(preset==='Low')
const barriers=obstacles(),job=dispatch()
const moveWorld=highway(scene,barriers,renderer.extensions.has('WEBGL_compressed_texture_s3tc'))
let cars=fleet()
const showCars=trafficModels(scene,cars.length)
const markBay=bay(scene)
const people=pedestrians(scene),details28=movingDetails(scene)
let walkTime=0
await window.boot?.(58,'Building roads')
moveWorld(0,0)
await window.boot?.(76,'Lighting the sky')
let light=lighting(renderer,scene,cab,q)
const camera=views(renderer,scene,cab,canvas,writeWheels)
let lights=false,roll=0
const rolling=wheelMotion()
function setTime(name){
  period=name
  light.time(name)
  el('time').textContent=name
  lights=name!=='Day'||run.rain===2
  el('lights').setAttribute('aria-pressed',String(lights))
}
setTime(period)
let loaded=true,s=spawn(),prev={...s},paused=true,notice='',until=0
let drawn=-1,photo=null
let last=0,start=0,count=0,bank=0
function serviceHUD(){
  el('roadStop').hidden=!amenity(s)||!!s.speed
  const limit=speedLimit(s),kmh=Math.round(Math.abs(s.speed)*3.6)
  const active=job.order&&job.phase!=='free'
  const indicator=s.flash?(s.signal===1?'◀':'▶'):''
  const condition=Math.round(100*(1-job.penalty/config.delivery.reward))
  const fatigue=Math.floor(s.fatigue||0)
  const warning=kmh>limit+2?' Slow down':fatigue>=85?' Rest at next stop':''
  const bar=(s.air??config.truck.airCapacity).toFixed(1)
  const instruments=el('airMeter')
  const pressure=(Number(bar)<6?'Low air · ':'')+bar+' bar'+(s.retarder?(s.retarding?' · EB active':' · EB ready'):'')
  if(instruments.textContent!==pressure)instruments.textContent=pressure
  instruments.classList.toggle('over',Number(bar)<6)
  setHidden(el('shiftPad'),!s.manual||s.gear<0)
  const roadLabel=indicator+' '+(s.off?'Engine off':kmh+' / '+limit+' km/h')+warning
  if(el('limit').textContent!==roadLabel)el('limit').textContent=roadLabel
  el('limit').classList.toggle('over',!!warning)
  const yard=job.route==='yard'&&job.phase!=='free'
  const freight=yard?(job.phase==='pickup'?'Weighbridge pickup':(s.mass-config.truck.tare)/1000+' t · '+condition+'%')+' · '+format(job.target+s.x):active?job.order.name+' · '+condition+'% · '+clockText(job.order.seconds):''
  if(el('freight').textContent!==freight)el('freight').textContent=freight
  setHidden(el('freight'),!active&&!yard)
  setHidden(el('couple'),!s.parked)
  if(!paused){
    const fuelText='Diesel '+run.fuel.toFixed(1)+' L'
    if(el('diesel').textContent!==fuelText)el('diesel').textContent=fuelText
    return
  }
  el('manual').textContent=s.manual?'M · Manual':'M · Auto'
  el('engineBrake').textContent=s.retarder?'I · Engine brake on':'I · Engine brake off'
  el('profile').textContent='Driver 01 · Level '+(1+Math.floor(job.completed/3))+' · Health '+Math.round(s.health??100)+'% · Fatigue '+fatigue+'%'
  el('orderStatus').textContent=active?freight+' · '+job.order.place+' · ₹'+Math.round(job.order.fee*(1-job.penalty/config.delivery.reward)*(job.order.seconds?1:.75)):''
  el('fan').textContent=s.fan?'Fan on':'Fan off'
  el('engine').textContent=s.off?'Start engine':'Stop engine'
  const label='Diesel '+run.fuel.toFixed(1)+' L'
  if(el('diesel').textContent!==label)el('diesel').textContent=label
  const here=atPump(s)
  el('weather').textContent='Y · '+weatherNames[run.rain]
  el('wiper').textContent='B · Wipers '+bladeNames[run.wiper]
  el('account').textContent='Diesel '+run.fuel.toFixed(1)+' / '+config.services.capacity+' L · Wallet ₹'+run.wallet+' · FASTag ₹'+run.tag+' · Tolls '+run.tolls
  el('fuel').textContent=here?(tankFull(run)?'Tank full':'F · Fill diesel'):run.fuel===0?'F · Roadside diesel':'F · Find diesel'
  el('repair').hidden=!here||!!s.speed||(s.health??100)>=100
  el('repair').textContent='Repair ₹'+Math.ceil((100-(s.health??100))*30)
  el('topUp').disabled=run.wallet<config.services.reload
}
function hud(){
  serviceHUD()
  if(finished){
    el('pauseDetails').textContent='Journey complete · '+format(s.distance)
    el('resume').hidden=true
    return
  }
  el('resume').hidden=false
  const active=job.phase!=='free'
  const next=pickup(-s.x)
  const goal=!active&&!job.completed?nameOf(next)+' → '+nameOf(following(next)):objective(job,s)
  const pay=active?(config.delivery.reward-job.penalty)+' credits · '+(job.phase==='pickup'?'Empty':(s.mass-config.truck.tare)/1000+' t'):nextYard(-s.x,s.z)!=null?'J · Yard haul':onDirt(-s.x,s.z)?'Farm road · Start job here':rural?village(-s.x)+' / '+(gravel(-s.x)?'Gravel':'Paved')+' / Keep right':
    job.completed?'Next pickup · '+nameOf(next):config.truck.payload/1000+' t · '+config.delivery.reward+' credits'
  setHidden(document.querySelector('.dispatch'),!active)
  const fields={goal,pay,job:active?'Cancel':'Start job',load:loaded?'Cargo '+config.truck.payload/1000+' t':'Empty'}
  for(const [id,value] of Object.entries(fields))if(el(id).textContent!==value)el(id).textContent=value
  if(el('load').disabled!==active)el('load').disabled=active
  markBay(job)
  if(paused&&performance.now()>=until)el('pauseDetails').textContent=(job.phase!=='free'?objective(job,s):onDirt(-s.x,s.z)?'Farm road':rural?'Bavaria':objective(job,s))+' · Trip '+format(s.distance)
}
const lite=el('lite')
lite.checked=preference==='Auto'&&initial===0
el('liteLabel').hidden=preset!=='Low'
const resolution=el('resolution')
// Default a Full HD desktop to 1080p. Honour explicit compatibility choices.
if(!handheld&&screen.width*devicePixelRatio>=1920&&screen.height*devicePixelRatio>=1080)resolution.value='1080'
try{const h=localStorage.getItem('longhaul.height');if(['0','540','720','1080','1440'].includes(h))resolution.value=h}catch{}
if(Number(resolution.value))lite.checked=false
resolution.onchange=()=>{
  lite.checked=false
  try{localStorage.setItem('longhaul.height',resolution.value)}catch{}
  resize()
}
lite.onchange=()=>{const on=lite.checked;resolution.value='0';resolution.onchange();lite.checked=on;resize()}
// Fixed-size ring of one-second samples, excluding menus and paused time.
const samples=new Float32Array(30)
let seconds=0
function clearStats(){
  seconds=start=count=0
  el('fps').textContent='—'
}
function report(){
  const n=Math.min(seconds,samples.length)
  if(!n)return 'Drive for a few seconds to measure FPS'
  const window=samples.subarray(0,n)
  const average=window.reduce((a,b)=>a+b,0)/n
  return n+' s · '+average.toFixed(1)+' FPS avg · '+Math.min(...window).toFixed(1)+' lowest 1 s'
}
function resize(){
  const a=canvas.clientWidth/canvas.clientHeight,h=Number(resolution.value)||Math.min(q.height,q.width/a)*(lite.checked&&preset==="Low"?config.performance.lightScale:1)
  const width=Math.round(h*a),height=Math.round(h)
  const changed=canvas.width!==width||canvas.height!==height
  if(changed)renderer.setSize(width,height,false)
  drawn=-1
  camera.update()
  describeQuality()
  el('size').textContent=canvas.width+'×'+canvas.height
  if(changed&&seconds)clearStats()
}
resize()
window.onresize=resize
window.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!touch.checked&&!paused){touch.checked=true;touch.onchange()}},{once:true})
function tell(msg){if(el('touch')?.checked)msg=String(msg).replace(/E (?:to start|· Start engine)/g,'Tap power to start').replace('B for wipers','Menu → Wipers').replace('with C','with camera');if(paused)el('pauseDetails').textContent=msg;notice=msg;until=performance.now()+2200}
const sound=mixer(),map=navigatorMap(el('map'))
const panel=menu(sound,preference,changeQuality,action)
const input=controls(action)
const pedal=reversePedal()
const assist=el('ghatAssist')
try{assist.checked=localStorage.getItem('longhaul.ghatAssist')!=='off'}catch{}
assist.onchange=()=>{
  s.ghatLine=null
  try{localStorage.setItem('longhaul.ghatAssist',assist.checked?'on':'off')}catch{}
}
const origin=el('origin'),touch=el('touch')
touch.checked=handheld||matchMedia('(any-pointer:coarse)').matches
touch.onchange=()=>document.body.classList.toggle('touch',touch.checked)
touch.onchange()
let startCity=0,end=journeyEnd(0),finished=false
cities.forEach((name,i)=>origin.add(new Option(name,i)))
origin.onchange=()=>{
  startCity=Number(origin.value)
  end=rural?4800:journeyEnd(startCity)
  showOffer()
  el('pair').textContent=cities[(startCity+1)%cities.length]+' · '+format(metres[startCity])
  el('routeList').replaceChildren(...cities.map((_,i)=>{
    const label=document.createElement('span')
    label.textContent=cities[(startCity+i)%cities.length]
    if(!i)label.className='selected'
    return label
  }))
  resetRig();drawn=-1
}
function showOffer(){
  const offer=contract(startCity,el('cargoChoice').selectedIndex)
  if(offer)el('offer').textContent=offer.place+' · 18 t · ₹'+offer.fee+' · '+clockText(offer.seconds)
}
el('cargoChoice').onchange=showOffer
el('takeOrder').onclick=()=>action('order')
const rig=el('rig'),tour=el('tour')
config.rigs.forEach(p=>rig.add(new Option(p.name)))
rig.onchange=()=>{
  const i=rig.selectedIndex
  Object.assign(config.truck,config.rigs[i])
  styleRig(i)
  resetRig();drawn=-1
}
tour.onchange=()=>{
  setRural(tour.selectedIndex===1)
  for(const tag of [el('orders'),el('spotField'),el('cityField'),el('routeList'),el('delivery')])tag.hidden=rural
  el('subtitle').textContent='V31 · '+(rural?format(remaining(0))+' · Gravel & speed humps':'14 depots · Mobile controls')
  el('drive').firstChild.nodeValue=rural?'Start tour ':'Free drive '
  origin.onchange()
}
const startAt=cities.indexOf(selection.get('city'))
if(startAt>=0)origin.value=String(startAt)
rig.onchange()
tour.onchange()
if(selection.get('menu')==='studio')studio()
let lastSave=0
function checkpoint(){
  if(panel.mode==='home')return
  const ok=writeSave(finished?null:{s,job,cars,run,start:startCity,rural,rig:rig.selectedIndex,
    camera:photo?.index??camera.index,period,lights,roll,wheelPhases:rolling.save(),walkTime})
  el('saveState').textContent=ok?(finished?'Journey complete':'Saved on this device'):'Storage unavailable · Keep this tab open'
  lastSave=performance.now()
}
function restore(data){
  origin.value=String(data.start)
  tour.selectedIndex=Number(data.rural)
  rig.selectedIndex=data.rig
  rig.onchange();tour.onchange()
  run=trip(data.run)
  s=data.s;prev={...s};roll=data.roll;rolling.reset(roll,data.wheelPhases);walkTime=data.walkTime
  delete job.order;delete job.receipt;Object.assign(job,data.job)
  loaded=s.mass>config.truck.tare
  cars=data.cars
  indexLanes(cars)
  for(const car of cars)car.last=car.u
  if(period!==data.period)setTime(data.period)
  lights=data.lights
  el('lights').setAttribute('aria-pressed',String(lights))
  el('view').textContent='C · '+camera.toggle(data.camera)
  document.body.classList.toggle('inside',camera.inside)
  moveWorld(s.x,s.z,light.prepare)
  mode('pause')
  el('saveState').textContent='Journey restored · Resume when ready'
}
window.addEventListener('pagehide',checkpoint)
el('continueDrive').onclick=()=>{
  const data=readSave()
  if(data)restore(data)
}
function mode(page){
  drawn=-1
  paused=page!=='drive'
  input.clear();camera.release();last=start=0
  if(page==='pause')el('summary').textContent=report()+(s.lastContact?' · Last contact · '+s.lastContact:'')
  if(!paused&&panel.mode!=='pause')clearStats()
  if(!paused&&seconds)el('fps').textContent=Math.round(samples[(seconds-1)%samples.length])
  if(paused)sound.pause()
  else sound.play()
  panel.show(page)
  if(page==='pause'){serviceHUD();checkpoint()}
  el('status').textContent=''
  el('pauseDetails').textContent=(job.phase!=='free'?objective(job,s):onDirt(-s.x,s.z)?'Farm road':rural?'Bavaria':objective(job,s))+' · Trip '+format(s.distance)
  camera.preview(page==='home')
}
function resetRig(){
  pedal.reset()
  walkTime=0
  camera.motion.reset()
  input.clear()
  finished=false
  el('resume').hidden=false
  s=recover(job,loaded,-s.x)
  if(job.phase==='free'){
    s.x=rural?0:-starts[startCity];s.z=centre(-s.x)
    if(!rural&&!selection.has('bench')&&!selection.has('practice'))parkRig(s,startCity)
  }
  if(selection.get('practice')==='tunnel'&&!rural&&job.phase==='free'&&config.route.tunnels[startCity]){
    const u=starts[startCity]+config.route.tunnels[startCity][0]-80
    s.x=-u;s.z=centre(u);s.yaw=s.tail=Math.atan(centre(u+.5)-centre(u-.5))
  }
  if(job.order&&job.phase==='pickup')marshal(job,s)
  if(job.order&&job.phase==='delivery')s.cold=job.order.cold
  cars=fleet(-s.x)
  prev={...s};bank=0;until=0;roll=0;rolling.reset()
}
// Stay in the paused scene. Only a changed lens needs a new frame.
function photoControls(clean){
  el('photoBar').hidden=clean
  el('photoRestore').hidden=!clean
  el(clean?'photoRestore':'photoCamera').focus?.()
}
el('photoCapture').onclick=()=>{
  if(!photo)return
  photo.capture=true;drawn=-1
}
el('photoClean').onclick=()=>photoControls(true)
el('photoRestore').onclick=()=>photoControls(false)
el('photoCamera').onclick=()=>action('view')
el('photoBack').onclick=()=>action('pause')
el('photoOpen').onclick=()=>{
  if(!paused||panel.mode!=='pause'||photo)return
  photo={index:camera.index,angle:camera.angle}
  const u=-s.x
  el('photoTitle').textContent=rural?'Bavaria':ghat(u)?'घाटवाट':onDirt(u,s.z)?'गावाकडची वाट':'महामार्ग'
  el('photoRoute').textContent=(rural?'Farm road':city(u)+' → '+city(following(u)+.1))+' · '+weatherNames[run.rain]
  el('overlay').inert=true
  document.body.classList.toggle('photoOpen',true)
  el('postcard').hidden=false
  photoControls(false)
}
function action(k){
  if(photo){
    if(k==='view')el('photoCamera').textContent='C · '+camera.toggle()
    else if(k==='pause'){
      if(el('photoBar').hidden)return photoControls(false)
      if(camera.index!==photo.index||camera.angle!==photo.angle)camera.toggle(photo.index,photo.angle)
      photo=null
      el('postcard').hidden=true
      el('overlay').inert=false
      document.body.classList.toggle('photoOpen',false)
      el('photoCamera').textContent='C · Camera'
      el('photoOpen').focus?.()
    }else return
    document.body.classList.toggle('inside',camera.inside)
    drawn=-1
    return
  }
  if(finished&&['pause','resume','job'].includes(k)){if(k==='pause')panel.back();return}
  if(rural&&k==='delivery')return
  if(k==='hide'){checkpoint();if(!paused)mode('pause');return}
  if(k==='pause'){
    if(panel.back()||panel.mode==='home')return
    mode(paused?'drive':'pause')
    return
  }
  if(k==='returnHome'){
    checkpoint()
    el('continueDrive').hidden=!readSave()
    delete job.order;delete job.receipt;job.phase='free';job.target=0;job.penalty=0;loaded=true
    camera.toggle(0)
    document.body.classList.remove('inside')
    el('view').textContent='C · Chase'
    markBay(job)
    tour.onchange();mode('home');return
  }
  if(k==='order'){
    if(rural||panel.mode!=='home')return
    resetRig()
    if(!startOrder(job,s,startCity,el('cargoChoice').selectedIndex))return
    const prior=readSave()
    job.preferSpur=el('routing').selectedIndex===1
    run=trip(prior?.run);run.paid=-1;run.tolls=0
    job.completed=prior?.job.completed||job.completed
    job.earned=prior?.job.earned||job.earned
    s.health=prior?.s.health??100;s.fatigue=prior?.s.fatigue||0
    cars=fleet(-s.x);prev={...s};loaded=false
    mode('drive');checkpoint();tell('E · Start engine · R · Reverse 9 m · K to couple')
    return
  }
  if(k==='drive'||k==='delivery'||k==='resume'||k==='restart'){
    if(k==='drive'||k==='delivery'){
      if(!rural&&(k==='delivery'||!el('waypoint').selectedIndex)&&!selection.has('practice')&&!selection.has('bench')){
        resetRig()
        parkRig(s,startCity);prev={...s};cars=fleet(-s.x)
      }
      if(k==='drive'&&!rural&&el('waypoint').selectedIndex){
        s.off=false
        const id=el('waypoint').selectedIndex
        if((id===4||id===10)&&!config.india.ghats.includes(startCity)||id!==5&&startCity===13){
          origin.value='7';origin.onchange()
        }
        if((id===6&&!graph.byLeg[startCity][0]?.express)||(id===9&&graph.byLeg[startCity][0]?.kind==='mill')){
          origin.value=id===6?'2':'1';origin.onchange()
        }
        const base=starts[startCity],route=id>=8?spur:id===5?dirtPath:centre
        const u=base+[0,4856,5050,5284,6040,tracksAt(base)[0][0]+350,12880,11920,13240,12860,13628][id]
        s.off=false;s.x=-u;s.z=route(u)+(id>=8?1.55:id===1?-7:0);s.yaw=s.tail=tangent(route,u)
        s.heave=rise(u)+surfaceLevel(u,s.z);s.trail=rise(u-9.6)+surfaceLevel(u-9.6,s.z)
        cars=fleet(u);prev={...s}
      }
      const prior=readSave()
      run=trip()
      if(!rural&&k==='drive'&&el('waypoint').selectedIndex===9)run.rain=2
      if(prior?.run){
        run.wallet=prior.run.wallet;run.tag=prior.run.tag
        job.completed=prior.job.completed;job.earned=prior.job.earned
        s.health=prior.s.health??100;s.fatigue=prior.s.fatigue||0
      }
    }
    if(k==='restart'){const {fatigue,health,manual,retarder}=s;resetRig();Object.assign(s,{fatigue,health,manual,retarder})}
    mode('drive')
    if(k==='delivery'&&!rural){
      const order=contract(startCity,el('cargoChoice').selectedIndex)
      Object.assign(job,{order,route:'',phase:'delivery',target:order.dest,penalty:0,contact:false,preferSpur:el('routing').selectedIndex===1})
      s.cold=order.cold;s.mass=config.truck.tare+config.truck.payload;loaded=true
      tell('E · Start engine · '+order.name+' → '+order.place+' · ₹'+order.fee)
    }else if(k==='delivery')action('job')
    else if(k==='drive'&&s.off)tell('KRISHNA TRANSPORT · E to start · Exit straight ahead')
    checkpoint()
    return
  }
  if(paused&&!(panel.mode==='pause'&&['stopHere','manual','engineBrake','view','time','lights','job','load','weather','wiper','fuel','topUp','repair','engine','fan','signalL','signalR','couple','rest'].includes(k))){
    if(k==='reset'&&panel.mode==='pause')action('restart')
    return
  }
  if(paused){drawn=-1;nextHud=0;until=0}
  if(k==='stopHere'){const msg=stopHere(s,run,job);tell(msg);if(paused)el('pauseDetails').textContent=msg}
  else if(k==='manual'){
    s.manual=!s.manual
    tell(s.manual?'Manual · [ down / ] up':'Automatic gearbox')
  }else if(k==='engineBrake'){
    s.retarder=!s.retarder
    if(!s.retarder)s.retarding=0
    tell(s.retarder?'Engine brake armed · Lift off gas':'Engine brake off')
  }else if(k==='shiftDown'||k==='shiftUp'){
    const result=shiftGear(s,k==='shiftUp'?1:-1)
    if(result!==gearLabel(s))return tell(result)
    // The gear is already shown on the dash. Skip synchronous save I/O during a shift.
    return
  }else if(k==='couple'){
    if(!s.parked)return tell('Trailer connected')
    tell(hitchHint(job,s,true))
    if(!s.parked){loaded=true;prev={...s}}
  }else if(k==='fan'){
    s.fan=!s.fan;tell(s.fan?'Dash fan on':'Dash fan off')
  }else if(k==='engine'){
    if(s.speed)return tell('Stop before switching engine')
    s.off=!s.off;tell(s.off?'Engine off · E to start':'Engine on')
  }else if(k==='signalL'||k==='signalR'){
    const v=k==='signalL'?1:-1;s.signal=s.signal===v?0:v;s.signalTime=0
    tell(!s.signal?'Indicators off':v===1?'Left signal':'Right signal')
  }else if(k==='rest'){
    if(s.speed||inTunnel(-s.x))return tell('Stop outside the tunnel to rest')
    if(!camera.inside)return tell('Choose cockpit with C to rest')
    s.fatigue=0
    if(job.order)job.order.seconds=Math.max(0,job.order.seconds-300)
    tell('Bunk rest complete · 5 minutes')
  }else if(k==='weather'){
    run.rain=(run.rain+1)%3
    if(run.rain===2){
      lights=true
      el('lights').setAttribute('aria-pressed','true')
    }
    tell(weatherNames[run.rain]+' · B for wipers')
  }else if(k==='wiper'){
    run.wiper=(run.wiper+1)%4
    tell('Wipers · '+bladeNames[run.wiper])
  }else if(k==='fuel'){
    tell(fill(run,s))
  }else if(k==='repair'){
    const cost=Math.ceil((100-(s.health??100))*30)
    if(s.speed||!atPump(s)||cost<=0)return
    if(run.wallet<cost){el('pauseDetails').textContent='Insufficient balance';return}
    run.wallet-=cost;s.health=100
    el('pauseDetails').textContent='Truck serviced · −₹'+cost
  }else if(k==='topUp'){
    tell(topUp(run))
  }else if(k==='time')setTime(times[(times.indexOf(period)+1)%times.length])
  else if(k==='view'){
    clearStats()
    const name=camera.toggle()
    if(!paused)tell(name)
    el('view').textContent='C · '+name
    document.body.classList.toggle('inside',camera.inside)
  }else if(k==='lights'){
    lights=!lights
    tell(lights?'Headlights on':inTunnel(-s.x,12)?'Tunnel lights automatic':'Headlights off')
    el('lights').setAttribute('aria-pressed',String(lights))
  }else if(k==='job'){
    if(s.speed!==0)return tell('Stop before changing jobs')
    if(job.phase==='free'){
      const yard=nextYard(-s.x,s.z)
      const target=yard!=null?yard+2400:rural||onDirt(-s.x,s.z)?-s.x+config.localHaul.approach+config.localHaul.run:following(pickup(-s.x))+340
      if(target>end-24)return tell('Final depot · Choose another start city')
      accept(job,s)
      loaded=false
      tell('Stop in the amber pickup bay')
    }else{
      if(s.parked)return tell('Couple first or save and return')
      delete job.order;job.phase='free'
      job.penalty=0
      loaded=false
      s.mass=config.truck.tare
      tell('Job cancelled · Free drive')
    }
  }else if(k==='reset'){
    const {fatigue,health,manual,retarder}=s;resetRig();Object.assign(s,{fatigue,health,manual,retarder})
  }else if(k==='direction'){
    if(!changeDirection(s))tell('Stop before shifting')
    else tell(s.gear<0?'Reverse · Gas to back up':gearLabel(s))
  }else if(k==='load'){
    if(job.phase!=='free')return tell('Cargo changes at the marked bay')
    if(s.speed)return tell('Stop before changing cargo')
    loaded=!loaded
    s.mass=spawn(loaded).mass
    el('load').textContent=loaded?'Cargo '+config.truck.payload/1000+' t':'Empty'
  }
  if(paused)serviceHUD()
  checkpoint()
}
camera.preview(true)
const body={}
function render(a,keys){
  const mix=k=>prev[k]+(s[k]-prev[k])*a
  const x=mix('x'),z=mix('z'),yaw=mix('yaw'),tail=mix('tail')
  body.pitch=mix('pitch');body.lean=mix('lean')
  body.heave=mix('heave');body.trail=mix('trail')
  const head=camera.motion.frame(a,body)
  const tunnel=inTunnel(-x,12)
  s.fuel=run.fuel
  pose(x,z,yaw,tail,mix('steer'),rolling.sample(a),s,keys.brake||s.chamber>.1||s.hold>0,lights||tunnel,camera.inside,body,head.wheel)
  moveWorld(x,z,light.prepare)
  details28(s,walkTime+bank)
  people(-x,z,walkTime+bank,period)
  const nightTraffic=period!=='Day'||tunnel||run.rain===2

  if(!paused)sound.drive(s,keys,camera.inside,tunnel,run.rain,!run.fuel||s.off)
  light.tick(x,z,lights||tunnel,run.rain)
  const glass=camera.draw(x,z,yaw,tail,head,(eye,rear)=>showCars(cars,a,nightTraffic,x,z,preset==='Low'?eye:null,rear))
  if(!paused)map(s,cars,job,camera.mirrorUpdated)
  rainDraw(s,run,camera.inside,tunnel&&inTunnel(-x),walkTime+bank,preset==='Low',glass)
  const now=performance.now()
  const interval=1000/config.performance.hudHz
  if(now<nextHud||(!paused&&camera.mirrorUpdated&&nextHud&&now-nextHud<16))return
  nextHud=(now-nextHud>interval?now:nextHud)+interval
  hud()
  hudText('speed',Math.round(Math.abs(s.speed)*3.6))
  hudText('gear',gearLabel(s))
  if(touch.checked){
    hudText('brakeText',pedal.active?'Reverse':pedal.waiting?'Hold…':'Brake')
    el('ignition').setAttribute('aria-pressed',String(!s.off))
    if(!el('driveTray').hidden){
      const state={signalL:s.signal===1,signalR:s.signal===-1,lights,manual:s.manual,engineBrake:s.retarder}
      for(const b of el('driveTray').children)if(b.dataset.key in state)b.setAttribute('aria-pressed',String(!!state[b.dataset.key]))
    }
  }
  hudText('details',Math.round(s.rpm)+' rpm · '+Math.round(s.distance)+' m · '+Math.round(Math.abs(yaw-tail)*180/Math.PI)+'°')
  hudText('status',paused?'':performance.now()<until?notice:
    (s.parked?'':guidance28(s)||guidance(run,s))||forkHint(-s.x,s.z)||(scaleHere(-s.x,s.z)&&!s.speed?'Gross '+(s.mass/1000).toFixed(1)+' t':job.phase==='free'&&nextYard(-s.x,s.z)!=null&&!s.speed?'J · Accept yard haul':roadNote(-s.x,s.z))||(rural&&-s.x>=4800?'Tour complete · '+format(s.distance):rural&&stretch(-s.x)<45?'Speed hump · 15 km/h':s.limited&&s.gear<0?'Hitch limit · Shift to D and pull forward':''))
}
function setHidden(node,hidden){if(node.hidden!==hidden)node.hidden=hidden}
function hudText(id,value){
  const node=el(id),text=String(value)
  if(node.textContent!==text)node.textContent=text
}
canvas.onwebglcontextlost=()=>{renderer.setAnimationLoop(null);el('status').textContent='Graphics lost · Reload the page'}
let nextHud=0
function frame(now){
  if(paused&&drawn>=0)return
  drawn=now
  const raw=input.read()
  let keys=raw
  if(!paused&&last)bank+=Math.min(config.maxFrame,(now-last)/1000)
  last=now
  while(bank>=config.step){
    Object.assign(prev,s)
    const cross=crossing(s,config.step,cars)
    advance(cars,-s.x,bodies(s),config.step,cross)
    const toGo=end+s.x
    const braking=railwayStop(s,cross)||toGo<1+s.speed*s.speed/5&&s.speed>0
    keys=pedal.tick(s,raw,config.step,braking||s.off||!run.fuel)
    const controls={...keys,ghatAssist:assist.checked,gas:keys.gas&&!s.off&&run.fuel>0,brake:s.off||keys.brake||braking||!run.fuel,rain:run.rain&&!inTunnel(-s.x)?run.rain:0}
    s.wetRoad=run.rain===2
    tripTick(job,s,config.step)
    const hit=driveTick(s,prev,controls,barriers,cars)
    const ticket=patrol(s,prev,run)
    if(ticket){tell(ticket);checkpoint()}
    const receipt=updateTrip(run,s,prev,controls)
    if(job.phase==='delivery'&&(prev.health??100)>(s.health??100)&&!hit){
      const shock=(prev.health??100)-s.health
      job.penalty=Math.min(config.delivery.reward,job.penalty+shock*6)
    }
    if(receipt){tell(receipt);checkpoint()}
    if(-s.x>=end-1.1&&s.speed>=0){
      s.speed=0
      if(!finished){
        nextHud=0
        finished=true
        mode('pause')
        bank=config.step
      }
    }
    camera.advance(s)
    const message=updateJob(job,s,hit)
    if(hit)s.health=Math.max(0,(s.health??100)-Math.min(15,hit.speed*.75))
    if(job.receipt!=null){run.wallet+=job.receipt;delete job.receipt;delete job.order}
    if(message){
      tell(message)
      loaded=s.mass>config.truck.tare
      checkpoint()
    }
    if(hit)sound.hit(hit.speed)
    if(hit?.broken)tell(hit.kind+' knocked down')
    rolling.step(prev,s)
    roll+=(s.distance-prev.distance)*(s.gear<0?-1:1)/config.truck.radius
    walkTime+=config.step
    bank-=config.step
  }
  if(!paused&&now-lastSave>=config.saveMs)checkpoint()
  render(bank/config.step,keys)
  if(photo?.capture){
    photo.capture=false
    const shot=document.createElement('canvas')
    shot.width=canvas.width;shot.height=canvas.height
    const g=shot.getContext('2d')
    g.drawImage(canvas,0,0)
    if(!el('rain').hidden)g.drawImage(el('rain'),0,0,shot.width,shot.height)
    shot.toBlob(blob=>{
      if(!blob)return
      const a=document.createElement('a')
      a.href=URL.createObjectURL(blob);a.download='Longhaul-'+Date.now()+'.png'
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    })
  }
  if(paused)return
  if(!start){start=now;count=0}
  if(now-start>=config.sampleMs){
    const rate=count*1000/(now-start)
    samples[seconds++%samples.length]=rate
    hudText('fps',Math.round(rate))
    if(preference==='Auto'&&!document.hidden){
      const target=Math.max(Number(resolution.value)?1:0,tune(currentLevel(),rate,seconds,s.speed!==0))
      if(target!==currentLevel())setTimeout(()=>{
        if(paused||preference!=='Auto'||document.hidden)return
        if(applyLevel(target)){
          last=0
          tell('Auto · '+preset+' · '+el('size').textContent)
        }
      },0)
    }
    start=now;count=0
  }
  count++
}
const saved=readSave()
el('continueDrive').hidden=!saved
if(saved&&!selection.has('city'))restore(saved)
await window.boot?.(91,'Preparing cab')
renderer.setAnimationLoop(frame)
if(window.boot)await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
