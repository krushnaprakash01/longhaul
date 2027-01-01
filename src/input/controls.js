import {changeDirection} from '../sim/drive.js'

// Simulation time, independent of display refresh and pointer pressure.
export function reversePedal(){
  let delay=0, backing=false, stopping=false
  function reset(){delay=0;backing=stopping=false}
  function tick(s,input,dt,blocked=false){
    const held=input.pedal&&!input.gas&&!input.otherBrake&&!blocked
    if(backing&&(!held||s.hold>0||s.limited))stopping=true
    if(backing&&s.gear>0)reset()
    if(!backing){
      delay=held&&s.speed===0&&s.gear>0&&!s.hold&&!s.limited?delay+dt:0
      if(delay<.65||!changeDirection(s))return input
      backing=true
      delay=0
    }
    if(stopping&&s.speed===0){
      changeDirection(s)
      reset()
      return {...input,gas:false,brake:true}
    }
    return {...input,gas:!stopping,brake:stopping}
  }
  return {tick,reset,get active(){return backing},get waiting(){return delay>0}}
}

export function wheelDelta(previous,next){
  return Math.atan2(Math.sin(next-previous),Math.cos(next-previous))
}

export function controls(action){
  const held=new Map()
  const wheel=document.getElementById('steering'),more=document.getElementById('moreDrive')
  const tray=document.getElementById('driveTray')
  let drag=null,angle=0
  function rotate(value){
    angle=Math.max(-Math.PI,Math.min(Math.PI,value))
    wheel.style.setProperty('--angle',angle+'rad')
    wheel.setAttribute('aria-valuenow',Math.round(angle*100/Math.PI))
  }
  function release(){
    drag=null
    wheel.classList.remove('gripped')
    rotate(0)
  }
  wheel.onpointerdown=e=>{
    if(drag)return
    const r=wheel.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2
    wheel.setPointerCapture(e.pointerId)
    wheel.classList.add('gripped')
    drag={id:e.pointerId,x,y,r:r.width/2,a:Math.atan2(e.clientY-y,e.clientX-x),
      start:e.clientX,linear:Math.hypot(e.clientX-x,e.clientY-y)<r.width*.2}
  }
  wheel.onpointermove=e=>{
    if(e.pointerId!==drag?.id)return
    const x=e.clientX-drag.x,y=e.clientY-drag.y
    if(drag.linear)return rotate((e.clientX-drag.start)*Math.PI/drag.r)
    if(Math.hypot(x,y)<drag.r*.23){drag.a=null;return}
    const a=Math.atan2(y,x)
    if(drag.a!=null)rotate(angle+wheelDelta(drag.a,a))
    drag.a=a
  }
  wheel.onlostpointercapture=wheel.onpointerup=wheel.onpointercancel=e=>{if(e.pointerId===drag?.id)release()}
  function expand(open){
    tray.hidden=!open
    more.setAttribute('aria-expanded',String(open))
  }
  more.onclick=()=>expand(tray.hidden)
  tray.onclick=()=>expand(false)
  window.addEventListener('pointerdown',e=>{if(!tray.hidden&&!tray.contains(e.target)&&!more.contains(e.target))expand(false)})
  const bindings={KeyO:'stopHere',KeyM:'manual',KeyI:'engineBrake',BracketLeft:'shiftDown',BracketRight:'shiftUp',Minus:'shiftDown',Equal:'shiftUp',NumpadSubtract:'shiftDown',NumpadAdd:'shiftUp',KeyK:'couple',KeyE:'engine',KeyQ:'signalL',KeyX:'signalR',KeyU:'fan',KeyZ:'rest',KeyY:'weather',KeyB:'wiper',KeyF:'fuel',KeyH:'horn',Escape:'pause',KeyJ:'job',KeyN:'time',KeyV:'view',KeyL:'lights',KeyW:'gas',ArrowUp:'gas',KeyS:'brake',ArrowDown:'brake',Space:'brake',
    KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyR:'direction',KeyP:'pause',KeyT:'reset',KeyC:'view',KeyG:'load'}
  const buttons=[...document.querySelectorAll('[data-key]')]
  function read(){
    const down=new Set(held.values())
    for(const b of buttons)b.classList.toggle('held',down.has(b.dataset.key==="brake"?"pedal":b.dataset.key))
    const pedal=down.has('pedal'),otherBrake=down.has('brake')
    return {horn:down.has('horn'),gas:down.has('gas'),brake:otherBrake||pedal,pedal,otherBrake,
      turn:drag?-angle/Math.PI:Number(down.has('left'))-Number(down.has('right'))}
  }
  function press(id,k){
    if(['gas','brake','left','right','horn'].includes(k))held.set(id,k)
    else action(k)
  }
  window.addEventListener('keydown',e=>{
    if(e.target.closest?.('#catalog')||e.code==='Space'&&e.target.matches?.('summary,button')&&document.body.classList.contains('menuOpen'))return
    if(e.target.matches?.('input,select')&&document.body.classList.contains('menuOpen')&&e.code!=='Escape')return
    if(e.ctrlKey||e.altKey||e.metaKey||!bindings[e.code])return
    e.preventDefault()
    if(!e.repeat)press(e.code,bindings[e.code])
  })
  window.addEventListener('keyup',e=>held.delete(e.code))
  for(const b of buttons){
    if(['gas','brake','left','right','horn'].includes(b.dataset.key)){
      b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);held.set(e.pointerId,b.dataset.key==='brake'?'pedal':b.dataset.key)}
      b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>held.delete(e.pointerId)
    }else b.onclick=()=>action(b.dataset.key)
  }
  window.onblur=()=>action('hide')
  document.onvisibilitychange=()=>{if(document.hidden)action('hide')}
  return {read,clear(){held.clear();if(drag)release();expand(false)}}
}



