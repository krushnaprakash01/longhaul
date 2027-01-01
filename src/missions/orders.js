import {mountainAt,onSpur,pavement} from '../world/network.js'
import {config} from '../config.js'
import {ghat,branch,centre,local,next,city,sector,starts,tangent,inTunnel,onDirt,gravel,rural} from '../world/route.js'
export function contract(i,id){
  const order=config.orders[id]
  if(!order)return null
  const target=starts[i]+340,dest=next(target)+340
  const km=config.route.metres[i]/1000
  return {...order,target,dest,place:city(dest),fee:Math.round(order.rate*km+450),seconds:Math.ceil(600+km*90)}
}
export function marshal(job,s){
  const u=job.target,z=branch(u)-config.delivery.offset,a=tangent(branch,u)
  s.parked={x:-u,z,yaw:a}
  s.x=-u-9;s.z=branch(u+9)-config.delivery.offset;s.yaw=s.tail=a
  s.mass=config.truck.tare-5200;s.speed=0;s.gear=1;s.cold=job.order.cold
  job.backed=false
}
export function startOrder(job,s,i,id){
  const order=contract(i,id)
  if(!order||rural||job.phase!=='free'||s.speed)return false
  Object.assign(job,{order,route:'',phase:'pickup',target:order.target,penalty:0,contact:false})
  marshal(job,s)
  return true
}
function delta(a,b){return Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))}
export function hitchHint(job,s,attach=false){
  const p=s.parked
  if(!p)return 'Trailer connected'
  const d=p.x-s.x,l=s.z-p.z
  if(d>1.1||d< -1.1)return (d>0?'Reverse ':'Forward ')+Math.abs(d).toFixed(1)+' m · '+(d>0?'R then W':'Drive')
  if(Math.abs(l)>.65)return (l>0?'Move right ':'Move left ')+Math.abs(l).toFixed(1)+' m'
  if(delta(s.yaw,p.yaw)>.18)return 'Straighten the tractor'
  if(!job.backed)return 'Reverse under the kingpin'
  if(s.speed)return 'Brake to a stop'
  if(!attach)return 'K · Couple trailer'
  s.x=p.x;s.z=p.z;s.tail=p.yaw;s.parked=null;s.gear=1;s.shift=0
  job.phase='delivery';job.target=job.order.dest;s.mass=config.truck.tare+config.truck.payload
  return 'Coupled · Drive forward · '+job.order.place
}
export function parkedStraight(s){
  const u=-s.x
  return Math.abs(s.z-branch(u)+config.delivery.offset)<1.5&&delta(s.tail,tangent(branch,u))<.14&&delta(s.yaw,s.tail)<.22
}
export const clockText=t=>Math.floor(t/60)+'m '+String(Math.floor(t%60)).padStart(2,'0')+'s'
export function tripTick(job,s,dt){
  if(s.parked&&s.speed<-.01)job.backed=true
  if(job.order&&job.phase!=='free')job.order.seconds=Math.max(0,job.order.seconds-dt)
  s.fatigue=Math.min(100,(s.fatigue||0)+Math.abs(s.speed)*dt/1800)
  if(!s.off&&s.fan)s.fanAngle=((s.fanAngle||0)+dt*8)%(2*Math.PI)
  s.flash=!!s.signal&&Math.floor((s.signalTime=(s.signalTime||0)+dt)*2.4)%2===0
}
export function speedLimit(s){
  const u=-s.x
  if(onSpur(u,s.z))return mountainAt(u)?30:{rough:25,mud:20,paved:40}[pavement(u)]
  if(ghat(u))return 40
  if(!rural&&sector(u)!==13&&local(u)>=4980&&local(u)<5400)return 40
  if(inTunnel(u))return 50
  if(rural||onDirt(u,s.z)||gravel(u))return 30
  if(Math.abs(s.z-centre(u))>10&&local(u)<560)return 20
  return local(u)<(sector(u)===0?1080:440)?40:80
}

