import * as T from '../../vendor/three.module.min.js'

// Shared assemblies baked once. LED panels join the existing dusk fixture batch.
export function column(twin){
  const p=[],c=[],n=[]
  function add(geo,color){
    const tint=new T.Color(color),v=geo.attributes.position,normal=geo.attributes.normal
    for(const i of geo.index.array){
      p.push(v.getX(i),v.getY(i),v.getZ(i))
      n.push(normal.getX(i),normal.getY(i),normal.getZ(i))
      c.push(tint.r,tint.g,tint.b)
    }
    geo.dispose()
  }
  const metal=0x9daab2
  add(new T.CylinderGeometry(.067,.136,8.44,8).translate(0,4.4,0),metal)
  add(new T.CylinderGeometry(.195,.22,.06,8).translate(0,.21,0),0x55606a)
  add(new T.BoxGeometry(.46,.22,.46).translate(0,.07,0),0xa69f92)
  add(new T.CylinderGeometry(.093,.093,.24,8).translate(0,8.49,0),0x657178)
  add(new T.BoxGeometry(.028,.4,.11).translate(.125,.73,0),0x59696e)
  for(const side of twin?[-1,1]:[1]){
    const arm=[[8.5,0],[8.81,.31],[9.03,.84],[9.14,1.54],[9.17,2.45]]
    for(let i=1;i<arm.length;i++){
      const [y,z]=arm[i-1],[a,b]=arm[i]
      add(new T.CylinderGeometry(.043,.053,Math.hypot(a-y,b-z)+.02,6,1,true)
        .rotateX(Math.atan2((b-z)*side,a-y)).translate(0,(a+y)/2,(z+b)*side/2),metal)
    }
    add(new T.BoxGeometry(.17,.112,.27).translate(0,9.16,2.36*side),0x616f77)
    add(new T.BoxGeometry(.33,.081,.83).translate(0,9.155,2.85*side),0x47535f)
    add(new T.BoxGeometry(.24,.043,.54).translate(0,9.21,2.73*side),metal)
  }
  const geo=new T.BufferGeometry()
  for(const [key,a] of [['position',p],['normal',n],['color',c]])geo.setAttribute(key,new T.Float32BufferAttribute(a,3))
  return geo
}
export function lightPost(u,z,{twins,singles,bulbs,barriers},style='median'){
  const twin=style==='median',scale=style==='yard'?.72:1
  const batch=twin?twins:singles
  batch.push([0xffffff,u,0,z,scale,scale,scale])
  for(const sign of twin?[-1,1]:[1])bulbs.push([0xf5f7ed,u,9.093*scale,z+sign*2.85*scale,.285*scale,.05*scale,.69*scale])
  barriers?.add('Lamp post',u,z,.29*scale,.29*scale)
}

// Mipmapped sprays of leaves. Coverage is cut out before depth writes,
// so branch cards need neither sorting nor a transparent second pass.
export function leafAtlas(){
  const size=256,canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d')
  let state=73
  const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
  for(let i=0;i<124;i++){
    const theta=i*2.39996,r=104*Math.sqrt(rand()),x=128+r*Math.cos(theta),y=128+r*Math.sin(theta)*.9
    const v=Math.floor(95+rand()*90+40*(1-y/256))
    ctx.fillStyle='rgb('+v+','+(v+14)+','+(v-24)+')'
    for(let k=0;k<28;k++){
      const a=k*2.4+theta,l=rand()*23
      ctx.beginPath()
      ctx.ellipse(x+Math.cos(a)*l,y+Math.sin(a)*l,3+rand()*5,1.5+rand()*3,a,0,Math.PI*2)
      ctx.fill()
    }
  }
  const map=new T.CanvasTexture(canvas)
  return new T.MeshLambertMaterial({map,emissive:0x263511,emissiveMap:map,emissiveIntensity:.44,alphaTest:.34,vertexColors:true,side:T.DoubleSide})
}
export function canopy(count,flat=false){
  const p=[],n=[],c=[],uv=[],index=[]
  for(let j=0;j<count;j++){
    const a=j*2.39996,rad=j===0?0:.15+.14*Math.sin(j*8.4)**2
    const x=rad*Math.cos(a),z=rad*Math.sin(a),y=j===0?.16:.13*Math.sin(4*a)-.04
    const size=(count<8?.39:.29)+.045*Math.cos(j*5)
    const b=a+.71,tilt=.58*Math.sin(a*3)
    for(const [dx,dy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const h=dy*size
      p.push(x+size*dx*Math.cos(b)-h*tilt*Math.sin(b),y+h*(flat?.71:1),z+size*dx*Math.sin(b)+h*tilt*Math.cos(b))
      n.push(.36*Math.cos(a),.88,.36*Math.sin(a))
      const v=1.02+.26*dy+.1*Math.sin(j)
      c.push(v,v,v*.9);uv.push(dx*.5+.5,dy*.5+.5)
    }
    const k=4*j
    index.push(k,k+1,k+2,k,k+2,k+3)
  }
  const g=new T.BufferGeometry()
  for(const [key,data,stride] of [['position',p,3],['normal',n,3],['color',c,3],['uv',uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(data,stride))
  g.setIndex(index)
  return g
}
