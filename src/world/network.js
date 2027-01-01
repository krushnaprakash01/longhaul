import {start,distance,workZone,dirtPath} from './route.js'
import {starts,sector,centre,local,rural,city,next,format,ghat} from './route.js'

// Split and merge nodes share the existing station axis so a trailer can
// straddle a ramp without changing coordinates or teleporting traffic.
const nodes=new Map(),links=[],byLeg=[]
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const expressLegs=[0,1,2,8,9,11]
const scrub=[0,1,2,3,4,5,6,10,11]
function node(id,leg,t){
  nodes.set(id,{id,leg,t,out:[]})
  return id
}
function connect(a,b,kind){
  const edge={a,b,kind}
  nodes.get(a).out.push(edge);links.push(edge)
  return edge
}
const feeders=[]
const depots=starts.slice(0,-1).map((_,i)=>node('city'+i,i,0))
for(let i=0;i<depots.length;i++){
  const span=starts[i+1]-starts[i],leg=byLeg[i]=[]
  let prior=depots[i]
  if(i===0||i===1){
    const from=6000,to=9400
    const split=node('town'+i+'S',i,from),merge=node('town'+i+'M',i,to)
    const town=node('town'+i,i,7700)
    connect(prior,split,'approach')
    const main=connect(split,merge,'state')
    const alternate=connect(split,town,'village')
    connect(town,merge,'village')
    feeders[i]={from,to,kind:'farm',town:i?'Murtizapur':'Paras',marathi:i?'मूर्तिजापूर':'पारस',closed:i===1,main,alternate,phase:i,width:75,dry:true}
    prior=merge
  }
  if(i!==13)for(let from=12000,j=0;from+4800<span-1200;from+=20000,j++){
    const to=Math.min(from+14000+(i+j)%3*800,span-1200)
    const key=i+'-'+j,split=node(key+'S',i,from),merge=node(key+'M',i,to)
    const express=expressLegs.includes(i)
    const kind=(i+j)%3===0?'mill':(i+j)%3===1?'farm':'quarry'
    connect(prior,split,'highway')
    const mountain=[7,8,12].includes(i)
    const main=connect(split,merge,express?'express':'state')
    const alternate=connect(split,merge,kind)
    leg.push({from,to,express,mountain,kind,main,alternate,phase:i*9+j,width:68+(i*13+j*17)%36,dry:scrub.includes(i)})
    prior=merge
  }
  connect(prior,depots[(i+1)%depots.length],'highway')
}
export const graph={nodes,links,byLeg,feeders}
export function linkAt(u,margin=0){
  if(rural)return null
  const t=local(u)
  const f=feeders[sector(u)]
  if(f&&t>=f.from-margin&&t<f.to+margin)return f
  const r=byLeg[sector(u)][Math.floor((t+margin-12000)/20000)]
  return r&&t>=r.from-margin&&t<r.to+margin?r:null
}
export function widening(u){
  const r=linkAt(u)
  if(!r?.express)return 0
  const t=local(u)
  return 3.8*smooth(Math.min(t-r.from,r.to-t)/220)
}
// Survey each expressway bypass once, cutting across long bends while
// reserving a separate corridor outside the outer shoulder.
function survey(r,u){
  const base=start(u)+r.from,length=r.to-r.from,n=length/40
  const stations=new Float64Array(n+1)
  for(let j=0;j<=n;j++){
    const at=base+40*j,mid=centre(at)
    let avg=0
    for(let i=-5;i<=5;i++)avg+=centre(at+i*100)*(6-Math.abs(i))/36
    stations[j]=Math.min(mid-62,avg-104)
  }
  for(let pass=0;pass<8;pass++)for(let j=1;j<n;j++)
    stations[j]=Math.min(centre(base+40*j)-60,(stations[j-1]+2*stations[j]+stations[j+1])/4)
  r.points=stations
  let main=0,alternative=0,last=centre(base),side=last
  for(let i=4;i<=length;i+=4){
    const z=centre(base+i),b=shortcut(r,i,z)
    main+=Math.hypot(4,z-last);alternative+=Math.hypot(4,b-side)
    last=z;side=b
  }
  r.saving=Math.floor(main-alternative)
  r.main.metres=main;r.alternate.metres=alternative
}
function shortcut(r,t,z){
  const pts=r.points,n=pts.length-1,f=t/40,j=Math.floor(f),x=f-j
  if(j>=n)return z
  const a=pts[Math.max(0,j-1)],b=pts[j],c=pts[j+1],d=pts[Math.min(n,j+2)]
  const path=b+.5*x*(c-a+x*(2*a-5*b+4*c-d+x*(3*(b-c)+d-a)))
  return z+(path-z)*smooth(Math.min(t,r.to-r.from-t)/880)
}
export function routeSaving(u){
  const r=linkAt(u,320)
  if(!r?.express)return 0
  if(!r.points)survey(r,u)
  return Math.max(0,r.saving)
}
export function spur(u){
  const r=linkAt(u),z=centre(u)
  if(!r)return z
  const t=local(u)-r.from,remaining=r.to-r.from-t
  if(r.express){
    if(!r.points)survey(r,u)
    return shortcut(r,t,z)
  }
  const transition=smooth(Math.min(t,remaining)/660)
  const switchback=r.mountain&&t>1600&&t<3600?13*Math.sin((t-1600)*Math.PI/125)*Math.sin((t-1600)*Math.PI/2000)**2:0
  const winding=switchback+14*Math.sin(t*.006+r.phase)+6*Math.sin(t*.012)+2*Math.sin(t*.023)
  return z-transition*(r.width+winding)
}
export function onSpur(u,z){
  return !!linkAt(u)&&z<centre(u)-4.4&&Math.abs(z-spur(u))<5.2
}
export function mountainAt(u){
  const link=linkAt(u)
  if(!link?.mountain)return false
  const t=local(u)-link.from
  return t>=1600&&t<3600
}
export function spurHeight(u){
  if(!mountainAt(u))return 0
  const t=local(u)-linkAt(u).from-1600
  return 16*(1-Math.cos(t*Math.PI/1000))+1.5*(1-Math.cos(t*Math.PI/250))
}
export function surfaceLevel(u,z){
  return mountainAt(u)&&Math.abs(z-spur(u))<6?spurHeight(u):0
}
export function pavement(u){
  const r=linkAt(u)
  if(!r)return 'paved'
  const t=local(u)-r.from
  if(r.town)return t>800&&t<1420?'rough':t>1960&&t<2600?'mud':'paved'
  if(t<800||r.to-local(u)<800)return 'paved'
  if(r.express&&t%2400>=540&&t%2400<1120)return 'mud'
  if(r.mountain&&t>=1600&&t<3600)return t>2320&&t<2580?"rough":"paved"
  const p=t%2400
  if(p<540)return r.kind==='quarry'?'mud':'rough'
  if(p<1240&&r.kind!=='mill')return 'mud'
  return 'paved'
}
export function pitsAt(u){
  const p=Math.floor(local(u)/64)*64
  return [p+12,p+32,p+52]
}
export function pitSide(t){return (Math.floor(t/4)%7-3)*.67}
export function rutHeight(u,z,surface){
  const t=local(u),lateral=z-spur(u)
  if(surface==='mud'){
    const rut=Math.abs(Math.abs(lateral)-1.58-.98*Math.sign(Math.abs(lateral)-1.58))
    const wet=Math.max(0,1-rut*2.45)
    return .013*Math.sin(1.75*t+lateral)+.011*Math.sin(.83*t-lateral*2)-wet*(.021+.011*Math.sin(t*.13))
  }
  if(surface!=='rough')return 0
  const p=t%64,at=p<22?12:p<42?32:52
  const seed=t-p+at,x=p-at,y=lateral-pitSide(seed)-.16*Math.sin(x*3)
  return .005*Math.sin(t*1.85)-(.038+.026*Math.cos(seed*.19))*Math.max(0,1-(x/(1.33+.28*Math.sin(seed)))**2-(y/.77)**2)
}
export const yardNames={mill:'Cotton mill',farm:'Farm co-op',quarry:'Stone quarry'}
export function nextYard(u,z){
  const r=linkAt(u)
  if(!r||r.town||!onSpur(u,z)&&!scaleHere(u,z))return null
  const t=local(u),first=r.from+1440
  const at=first+2400*Math.max(0,Math.ceil((t-10-first)/2400))
  if(at+2400>=r.to-820)return null
  return start(u)+at
}
export function closure(u){
  const r=linkAt(u)
  return !!r?.closed
}
export function preferLink(job,u,z,r=linkAt(u,360)){
  if(!r||local(u)>=r.to)return false
  if(r.closed)return true
  if(local(u)<r.from+160)return onSpur(u,z)||!!job.preferSpur&&routeSaving(u)>0
  return onSpur(u,z)||scaleHere(u,z)
}
// Cache cumulative lateral route length on company links; update the
// remainder as the driver commits to either road at the split.
export function itinerary(job,s){
  const u=-s.x,base=start(u),t=local(u)
  const edge=linkAt(u,360),zone=workZone(u)
  const use=preferLink(job,u,s.z,edge)
  let left=distance(u,job.target),slow=0,via=''
  const diversion=zone&&t<zone[1]&&job.target>base+zone[1]
  if(diversion||use){
    const from=diversion?zone[0]:edge.from,to=diversion?zone[1]:edge.to
    const road=diversion?dirtPath:spur
    const record=diversion?zone:edge
    if(!record.arc){
      const arc=new Float64Array((to-from)/4+1)
      let z=road(base+from)
      for(let j=1;j<arc.length;j++){
        const y=road(base+from+4*j)
        arc[j]=arc[j-1]+Math.hypot(4,y-z);z=y
      }
      record.arc=arc
    }
    const a=record.arc,q=Math.max(0,Math.min(a.length-1,(t-from)/4)),k=Math.floor(q)
    slow=a.at(-1)-a[k]-(q-k)*((a[k+1]??a[k])-a[k])
    left+=slow-distance(base+Math.max(t,from),base+to)
    via=diversion||edge.closed?'Diversion':edge.town||'Back road'
  }
  const minutes=Math.ceil((Math.max(0,left-slow)/17+slow/(s.wetRoad?6:8))/60)
  return (via?via+' · ':'')+format(Math.max(0,left))+' · ~'+minutes+' min'
}
export function scaleHere(u,z){
  const r=linkAt(u)
  return !!r&&!r.town&&r.to-local(u)>820&&Math.abs((local(u)-r.from)%2400-1440)<=12&&Math.abs(z-spur(u)+7.5)<2.35
}
export function roadNote(u,z){
  const r=linkAt(u,320)
  if(!r)return ''
  const t=local(u)
  if(r.town&&t<r.from+220)return (r.closed?'Roadworks · Detour ↗ ':'Village exit ↗ ')+r.town
  if(r.town&&onSpur(u,z))return r.town+' · 30 km/h · Merge in '+format(r.to-t)
  if(t<r.from&&routeSaving(u)>0)return 'Dirt shortcut ↗ · '+routeSaving(u)+' m shorter · Reduced grip'
  if(t<r.from)return (r.express?'Expressway':'State highway')+' · '+yardNames[r.kind]+' exit in '+format(r.from-t)
  if(t>=r.to)return ''
  if(scaleHere(u,z))return 'Weighbridge · Stop for gross weight'
  if(onSpur(u,z)){
    if(mountainAt(u))return 'Narrow pass · '+(spurHeight(u+1)>spurHeight(u)?'Climb':'Descent')+' · 30 km/h'
    if(t>r.to-680)return 'Merge left · Check mirrors'
    return yardNames[r.kind]+' · '+({rough:'Potholes · 25',mud:'Loose surface · 20',paved:'Two lanes · 40'})[pavement(u)]+' km/h'
  }
  if(t<r.from+160)return 'Bear right for '+yardNames[r.kind]+' · Through traffic keep left'
  if(t>r.to-340)return 'Merge ahead · Keep left'
  return (r.express?'Samruddhi Mahamarg':'State highway')+' · '+city(next(u))
}
