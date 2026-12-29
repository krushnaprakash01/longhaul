import {config} from '../config.js'

// Original roadside vignettes. Coordinates are relative to the depot,
// not a survey of the location of a monument.
const districts=[
  ['Shegaon',0xdbbb87,0x844735,22],['Akola',0xd6c5a5,0x456d7b,24],
  ['Amravati',0xf1c67d,0xb44836,49],['Nagpur',0xd5c9af,0x99673e,35],
  ['Chandrapur',0xbcae99,0x64463a,58],['Nanded',0xf0dcaf,0xaf8843,29],
  ['Solapur',0xc99b87,0x6b4142,33],
  ['Pune',0xc19371,0x733a30,118],['Mumbai',0xb2c9d0,0x436581,79],
  ['Nashik',0xcca778,0x533f61,111],['Dhule',0xdda968,0x9b5630,49],
  ['Jalgaon',0xe9d494,0x537050,25],['Buldhana',0xbfa07b,0x6a5755,96],
  ['Khamgaon',0xd7b187,0x964b30,36]
]
export function ridgeHeight(i,t){
  const samples=config.route.elevations
  const j=i*9+Math.min(8,Math.floor(9*t/config.route.metres[i]))
  const relief=Math.abs(samples[j]-samples[(j+1)%samples.length])
  return districts[i][3]+Math.min(115,relief*.45)
}
export function district(i,u,z,{box,trunks,hills,boxes,barriers}){
  const [name,stone,trim]=districts[i]
  const pier=(d,y,w,h,col=stone,v=0)=>trunks.push([col,u+d,y,z+v,w,h,w])
  const slab=(d,y,w,h,l,col=stone,v=0)=>box(col,u+d,y,z+v,w,h,l)
  const girder=(x,y,b,c,v,width,col)=>{
    boxes.push([col,u+(x+b)*.5,(y+c)*.5,z+v,Math.hypot(x-b,y-c),width,width,0,Math.atan2(y-c,b-x)])
  }
  const white=0xe8e5d9,iron=0x354555
  barriers?.add(name+' landmark',u,z,37,16)
  slab(0,.25,38,.52,16,0x91816b)
  if(i===4||i===6){
    slab(0,4,32,8,13)
    for(let k=-2;k<=2;k++)slab(k*6,4,4.1,6,.5,iron,-6.5)
    for(const x of [-10,5]){
      const h=i===4?32:16
      pier(x,h/2,3,h,trim)
      for(let j=0;j<4;j++)pier(x,h-j*2,3.1,.93,white)
    }
  }else if(i===0||i===9||i===5){
    // Layered shikhara with small subsidiary towers.
    for(const d of [-10,0,10]){
      const s=d?.63:1
      slab(d,3,8,5.4,10)
      slab(d,5.8,9,.65,11,trim)
      for(let k=0;k<8;k++)pier(d,6.2+s*(k+.5)*1.9,8-k*.91,1.95*s,k%2?stone:white)
      pier(d,7+15.2*s,.36,2.5,0xce9132)
    }
  }else if(i===1||i===13){
    for(const d of [-12,-5,2,9]){
      const h=(i===1?16:10)+2*Math.cos(d)
      pier(d,h*.5,6,h)
      for(const k of [.18,.57,.94])pier(d,k*h,6.2,.34,trim)
      hills.push([trim,u+d,h,z,6.4,3,6.4])
    }
    slab(14,11,4,22,4,trim)
    girder(-14,18,14,22,0,.9,iron)
  }else if(i===2||i===7){
    slab(0,4,32,8,8)
    for(const d of [-14,14]){
      pier(d,6,8,12,trim)
      for(let j=0;j<10;j++)slab(d+3.53*Math.cos(j*.628),12,.99,1.8,1,stone,3.53*Math.sin(j*.628))
    }
    slab(0,4,6,8,.4,iron,-4)
    for(let j=0;j<(i===7?3:2);j++){
      slab(0,9.3+j*2.7,16-j*3,2.6,7)
      slab(0,10.65+j*2.7,18-j*3,.51,8.5,trim)
      for(const x of [-4,-2,0,2,4])slab(x,9.4+j*2.7,1,1.6,.25,iron,-3.5)
    }
  }else if(i===3){
    for(let k=0;k<3;k++)pier(0,1+k*1.5,29-k*2,1.6,k===1?trim:stone)
    hills.push([white,u,4,z,24,25,24])
    for(let k=0;k<4;k++)pier(0,17+k,5-k,.83,trim)
    pier(0,21,.3,6,iron)
  }else if(i===8){
    // Paired cable-stayed pylons and a raised coastal viaduct.
    slab(0,7,108,1.3,9,0x73858e)
    for(const d of [-22,22]){
      for(const v of [-3.7,3.7]){
        slab(d,19,1.7,38,1.4,white,v)
        for(let k=1;k<=5;k++)for(const sign of [-1,1])
          girder(d,26+k*2,d+sign*4*k,7.7,v,.21,white)
      }
      slab(d,36,1.9,2,9,white)
    }
  }else if(i===10||i===12){
    for(const d of [-12,11]){
      const h=i===10?34:24
      pier(d,h/2,1.54,h,white)
      for(let j=0;j<3;j++){
        const a=j*2.094+d
        girder(d,h,d+Math.cos(a)*11,h+Math.sin(a)*11,-1,.68,white)
      }
    }
  }else{
    slab(0,4,32,8,14)
    for(let j=-2;j<=2;j++){
      slab(j*6,3,4.8,6,.24,trim,-7)
      for(let k=0;k<3;k++)slab(j*6,1+k,4,.94,2,k%2?0xd8ae49:0x91a345,-8)
    }
    slab(0,8.4,34,1,16,trim)
  }
}
export const paletteFor=i=>districts[i]
