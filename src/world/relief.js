import {linkAt,spur} from './network.js'
import * as T from '../../vendor/three.module.min.js'
import {centre,local,sector,rise,rural,tile,starts} from './route.js'
import {config} from '../config.js'

const clamp=x=>Math.min(1,Math.max(0,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const mix=(a,b,t)=>a+(b-a)*t
const wetness=[.28,.21,.43,.37,.52,.14,.26,1,.96,.63,.31,.3,.72,.29]
const widths=[0,1.5,2.6,3.7,5,7,9.5,13,17,22,30,42,57,76,98,125,154,184,220,258,304,351,417,508,627]
function hash(x,y){
  let h=Math.imul(x,374761393)^Math.imul(y,668265263)
  h=Math.imul(h^h>>>13,1274126177)
  return ((h^h>>>16)>>>0)/4294967296
}
function noise(x,z,n=0){
  const i=Math.floor(x),j=Math.floor(z),s=ease(x-i),t=ease(z-j)
  const a=n?i&(n-1):i,b=n?j&(n-1):j,c=n?(i+1)&(n-1):i+1,d=n?(j+1)&(n-1):j+1
  return mix(mix(hash(a,b),hash(c,b),s),mix(hash(a,d),hash(c,d),s),t)
}
// A tileable weathered stone and weathered soil microrelief atlas.
// Shallow shelves, weathering pits, fine gravel and darker mineral joints.
export function slopeMaterial(){
  const n=512,texels=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const f=(k,a=0,b=0)=>noise(x*k/n+a,y*k/n+b,k)
    const grit=f(64),warp=f(4),joint=Math.abs(f(8,warp*1.5,.4)-.5)
    const fracture=ease(joint*19),seam=ease(Math.abs(Math.sin((y/n*6+warp*.51+grit*.055)*Math.PI))*5)
    const beds=f(8,warp*.3,warp*.41)
    const split=ease(Math.abs(f(16,beds*.45,warp*.32)-.48)*14)
    const detail=clamp(.22*beds+.16*f(16)+.19*grit+.12*hash(x,y)+.11*fracture+.13*seam+.2*split-.12)
    texels.set([56+detail*198,81+detail*171,56+detail*198,255],(y*n+x)*4)
  }
  const map=new T.DataTexture(texels,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true
  const m=new T.MeshStandardMaterial({vertexColors:true,map,bumpMap:map,bumpScale:.23,roughnessMap:map,roughness:.97})
  m.name='Escarpment'
  return m
}
const vegetation=new T.Color(0x456635),scrub=new T.Color(0x927744),stone=new T.Color(0x787265),soil=new T.Color(0xab8256),haze=new T.Color(0x788f94)
function row(u,side){
  const c=centre(u),t=local(u),i=sector(u),link=linkAt(u),h=rise(u)
  const wet=mix(wetness[i],wetness[(i+1)%14],ease(1-(starts[i+1]-starts[i]-t)/3200))
  const pass=config.india.ghats.includes(i)?ease((t-5500)/500)*ease((8900-t)/500):0
  const other=link?.mountain?ease((t-link.from-1360)/400)*ease((link.from+3980-t)/460):0
  const edge=side<0?5.6:20.5,cut=side<0?Math.max(pass,other):0
  const near=link?mix(138,side<0?c-spur(u)+36:103,ease(Math.min(t-link.from,link.to-t)/620)):mix(138,edge,pass)
  const coast=ease((wet-.36)*1.56)
  const a=side<0?17:91
  const buttress=noise(u/98,a+4)
  const cliff=(10+buttress*18+noise(u/32,a+1)*9)*cut
  const crest=cliff*(.65+.35*noise(u/43,a+2))
  const cutWidth=12+9*noise(u/69,a+5)

  return widths.map(d=>{
    const toe=ease(d/10)
    const z=c+side*(near+d)+toe*(noise(u/46,d/56+a)-.5)*Math.min(d*.28,12)
    const x=u+32*noise(u/162,z/120)
    const drainage=Math.abs(noise(x/62,z/55)-.5)
    const erosion=(1-ease(drainage*6))*(.9+noise(x/22,z/29))
    const close=clamp(d/cutWidth)
    const bench=cliff*(close*.44+.32*ease((close-.14)*4)+.24*ease((close-.58)*3.7))
    const strata=(.63*Math.sin(bench*1.6+noise(u/27,a)*3)+.29*Math.sin(bench*4.1+u*.14))*cut
    const cutTop=mix(bench,crest,ease((d-cutWidth)/28))*(1-ease((d-40)/84))
    const flank=toe*(2.9*noise(x/13,z/18)-erosion*1.6+noise(u/5,d/5)-.65)
    const fold=1-Math.abs(2*noise(x/188,z/136)-1)
    const plateau=ease((noise(x/255+1,z/195)-.19)*1.7)
    const valley=side>0?.34+.66*ease((d-86)/128):1
    const foothill=(14+coast*54+other*12)*(.21+.42*fold+.24*noise(x/61,z/80)+.28*plateau-.105*erosion)
    const divide=(26+coast*111+pass*17)*(.24+.72*plateau+.25*fold+.11*noise(x/36,z/35)-.07*erosion)
    const shoulder=h*(1-ease(d/47))
    // Broad lava benches are interrupted by side gullies instead of
    // repeating the same triangular slope along the carriageway.
    const shoulderRock=ease((d-11)/27)*coast
    const spurRidge=ease((noise(x/103,z/112)-.32)*2.2)
    const channel=ease((.19-drainage)*6)*ease(d/54)
    const benchHeight=shoulderRock*(spurRidge*(17+23*plateau)-channel*(6+9*fold))
    const scarp=toe*(1-ease((d-25)/35))*cut
    const y=-.093+shoulder+cutTop+scarp*strata+flank+valley*(foothill*ease((d-20)/100)+divide*ease((d-132)/179)+benchHeight)
    const joint=noise(u/12+y*.04,y/4)
    const soilBand=ease((noise(u/33,y/2.8)-.42)*4)
    const face=noise(u/6,y/5)-.5
    const edgeBreak=scarp*(face*1.8+.82*soilBand-.43*joint)
    return {z:z+side*edgeBreak,y,wet,erosion,d,joint,soilBand,scarp}
  })
}

export function relief(base,coarse=false){
  const parts=reliefSteps(base,coarse)
  let step
  do step=parts.next();while(!step.done)
  return step.value
}
export function* reliefSteps(base,coarse=false){
  if(rural)return
  const pos=[],rgb=[],uv=[],indices=[],normals=[],n=widths.length
  const step=coarse?20:config.india.ghats.includes(sector(base))&&local(base)>=5400&&local(base)<9000?4:10
  const tint=new T.Color(),along=new T.Vector3(),cross=new T.Vector3()
  for(const side of [-1,1]){
    let left=row(base-4,side),mid=row(base,side)
    for(let j=0;j<=tile;j+=step){
      const u=base+j,right=row(u+step,side)
      // Same derivative on both sides of a tile boundary at either LOD.
      const prev=j===tile?row(u-4,side):left,post=j===0||j===tile?row(u+4,side):right
      for(let k=0;k<n;k++){
        const {z,y,d,wet,erosion,joint,soilBand,scarp}=mid[k]
        const l=mid[Math.max(0,k-1)],r=mid[Math.min(n-1,k+1)]
        const span=j===0||j===tile?8:2*step
        along.set(-span,post[k].y-prev[k].y,post[k].z-prev[k].z)
        cross.set(0,r.y-l.y,r.z-l.z)
        along.cross(cross).normalize().multiplyScalar(side)
        normals.push(along.x,along.y,along.z)
        const slope=1-along.y,rock=ease((slope-.11)*3.5)
        const pockets=noise(u/19,z/17)
        tint.copy(scrub).lerp(vegetation,clamp(wet+.41*pockets-.11))
          .lerp(soil,.34*ease(erosion-.43)).lerp(stone,rock)
          .lerp(vegetation,(1-rock*.87)*wet*soilBand*.57)
          .multiplyScalar(.73+.46*joint+.14*soilBand-.21*rock*scarp*(1-soilBand))
          .multiplyScalar(.85+.46*pockets-.15*erosion+.12*noise(u/4,d/6))
          .lerp(haze,.51*ease((d-60)/330)+.08*ease(y/80))
        pos.push(-j,y,z);rgb.push(tint.r,tint.g,tint.b)
        uv.push((base%8000+j)/16,(y*.93+d*.52+z*.14)/16)
        if(j&&k){
          const q=pos.length/3-1,p=q-n
          if(side>0)indices.push(p-1,q-1,q,p-1,q,p)
          else indices.push(p-1,q,q-1,p-1,p,q)
        }
      }
      left=mid;mid=right
      if((j/step)%3===2)yield
    }
  }
  const geo=new T.BufferGeometry()
  for(const [name,buffer,size] of [['position',pos,3],['normal',normals,3],['color',rgb,3],['uv',uv,2]])geo.setAttribute(name,new T.Float32BufferAttribute(buffer,size))
  geo.userData.rowStride=step
  geo.setIndex(indices)
  return geo
}
