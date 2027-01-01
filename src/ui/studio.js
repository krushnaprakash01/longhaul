import {config} from '../config.js'
import {graph} from '../world/network.js'
import {format} from '../world/route.js'

// Opt-in only. Keep the existing menu's controls as the source of truth.
export function studio(){
  const el=id=>document.getElementById(id)
  document.body.classList.add('studio')
  const home=el('home')
  home.insertAdjacentHTML('beforeend',`
    <div id="identity"><div class="monogram" aria-hidden="true"><i></i><i></i><i></i></div><span>LONGHAUL</span></div>
    <div id="fleetPick"><button id="prevRig" aria-label="Previous truck">‹</button><button id="rigPick" aria-haspopup="dialog"></button><button id="nextRig" aria-label="Next truck">›</button></div>
    <div id="tripPick"><button id="tourPick">Route</button><button id="originPick">Start city</button><button id="waypointPick">Free drive from</button></div>
    <div id="launchRow"></div>
    <div id="commandGuide">WASD <span>Drive</span> C <span>Camera</span> P <span>Pause</span></div>
    <dialog id="catalog" aria-labelledby="catalogTitle"><div class="catalogHead"><h2 id="catalogTitle"></h2><button id="dismissPick" aria-label="Close">×</button></div><div id="pickGrid"></div></dialog>`)
  for(const id of ['drive','delivery'])el('launchRow').append(el(id))
  const dialog=el('catalog'),grid=el('pickGrid')
  el('dismissPick').onclick=()=>dialog.close()
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
  const labels={tour:'Route',origin:'Start city',waypoint:'Free drive from',rig:'Truck'}
  const hints=['Company depot','Food & rest','Speed check','Level crossing','Steep grades','Farm access','Three lanes each way','Freight exit','J · Yard job','Rain & mud','Two lanes']
  function targetCity(i,city){
    if(i===5)return city
    if((i===4||i===10)&&!config.india.ghats.includes(city)||i&&city===13)city=7
    if(i===6&&!graph.byLeg[city][0]?.express)return 2
    if(i===9&&graph.byLeg[city][0]?.kind==='mill')return 1
    return city
  }
  function describe(key,i){
    if(key==='rig'){
      const r=config.rigs[i]
      return r.torque.toLocaleString('en-IN')+' Nm · '+(r.tare/1000).toFixed(1)+' t'
    }
    if(key==='tour')return i?'Gravel & village lanes':'14 cities · Freight'
    if(key==='origin')return '→ '+config.route.cities[(i+1)%14]+' · '+format(config.route.metres[i])
    const c=targetCity(i,el('origin').selectedIndex)
    return hints[i]+(c!==el('origin').selectedIndex?' · '+config.route.cities[c]:'')
  }
  function title(key,i){
    return el(key).options[i].text
  }
  function render(){
    for(const key of Object.keys(labels)){
      const i=el(key).selectedIndex,button=el(key+'Pick')
      const tag=document.createElement('small'),value=document.createElement('strong')
      tag.textContent=key==='rig'?describe(key,i):labels[key]
      value.textContent=title(key,i)
      if(key==='waypoint'){
        const city=targetCity(i,el('origin').selectedIndex)
        if(city!==el('origin').selectedIndex)tag.textContent='Free drive · '+config.route.cities[city]
      }
      button.hidden=el('tour').selectedIndex===1&&(key==='origin'||key==='waypoint')
      button.replaceChildren(tag,value)
      button.setAttribute('aria-haspopup','dialog')
    }
  }
  function choose(key,i){
    const control=el(key)
    control.selectedIndex=(i+control.length)%control.length
    control.dispatchEvent(new Event('change',{bubbles:true}))
    render()
  }
  for(const key of Object.keys(labels)){
    el(key+'Pick').onclick=()=>{
      el('orders').open=false
      el('catalogTitle').textContent=labels[key]
      grid.replaceChildren()
      for(let i=0;i<el(key).length;i++){
        const tile=document.createElement('button'),note=document.createElement('small')
        tile.textContent=title(key,i)
        note.textContent=describe(key,i)
        tile.append(note);tile.setAttribute('aria-pressed',String(el(key).selectedIndex===i))
        tile.onclick=()=>{choose(key,i);dialog.close()}
        grid.append(tile)
      }
      dialog.showModal()
      grid.querySelector('[aria-pressed=true]')?.focus()
    }
  }
  el('prevRig').onclick=()=>choose('rig',el('rig').selectedIndex-1)
  el('nextRig').onclick=()=>choose('rig',el('rig').selectedIndex+1)
  el('preferencesOpen').addEventListener('click',()=>{el('orders').open=false;el('back').focus()})
  el('back').addEventListener('click',()=>el('preferencesOpen').focus())
  new MutationObserver(()=>{if(!home.hidden)render()}).observe(home,{attributes:true,attributeFilter:['hidden']})
  render()
}
