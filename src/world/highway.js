import {coachwork} from '../traffic/coachwork.js'
import {depot as transportBase} from './depot.js'
import {column,lightPost,canopy,leafAtlas} from './avenue.js'
import {reliefSteps,slopeMaterial} from './relief.js'
import {linkAt,spur,spurHeight,rutHeight,pavement} from './network.js'
import {junction as interchange} from './interchange.js'
import {roadside} from './india.js'
import {toll} from '../services.js'
import {plaza} from './plazas.js'
import {tunnel,roadworks,streets} from './works.js'
import {district as landmark,paletteFor} from './districts.js'
import {countryside,riverBanks,waterway,settlement} from './vidarbha.js'
import {market} from './shegaon.js'
import {grain} from '../render/grain.js'
import * as T from '../../vendor/three.module.min.js'
import {rise,ghat,inTunnel,tracksAt,corridor,rural,gravel,bump,pits,stretch,village,centre,branch,city,number,sector,local,next,tile,distance,format} from './route.js'
import {config} from '../config.js'

function mesa(){
  const g=new T.CylinderGeometry(.23,.61,1,10,3)
  const p=g.attributes.position
  for(let n=0;n<p.count;n++){
    const x=p.getX(n),z=p.getZ(n),y=p.getY(n),a=Math.atan2(z,x)
    const rough=Math.cos(3*a)+.43*Math.sin(5*a)
    const r=1+.15*rough+(y>.1&&y<.4?.24:0)
    p.setXYZ(n,x*r,y+Math.hypot(x,z)*.38*rough,z*r)
  }
  g.computeVertexNormals()
  return g
}
function sign(title,line,exit){
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=224
  const g=canvas.getContext('2d')
  g.fillStyle=exit?'#08634f':'#114476';g.fillRect(0,0,512,224)
  g.strokeStyle='white';g.lineWidth=5;g.strokeRect(7,7,498,210)
  g.fillStyle=exit?'#ffcd55':'white';g.fillRect(24,23,202,49)
  g.fillStyle='#122638';g.font='bold 32px Arial';g.fillText(line,36,59,176)
  g.fillStyle='white';g.font='bold 52px Arial';g.fillText(title,24,142,365)
  g.font='bold 38px Arial';g.fillText(exit?'KEEP RIGHT':'STRAIGHT',25,194)
  g.save();g.translate(442,119);g.rotate(exit?Math.PI/4:0)
  g.lineWidth=14;g.beginPath();g.moveTo(0,49);g.lineTo(0,-46);g.moveTo(-36,-10);g.lineTo(0,-46);g.lineTo(36,-10);g.stroke()
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  return new T.Mesh(new T.PlaneGeometry(5.2,2.275),new T.MeshBasicMaterial({map}))
}

