import {onSpur,pavement} from './world/network.js'
import {config} from './config.js'
import {rural,branch,centre,sector,local,start,starts,grade,onDirt,gravel,inTunnel} from './world/route.js'
const r=config.services
export function trip(saved){
  const d={fuel:r.initial,wallet:r.cash,tag:r.balance,paid:-1,tolls:0,spent:0,rain:0,wiper:0}
  if(saved&&Object.keys(d).every(k=>Number.isFinite(saved[k]))&&saved.fuel>=0&&saved.fuel<=r.capacity&&
    [0,1,2].includes(saved.rain)&&[0,1,2,3].includes(saved.wiper))Object.assign(d,saved)
  return d
}
// A forecourt next to each freight depot and additional roadside stops on long legs.
export function station(u){
  if(rural)return null
  const t=local(u),i=sector(u)
  const at=t<900?r.depot:r.first+Math.round((t-r.first)/r.interval)*r.interval
  if(Math.abs(t-at)>450||at>starts[i+1]-starts[i]-300||at!==r.depot&&i===starts.length-2)return null
  const depot=at===r.depot
  return {u:start(u)+at,road:depot?branch:centre,offset:depot?-13:-10,depot}
}
export function atPump(s){
  const u=-s.x,p=station(u)
  return !!p&&Math.abs(p.u-u)<=12&&Math.abs(s.z-p.road(u)-p.offset)<=2.85
}
export function toll(u){
  if(rural)return -1
  const t=local(u),first=sector(u)===0?1120:r.plaza
  const at=first+Math.max(0,Math.round((t-first)/r.tollInterval))*r.tollInterval
  return at<starts[sector(u)+1]-500?start(u)+at:-1
}
export const tankFull=d=>d.fuel>=r.capacity-.05
export function fill(d,s){
  if(s.speed!==0)return 'Stop before refuelling'
  const help=!atPump(s)
  if(help&&d.fuel>0){
    if(rural)return 'Fuel stops are on the Maharashtra route'
    const u=-s.x,t=local(u),i=sector(u)
    const side=r.first+Math.max(0,Math.ceil((t-r.first)/r.interval))*r.interval
    const next=t<=r.depot+12?r.depot:i!==starts.length-2&&side<starts[i+1]-starts[i]-300?side:starts[i+1]-starts[i]+r.depot
    return 'Diesel ↗ '+(Math.max(0,next-t)/1000).toFixed(2)+' km · Stop in green bay'
  }
  if(tankFull(d))return 'Tank full'
  const price=help?r.price*2:r.price
  const litres=Math.min(help?15:r.capacity-d.fuel,Math.floor(d.wallet/price))
  if(litres<.01)return d.wallet<price?'Insufficient funds':'Tank full'
  const cost=Math.ceil(litres*price)
  d.fuel=Math.min(r.capacity,d.fuel+litres)
  d.wallet-=cost;d.spent+=cost
  return (help?'Roadside diesel':'Diesel')+' +'+litres.toFixed(1)+' L · ₹'+cost
}
export function topUp(d){
  if(d.wallet<r.reload)return 'Insufficient funds'
  d.wallet-=r.reload;d.tag+=r.reload
  return 'FASTag +₹'+r.reload+' · ₹'+d.tag+' left'
}
export function updateTrip(d,s,prev,keys){
  const u=-s.x,ds=Math.max(0,s.distance-prev.distance)
  if(d.fuel>0&&!s.off){
    if(ds&&s.speed>7&&onSpur(u,s.z)&&pavement(u)!=='paved'){
      const excess=Math.max(0,s.speed-7)
      s.health=Math.max(0,(s.health??100)-ds*excess*.00024)
    }
    const load=Math.max(0,(s.mass-config.truck.tare)/config.truck.payload)
    const lkm=.205+.102*load+.055*Number(!!keys.gas&&!keys.brake)+.00012*s.speed**2+
      .12*(onDirt(u,s.z)||gravel(u)||onSpur(u,s.z)&&pavement(u)==='mud')+.012*d.rain+Math.max(-.09,grade(u)*3.5)
    d.fuel=Math.max(0,d.fuel-ds*lkm/1000-r.idle*config.step/3600)
    if(!d.fuel)return 'Out of diesel · Stop for assistance'
  }
  const gate=toll(u)
  if(gate<0||gate===d.paid||-prev.x>=gate||u<gate||Math.abs(s.z-centre(u)-1.9)>5.6)return ''
  d.paid=gate
  const cash=d.tag<r.fee,fee=cash?r.fee*2:r.fee
  if(cash)d.wallet-=fee
  else d.tag-=fee
  d.tolls++
  return (cash?'Cash toll':'FASTag')+' −₹'+fee+' · ₹'+(cash?d.wallet:d.tag)+' left'
}
export function guidance(d,s){
  if(d.fuel===0&&!atPump(s))return 'Empty · Stop and use F / Roadside diesel'
  const u=-s.x,t=local(u),p=station(u),gate=toll(u)
  if(p&&atPump(s))return tankFull(d)?(s.speed?'':'Tank full'):s.speed?'Stop here for diesel':'F · Fill diesel · ₹'+r.price+'/L'
  if(p&&p.u-u>14&&p.u-u<(p.depot?330:210))return 'Diesel ↗ '+Math.ceil(p.u-u)+' m · '+(p.depot?'Depot exit':'Right shoulder')
  if(gate>0&&gate>u&&gate-u<105&&gate!==d.paid)return (d.tag<r.fee?'Cash toll · ₹'+2*r.fee:'FASTag · ₹'+r.fee)+' · Keep moving'
  if(d.fuel<r.low&&t%400<50&&!inTunnel(u))return 'Low diesel · '+d.fuel.toFixed(1)+' L'
  return ''
}
