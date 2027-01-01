export function controls(action){
  const held=new Map()
  const bindings={KeyO:'stopHere',KeyM:'manual',KeyI:'engineBrake',BracketLeft:'shiftDown',BracketRight:'shiftUp',Minus:'shiftDown',Equal:'shiftUp',NumpadSubtract:'shiftDown',NumpadAdd:'shiftUp',KeyK:'couple',KeyE:'engine',KeyQ:'signalL',KeyX:'signalR',KeyU:'fan',KeyZ:'rest',KeyY:'weather',KeyB:'wiper',KeyF:'fuel',KeyH:'horn',Escape:'pause',KeyJ:'job',KeyN:'time',KeyV:'view',KeyL:'lights',KeyW:'gas',ArrowUp:'gas',KeyS:'brake',ArrowDown:'brake',Space:'brake',
    KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyR:'direction',KeyP:'pause',KeyT:'reset',KeyC:'view',KeyG:'load'}
  const buttons=[...document.querySelectorAll('[data-key]')]
  function read(){
    const down=new Set(held.values())
    for(const b of buttons)b.classList.toggle('held',down.has(b.dataset.key))
    return {horn:down.has('horn'),gas:down.has('gas'),brake:down.has('brake'),turn:Number(down.has('left'))-Number(down.has('right'))}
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
      b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);press(e.pointerId,b.dataset.key)}
      b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>held.delete(e.pointerId)
    }else b.onclick=()=>action(b.dataset.key)
  }
  window.onblur=()=>action('hide')
  document.onvisibilitychange=()=>{if(document.hidden)action('hide')}
  return {read,clear:()=>held.clear()}
}



