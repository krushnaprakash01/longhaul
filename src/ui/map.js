import {station,toll} from '../services.js'
import {jobRoad,localDistance} from '../missions/jobs.js'
import {settlement,waterway} from '../world/vidarbha.js'
import {workZone,inTunnel,tracksAt,corridor,dirtPath,onDirt,sector,local,remaining,rural,gravel,village,centre,branch,start,next,tangent,number,city,distance,format} from '../world/route.js'
import {config} from '../config.js'
export function navigatorMap(canvas){
  const c=canvas.getContext('2d')
  let nextFrame=0
  return (s,cars,job)=>{
    const now=performance.now()
    if(canvas.hidden||now<nextFrame)return
    nextFrame=now+1000/config.map.hz
    const scale=config.map.scale,u=-s.x
    c.setTransform(2,0,0,2,0,0)
    c.fillStyle='#112631';c.fillRect(0,0,186,152)
    c.fillStyle="#203844"
    for(let i=0;i<186;i+=23)for(let j=0;j<132;j+=23)c.fillRect(i,j,2,2)
    c.save()
    c.translate(93,109)
    c.scale(scale,scale)
    c.rotate(tangent(centre,u))
    const point=(v,z)=>[s.z-z,u-v]
    function stroke(fn,offset,width,color,from=u-200,to=u+360){
      c.beginPath()
      for(let v=from;v<=to;v+=4)c.lineTo(...point(v,fn(v)+offset))
      c.lineWidth=width;c.strokeStyle=color;c.stroke()
    }
    const ks=corridor(u),here=local(u),dirt=onDirt(u,s.z)
    const roads=tracksAt(u)
    const turn=!rural&&!dirt&&roads.find(([from])=>from+66>=here&&from-here<=210)
    if(!rural){
      const base=start(u)
      for(const [from,to] of roads){
        const a=Math.max(u-200,base+from),b=Math.min(u+360,base+to)
        if(b>a)stroke(dirtPath,0,8,'#e4a665',a,b)
      }
      if(ks)for(const [mid,r] of config.vidarbha.streams){
        if(Math.abs(here-mid)>380)continue
        const p=base+mid
        c.beginPath();c.moveTo(...point(p,centre(p)-370));c.lineTo(...point(p,centre(p)+370))
        c.strokeStyle='#296c87';c.lineWidth=2*r;c.stroke()
      }
    }
    if(rural)stroke(centre,1.8,8,gravel(u)?"#bc956c":"#809399");else for(const offset of [1.9,13.1])stroke(centre,offset,10,'#64798a')
    if(!rural){
      for(const [from,to] of roads){
        const a=Math.max(u-200,start(u)+from),b=Math.min(u+360,start(u)+to)
        if(b>a){
          if(workZone(u))stroke(centre,1.9,9,'#b64236',Math.max(a,start(u)+from+152),Math.min(b,start(u)+to-152))
          stroke(dirtPath,0,6,'#ffb247',a,b)
        }
      }
    }
    if(!rural&&sector(u)===0&&local(u)<350){
      const cross=start(u)+74
      c.beginPath()
      c.moveTo(...point(cross,centre(cross)-38));c.lineTo(...point(cross,centre(cross)+43))
      c.strokeStyle='#64798a';c.lineWidth=10;c.stroke()
    }
    const active=job.phase!=='free'
    if(!rural)for(let base=start(u-560);base<=u+360;base=next(base)){
      stroke(branch,0,9,'#64798a',base+120,base+560)
      const v=base+340,[x,y]=point(v,branch(v)-15)
      c.fillStyle='#395363';c.fillRect(x-12,y-35,29,70)
    }
    const accent=job.phase==='delivery'?'#5df1ce':'#ffb340'
    if(active){
      const take=v=>job.route?jobRoad(job,v):(dirt||workZone(v)&&local(v)>560)?dirtPath(v):Math.abs(job.target-v)<220||job.phase==="delivery"&&next(v)+340===job.target?branch(v):centre(v)
      stroke(take,0,6,accent,u-20,u+360)
      const [x,y]=point(job.target,jobRoad(job,job.target))
      c.strokeStyle=accent;c.lineWidth=4;c.strokeRect(x-7,y-16,14,32)
    }
    c.fillStyle='#e6edf2'
    for(const car of cars){
      const [x,y]=point(car.u,car.z)
      c.beginPath();c.arc(x,y,4,0,Math.PI*2);c.fill()
    }
    const fuel=station(u),gate=toll(u)
    function marker(at,z,label,colour){
      if(Math.abs(at-u)>320)return
      const [x,y]=point(at,z)
      c.fillStyle=colour;c.fillRect(x-16,y-16,32,32)
      c.fillStyle='white';c.textAlign='center';c.font='bold 24px Arial';c.fillText(label,x,y+8);c.textAlign='left'
    }
    if(!rural&&sector(u)!==13){
      const base=start(u)
      for(const [at,offset,text,col] of [[config.india.food,-12,'H','#967139'],[config.india.police,-6,'P','#3363be'],[config.india.rail,2,'X',(s.railTime||0)<23?'#c93b29':'#16835e']]){
        if(Math.abs(base+at-u)<320)marker(base+at,centre(base+at)+offset,text,col)
      }
    }
    if(fuel)marker(fuel.u,fuel.road(fuel.u)+fuel.offset,'D','#008c72')
    if(!rural&&gate>0)marker(gate,centre(gate)+1.9,'₹','#955426')
    c.rotate(-s.yaw)
    c.beginPath();c.moveTo(0,-24);c.lineTo(16,15);c.lineTo(0,8);c.lineTo(-16,15);c.closePath()
    c.lineWidth=4;c.strokeStyle='#081923';c.stroke();c.fillStyle='#ffad39';c.fill()
    c.restore()
    const exitStation=next(u-120)+120
    const delta=exitStation-u
    if(!rural&&delta<245){
      const exit=number(exitStation)
      c.fillStyle="#087158";c.fillRect(129,10,51,18)
      c.fillStyle="white";c.font="bold 11px system-ui";c.fillText("↗ "+exit,139,23)
    }
    c.fillStyle='#091823';c.fillRect(0,132,186,20)
    c.fillStyle='#dcebf6';c.font='bold 11px system-ui'
    const place=inTunnel(u)?'Tunnel':dirt&&!ks?workZone(u)?'Diversion':'Farm road':ks?(waterway(here)?'Bridge':settlement(here)?.[3]||(dirt?'Farm road':'Khamgaon')):null
    c.fillText(place??(rural?village(u):sector(u)===0&&local(u)<110?'Vatika Chowk':Math.abs(s.z-centre(u))>5&&Math.abs(s.z-branch(u))<6?'SERVICE':city(u)),9,146)
    c.textAlign='right'
    c.fillText(active&&job.route?format(job.target>=u?localDistance(job,u):u-job.target):turn?(turn[0]>here?'↗ '+format(turn[0]-here):'↗ DIRT'):dirt?'DIRT':rural?(u>=4800?"FINISH":format(remaining(u))):active?format(Math.abs(distance(u,job.target))):'EXIT '+number(exitStation),177,146)
    c.textAlign='left'
  }
}
