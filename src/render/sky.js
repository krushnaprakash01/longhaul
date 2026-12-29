import * as T from '../../vendor/three.module.min.js'

// A linear radiance panorama. The high-energy sun lobe is kept above 1.0
// for environment filtering and specular reflections.
export function panorama(width,profile){
  const h=width/2, data=new Uint16Array(width*h*4)
  const lut=new Float32Array(65536)
  let seed=79
  for(let i=0;i<lut.length;i++)lut[i]=(seed=Math.imul(seed,16807)>>>0)/4294967296
  function noise(x,y){
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
    const a=u*u*(3-2*u),b=v*v*(3-2*v),k=(i+256*j)&65535
    return (1-b)*((1-a)*lut[k]+a*lut[(k+1)&65535])+b*((1-a)*lut[(k+256)&65535]+a*lut[(k+257)&65535])
  }
  const {horizon,zenith,sun,ground,clouds,radiance}=profile
  const dir=new T.Vector3(...profile.direction).normalize()
  const half=T.DataUtils.toHalfFloat
  for(let j=0;j<h;j++){
    const lat=((j+.5)/h-.5)*Math.PI,y=Math.sin(lat),radius=Math.cos(lat)
    for(let i=0;i<width;i++){
      const az=((i+.5)/width-.5)*Math.PI*2
      const x=radius*Math.cos(az),z=radius*Math.sin(az)
      const dot=Math.min(1,x*dir.x+y*dir.y+z*dir.z)
      const d=1-dot
      const glow=Math.exp(-d*13000)*radiance+Math.exp(-d*270)*.11*radiance+Math.exp(-d*10)*.018*radiance
      const k=Math.min(1,Math.abs(y)**.62*1.28)
      const a=x/(Math.max(y,0)+.11)*2,b=z/(Math.max(y,0)+.11)*2
      const density=noise(a,b)*.53+noise(2*a,2*b)*.27+noise(5*a,5*b)*.14+noise(13*a,13*b)*.06
      const cloud=Math.max(0,Math.min(1,(density-.54)*3.7))*Math.min(1,Math.max(0,y-.09)*6)
      const star=profile.stars&&y>.08&&lut[(i+j*743)&65535]>.999?.11:0
      const p=(i+j*width)*4
      for(let ch=0;ch<3;ch++){
        const base=horizon[ch]*(1-k)+(y>0?zenith:ground)[ch]*k
        data[p+ch]=half(base*(1-cloud)+cloud*clouds[ch]+sun[ch]*glow+star)
      }
      data[p+3]=half(1)
    }
  }
  const texture=new T.DataTexture(data,width,h,T.RGBAFormat,T.HalfFloatType)
  texture.mapping=T.EquirectangularReflectionMapping
  texture.colorSpace=T.LinearSRGBColorSpace
  texture.magFilter=texture.minFilter=T.LinearFilter
  texture.needsUpdate=true
  return texture
}
