import * as T from '../../vendor/three.module.min.js'

// Encode monochrome asphalt and grass detail as four-value BC1 blocks.
// Build every mip level locally, including the padded 2x2 and 1x1 levels.
function bc1(source,size){
  const data=new Uint8Array(Math.ceil(size/4)**2*8)
  const values=new Uint8Array(16)
  const rgb565=n=>Math.round(n*31/255)*2049+Math.round(n*63/255)*32
  let offset=0
  for(let y=0;y<size;y+=4)for(let x=0;x<size;x+=4){
    let low=255,high=0
    for(let i=0;i<16;i++){
      const v=source[Math.min(y+(i>>2),size-1)*size+Math.min(x+(i&3),size-1)]
      low=Math.min(low,v);high=Math.max(high,v);values[i]=v
    }
    const a=rgb565(high),b=rgb565(low)
    data[offset++]=a;data[offset++]=a>>8
    data[offset++]=b;data[offset++]=b>>8
    for(let row=0;row<4;row++){
      let packed=0
      if(a!==b)for(let col=0;col<4;col++){
        const index=Math.round(3*(values[4*row+col]-low)/(high-low))
        packed|=((0x2d>>(index*2))&3)<<(col*2)
      }
      data[offset++]=packed
    }
  }
  return {data,width:size,height:size}
}
export function grain(compress){
  let size=256,src=new Uint8Array(size*size),seed=53
  for(let i=0;i<src.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    src[i]=141+(seed>>>25)*.89+7*Math.sin(i%256*.06+Math.floor(i/256)*.15)
  }
  let texture
  if(compress){
    const mips=[]
    while(size>=1){
      mips.push(bc1(src,size))
      if(size===1)break
      const next=new Uint8Array(size*size/4)
      for(let j=0;j<next.length;j++){
        const i=Math.floor(j/(size/2))*2*size+(j%(size/2))*2
        next[j]=Math.round((src[i]+src[i+1]+src[i+size]+src[i+size+1])/4)
      }
      size/=2;src=next
    }
    texture=new T.CompressedTexture(mips,256,256,T.RGBA_S3TC_DXT1_Format)
  }else{
    const bytes=new Uint8Array(src.length*4)
    src.forEach((v,i)=>{bytes[i*4]=bytes[i*4+1]=bytes[i*4+2]=v;bytes[i*4+3]=255})
    texture=new T.DataTexture(bytes,size,size)
    texture.generateMipmaps=true
  }
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.needsUpdate=true
  return texture
}