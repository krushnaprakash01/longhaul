import {hitchHint,parkedStraight} from './orders.js'
import {rural,onDirt,corridor,dirtPath,village,branch,centre,tangent,next,city,pickup,distance,format,local} from '../world/route.js'
import {config} from '../config.js'
import {spawn} from '../sim/drive.js'
const rules=config.delivery
export function dispatch(){
  return {phase:'free',target:0,earned:0,completed:0,penalty:0,contact:false}
}
export function accept(job,s){
  if(s.speed!==0||job.phase!=='free')return false
  const route=rural?'tour':onDirt(-s.x,s.z)?'farm':''
  const target=route?Math.round(-s.x)+config.localHaul.approach:pickup(-s.x)
  delete job.order
  Object.assign(job,{phase:'pickup',route,target,penalty:0,contact:false})
  s.mass=config.truck.tare
  return true
}
export function jobRoad(job,u){
  if(!job.route)return branch(u)-rules.offset
  return job.route==='farm'?dirtPath(u):centre(u)
}
export const bayWidth=job=>job.route?config.localHaul.halfWidth:rules.halfWidth
export function bayName(job){
  if(job.route==='tour')return village(job.target)
  if(job.route==='farm')return job.phase==='pickup'?'Farm gate':'Grain store'
  return nameOf(job.target)
}
export function localDistance(job,u){
  let total=0,z=jobRoad(job,u)
  const end=job.target
  for(let i=u;i<end;i+=4){
    const j=Math.min(i+4,end),nextZ=jobRoad(job,j)
    total+=Math.hypot(j-i,nextZ-z)
    z=nextZ
  }
  return total
}
export function nameOf(u){
  return city(u)
}
export function recover(job,loaded,current=0){
  const s=spawn(job.phase==='free'?loaded:job.phase==='delivery')
  if(job.phase!=='free'){
    const u=Math.min(current,job.target-(job.route?config.localHaul.approach:320))
    const road=job.route?v=>jobRoad(job,v):centre
    s.x=-u;s.z=road(u);s.yaw=s.tail=tangent(road,u)
  }
  job.contact=false
  return s
}
export function inZone(job,s){
  const u=-s.x
  return Math.abs(u-job.target)<=rules.halfLength&&Math.abs(s.z-jobRoad(job,u))<=bayWidth(job)
}
export function updateJob(job,s,hit){
  if(job.phase==='free')return ''
  if(hit){
    if(job.contact)return ''
    job.contact=true
    const charge=Math.min(rules.reward-job.penalty,rules.fine)
    job.penalty+=charge
    return hit.part+' hit '+hit.kind+' · −'+charge+' credits'
  }
  if(Math.abs(s.speed)>1)job.contact=false
  if(s.parked)return ''
  if(job.order&&job.phase==='delivery'&&(!parkedStraight(s)||Math.abs(job.target+s.x)>5))return ''
  if(s.speed!==0||!inZone(job,s))return ''
  if(job.phase==='pickup'){
    job.phase='delivery';job.target=job.route?job.target+config.localHaul.run:next(job.target)+340
    s.mass=config.truck.tare+config.truck.payload
    return 'Loaded '+config.truck.payload/1000+' t · '+(job.route?'Follow the teal route':'Rejoin MH')
  }
  const pay=rules.reward-job.penalty
  if(job.order)job.receipt=Math.round(job.order.fee*pay/rules.reward*(job.order.seconds>0?1:.75))
  job.completed++;job.earned+=pay;job.phase='free'
  s.mass=config.truck.tare
  return job.order?'Delivered · +₹'+job.receipt:'Delivered · +'+pay+' credits'
}
export function objective(job,s){
  if(job.phase==='free')return job.completed?'Delivered ×'+job.completed+' · '+job.earned+' credits':city(-s.x)+' → '+city(next(-s.x))
  if(s.parked)return hitchHint(job,s)
  const d=job.target+s.x
  if(job.order&&inZone(job,s))return Math.abs(d)>5?(d<0?'Back up ':'Forward ')+Math.abs(d).toFixed(1)+' m':parkedStraight(s)?'Brake to deliver':'Align trailer in teal bay'
  const label=job.phase==='pickup'?'Pickup':'Deliver'
  const place=bayName(job)
  if(d < -rules.halfLength)return 'Missed stop · '+place
  if(job.route){
    if(inZone(job,s))return 'Brake to a stop · '+place
    if(d<45)return 'Enter the marked bay · '+place
    return label+' · '+place+' · '+format(localDistance(job,-s.x))
  }
  if(d<145&&s.z>centre(-s.x)-5)return 'Missed exit · '+place
  if(inZone(job,s))return 'Brake to a stop · '+place
  if(d<75)return 'Enter the marked bay · '+place
  if(d<=275&&d>220)return 'Right exit in '+Math.ceil(d-220)+' m · '+place
  if(d<=220&&d>156)return 'Bear right · '+place
  if(job.phase==='delivery'&&local(-s.x)<580&&d>1000&&s.z<centre(-s.x)-2)return 'Rejoin MH · '+place
  return label+' · '+place+' · '+format(distance(-s.x,job.target))
}

