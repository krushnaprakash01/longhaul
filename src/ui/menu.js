export function menu(sound,preset,changeQuality,action){
  const el=id=>document.getElementById(id)
  let mode='home'
  const overlay=el('overlay')
  function show(page){
    if(page==='pause'&&mode!=='pause'){
      el('cabControls').open=false
      el('tripStats').open=false
    }
    el('homeCheck').hidden=true
    mode=page
    overlay.hidden=page==='drive'
    document.body.classList.toggle('menuOpen',!overlay.hidden)
    document.body.classList.toggle('atHome',page==='home')
    el('home').hidden=page!=='home'
    el('break').hidden=page!=='pause'
    el('preferences').hidden=true
    el('actions').hidden=false
    if(!overlay.hidden)overlay.scrollTop=0
  }
  for(const key of ['master','music','effects']){
    const slider=el(key)
    slider.value=sound.levels[key]
    slider.oninput=()=>{
      sound.set(key,+slider.value)
      el(key+'Value').textContent=slider.value+'%'
    }
    slider.oninput()
  }
  el('mute').checked=sound.levels.muted
  el('mute').onchange=()=>sound.set('muted',el('mute').checked)
  el('mapToggle').onchange=()=>{el('map').hidden=!el('mapToggle').checked}
  el('graphics').value=preset
  el('graphics').onchange=()=>{el('apply').hidden=el('graphics').value===preset}
  el('apply').onclick=()=>changeQuality(el('graphics').value)
  el('preferencesOpen').onclick=()=>{
    el('graphics').value=preset;el('apply').hidden=true
    el('actions').hidden=true;el('preferences').hidden=false
    overlay.scrollTop=0
  }
  el('back').onclick=()=>show(mode)
  for(const id of ['drive','delivery','resume','restart'])el(id).onclick=()=>action(id)
  el('returnHome').onclick=()=>{
    el('actions').hidden=true
    el('homeCheck').hidden=false
    el('homeNote').textContent='Continue saved drive restores the truck, job and money. No exit fee. Starting a new trip replaces the saved drive and cancels any unfinished job.'
  }
  el('noHub').onclick=()=>show(mode)
  el('yesHub').onclick=()=>action('returnHome')
  show(mode)
  return {show,quality(value){preset=value;el("graphics").value=value;el("apply").hidden=true},get mode(){return mode},back(){
    if(!el('homeCheck').hidden){show(mode);return true}
    if(!el('preferences').hidden){show(mode);return true}
    return false
  }}
}
// An adapter name is a local startup hint only. Never save or send it.
export function graphicsProfile(name='',phone=false){
  const gpu=name.toLowerCase()
  // 0 = reduced Low, 1 = Low, 2 = High, 3 = Ultra
  if(/swiftshader|llvmpipe|microsoft basic/.test(gpu))return [0,0]
  if(phone)return [0,/adreno.*(7[4-9]\d|8\d\d)|immortalis|apple gpu/.test(gpu)?2:1]
  if(/rtx\s*(30[89]0|[45]0[789]0)|rx\s*(6[89]00|7[89]00|9070)|apple m[2-9].*max/.test(gpu))return [3,3]
  if(/nvidia|geforce|quadro|radeon.*(rx\s*\d{3,4}|pro|[rm][579] )|arc.*[ab]\d{3}|apple m\d/.test(gpu))return [2,3]
  if(/intel.*(uhd|hd graphics)|vega [358] graphics/.test(gpu))return [1,1]
  return [1,2]
}
export function autoTuner(settings,ceiling){
  let slow=0,fast=0,limit=ceiling
  return (level,fps,seconds,moving=false)=>{
    if(seconds<=settings.warmup){slow=fast=0;return level}
    slow=fps<settings.slowFPS?slow+1:0
    fast=fps>=settings.fastFPS?fast+1:0
    if(level>0&&slow>=settings.slowSeconds){
      // A failed tier stays off for this session to avoid repeated shader rebuilds.
      slow=fast=0
      return limit=level-1
    }
    // Switching from Low to High rebuilds the WebGL context. Wait for a stop.
    if(level===1&&moving)return level
    if(level<limit&&fast>=settings.fastSeconds){slow=fast=0;return level+1}
    return level
  }
}
