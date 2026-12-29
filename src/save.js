import {config} from './config.js'
import {cities,starts,journeyEnd} from './world/route.js'
import {spawn} from './sim/drive.js'
import {dispatch} from './missions/jobs.js'

const key='longhaul.journey.1'
const index=(value,n)=>Number.isInteger(value)&&value>=0&&value<n
function valid(sample,value){
  return Object.keys(sample).every(k=>typeof sample[k]==='number'?Number.isFinite(value[k]):typeof value[k]===typeof sample[k])
}
export function readSave(){
  try{
    const data=JSON.parse(localStorage.getItem(key))
    if(!data||data.version!==1||!index(data.start,cities.length)||!index(data.rig,config.rigs.length)||
       !index(data.camera,5)||!Object.hasOwn(config.times,data.period)||typeof data.rural!=='boolean')return
    const {s,job,cars}=data,end=data.rural?4800:journeyEnd(data.start)
    if(!valid(spawn(),s)||!valid(dispatch(),job)||!['pickup','delivery','free'].includes(job.phase)||
      !Number.isInteger(s.gear)||s.gear===0||s.gear< -1||s.gear>config.truck.ratios.length||
      Math.abs(s.speed)>config.truck.maxSpeed+.01||-s.x>end+1||-s.x< -starts.at(-1)||
      Math.abs(s.z)>10000||job.target>end+1||!Number.isFinite(data.roll+data.walkTime))return
    if(!Array.isArray(cars)||cars.length!==config.traffic.perLane*(data.rural?2:4)||
      !cars.every(c=>[c.u,c.z,c.speed,c.c,c.s,c.a,c.b,c.dir,c.lane,c.cruise].every(Number.isFinite)&&
        Math.abs(c.u+s.x)<config.traffic.range+500&&index(c.type,7)))return
    return data
  }catch{return}
}
export function writeSave(data){
  try{
    if(data)localStorage.setItem(key,JSON.stringify({...data,version:1}))
    else localStorage.removeItem(key)
    return true
  }catch{return false}
}
