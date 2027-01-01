import {closure,spur,widening} from '../world/network.js'
import {inTunnel,workZone,tracksAt,dirtPath,forkAt,corridor,sector,rural,stretch,gravel,centre,tangent,local} from '../world/route.js'
import {box,overlaps} from '../sim/contact.js'
import {config} from '../config.js'

const settings=config.traffic
const mix=[[2,5,0,4,3],[4,0,1,6,0],[6,1,4,0,2],[3,5,2,0,1]]
const limits=[27,27,21,13,17,11.4,16]
// Divert selected lane-zero vehicles only when created outside the view.
// Keep the shared lane queue through the merge.
function assignRoad(car,u){
  car.farm=false
  if(rural||car.dir<0)return
  const work=workZone(u)
  if(work){
    const t=local(u)
    if(t>=work[0]-90&&t<work[1]){
      car.farm=true;car.merge=u-t+work[1]
    }
    return
  }
  if(car.lane!==0)return
  const t=local(u)
  for(const [a,b] of tracksAt(u)){
    if(t>a-220&&t<b-135&&(car.van||Math.floor(t/128)%3===0)){
      car.farm=true
      car.merge=u-t+b
      return
    }
  }
}
export function laneShift(car,u){
  if(car.dir===1&&closure(u)){
    const t=local(u),f=Math.min(1,(t-6000)/400,(9400-t)/400)
    return -(car.lane===0?1.55:2.25)*f*f*(3-2*f)
  }
  if(!car.outer||car.farm)return 0
  return (car.lane===0?-1:1)*widening(u)
}
function place(car,u){
  const road=car.dir===1&&closure(u)?spur:car.farm?dirtPath:centre
  const shift=laneShift(car,u)
  const angle=shift?Math.atan(road(u+.5)-road(u-.5)+laneShift(car,u+.5)-laneShift(car,u-.5)):tangent(road,u)
  car.u=u;car.z=road(u)+car.lane+shift
  car.c=Math.cos(angle);car.s=Math.sin(angle)

}
export function fleet(origin=0,count=settings.perLane){
  const cars=[]
  for(const [laneIndex,lane] of (rural?[0,3.6]:[0,3.8,11.2,15]).entries()){
    const dir=laneIndex<(rural?1:2)?1:-1
    for(let i=0;i<count;i++){
      const u=origin+((settings.spacing[laneIndex]+i*2*settings.range/count+settings.range)%(2*settings.range)-settings.range)
      const type=rural?((i+laneIndex)%4===0?2:i%2):mix[laneIndex][i%5]
      const [length,width]=settings.dimensions[type],van=type===2
      const normal=(rural?11:settings.speeds[laneIndex])-(i%3)*1.1
      const cruise=Math.min(normal,limits[type])
      const car={...box(0,0,0,length,width,'Traffic'),type,dir,lane,van,cruise,outer:!rural&&(lane===0||lane===15)&&i%2===0,speed:!rural&&sector(u)===0&&local(u)<175?Math.min(11.1,cruise):cruise,braking:false}
      assignRoad(car,u)
      place(car,u)
      if(car.farm)car.speed=Math.min(10,car.cruise)
      car.last=u
      cars.push(car)
    }
  }
  indexLanes(cars)
  return cars
}
export function indexLanes(cars){
  const lanes=new Map()
  for(const car of cars){
    if(!lanes.has(car.lane))lanes.set(car.lane,[])
    lanes.get(car.lane).push(car)
  }
  Object.defineProperty(cars,'lanes',{value:lanes,configurable:true})
}
export function advance(cars,origin,truck,dt=config.step,cross=null){
  if(cars.lanes&&cars.some(c=>!cars.lanes.get(c.lane)?.includes(c)))indexLanes(cars)
  for(const body of truck){
    const angle=tangent(centre,body.u)
    body.offset=body.z-centre(body.u)
    body.span=Math.abs(body.s*Math.cos(angle)-body.c*Math.sin(angle))*body.a+body.b
  }
  for(const car of cars){
    const lane=cars.lanes?.get(car.lane)||cars
    if(car.farm&&car.u>=car.merge)car.farm=false
    if(!rural&&car.dir>0&&!car.farm){
      const zone=workZone(car.u)
      if(zone&&local(car.u)>=zone[0]-90&&local(car.u)<zone[1])assignRoad(car,car.u)
    }
    car.last=car.u
    let gap=Infinity
    if(cross?.red){
      const d=(cross.at-car.u)*car.dir
      if(d>7+car.a)gap=d-car.a-6
    }
    for(const other of lane){
      if(other.lane!==car.lane||other===car)continue
      const d=(other.u-car.u)*car.dir
      if(d>0)gap=Math.min(gap,d-car.a-other.a)
    }
    // Give an approaching rig room before its trailer sweeps across the merge.
    const cab=truck[0]
    if(!rural&&car.lane===0&&cab){
      const t=local(cab.u)
      const roads=tracksAt(cab.u),i=forkAt(t,roads)
      if(i>=0&&t>roads[i][1]-160&&cab.offset< -1.4&&car.u<cab.u-9)
        gap=Math.min(gap,cab.u-car.u-16)
      if(t>422&&t<553&&cab.z<centre(cab.u)-1.4&&car.u<cab.u-10)
        gap=Math.min(gap,cab.u-car.u-16)
    }
    for(const body of truck){
      const d=(body.u-car.u)*car.dir
      if(d<=0||d>110)continue
      if(Math.abs((car.dir===1&&closure(body.u)?body.z-spur(body.u):car.farm?body.z-dirtPath(body.u):body.offset)-car.lane-laneShift(car,body.u))<body.span+car.b+.22)gap=Math.min(gap,d-body.a-car.a)
    }
    let limit=car.dir===1&&closure(car.u)?Math.min(8,car.cruise):car.farm?Math.min(10,car.cruise):inTunnel(car.u,60)?Math.min(13.8,car.cruise):car.cruise
    if(!rural){
      const look=car.u+car.dir*75
      if((sector(look)===0&&local(look)<175)||(sector(car.u)===0&&local(car.u)<175))limit=Math.min(limit,11.1)
    }
    if(rural){
      const ahead=(46-stretch(car.u))*car.dir
      limit=Math.min(limit,gravel(car.u+car.dir*10)?7.5:10,Math.sqrt(13+5*Math.max(0,ahead-3)))
      if(ahead< -5)limit=gravel(car.u)?7.5:car.cruise
    }
    const target=Math.min(limit,Math.sqrt(2*4.2*Math.max(0,gap-5)))
    car.braking=target<car.speed-.03
    car.speed=Math.max(0,car.speed+Math.max(-7*dt,Math.min(2.3*dt,target-car.speed)))
    const next=car.u+car.dir*car.speed*dt*car.c
    if(Math.abs(next-origin)>settings.range){
      const entry=next-Math.sign(next-origin)*2*settings.range
      if(!lane.some(o=>o.lane===car.lane&&Math.abs(o.u-entry)<12)){
        assignRoad(car,entry)
        place(car,entry);car.last=entry;car.speed=car.farm?Math.min(10,car.cruise):car.cruise
      }
      continue
    }
    place(car,next)
    if(truck.some(body=>overlaps(car,body))||lane.some(o=>o!==car&&o.lane===car.lane&&overlaps(o,car))){
      place(car,car.last);car.speed=0;car.braking=true
    }
  }
}
