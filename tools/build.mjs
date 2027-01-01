// Original cab-over tractor and dry van. Metres, +Y up, -X forward.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {writeFileSync,readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
globalThis.FileReader=class{
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}
}
const rig=new T.Group(), half=Math.PI/2
const black=0x10161c,dark=0x222e39,steel=0x778898,alloy=0xc6cdd1,orange=0xef5916,
 gold=0xffa921,red=0xa31318,white=0xe6e7e0,glass=0x224153,rubber=0x15191f
const sides=[-1,1]
let parts=[]
function shape(g,c,x,y,z,a=0,b=0,d=0){
  if(g.index)g=g.toNonIndexed()
  g.deleteAttribute('uv')
  const color=new T.Color(c)
  const rgb=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i)
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  g.rotateX(a);g.rotateY(b);g.rotateZ(d);g.translate(x,y,z)
  parts.push(g)
}
function box(c,x,y,z,w,h,l,r=0,a=0,b=0,d=0){
  shape(r?new RoundedBoxGeometry(w,h,l,1,r):new T.BoxGeometry(w,h,l),c,x,y,z,a,b,d)
}
function disk(c,x,y,z,r,h,n=24){
  shape(new T.CylinderGeometry(r,r,h,n),c,x,y,z,half)
}
function finish(name){
  const mesh=new T.Mesh(mergeVertices(mergeGeometries(parts),1e-7),new T.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.12}))
  mesh.name=name;rig.add(mesh);parts=[]
}
// Tractor chassis, catwalk and bumper
box(black,-1.72,.82,0,6.3,.39,1.32)
box(steel,-1.4,1.05,0,1.8,.08,1.65)
box(orange,-3.73,1.475,0,2.66,.41,2.48,.09)
box(orange,-4.94,1.83,0,.24,1.12,2.455,.09)
for(const sign of sides)box(orange,-3.71,1.865,sign*1.178,2.585,1.05,.117,.046)
box(orange,-4.78,.91,0,.66,1.03,2.48,.12)
box(dark,-4.85,.45,0,.52,.14,2.36,.04)
box(black,-5.085,1.44,0,.09,1.44,1.55,.045)
for(let j=0;j<11;j++)box(j===8?alloy:0x404951,-5.14,.82+j*.119,0,.05,.045,1.42)
box(orange,-5.15,1.78,0,.055,.13,.23,.02)
box(white,-5.16,.66,0,.04,.16,.54)
box(orange,-2.54,2.86,0,.27,1.47,2.45,.08)
box(orange,-3.6,3.6,0,2.43,.3,2.51,.12)
box(orange,-3.32,3.82,0,1.87,.47,2.44,.18)
box(dark,-4.89,3.47,0,.38,.09,2.56,.04)
for(let j=-2;j<=2;j++)box(gold,-5.09,3.49,j*.44,.04,.05,.15)
for(const s of sides){
  box(black,-4.93,2.91,1.16*s,.13,1.22,.125,.035,0,0,-.16)
  box(orange,-2.96,2.91,1.16*s,.8,1.23,.18,.06)
  box(black,-3.36,2.9,1.185*s,.08,1.12,.1)
  box(black,-3.4,1.88,s*1.25,.07,.87,.024)
  box(dark,-3.56,2.14,s*1.26,.22,.055,.035,.015)
  box(black,-5.102,.96,s*.983,.061,.39,.45,.03)
  box(alloy,-5.135,1.05,s*.983,.04,.11,.39)
  box(gold,-5.135,.87,s*1.13,.05,.08,.09)
  box(black,-3.7,1.18,s*1.04,1.41,.16,.43,.055)
  box(orange,-2.73,1.05,s*1.04,.56,.68,.4,.055)
  for(let j=0;j<3;j++)box(steel,-2.74,.54+.19*j,s*1.2,.47,.055,.16)
  box(alloy,-1.8,.79,s*.99,1.13,.68,.48,.12)
  for(const x of [-2.16,-1.46])box(dark,x,.79,s, .067,.69,.5,.03)
  for(const x of [-.66,.66])box(black,x,1.15,s*1.02,1.24,.065,.47)
  // Dual mirror housings
  for(const y of [2.49,3.18])box(black,-4.84,y,s*1.34,.078,.068,.46)
  box(dark,-4.84,2.86,s*1.52,.18,.71,.35,.06)
  box(steel,-4.744,2.87,s*1.52,.016,.56,.23)
  
}
finish('Tractor')
for(let i=0;i<3;i++){
  if(i===0){
    // Deccan: stepped enamel livery follows the pressed door and sleeper.
    const teal=0x007a82,cream=0xffe7b4
    for(const s of sides){
      for(const [dy,h,c] of [[0,.166,teal],[.106,.026,cream],[-.107,.021,cream]]){
        for(const [x,y,len,angle] of [[-4.43,1.79,1.06,0],[-3.64,1.925,.59,.478],[-2.916,2.06,.912,0]])
          box(c,x,y+dy,s*1.267,len,h,.015,0,0,0,angle)
      }
      // Bright window surrounds and recessed handles.
      box(black,-4.13,2.364,s*1.242,1.55,.063,.05)
      box(cream,-4.13,2.317,s*1.245,1.57,.014,.042)
      box(black,-3.48,2.184,s*1.28,.228,.084,.03,.014)
      box(alloy,-3.48,2.198,s*1.302,.177,.025,.023)
      for(let j=0;j<4;j++)box(dark,-2.81,2.56+j*.069,s*1.26,.37,.038,.027)
      for(const x of [-.66,.66,-3.7]){
        shape(new T.TorusGeometry(.622,.055,5,18,Math.PI).scale(1,1,2.2),dark,x,.552,s*1.165)
        box(black,x+.61,.48,s*1.074,.036,.55,.413)
        box(cream,x+.631,.26,s*1.074,.012,.029,.389)
      }
      box(teal,-5.077,1.781,s*.986,.04,.15,.403)
      box(cream,-5.079,1.887,s*.986,.043,.025,.406)
      box(black,-5.107,.619,s*.98,.09,.15,.34,.024)
      box(white,-5.16,.621,s*.98,.029,.058,.241)
      for(let j=0;j<3;j++)box(alloy,-5.154,1.304+j*.074,s*1.005,.032,.019,.268)
    }
    box(black,-5.08,3.531,0,.2,.157,2.49,.055)
    box(teal,-5.187,3.557,0,.026,.047,2.39)
    box(cream,-5.187,3.514,0,.028,.017,2.39)
    for(let j=-2;j<=2;j++)box(gold,-5.194,3.616,j*.49,.049,.053,.146)
    box(black,-5.238,.515,0,.088,.205,.608,.018)
    box(gold,-5.29,.515,0,.021,.148,.539)
  }
  for(let j=0;j<3+i;j++)box(i===2?alloy:steel,-5.186,.96+j*(.97/(2+i)),0,.047,.062,1.5,.018)
  for(const side of sides){
    box(alloy,-5.184,1.45,side*.77,.06,1.23,.05)
    if(i===1){
      box(black,-5.25,.69,side*.87,.19,.74,.08,.035)
      box(alloy,-5.25,.98,0,.14,.088,2.3,.04)
      for(let j=0;j<2;j++)box(white,-4.63,3.94,side*(.44+j*.42),.27,.22,.34,.06)
    }
    if(i===2){
      box(black,-4.87,3.56,0,.58,.22,2.55,.08)
      box(steel,-3.42,1.91,side*1.253,1.57,.14,.032,0,0,0,.15)
      box(alloy,-5.18,1.19,side*.99,.05,.039,.37)
    }
  }
  finish('Trim'+i)
}
box(glass,-4.932,2.91,0,.045,1.14,2.29,0,0,0,-.16)
for(const s of sides)box(glass,-4.13,2.91,s*1.177,1.48,1.11,.03)
finish('Windows')
for(const s of sides)box(white,-5.16,1.052,s*.983,.026,.103,.38)
finish('Headlamps')
// Dry van, lower rails, latches, reflectors and undercarriage
box(dark,5.25,1.23,0,12.73,.18,2.42)
box(white,5.25,2.68,0,12.75,2.73,2.51,.045)
box(dark,9.6,1.04,0,4.15,.22,1.42)
box(steel,11.45,.59,0,.16,.15,2.46)
for(const s of sides){
  box(steel,2,.86,.92*s,.2,.67,.19)
  box(black,2,.54,.92*s,.45,.075,.32)
  for(const y of [.65,.92])box(alloy,4.84,y,1.16*s,5.43,.13,.056)
  for(const x of [2.36,4.85,7.32])box(steel,x,.87,1.09*s,.071,.57,.08)
  for(const y of [1.34,4.035])box(alloy,5.25,y,s*1.26,12.79,.09,.05)
  for(let i=0;i<25;i++)box(0xc7cdd0,-.98+.52*i,2.72,s*1.259,.027,2.47,.017)
  box(dark,5.25,1.86,s*1.28,12.75,.66,.04)
  box(orange,5.25,2.26,s*1.28,12.75,.081,.04)
  for(let i=0;i<3;i++)box(i===2?gold:orange,1+i*.49,2.77,s*1.287,.32,1.35,.032,0,0,0,-.45)
  for(let i=0;i<13;i++)box(i%2?red:white,-.73+i,1.22,s*1.22,.78,.065,.04)
  for(let i=0;i<6;i++)box(gold,-.9+2.45*i,1.39,s*1.295,.16,.08,.03)
  box(black,11.47,.68,s*1.02,.07,.84,.49)
  box(dark,11.64,2.68,s*.624,.051,2.72,1.23)
  box(0xdce1de,11.68,2.68,s*.624,.048,2.61,1.17)
  for(const z of [.26,.95]){
    box(steel,11.73,2.7,z*s,.06,2.56,.052)
    for(const y of [1.68,2.56,3.73])box(alloy,11.77,y,z*s,.055,.083,.13)
    box(dark,11.79,1.98,z*s,.05,.059,.37)
  }
  for(let j=0;j<4;j++)box(steel,11.72,1.61+j*.71,s*1.14,.08,.09,.24)
  box(red,11.74,1.45,s*.58,.03,.06,1.08)
  box(dark,11.62,1.11,s*.89,.2,.29,.69,.04)
  box(gold,11.74,1.11,s*1.13,.04,.16,.14)
  box(steel,11.45,.85,s*.61,.1,.52,.12)
}
finish('Trailer')
for(const s of sides)box(red,11.74,1.11,s*.9,.04,.16,.28)
finish('Brake')
for(const s of sides)box(alloy,11.74,1.11,s*.67,.04,.16,.12)
finish('Reverse')
// Wheel faces point outwards along local +Z
// Continuous tyre shoulder. No protruding boxes or intersecting sidewall decals.
const section=[
  [0,-.18],[.491,-.18],[.53,-.163],[.55,-.133],
  [.55,-.056],[.546,-.052],[.546,-.042],[.55,-.038],
  [.55,.038],[.546,.042],[.546,.052],[.55,.056],
  [.55,.133],[.53,.163],[.49,.18],[.466,.18],[.458,.187],[.45,.18],[.40,.18]
]
const tyre=new T.LatheGeometry(section.map(([r,y])=>new T.Vector2(r,y)),56)
shape(tyre,rubber,0,0,0,half)
disk(black,0,0,.182,.435,.014,36)
disk(alloy,0,0,.196,.335,.043,32)
disk(steel,0,0,.219,.275,.015)
disk(dark,0,0,.229,.155,.034)
disk(alloy,0,0,.25,.11,.04)
finish('Wheel')
for(let i=0;i<10;i++){
  const a=i*Math.PI/5
  disk(black,.219*Math.cos(a),.219*Math.sin(a),.229,.041,.009,8)
  disk(alloy,.131*Math.cos(a),.131*Math.sin(a),.252,.014,.014,6)
}
// A single valve and balance mark provide a non-repeating rotation cue.
disk(black,.29,0,.221,.018,.011,8)
disk(gold,.29,0,.23,.01,.01,8)
finish('WheelDetails')
// Interior with distinct footwell, seats, dash, instrument cowl and vents
box(dark,-3.66,1.68,0,2.46,.09,2.33)
box(black,-3.64,3.445,0,2.31,.082,2.32)
box(dark,-4.72,2.17,0,.59,.56,2.37,.08)
box(0x38434c,-4.69,2.445,0,.56,.064,2.34,.022)
box(dark,-4.53,2.267,0,.41,.351,2.29,.042)
box(black,-4.28,2.31,.57,.36,.155,.16,.053,0,0,.53)
box(dark,-4.39,2.18,-.10,.39,.63,.49,.06)
// A two-tone fascia and hood, all baked into the original single cabin draw.
const graphite=0x26282a,tan=0xb3a391,peacock=0x109799
box(graphite,-4.462,2.441,-.73,.3,.132,.819,.035)
box(tan,-4.428,2.232,-.747,.264,.257,.788,.039)
box(black,-4.29,2.286,-.735,.023,.048,.18,.008)
box(steel,-4.274,2.296,-.735,.016,.013,.148)
for(const [y,c] of [[2.384,peacock],[2.403,gold]]){
  box(c,-4.287,y,-.737,.022,.011,.822)
  box(c,-4.201,y+.13,-.1,.033,.008,.455)
}
box(graphite,-4.444,2.627,.569,.313,.05,.71,.023)
for(const s of sides){
  box(steel,-4.32,2.49,.57+s*.285,.024,.218,.009)
  box(graphite,-4.287,2.503,.57+s*.325,.089,.242,.052,.017)
  const z=-.1+s*.096
  box(black,-4.294,2.568,z,.213,.085,.178,.014)
  for(let i=0;i<4;i++)box(steel,-4.18,2.542+.017*i,z,.012,.005,.146)
  box(black,-4.226,2.394,-.1+s*.224,.117,.239,.037,.009)
  for(let i=0;i<5;i++)box(i===2?gold:steel,-4.164,2.322+.037*i,-.1+s*.224,.01,.01,.021)
}
// Original Blockbench web export. Reuse just the visible faces of the
// bezel and bake their colour into the single dashboard draw.
const bytesRing=readFileSync(new URL('./DashKnob.glb',import.meta.url))
const dialAsset=await new GLTFLoader().parseAsync(bytesRing.buffer.slice(bytesRing.byteOffset,bytesRing.byteOffset+bytesRing.length),'')
const ring=dialAsset.scene.getObjectByName('tube').geometry.clone()
const index=ring.index.array,keep=[]
for(let i=0;i<index.length;i+=3){
  if(ring.attributes.normal.getY(index[i])>-.99)keep.push(index[i],index[i+1],index[i+2])
}
ring.setIndex(keep)
ring.scale(.104,.104,.104)
for(let j=-1;j<=1;j++){
  const z=-.1+j*.126
  shape(ring,steel,-4.193,2.223,z,0,0,-half)
  for(const [x,r,c] of [[-4.167,.045,black],[-4.15,.037,graphite]])
    shape(new T.CylinderGeometry(r,r,.021,16),c,x,2.223,z,0,0,half)
  box(white,-4.138,2.25,z,.006,.015,.005)
}
box(black,-4.213,2.089,-.1,.113,.089,.348,.015)
box(black,-4.51,2.49,.57,.36,.31,.78,.065)
box(black,-4.39,2.394,-.1,.406,.25,.46,.028)
for(const s of sides){
  box(dark,-3.29,2.42,s*.57,.2,1.14,.56,.097)
  box(black,-3.29,3.01,s*.57,.18,.32,.39,.069)
  box(dark,-3.86,2.01,s*.57,.73,.19,.6,.08)
  box(dark,-3.8,2.09,s*1.14,1.64,.58,.11,.045)
  box(steel,-4.09,2.26,s*1.073,.3,.039,.04)
}
for(const z of [-.98,1.068]){
  box(black,-4.31,2.457,z,.072,.111,.15)
  for(let j=0;j<4;j++)box(steel,-4.27,2.426+.02*j,z,.012,.006,.132)
}
// Forward is -X. Reflect the moulding so the driver sits on -Z (right).
// Reverse each non-indexed triangle to retain outward-facing surfaces.
for(const part of parts){
  part.scale(1,1,-1)
  for(const {array:a} of Object.values(part.attributes)){
    for(let i=0;i<a.length;i+=9)for(let j=i;j<i+3;j++)
      [a[j],a[j+3]]=[a[j+3],a[j]]
  }
}
finish('Cabin')
box(dark,0,0,0,.063,.137,.184,.025)
shape(new T.TorusGeometry(.231,.0215,10,64),0x242932,0,0,0,0,half)
for(const s of sides){
  box(black,0,-.013,s*.149,.047,.075,.17,.022,s*.18)
  box(steel,.014,-.051,s*.15,.019,.009,.118,.004,s*.18)
  box(black,0,-.132,s*.056,.039,.196,.039,.015,s*.27)
  box(alloy,.021,-.139,s*.056,.009,.164,.009,.003,s*.27)
  for(let k=0;k<3;k++)for(let j=0;j<2;j++){
    box(0x455360,.027,.004-j*.025,s*(.116+k*.023),.011,.022,.02,.004)
    box(white,.034,.004-j*.025,s*(.116+k*.023),.003,.003,.01)
  }
}
for(let j=0;j<60;j++){
  const a=j*Math.PI/30
  box(0x977a55,.015,Math.cos(a)*.219,Math.sin(a)*.219,.003,.003,.011,0,a)
}
box(black,.032,0,0,.034,.153,.195,.016)
box(dark,.05,0,0,.015,.142,.185,.007)
box(steel,.021,.234,0,.006,.034,.018)
finish('Steering')
const bytes=await new GLTFExporter().parseAsync(rig,{binary:true})
writeFileSync('assets/models/longhaul.glb',new Uint8Array(bytes))
console.log(bytes.byteLength,'bytes')