export function highway(scene,barriers,compression=false){
  const c=config.world
  scene.background=new T.Color(0xc4ddeb)
  scene.fog=new T.Fog(0xc4ddeb,c.hazeStart,c.visibility)
  const grass=grain(compression);grass.repeat.set(190,190)
  const land=new T.Mesh(new T.PlaneGeometry(1200,1200),new T.MeshLambertMaterial({color:0x879447,map:grass}))
  const banks=riverBanks(land)
  land.material.name="Grass"
  land.renderOrder=4;land.rotation.x=-Math.PI/2;scene.add(land)
  const leaves=canopy(12),rock=mesa(),basalt=slopeMaterial(),twin=column(true),single=column(false)
  const cube=new T.BoxGeometry(),pine=canopy(10,true),mound=new T.SphereGeometry(.5,8,4)
  const farPine=canopy(5)
  const farHill=new T.SphereGeometry(.5,5,3)
  const shrub=canopy(6,true)
  // Light falls off underneath the eaves and at the base of walls.
  const tint=[]
  for(let j=0;j<cube.attributes.position.count;j++){
    const y=cube.attributes.position.getY(j),ny=cube.attributes.normal.getY(j)
    const v=ny<0?.53:y<0?.69:1.04
    tint.push(v,v,v)
  }
  cube.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  const facades=new T.MeshLambertMaterial({vertexColors:true})
  const horizon=new T.MeshLambertMaterial({vertexColors:true})
  horizon.name='Horizon'
  const solid=new T.MeshLambertMaterial(),surface=new T.MeshStandardMaterial({vertexColors:true,map:grain(compression),roughness:1,metalness:0,envMapIntensity:.42})
  surface.name='Pavement'
  // A shared tile of clustered needles, with roughness and height variation.
  const pixels=new Uint8Array(128*128*4)
  let seed=88
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const grain=seed/4294967296
    const ridge=Math.sin(x*.49+Math.sin(y*.31)*1.8)+Math.sin(y*.65+x*.24)
    const v=174+ridge*19+grain*50
    pixels.set([v*.97,v,v*.92,255],(y*128+x)*4)
  }
  const needles=new T.DataTexture(pixels,128,128)
  needles.generateMipmaps=true;needles.minFilter=T.LinearMipMapLinearFilter
  needles.magFilter=T.LinearFilter;needles.needsUpdate=true
  const foliage=leafAtlas()
  foliage.name='Foliage'
  const zinc=new T.MeshStandardMaterial({vertexColors:true,roughness:.43,metalness:.56})
  const bark=new T.MeshStandardMaterial({map:needles,roughness:1})
  const trunk=new T.CylinderGeometry(.36,.56,1,6),cylinder=new T.CylinderGeometry(.5,.5,1,10)
  const fixtures=new T.MeshLambertMaterial()
  fixtures.name='Lanterns'
  const [parkBody,parkTrim]=coachwork(2,false)
  const tiles=new Map(),length=tile,district=market()
  function build(base,prepare){
    const task=assemble(base,prepare)
    let part
    do part=task.next();while(!part.done)
    return part.value
  }
  // Do not expose half-built collision barriers during an idle slice.
  const contacts=barriers
  function* assemble(base,prepare){
    const pending=[]
    // Track original row references through the detail sort. Only a struck
    // fixture changes its instance matrices. Static tiles retain their batches.
    const parts=new Map()
    function fragile(kind,u,z,width,minimum,rows,board){
      if(!contacts)return
      const pieces=rows.map(row=>{
        const piece={height:row[2]}
        parts.set(row,piece)
        return piece
      })
      if(board){
        pieces.push({board,height:board.position.y})
      }
      const x=base-u,y=rise(u)
      const transform=new T.Matrix4(),matrix=new T.Matrix4(),pivot=new T.Matrix4().makeTranslation(-x,-y,-z)
      barriers.add(kind,u,z,width,width,0,{minimum,duration:board ? .74 : .48,frame(t,dir,force){
        const tilt=Math.min(1,t*t*1.65)-.065*(t>.78?Math.sin((t-.78)*Math.PI/.22):0)
        transform.makeRotationZ(dir*tilt*Math.PI/2)
        for(const p of pieces){
          const slide=(.25+force)*t*t*(.5+p.height*.35)
          transform.setPosition(x-dir*slide,y+width*.51*tilt+Math.sin(t*Math.PI)*force*.26,z)
          // Sign elevation is applied at the end of tile assembly.
          if(p.board&&!p.initial)p.initial=p.board.matrix.clone()
          matrix.multiplyMatrices(transform,pivot).multiply(p.initial)
          if(p.board){
            p.board.matrix.copy(matrix)
            p.board.matrixWorld.multiplyMatrices(group.matrixWorld,matrix)
          }else{
            p.mesh.setMatrixAt(p.i,matrix)
            p.mesh.instanceMatrix.needsUpdate=true
          }
        }
      }})
    }
    const barriers=contacts?{add(...args){pending.push(args)}}:null
    const group=new T.Group()
    const region=sector(base),urban=[3,7,8].includes(region)&&local(base)<4400
    const distantPos=[],distantColors=[]
    const detail=[],cityParts=[],twins=[],singles=[],parked=[]
    const boxes=[],trunks=[],bulbs=[],trees=[],hills=[],bushes=[],pos=[],uv=[],colors=[],across=[],covered=[]
    let seed=base+26
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    const box=(color,u,y,z,w,h,d,a=0,tilt=0,bank=0)=>boxes.push([color,u,y,z,w,h,d,a,tilt,bank])
    // Continuous ribbons share the same endpoint samples on adjacent tiles.
    function strip(fn,u,v,left,right,y,color,bank=0,crop=false){
      const roof=config.route.tunnels[region]&&inTunnel((u+v)*.5)?1:0
      const rgb=new T.Color(color)
      for(const [station,offset] of [[u,left],[v,left],[v,right],[v,right],[u,right],[u,left]]){
        const z=fn(station)+offset+(crop?.78*Math.sin(station*.043+offset*.014)+.42*Math.sin(station*.094):0)
        const toe=bank<0&&offset===left||bank>0&&offset===right
        const alt=rise(station)+(fn===spur&&!toe?spurHeight(station):0)
        if(right-left>1.6){
          distantPos.push(base-station,y+alt,z)
          distantColors.push(rgb.r*.85,rgb.g*.85,rgb.b*.85)
        }
        pos.push(base-station,y+alt+(rural?bump(stretch(station)):0),z);across.push(z-centre(station));covered.push(crop?-1:roof);uv.push(((base%6)+(station-base))/6,z/6);colors.push(rgb.r,rgb.g,rgb.b)
      }
    }
    function rail(fn,u,offset){
      const lift=fn===spur?spurHeight(u):0,tilt=fn===spur?(lift-spurHeight(u+4))/4:0
      const a=fn(u)+offset,b=fn(u+4)+offset,angle=Math.atan((b-a)/4)
      barriers?.add("Guardrail",u+2,(a+b)/2,Math.hypot(4,b-a)+.05,.19,angle)
      box(0x9ba6aa,u+2,.69+lift-2*tilt,(a+b)/2,Math.hypot(4,b-a)+.025,.24,.11,angle,tilt)
      box(0x657278,u,.35+lift,a,.11,.83,.13)
      if(u%16===0){box(0x37404a,u,.87+lift,a,.14,.21,.14);box(0xffbc45,u-.08,.89+lift,a,.033,.11,.115)}
    }
    // A half-metre ribbon in rough sections. Reuse the physics profile
    // for every road vertex, including the verge and tile endpoints.
    function broken(u,mud){
      const edge=[-3.4,-2.95,-2.56,-2,-1.5,-1,-.6,0,.6,1,1.5,2,2.56,2.95,3.4]
      const grid=[]
      for(let j=0;j<=8;j++){
        const x=u+j*.5,mid=spur(x),h=spurHeight(x),surface=pavement(x)
        const row=[]
        grid.push(row)
        for(const d of edge){
          const z=mid+d,dy=rutHeight(x,z,surface)
          const color=new T.Color(mud?0x95623b:0x605f59)
          color.multiplyScalar(Math.max(.25,.93+dy*8+.11*Math.sin(x*4+d*8)))
          row.push([base-x,h+dy-.019,z,z-centre(x),color])
        }
      }
      for(let j=1;j<grid.length;j++)for(let k=1;k<edge.length;k++){
        const lo=grid[j-1],hi=grid[j]
        for(const [x,y,z,d,c] of [lo[k-1],hi[k-1],hi[k],hi[k],lo[k],lo[k-1]]){
          pos.push(x,y,z);uv.push((base%6-x)/6,z/6);across.push(d);covered.push(0);colors.push(c.r,c.g,c.b)
        }
      }
      const c=new T.Color(mud?0x95623b:0x605f59)
      for(const [x,y,z] of [grid[0][0],grid[8][0],grid[8].at(-1),grid[8].at(-1),grid[0].at(-1),grid[0][0]]){
        distantPos.push(x,y,z);distantColors.push(c.r,c.g,c.b)
      }
    }
    const [,wall,roof]=paletteFor(region)
    const ks=corridor(base),roads=tracksAt(base)
    const fields=!rural&&(ks||roads.some(([a,b])=>local(base)+length>=a-84&&local(base)<=b+60))?countryside({base,group,box,boxes,bulbs,hills,trunks,bushes,barriers:barriers||{add(){}},strip,sign,rand,detail}):null
    const site={base,group,box,fragile,boxes,rail,broken,parked,bushes,twins,singles,sign,hills,barriers,bulbs,trunks,strip,rand,wall,roof}
    const asphalt=0x4d5359,paint=0xf7f8f3
    for(let u=base;u<base+length;u+=4){
      if((u-base)%16===0)yield
      if(rural){
        const t=stretch(u),z=centre(u)+1.8,dirt=gravel(u)
        const surface=dirt?0xb08a60:0x54575b
        strip(centre,u,u+4,-2.45,6.05,-.031,0x928264)
        if(t===44){
          for(let a=u;a<u+4;a+=.25)strip(centre,a,a+.25,-1.8,5.4,-.008,Math.floor((a-u)*2)%2?0xf5b12a:0x292824)
        }else{
          strip(centre,u,u+4,-1.8,5.4,-.008,surface)
          if(dirt){
            for(const d of [-1,1,2.6,4.6]){
              const width=.26+rand()*.15
              strip(centre,u,u+4,d-width,d+width,-.003,rand()<.5?0x96704b:0x9a7652)
            }
            for(let i=0;i<9;i++)bushes.push([0x795d43,u+rand()*4,.003,z+rand()*7-3.5,.08+rand()*.13,.027,.1])
            for(const [at,d] of pits)if(at>=t&&at<t+4){
              const p=u+at-t
              for(const [col,w,l,y] of [[0x725139,2.25,1.48,.003],[0x392f29,1.85,1.12,.015]])
                bushes.push([col,p,y,centre(p)+d,w,.019,l,Math.atan(centre(p+.5)-centre(p-.5))])
            }
          }else{
            for(const d of [-1.6,5.2])strip(centre,u,u+4,d-.05,d+.05,.001,paint)
            if(t%12===0)strip(centre,u,u+3,1.74,1.86,.001,paint)
          }
        }
        if(t===20||t===92||t===464){
          const board=sign(u===4820?'Ziel':t===20?village(u):t===92?'Waldweg':'Dorf',u===4820?'FINISH':t===20?'BUMP  20 m':t===92?'GRAVEL':'30 km/h',false)
          board.scale.setScalar(.64);board.position.set(base-u,2.24,z-5.9);board.rotation.y=Math.PI/2;group.add(board)
          box(0x787c80,u,.75,z-5.9,.13,1.56,.13);fragile('Sign',u,z-5.9,.16,2,[boxes.at(-1)],board)
        }
        for(const side of [-1,1]){
          const home=t<96||t>=464
          if(u%20===0){
            box(paint,u,.45,z+side*4.1,.14,.96,.14)
            box(0x1d262b,u,.73,z+side*4.1,.15,.24,.15)
            box(0xffc959,u,.73,z+side*4.1,.16,.1,.07)
          }
          if(home&&u%24===(side>0?0:12)){
            const a=z+side*(13+rand()*6),color=rand()<.5?0x884431:0x633b30
            box(0xefe3c7,u,2.54,a,10,5.2,8)
            barriers?.add('Farmhouse',u,a,10,8)
            for(const j of [-1,1]){
              boxes.push([color,u+j*2.75,6.32,a,6.32,.28,9.5,0,j*.48])
              box(0x563f32,u+j*4.88,2.6,a-side*4,.23,5.22,.21)
            }
            for(let k=0;k<9;k++)box(0xb59170,u,5.25+k*.28,a,9.34-k*1.06,.3,8)
            for(const end of [-1,1])for(const y of [1.4,3.9]){
              for(const b of [-2,2]){
                box(0x533c2b,u+end*5.05,y,a+b,.13,1.69,1.58)
                box(0x345062,u+end*5.13,y,a+b,.09,1.46,1.36)
                box(paint,u+end*5.19,y,a+b,.06,1.45,.08)
                box(paint,u+end*5.19,y,a+b,.06,.08,1.36)
              }
            }
            box(0x745544,u+3,7,a,1,2.6,1)
            box(0x644637,u,2.69,a-side*4,10,.22,.3)
            for(const j of [-3,0,3])for(const y of [1.36,3.95]){
              box(0x415449,u+j,y,a-side*4.05,2.18,1.49,.14)
              box(0x223644,u+j,y,a-side*4.15,1.31,1.36,.1)
              box(paint,u+j,y,a-side*4.22,.07,1.36,.09)
            }
            box(0x68412a,u,1.13,a-side*4.3,1.32,2.32,.21)
          }
          if(home&&t!==20&&t!==92&&t!==464){
            const f=z+side*7,b=centre(u+4)+1.8+side*7
            box(0x855738,u,.55,f,.14,1.2,.14)
            for(const y of [.42,.94])box(0x966240,u+2,y,(f+b)/2,Math.hypot(4,b-f),.11,.08,Math.atan((b-f)/4))
            barriers?.add('Fence',u+2,(f+b)/2,4.1,.15,Math.atan((b-f)/4))
          }
          const h=6+rand()*9,f=z+side*((home?31:8)+rand()*17)
          trunks.push([0x77543c,u,h*.23,f,.52,h*.5,.52])
          const firColor=rand()<.5?0x24543e:0x476341,spin=rand()*6
          if(Math.cos(u*.015+side)>.46&&spin<4)
            hills.push([spin<1?0xc49342:0x738744,u,h*.63,f,h*.64,h*.73,h*.59,spin])
          else trees.push([firColor,u,h*.62,f,h*.61,h,h*.64,spin])
          barriers?.add('Fir',u,f,.51,.51)
          if(u%32===0)hills.push([0x547350,u,-8,z+side*(131+rand()*64),118,104+rand()*118,84])
          if(!home)bushes.push([0x768638,u,.14,z+side*5.6,2.8,.6,1.7])
        }
        continue
      }
      const t=local(u),z=centre(u),exit=t>=120&&t<560,opening=t>=120&&t<192||t>=488&&t<560
      const detour=fields&&roads.some(([a,b])=>t>=a-80&&t<b+48)
      const cityBlock=region===1&&t>=680&&t<1220||region>1&&!ks&&t<440
      const concrete=region!==0&&!ks&&t>=560&&t<roads[0][0]
      const link=linkAt(u)
      const pavement=concrete?0x938f87:asphalt
      const town=region===0&&t<1080,junction=town&&t>=68&&t<80
      strip(centre,u,u+4,-4,7,-.008,pavement)
      strip(centre,u,u+4,8,19,-.008,pavement)
      strip(centre,u,u+4,7,8,-.018,inTunnel(u)?0x555861:town?0xb4a285:0x88915a)
      if(!junction)for(const edge of [-2,5.8,9.2,17]){
        if(link&&edge===-2&&Math.min(t-link.from,link.to-t)<180)continue
        if(link?.express&&(edge===-2||edge===17)&&u%12!==0)continue
        if(edge===-2&&u%12!==0&&(opening||roads.some(([a,b])=>t>=a&&t<a+80||t>=b-80&&t<b)))continue
        strip(centre,u,u+4,edge-.083,edge+.083,.003,edge===5.8||edge===9.2?0xffc049:paint)
      }
      if(!junction&&u%12===0)for(const d of [1.9,13.1])strip(centre,u,u+4,d-.08,d+.08,.003,paint)
      if(concrete&&t%12===0)for(const d of [-4,8])strip(centre,u,u+.093,d,d+11,.001,0x625e58)
      if(link){
        if(u%40===0&&(link.express||t-link.from<480||link.to-t<480)&&Math.abs(t-link.from-1260)>10)
          lightPost(u,z+7.5,site)
        interchange(u,link,site);continue
      }
      if(linkAt(u,320)&&!linkAt(u)&&local(u)%20000===11760){
        const ahead=linkAt(u+240)
        if(ahead){
          const plate=sign('मालवाहतूक', 'FREIGHT  240 m',true)
          plate.position.set(base-u,3.6,z+7.5);plate.rotation.y=Math.PI/2;group.add(plate)
          box(0x7b8386,u,1.35,z+7.5,.18,2.8,.18)
        }
      }
      if(t===5600&&!detour&&region%3===1){
        // Crossroad deck, end abutments and a median pier. Keep both bores open.
        const mid=z+7.5
        box(0x777979,u,7.35,mid,10,.74,96)
        box(0x575957,u,7.76,mid,9,.1,96)
        for(const k of [-1,1]){
          box(0xbbb9aa,u+4.75*k,8.19,mid,.46,1,96)
          box(0x635f54,u,3.5,mid+35*k,11,7,27)
          box(0xaba596,u,3.5,mid+21*k,10,7,1.3)
          barriers?.add('Abutment',u,mid+21*k,10,1.3)
          for(let n=-44;n<=44;n+=4)box(0xf2b443,u+5.01*k,8.2,mid+n,.07,.21,.48)
        }
        box(0xaaa799,u,3.49,mid,8,7,.87)
        for(let n=-45;n<=45;n+=6)box(paint,u,7.82,mid+n,.16,.02,3)
      }
      if(t===8||t===(region===0?1104:440)&&!inTunnel(u)){
        const plate=sign(t===8?'CITY':'HWY',t===8?'40 km/h':'80 km/h',false)
        plate.scale.setScalar(.53);plate.rotation.y=Math.PI/2
        plate.position.set(base-u,3.2,z+7.5);group.add(plate)
        box(0x9ca3a5,u,1.5,z+7.5,.16,3,.15)
      }
      if(tunnel(u,site)){rail(centre,u,7.5);continue}
      if(ghat(u)){
        rail(centre,u,-4.18);rail(centre,u,7.5);rail(centre,u,19.15)
        // Tie the shoulders into the cut and the downslope bench.
        strip(centre,u,u+4,-5.65,-4,-.029,0x6e6556)
        strip(centre,u,u+4,19,20.55,-.029,0x717b43)
        strip(centre,u,u+4,-5.47,-4.9,-.019,0x474948)
        const theta=Math.atan((centre(u+4)-z)/4)
        box(t%16?0x746f65:0x655f53,u+2,.57,(centre(u+4)+z)/2-5.55,4.04/Math.cos(theta),1.23,.46,theta)
        if(t%12===0){
          if(t%8===0&&rand()>.33){
            const h=3+rand()*4.3
            trunks.push([0x544635,u,h*.3,z+20.4,.29,.67*h,.29])
            hills.push([rand()<.5?0x537d40:0x496738,u,h*.86,z+20.4,h,h,h*.89,u]);bushes.push([0x749847,u,.52,z+20.5,3.1,1.7,2.2])
          }
          if(t%48===0){
            box(0x292928,u,1.65,z-5,.15,1.32,1.46)
            const dir=centre(u+24)-2*centre(u)+centre(u-24)>0?1:-1
            for(const j of [-1,1])box(0xffb729,u-.11,1.65+j*.22,z-5,.07,.18,.95,0,0,j*dir*.56)
          }
        }
        continue
      }
      const stop=roadside(u,site)
      const service=plaza(u,site)||stop
      roadworks(u,site)
      if(t>=config.india.rail-8&&t<config.india.rail+8&&!ks)continue
      if(town&&!junction){
        const a=centre(u),b=centre(u+4),w=Math.hypot(4,b-a),angle=Math.atan((b-a)/4)
        box(t%8?0xd0b34e:0x393734,u+2,.175,(a+b)/2+7.5,w+.014,.382,.88,angle)
        barriers?.add('Median',u+2,(a+b)/2+7.5,w,.88,angle)
        if(t%40!==0)bushes.push([0x516331,u+2,.44,(a+b)/2+7.5,3.6,.66,.82,angle])
      }else if(!junction)rail(centre,u,7.5)
      if(!service&&!detour&&!opening&&(!town||exit)&&(!ks||t<560))rail(centre,u,-4.18)
      if(!town&&(!ks||t<560))rail(centre,u,19.15)
      if(exit){
        strip(branch,u,u+4,-4,4,-.014,asphalt)
        if(t<280||t>=400)strip(branch,u,u+4,-3.2,-3.06,.001,paint)
        if(!opening)strip(branch,u,u+4,3.06,3.2,.001,paint)
        if(t<280||t>=400)rail(branch,u,-4.26)
        if(!opening&&u%12===0&&!(t>=280&&t<400))strip(branch,u,u+4,-.067,.067,.001,paint)
        if(t>=280&&t<400){
          strip(branch,u,u+4,-39,-3.6,-.021,0x666b6b)
          if(u%12===0)strip(branch,u,u+.16,-23,-8,-.009,paint)
        }
      }
      if(u%40===0&&Math.abs(toll(u)-u)>12&&(!ks||t<560||settlement(t))){
        lightPost(u,z+7.5,site)
      }
      if(t===52||t===152){
        const board=sign(town?'शेगाव  Shegaon':city(u),'EXIT '+number(u),true)
        if(t===52){
          for(const d of [-4.65,7.5])barriers?.add("Sign post",u,z+d,.32,.32)
          box(0x657585,u,7.7,z+1.45,.29,.39,12.6)
          for(const d of [-4.65,7.5])box(0x74838c,u,3.92,z+d,.27,7.95,.27)
          const straight=sign(town?'अकोला  Akola':city(next(u)),town?'MH  •  40':'MAHARASHTRA',false)
          straight.rotation.y=Math.PI/2;straight.position.set(base-u+.18,7.04,z+4.05);group.add(straight)
          board.position.set(base-u+.18,7.04,z-1.24)
        }else{
          board.position.set(base-u,3.31,branch(u)-7.35)
          barriers?.add("Sign post",u,branch(u)-7.35,.2,.2)
          box(0x727e82,u,1.28,branch(u)-7.35,.16,2.68,.16)
        }
        board.rotation.y=Math.PI/2;group.add(board)
      }
      if(t===340){
        transportBase(u,site)
        const depot=region%2===0,bz=branch(u)-41
          const yardZ=branch(u)
          // Recess docked boxes behind the manoeuvring apron, clear of fuel lanes.
          for(const k of [-30,-20,10,20,30]){
            const x=u+k,v=yardZ-27
            box(k===20?0x35536a:k===-20?0x914d35:0xdcd8c9,x,2.55,v,2.54,2.65,10.6)
            box(0x252c31,x,1.15,v,2.44,.19,10.65)
            for(const d of [-1,1])box(0x202329,x+d,.58,v-3,.47,1.11,2.28)
            for(const y of [1.47,3.63])box(0xefaa3b,x,y,v+5.32,2.46,.1,.1)
            barriers?.add('Docked trailer',x,v,2.54,10.65)
          }
          for(const k of [-48,48]){
            box(0xa2a095,u+k,1.24,yardZ-27,.44,2.5,21)
            barriers?.add('Yard wall',u+k,yardZ-27,.44,21)
          }
          box(0x22465a,u-49,1.3,yardZ-13,3,2.6,3)
          box(0x82afbe,u-49,1.9,yardZ-13,3.1,.83,3.1)
          box(0xffac37,u-49,2.7,yardZ-13,3.45,.22,3.5)
          barriers?.add('Gatehouse',u-49,yardZ-13,3,3)
          for(const side of [-1,1])box(0x445263,u-48,3.32,yardZ-5+side*7.5,.24,6.65,.26)
          box(0x124159,u-48,6.63,yardZ-5,.42,.84,12.2)
          const entry=sign('KRISHNA TRANSPORT','IN • 20 km/h',false)
          entry.position.set(base-u+48.25,6.68,yardZ-5);entry.rotation.y=Math.PI/2;entry.scale.setScalar(.52);group.add(entry)
        barriers?.add("Depot",u,bz,76,16.35)
        box(depot?0xc4c7c8:0xcca477,u,4,bz,76,8,16)
        box(depot?0x156879:0x982f22,u,8.12,bz,78,.65,17.5)
        for(let j=-3;j<=3;j++){
          box(0x394855,u+j*10,2.45,bz+8.06,6,5,.13)
          box(0x87959a,u+j*10,2.27,bz+8.16,5.5,4.6,.11)
          box(0x284555,u+j*10,5.99,bz+8.1,7,.98,.18)
        }
      }
      if(t===(region===1?840:100))landmark(region,u,z+(town?92:ks?78:42),{box,trunks,hills,boxes,barriers})
      if(!ks&&(stop||Math.abs(t-config.india.police)<26||Math.abs(t-config.india.rail)<17))continue
      if(ks||detour){
        fields(u,t,z)
        if(t%2000===0&&t>0&&!waterway(t)){
          const marker=sign(city(next(u)),format(distance(u,next(u)+340)),false)
          marker.rotation.y=Math.PI/2;marker.position.set(base-u,3.2,z+23)
          group.add(marker);box(0x666e71,u,1.07,z+23,.18,2.17,.18)
          fragile('Sign post',u,z+23,.22,2,[boxes.at(-1)],marker)
        }
        continue
      }
      // District silhouettes share the existing box batch.
      if(town){
        for(const side of [-1,1]){
          if(t%20!==8||t<120||side<0&&t<560)continue
          const tz=z+(side>0?23.68:-8.82),h=4+rand()*1.9
          trunks.push([0x78583d,u,h*.44,tz,.33,h*.92,.33])
          barriers?.add('Tree',u,tz,.38,.38)
          for(let n=0;n<4;n++){
            const a=n*2.4
            hills.push([n%2?0x496837:0x697b36,u+Math.sin(a)*1.2,h+rand(),tz+Math.cos(a)*.96,3.7,3.4,3.9])
          }
        }
        continue
      }
      if(cityBlock&&t%20===0&&Math.abs(t-(region===1?840:100))>36)streets(u,region,site)
      if(t<480&&(t<240||t>430)&&t%56===0&&region!==1){
        const h=7+region%4*2+rand()*5
        const at=z- (exit?101:52)
        box(wall,u,h/2,at,24,h,12)
        box(roof,u,h,at,26,.73,13)
        for(let k=2;k<h;k+=3.4)box(0x3b5058,u,k,at+6,21,1.72,.24)
        barriers?.add('Warehouse',u,at,24,12)
      }
      if(urban&&u%40===0){
        const height=(region===8?64:region===7?34:24)*(.35+rand())
        const az=z+65+rand()*33
        box([0xabb6bc,0xd6bda4,0x889da7][region===3?0:region-6],u,height/2,az,24,height,20)
        for(let level=3;level<height;level+=3.8)box(0x345064,u,level,az-10.14,22,1.6,.3)
        box(0x546376,u,height+.84,az,11,1.7,10)
        barriers?.add('Tower',u,az,24,20)
      }
      if(!urban&&t>180&&u%16===0){
        for(let row=0;row<3;row++){
          const offset=46+row*17
          strip(centre,u,u+16,offset,offset+16.4,-.024,[0xb99c57,0x839044,0x81933b,0xa68143][(region+row+Math.floor(t/236))%4],0,true)
        }
      }
      if(!service&&t>=1000&&t%1000===0){
        const marker=sign(city(next(u)),format(distance(u,next(u)+340)),false)
        marker.rotation.y=Math.PI/2;marker.position.set(base-u,3.2,z-7)
        group.add(marker);box(0x666e71,u,1.07,z-7,.18,2.17,.18)
        fragile('Sign post',u,z-7,.22,2,[boxes.at(-1)],marker)
      }
      if(t>4000&&t%160===0){
        // Long hauls alternate cultivation, wind power and freight yards.
        const patch=Math.floor(t/160)
        const zone=Math.floor(4+3.8*Math.sin(.131*patch+region)*Math.cos(.047*patch))
        const v=z+78
        if(zone===1||zone===6){
          const h=25+8*Math.sin(u*.003)
          trunks.push([0xd9d8c9,u,h*.5,v,1.7,h,1.7])
          for(let j=0;j<3;j++){
            const a=j*2.094+patch
            boxes.push([0xeae7dc,u+Math.cos(a)*6,h+Math.sin(a)*6,v-1,12,.65,.65,0,-a])
          }
          barriers?.add('Wind turbine',u,v,2,2)
        }else if(zone===4){
          box(wall,u,4,v,53,8,18)
          box(roof,u,8.2,v,55,.55,20)
          for(let k=-2;k<=2;k++)box(0x455967,u+10*k,2.7,v-9,7,5.4,.34)
          barriers?.add('Freight yard',u,v,53,18)
        }else if(zone===3){
          for(let j=-4;j<=4;j++)boxes.push([0x324967,u+j*9,1.9,v,8.8,.3,6,0,.22])
        }
      }
      if(!cityBlock&&region!==1&&(t===28||t===480)){
        barriers?.add("Building",u,z+38,20,14.35)
        box(0x646a55,u,.02,z+38,22,.14,15)
        box(wall,u,3.2,z+38,20,6.5,14)
        box(roof,u,6.63,z+38,21,.5,15)
        for(let j=-2;j<=2;j++){
          for(const y of [1.52,4.66]){
            box(0xe3daca,u+j*3.5,y,z+30.94,2.44,1.94,.16)
            box(0x314353,u+j*3.5,y,z+30.83,2.2,1.71,.13)
            box(0xe3daca,u+j*3.5,y,z+30.74,.12,1.71,.1)
          }
        }
      }
      for(const side of [-1,1]){
        if(service&&side<0)continue
        const d=side>0?24:exit?Math.abs(branch(u)-z)+15:15
        if(side>0&&cityBlock||side>0&&t>=72&&t<=128||side<0&&t>=260&&t<=420||side>0&&(Math.abs(t-28)<20||Math.abs(t-480)<20))continue
        // Break up roadside planting with open views and small groves.
        const density=Math.sin(u*.017+side*region)+Math.cos(u*.0031)
        if(region===1&&t<640||t<165&&side>0||density<-.3&&rand()<.62)continue
        const tz=z+side*(d+rand()*19),height=4+rand()*8
        bushes.push([0x495c31,u,-.061,tz,height*.64,.16,height*.54])
        if(rand()<.56)bushes.push([rand()<.5?0x546c31:0x6e8532,u+2,.18,tz-side*4,3+rand()*3,1.6+rand(),3])
        barriers?.add("Tree",u,tz,.48,.48)
        trunks.push([0x815638,u,height*.265,tz,.42,height*.59,.42])
        for(const dir of [-1,1])trunks.push([0x624631,u,height*.435,tz+dir*.084*height,.16,height*.34,.17,0,0,dir*.61])
        const needle=rand()<.5?0x376649:0x597642,spin=rand()*6
        const grove=Math.sin(u*.008+side*2)+.55*Math.sin(u*.022+region)
        if(region!==7&&region!==12||spin<4.7){
          const spread=grove>.93?1.14:.76+spin*.035
          hills.push([spin<2?0x526936:0x748440,u,height*.61,tz,height*spread,height*(1.23-spread*.64),height*spread,spin])
          if(spin<1.6){
            const extra=height*.49
            bushes.push([0x577037,u+extra*.58,height*.49,tz-.71,extra,extra*.73,extra])
          }
        }else trees.push([needle,u,height*.63,tz,height*(region%2?.82:.68),height*.97,height*(region%2?.82:.68),spin])
      }
    }
    yield
    district({base,group,box,bulbs,barriers,strip,detail,
      addInstances:(geo,rows)=>{if(rows.length)cityParts.push([geo,rows])}})
    if(detail.length)cityParts.push([cube,detail])
    if(parked.length)cityParts.push([parkBody,parked],[parkTrim,parked.map(row=>[0xffffff,...row.slice(1)])])
    // One coarse mesh per far tile. Reuse the real footprints and road samples.
    // Omit the underside, small parts and distant shadow passes.
    const rgb=new T.Color()
    function block(row,tree=false){
      const [color,u,y,z,w,h,d,a=0]=row
      const co=Math.cos(a),si=Math.sin(a)
      rgb.setHex(color)
      const corner=(i,top,light)=>{
        const half=tree&&top?0:.5
        const x=(i===0||i===3?-w:w)*half,l=(i<2?-d:d)*half
        distantPos.push(base-u+x*co+l*si,y+rise(u)+(top?.5:-.5)*h,z-x*si+l*co)
        const v=light*(top?1:.74)
        distantColors.push(rgb.r*v,rgb.g*v,rgb.b*v)
      }
      for(let i=0;i<4;i++){
        const j=(i+1)%4
        corner(i,false,1);corner(i,true,1);corner(j,false,1)
        if(!tree){corner(j,false,1);corner(i,true,1);corner(j,true,1)}
      }
      if(!tree)for(const i of [0,3,2,2,1,0])corner(i,true,1)
    }
    for(const row of boxes){
      const [,,,,w,h,d]=row
      if(w>=4&&h>=1.9&&d>=2.8||(w>=6&&d>=.1||d>=6&&w>=.1)&&h>=.55||w>=3&&h>=.2&&d>=4)block(row)
    }
    if(fields)for(const row of trunks)if(row[4]>2&&row[5]>1)block(row)
    for(const row of trees)block(row,true)
    // Keep the rounded hill silhouette with a few broad facets.
    for(const row of hills){
      const [color,u,y,z,w,h,d]=row
      rgb.setHex(color)
      for(let k=0;k<8;k++){
        for(const [angle,top] of [[k,0],[k,1],[k+1,0],[k+1,0],[k,1],[k+1,1],[k,1],[k,2],[k+1,1]]){
          const radius=top===2?0:top?.31:.5,rad=angle*Math.PI/4
          distantPos.push(base-u+w*radius*Math.cos(rad),y+rise(u)+h*(top===2?.5:top?.37+(w>70?.085:.043)*Math.sin(rad*3):0),z+d*radius*Math.sin(rad))
          distantColors.push(rgb.r,rgb.g,rgb.b)
        }
      }
    }
    // Keep round geometry for silos, domes and hay. Share the tree and ridge
    // geometry across tiles. Far views reuse the low-cost silhouette above.
    const crowns=[],mesas=[],round=[]
    for(const row of hills){
      if(row[4]>70)mesas.push(row)
      else if(row[4]<14&&row[2]>1&&row[0]!==0xc8a054&&row[4]!==6.4)crowns.push(row)
      else round.push(row)
    }
    if(ghat(base+100)){
      for(const item of group.children)item.position.y+=rise(base-item.position.x)
    }
    // Bake the low-detail ridges into the existing far draw.
    const terrain=yield* reliefSteps(base)
    yield
    const cliffStart=distantPos.length/3
    // Sample the same vertices at 20 m for the skyline. Share seam
    // normals and avoid a second heightfield build during streaming.
    const farIndices=[],farFaces=[]
    if(terrain){
      const xyz=terrain.attributes.position.array,rgb=terrain.attributes.color.array
      const stride=terrain.userData.rowStride,rows=tile/stride+1
      const width=xyz.length/(6*rows),skip=20/stride
      for(let side=0;side<2;side++)for(let j=0;j<rows;j+=skip)for(let k=0;k<width;k++){
        const i=(side*rows+j)*width+k
        farIndices.push(i)
        const idx=cliffStart+farIndices.length-1,p=idx-width
        if(j&&k){
          if(side)farFaces.push(p-1,idx-1,idx,p-1,idx,p)
          else farFaces.push(p-1,idx,idx-1,p-1,p,idx)
        }
        distantPos.push(xyz[3*i],xyz[3*i+1],xyz[3*i+2])
        distantColors.push(rgb[3*i],rgb[3*i+1],rgb[3*i+2])
      }
    }
    yield
    const proxy=new T.BufferGeometry()
    proxy.setAttribute('position',new T.Float32BufferAttribute(distantPos,3))
    proxy.setAttribute('color',new T.Float32BufferAttribute(distantColors,3))
    if(terrain)proxy.setIndex(Array.from({length:cliffStart},(_,i)=>i).concat(farFaces))
    proxy.computeVertexNormals()
    if(terrain){
      const src=terrain.attributes.normal,normal=proxy.attributes.normal
      let ix=cliffStart
      for(const k of farIndices)normal.setXYZ(ix++,src.getX(k),src.getY(k),src.getZ(k))
    }
    const skyline=new T.Mesh(proxy,horizon)
    skyline.name='Distant district'
    yield
    const road=new T.BufferGeometry()
    for(const [key,data,n] of [['position',pos,3],['lateralOffset',across,1],['covered',covered,1],['uv',uv,2],['color',colors,3]])road.setAttribute(key,new T.Float32BufferAttribute(data,n))
    road.computeVertexNormals()
    group.add(new T.Mesh(road,surface))
    const levels=[]
    for(const [geo,rows] of [[twin,twins],[single,singles],[fields?cylinder:trunk,trunks],[cube,boxes],[cube,bulbs],[pine,trees],[rock,mesas],[leaves,crowns],[mound,round],[shrub,bushes],...cityParts]){
      if(!rows.length)continue
      yield
      // Full-size buildings come first so that a shorter instance draw can
      // omit door frames and railings without building another batch.
      let medium=rows.length
      if(rows===boxes){
        const small=[]
        medium=0
        for(const row of rows){
          if(Math.max(row[4],row[5],row[6])<2.3)small.push(row)
          else rows[medium++]=row
        }
        for(let i=0;i<small.length;i++)rows[medium+i]=small[i]
      }
      const mesh=new T.InstancedMesh(geo,geo===parkBody||geo===parkTrim?facades:rows===twins||rows===singles?zinc:rows===trunks?bark:rows===bulbs?fixtures:rows===trees||rows===crowns||rows===bushes?foliage:geo===cube?facades:solid,rows.length),o=new T.Object3D()
      const pigment=new T.Color()
      for(let i=0;i<rows.length;i++){
        if(i&&i%96===0)yield
        const [color,u,y,z,w,h,d,a=0,tilt=0,bank=0]=rows[i]
        o.position.set(base-u,y+rise(u),z);o.rotation.set(bank,a,tilt-(w>1&&w<6&&ghat(u)?(rise(u+2)-rise(u-2))/4:0),"YXZ");o.scale.set(w,h,d);o.updateMatrix()
        const piece=parts.get(rows[i])
        if(piece)Object.assign(piece,{mesh,i,initial:o.matrix.clone()})
        mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,pigment.set(color))
      }
      // Avoid a lazy bounds scan on the first visible frame.
      if(rows.length>96)yield
      mesh.computeBoundingSphere()
      if(rows===boxes){
        mesh.userData.medium=medium
        levels.push([mesh,cube,cube,100])
      }
      if(cityParts.some(p=>p[1]===rows))levels.push([mesh,geo,null,config.world.shopDetail])
      if(rows===trees)levels.push([mesh,pine,farPine,config.performance.treeDetail])
      if(rows===round)levels.push([mesh,mound,farHill,config.performance.sceneryDetail])
      if(rows===crowns)levels.push([mesh,leaves,farPine,config.performance.treeDetail])
      if(rows===bushes||rows===bulbs)levels.push([mesh,geo,null,config.performance.sceneryDetail])
      if(rows===boxes)mesh.renderOrder=-2
      if(rows===mesas)mesh.renderOrder=3
      group.add(mesh)
    }
    // Fixed roadside transforms are shared by the main, mirror and reflection passes.
    for(const item of group.children){
      if(item.matrixAutoUpdate){item.updateMatrix();item.matrixAutoUpdate=false}
    }
    const nearby=group.children.slice()
    proxy.computeBoundingSphere();road.computeBoundingSphere()
    group.add(skyline)
    const ranges=terrain&&new T.Mesh(terrain,basalt)
    if(ranges){
      terrain.computeBoundingSphere()
      ranges.name='Deccan escarpment'
      ranges.renderOrder=3
      group.add(ranges);nearby.push(ranges)
    }
    yield
    contacts?.begin()
    for(const args of pending)contacts.add(...args)
    const unregister=contacts?.end()
    const retire=()=>{
      unregister?.();scene.remove(group);road.dispose()
      for(const obj of group.children){
        if(obj===ranges)terrain.dispose()
        else if(obj===skyline)proxy.dispose()
        else if(obj.isInstancedMesh)obj.dispose()
        else if(obj.userData.market)obj.geometry.dispose()
        else if(obj.geometry!==road){obj.geometry.dispose();obj.material.map?.dispose();obj.material.dispose()}
      }
    }
    group.position.x=-base
    group.updateMatrix()
    group.matrixAutoUpdate=false
    prepare?.(group)
    scene.add(group)
    // Cache fixed transforms only after the tile has its final world origin.
    group.updateMatrixWorld(true)
    group.traverse(o=>{o.matrixAutoUpdate=false;o.matrixWorldAutoUpdate=false})
    // Children never move after assembly. Skip the recursive world update,
    // including during the mirror pass. Recompute if explicitly transformed.
    const update=group.updateMatrixWorld
    group.updateMatrixWorld=function(force){
      if(this.matrixWorldNeedsUpdate||this.parent!==scene)update.call(this,force)
    }
    return {group,levels,nearby,skyline,mid:base+length/2,retire}
  }
  // Prepare the next 200 m section outside the draw callback. Keep at most
  // one hidden spare. A missed idle window falls back to the normal build.
  let last,wasRural,idle=null,priorX,spare=null
  function cancelSpare(){
    if(idle!==null)cancelIdleCallback(idle)
    idle=null
    spare?.retire()
    spare=null
  }
  return (x,z,prepare)=>{
    if(wasRural!==rural){
      cancelSpare();priorX=undefined
      for(const e of tiles.values())e.retire()
      tiles.clear();last=undefined;wasRural=rural
    }
    const anchor=Math.floor(-x/length)*length
    if(anchor!==last){
      if(spare&&Math.abs(spare.key-anchor)<=length*3&&!tiles.has(spare.key)){
        tiles.set(spare.key,spare);spare=null
      }
      cancelSpare()
      for(const [key,entry] of tiles)if(Math.abs(key-anchor)>length*3){entry.retire();tiles.delete(key)}
      for(let key=anchor-length*3;key<=anchor+length*3;key+=length){
        if(!tiles.has(key))tiles.set(key,build(key,prepare))
      }
      last=anchor
    }
    if(typeof requestIdleCallback==='function'&&idle===null&&!spare&&priorX!==undefined&&priorX!==x){
      const forward=x<priorX
      const remaining=forward?anchor+length+x:-x-anchor
      if(remaining<104){
        const key=anchor+(forward?4:-4)*length
        const task=assemble(key,prepare)
        const slice=deadline=>{
          idle=null
          if(rural!==wasRural||tiles.has(key)||last!==anchor)return
          const until=performance.now()+1.8
          while(deadline.timeRemaining()>1.5&&performance.now()<until){
            const step=task.next()
            if(step.done){
              spare=step.value
              spare.key=key
              spare.group.visible=false
              return
            }
          }
          idle=requestIdleCallback(slice)
        }
        idle=requestIdleCallback(slice)
      }
    }
    priorX=x
    banks(x);land.position.y=linkAt(-x)?-.125:-.05;land.position.z=Math.round(z/70)*70
    for(const {group,levels,nearby,skyline,mid} of tiles.values()){

      const distance=Math.abs(x+mid)-length/2
      group.visible=distance<c.visibility+48
      if(!group.visible)continue
      const farOnly=distance>c.farDetail
      if(farOnly!==skyline.visible||!group.userData.initialized){
        group.userData.initialized=true
        for(const obj of nearby)obj.visible=!farOnly
        skyline.visible=farOnly

      }
      if(!farOnly)for(const [mesh,near,far,limit] of levels){
        const detailed=distance<limit
        if(mesh.userData.detailed===detailed&&mesh.visible===(detailed||!!far))continue
        mesh.userData.detailed=detailed
        mesh.visible=detailed||!!far
        mesh.geometry=distance<limit?near:far||near
        if(mesh.userData.medium!==undefined)mesh.count=distance<limit?mesh.instanceMatrix.count:mesh.userData.medium

      }
    }
  }
}
