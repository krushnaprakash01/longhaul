import * as T from '../../vendor/three.module.min.js'
import {centre,branch,local,tangent,sector,rural} from './route.js'

// Original fictional businesses. Paint once, then share one texture across tiles.
const stores=[
  ['विदर्भ टायर्स','TYRES  •  WHEEL CARE','#163449','#ffba35'],
  ['शेगाव कचोरी','FRESH KACHORI','#ac311b','#ffecae'],
  ['अमृत चहा','TEA   /   SNACKS','#1c655a','#faf1c8'],
  ['साई किराणा','GENERAL STORES','#60332b','#ffe98b'],
  ['माऊली भोजनालय','PURE VEG  •  THALI','#de8727','#402312'],
  ['समर्थ मेडिकल','+  PHARMACY','#076a63','#ffffff'],
  ['महाराष्ट्र बुक डेपो','BOOKS  •  STATIONERY','#194673','#ffeece'],
  ['कृषी सेवा केंद्र','AGRO SERVICES','#427436','#fff6bb'],
  ['स्वागत लॉज','ROOMS  •  RECEPTION','#5f3144','#ffd899'],
  ['दूध डेअरी','MILK   /   LASSI','#267295','#ffffff'],
  ['विठ्ठल हार्डवेअर','TOOLS  &  SUPPLIES','#733826','#ffd264'],
  ['न्यू मोटर्स','DIESEL SERVICE','#244151','#ffede1'],
  ['शेगाव बस थांबा','SHEGAON   •   BUS STOP','#982c27','#ffffff'],
  ['वाटिका चौक','VATIKA CHOWK','#145346','#ffffff'],
  ['शेगाव','SHEGAON   •   40 km/h','#f4bd47','#282a2a'],
  ['अकोला  ↑','AKOLA    /    STRAIGHT','#145745','#ffffff']
]
function graphics(){
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=2048
  const g=canvas.getContext('2d')
  stores.forEach(([title,line,bg,fg],i)=>{
    g.save();g.translate(i%2*512,Math.floor(i/2)*256)
    g.fillStyle=bg;g.fillRect(0,0,512,256)
    g.strokeStyle=fg;g.lineWidth=3;g.strokeRect(9,9,494,238)
    g.fillStyle=fg;g.textAlign='center'
    // UVs compress this square lettering vertically on the fascia.
    g.scale(1,1.85)
    g.font='bold 62px "Nirmala UI", "Noto Sans Devanagari", sans-serif'
    g.fillText(title,256,78,456)
    g.font='bold 23px Arial';g.fillText(line,256,116,460)
    g.restore()
  })
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const material=new T.MeshLambertMaterial({map,side:T.DoubleSide})
  material.name='Shopfront'
  return material
}

export function market(){
  let signs
  const barrel=new T.CylinderGeometry(.5,.5,1,12)
  const round=new T.CylinderGeometry(.5,.5,1,12).rotateX(Math.PI/2)
  return function district({base,group,box,bulbs,barriers,strip,detail,addInstances}){
    if(rural||sector(base)!==0||local(base)>=1080)return
    const boards=[],uv=[],drums=[],tires=[]
    const start=local(base),end=Math.min(start+200,1080),origin=base-start
    // Local coordinates: frontage along the road, depth positive away from it.
    function frame(t,side,offset,fn=centre){
      const u=origin+t,a=tangent(fn,u),c=Math.cos(a),s=Math.sin(a),z=fn(u)+offset
      const point=(x,d)=>[u+x*c-side*d*s,z+x*s+side*d*c]
      function part(rows,color,x,y,d,w,h,l){
        const [p,q]=point(x,d)
        rows.push([color,p,y,q,w,h,l,a])
      }
      function solid(color,x,y,d,w,h,l){
        const [p,q]=point(x,d)
        box(color,p,y,q,w,h,l,a)
      }
      function hit(kind,x,d,w,l){
        const [p,q]=point(x,d)
        barriers?.add(kind,p,q,w,l,a)
      }
      function board(id,x,y,d,w,h,front=false){
        const col=id%2,row=Math.floor(id/2)
        for(const [i,j] of [[0,0],[1,0],[1,1],[1,1],[0,1],[0,0]]){
          const dx=(i-.5)*w
          const [p,q]=front?point(x,d-side*dx):point(x+side*dx,d)
          boards.push(base-p,y+(j-.5)*h,q)
          uv.push((col+.005+i*.99)/2,1-(row+.99-j*.98)/8)
        }
      }
      return {solid,hit,board,small:(...v)=>part(detail,...v),light:(...v)=>part(bulbs,...v),
        drum:(...v)=>part(drums,...v),wheel:(...v)=>part(tires,...v)}
    }
    const sand=[0xe2ccb0,0xa3bebc,0xe4bb83,0xddd9c9,0xc89a80,0xb5bf9d,0xd8b5a8]
    const dark=0x292c30,iron=0x53595a,glass=0x233740
    function shop(t,side,id,offset,fn=centre){
      const {solid:b,small:f,board,drum,wheel,light,hit}=frame(t,side,offset,fn)
      const paint=sand[(t+id)%sand.length],trim=Number.parseInt(stores[id][2].slice(1),16)
      const floors=(id*7+t)%3,H=4.4+floors*3.04,w=id===11?10:8.8
      b(paint,0,H/2,4.2,w,H,8.4)
      hit('Shop',0,4.2,w,8.4)
      // Narrow shading bands under projecting trim and awnings on Low.
      b(0x6c5d50,0,.15,-1.92,w,.028,.71)
      b(0x877869,0,.19,-.74,w,.38,1.52)
      b(0xd0c5b2,0,.18,-1.68,w,.17,.39)
      // Sun-facing end walls, with a plinth, high vents and painted shop names.
      b(0x9b8870,0,.4,4.21,w+.05,.81,8.42)
      if([5,23,54,108,160,208,256,427,576,638,683,758,820,889,974,1025].includes(t)){
        b(0xf3e9c8,-w/2-.021,2.34,3.49,.055,1.94,5.84)
        board(id,-w/2-.065,2.34,3.49,5.63,1.74,true)
        b(trim,-w/2-.02,.91,4.21,.068,.21,8.41)
      }
      for(let n=0;n<floors;n++){
        for(const d of [2.25,5.92]){
          b(0x5d564f,-w/2-.03,5.9+n*3.04,d,.11,1.51,1.44)
          b(glass,-w/2-.1,5.9+n*3.04,d,.06,1.36,1.26)
          f(0xd1ceb6,-w/2-.156,5.9+n*3.04,d,.06,1.36,.07)
          b(0xc0ac91,-w/2-.22,6.78+n*3.04,d,.53,.095,1.75)
        }
      }
      f(iron,-w/2+.18,H/2,-.11,.1,H,.11)
      b(0x766556,0,H+.1,4.2,w+.22,.21,8.69)
      b(paint,0,H+.42,.13,w,.62,.23)
      if(id%2===0){
        drum(0x343a40,1.85,H+.95,3,1.65,1.69,1.65)
        drum(0x191e22,1.85,H+1.83,3,1.41,.12,1.41)
      }
      // Recessed display with a roller shutter, counter, merchandise and awning.
      b(0x282426,0,1.63,-.035,w-.72,2.63,.1)
      b(iron,2.46,1.64,-.121,2.53,2.54,.09)
      for(let k=0;k<13;k++)f(0x828788,2.46,.49+k*.19,-.18,2.53,.033,.04)
      for(const x of [-3.83,1.09,3.83])b(0xe3d5bb,x,1.62,-.24,.23,2.85,.45)
      b(0x594535,-1.35,.83,-.62,4.38,.94,.89)
      b(0xb79c71,-1.35,1.32,-.65,4.52,.1,.99)
      for(let k=0;k<2;k++){
        f(0x836047,-1.36,1.56+k*.47,-.18,4.38,.064,.28)
        for(let j=0;j<8;j++)f([0xf0b73d,0x9f3821,0x648155,0xdad3b0,0xb88041][(j+k+id)%5],-3.22+j*.52,1.76+k*.47,-.265,.39,.33,.22)
      }
      b(0x5d5447,0,4.25,-.035,w,.11,.12)
      b(trim,0,3.56,-.21,w-.35,1.34,.41)
      board(id,0,3.56,-.428,6.14,1.27)
      b(trim,0,2.91,-1.03,w-.35,.12,2.08)
      b(trim,0,2.76,-2.01,w-.35,.28,.14)
      for(let k=-4;k<=4;k++)f(0xf1ddae,k*.896,2.76,-2.1,.25,.26,.035)
      light(0xffeaca,-1.2,2.815,-1.29,3.5,.052,.085)
      for(let n=0;n<floors;n++){
        const h=4.37+n*3.04
        b(0xa99480,0,h,-.55,w+.12,.17,1.28)
        for(const x of [-2.23,0,2.23]){
          b(0x735f50,x,h+1.47,-.064,1.72,1.87,.13)
          b(glass,x,h+1.47,-.149,1.54,1.69,.05)
          f(0xc9c4ab,x,h+1.47,-.203,.059,1.7,.05)
          b(0xc0af91,x,h+2.47,-.33,2,.102,.73)
        }
        for(const y of [.44,.97])b(iron,0,h+y,-1.09,w,.065,.065)
        for(let k=-6;k<=6;k++)f(iron,k*.7,h+.52,-1.09,.046,1,.046)
        if(!n){
          f(0xd4cfc3,3.56,h+1.47,-.28,1.02,.7,.5)
          wheel(iron,3.56,h+1.47,-.54,.52,.52,.04)
        }
      }
      if([1,2,4,9].includes(id)){
        // Glass case with snack trays and a brass tea urn.
        f(0x86a3a3,-.35,1.64,-1.03,1.65,.6,.12)
        for(const y of [1.46,1.73,1.99])f(0xbac4bc,-.35,y,-1.12,1.81,.053,.35)
        for(const x of [-1.21,.51])f(iron,x,1.69,-1.13,.049,.71,.059)
        for(let n=0;n<5;n++)f(0xd6933c,-1+n*.31,1.58,-1.16,.234,.151,.14)
        drum(0xb78341,-2.88,1.71,-.89,.53,.69,.53)
        drum(0x55412e,-2.88,2.08,-.89,.6,.07,.6)
      }
      if(id===0||id===11)for(let j=0;j<3;j++){
        wheel(0x191c21,-3+j*.91,.72,-2.15,1.04,1.04,.39)
        wheel(iron,-3+j*.91,.72,-2.16,.55,.55,.415)
      }
      if(id===1||id===3||id===9){
        for(let k=0;k<3;k++)f(k===1?0xda7121:0x49744d,2,.38+k*.37,-2.31,.88,.34,.58)
        drum(0xb3aaa0,-2.17,1.6,-.87,.46,.54,.46)
      }
    }
    function bus(t){
      const {solid:b,small:f,board,hit,wheel,light}=frame(t,-1,-6.25)
      b(0x3d3832,0,.001,0,10.7,.016,2.58)
      b(0xa32e23,0,1.24,0,10.6,1.41,2.43)
      b(0xe1bf8c,0,2.52,0,10.6,1.37,2.42)
      b(0xe6cdb0,0,3.25,0,10.77,.17,2.51)
      b(0xf3b62c,0,1.67,0,10.63,.14,2.48)
      b(dark,0,.59,0,10.69,.24,2.47)
      for(let j=-4;j<5;j++){
        b(glass,j*1.14,2.49,0,1.036,1.09,2.46)
        f(iron,j*1.14,2.74,0,1.04,.054,2.49)
      }
      for(const s of [-1,1]){
        b(glass,s*5.31,2.47,0,.06,1.12,2.25)
        b(0xe8ad31,s*5.36,.87,0,.06,.18,.6)
        for(const d of [-1,1]){
          wheel(dark,s*3.42,.53,d*1.09,1.06,1.06,.43)
          wheel(iron,s*3.42,.53,d*1.09,.59,.59,.46)
          f(s<0?0xe9462f:0xfff3c0,s*5.37,1.03,d,.09,.23,.22)
        }
      }
      hit('Bus',0,0,10.7,2.51)
      b(0x697780,0,1.59,4,7.7,3,.19)
      b(0x425865,0,3.12,3,8,.22,2.57)
      for(const x of [-3.7,3.7])b(iron,x,1.62,2,.11,3.22,.11)
      b(0x943d30,0,.65,3.48,5,.13,.67)
      for(const x of [-2,2])b(iron,x,.36,3.48,.16,.6,.36)
      light(0xffedbc,0,2.96,2.4,4,.08,.16)
      b(0x743827,0,3.58,1.79,6.21,1.23,.15)
      board(12,0,3.58,1.69,5.89,1.12)
      b(iron,-4.45,1.91,2,.13,3.89,.13)
      board(12,-4.54,3.57,2,3.11,.91,true)
      hit('Bus sign',-4.45,2,.18,.18)
      hit('Bus stop',0,3,8,2.5)
    }
    function auto(t,side,offset){
      const {solid:b,small:f,wheel,hit}=frame(t,side,offset)
      b(0x413c36,0,.002,0,2.84,.014,1.53)
      b(0x242527,0,.68,0,2.72,.71,1.41)
      b(0xf3b523,.02,1.04,0,2.71,.22,1.45)
      b(0x161d24,-.46,1.43,0,1.74,.62,1.38)
      b(0xe5a633,0,1.84,0,2.65,.22,1.45)
      b(glass,1.23,1.42,0,.095,.62,1.34)
      f(0xffbd35,-1.38,.63,0,.05,.18,.52)
      wheel(dark,.99,.27,0,.54,.54,.22)
      for(const k of [-1,1]){
        wheel(dark,-.8,.27,.65*k,.54,.54,.22)
        wheel(iron,-.8,.27,.65*k,.31,.31,.24)
        f(0xdb3926,-1.38,.79,k*.55,.06,.2,.09)
      }
      hit('Rickshaw',0,0,2.8,1.54)
    }
    function wayfinding(t,id,offset){
      const {solid:b,board,hit}=frame(t,-1,offset)
      for(const d of [-1.5,1.5])b(iron,0,1.18,d,.1,2.5,.1)
      b(iron,0,2.81,0,.12,1.31,3.95)
      board(id,-.078,2.81,0,3.84,1.23,true)
      hit('Sign',0,0,.14,3.95)
    }
    function fruitCart(t,offset){
      const {solid:b,small:f,wheel,hit}=frame(t,-1,offset)
      b(0x487676,0,.9,0,2.44,.26,1.24)
      for(const x of [-.86,.86])for(const d of [-.51,.51]){
        wheel(dark,x,.39,d,.77,.77,.09)
        wheel(0x979185,x,.39,d,.62,.62,.11)
        f(iron,x,1.69,d,.054,1.86,.054)
      }
      for(let j=-4;j<=4;j++)b(j%2?0xeaab42:0xb44322,j*.309,2.58,0,.31,.105,1.82)
      for(let j=0;j<3;j++){
        b(0x94663c,(j-1)*.78,1.14,0,.75,.25,1.08)
        for(let k=0;k<12;k++)f([0xc3411c,0xe2a12b,0x90ab38][j],(j-1)*.78+(k%3-1)*.22,1.3,Math.floor(k/3)*.23-.35,.18,.14,.2)
      }
      hit('Fruit cart',0,0,2.52,1.34)
    }
    if(start===0){
      fruitCart(46,-6.34)
      fruitCart(59,21.06)
      wayfinding(17,14,-6.46)
      wayfinding(63,13,-6.55)
      bus(96)
      auto(34,-1,-5.75)
      auto(43,1,20.6)
      auto(113,-1,-5.8)
    }
    if(start===800)wayfinding(959,15,-7.7)
    // Attach each cable to the actual pole tops, including across the junction.
    function span(t,next,side,edge){
      const point=station=>{
        const at=origin+station+2,a=tangent(centre,at)
        return [at-side*4.02*Math.sin(a),centre(at)+edge+side*4.02*Math.cos(a)]
      }
      const [p,q]=point(t),[r,v]=point(next)
      const run=Math.hypot(r-p,v-q),a=Math.atan2(v-q,r-p)
      for(const offset of [-.52,.52])for(let k=0;k<4;k++){
        const m=(k+.5)/4,y0=7.43-.46*Math.sin(k*Math.PI/4),y1=7.43-.46*Math.sin((k+1)*Math.PI/4)
        detail.push([0x302e2a,p+(r-p)*m,(y0+y1)/2,q+(v-q)*m+offset,Math.hypot(run/4,y1-y0)+.02,.041,.041,a,Math.atan2(y0-y1,run/4)])
      }
    }
    // Separate strips leave the depot branch and its entire swept path clear.
    for(let t=start;t<end;t+=4){
      const u=t+origin,early=t<120,late=t>=560,cross=t>=68&&t<80
      strip(centre,u,u+4,19,early||late?44:53,-.024,0xb5a78c)
      if(early||late)strip(centre,u,u+4,-36,-4,-.023,0xbaa887)
      else{
        if(t<280||t>=400)strip(branch,u,u+4,-35,-4,-.023,0xc1ae8a)
        if(t>=192&&t<488)strip(centre,u,u+4,-4+branch(u)-centre(u),-4,-.035,0xb19c77)
      }
      if(t%28===0&&t<260&&t!==84){
        const back=branch(u)-29
        const h=6+(t/4)%5
        box(sand[(t/4+1)%7],u,h/2,back,18,h,8)
        box(0x7e675c,u,h+.15,back,18.4,.31,8.3)
        for(let k=2;k<h;k+=3)box(glass,u,k,back+4.08,15,1.33,.18)
        barriers?.add('Building',u,back,18,8)
      }
      if(cross){
        strip(centre,u,u+4,-42,46,-.005,0x575b60)
        if(t===72){
          for(const edge of [centre(u+2)-42,centre(u+2)+46]){
            box(0xd5b888,u+2,2.55,edge,13,5.2,6)
            box(0x663c31,u+2,5.21,edge,13.6,.29,6.6)
            box(iron,u+2,1.94,edge-Math.sign(edge)*3.05,7.8,4,.17)
            barriers?.add('Market gate',u+2,edge,13,6.2)
          }
        }
        continue
      }
      if(t===28||t===112||t===604||t===920){
        strip(centre,u+.11,u+3.6,-1.54,.28,-.001,0x43474a)
        strip(centre,u+.48,u+2.37,.28,.69,-.001,0x494d51)
      }
      if(t===64||t===80){
        for(let k=0;k<18;k++)strip(centre,u+.35,u+3.65,-1.91+k*1.06,-1.37+k*1.06,.009,0xe8e2d5)
      }
      for(const side of [-1,1]){
        if(side<0&&!early&&!late)continue
        const edge=side<0?-4:19
        const part=frame(t+2,side,edge),w=4/Math.cos(tangent(centre,u+2))+.025
        strip(centre,u,u+4,edge+Math.min(0,side*3.8),edge+Math.max(0,side*3.8),-.015,0x726e65)
        part.solid(0xb0a08a,0,.048,5.42,w,.18,3.55)
        part.solid(t%8?0xc7b88b:0x454241,0,.09,3.66,w,.23,.23)
        if(t%16===0){
          for(let j=0;j<5;j++)part.small(iron,-1+j*.17,.005,3.31,.105,.018,.39)
        }
        if(t%40===0||side<0&&t===116){
          part.solid(0x817668,0,3.86,4.02,.17,7.82,.17)
          part.solid(iron,0,7.36,4.02,.12,.13,1.6)
          part.hit('Utility pole',0,4.02,.2,.2)
          if(t<1040&&(side>0||t<116||late))span(t,side<0&&t===80?116:t+40,side,edge)
        }
      }
      if(t%24===0){
        const h=8+(t*19%11),z=centre(u)+42
        box(sand[t%7],u,h/2,z,20,h,10)
        for(let j=2;j<h;j+=3)box(0x425059,u,j,z-5.06,17,1.34,.18)
        barriers?.add('Building',u,z,20,10)
      }
    }
    // Hand-placed frontages separated by side roads, forecourts and depot yards.
    for(const t of [6,18,30,42,54,88,104,116,140,166,190,215,239,260,286,314,342,367,389,416,437,460,483,507,535,563,584,605,626,650,694,716,739,780,804,828,850,872,910,937,978,1000,1041]){
      if(t<start||t>=end)continue
      const id=(t*7+Math.floor(t/17))%12
      shop(t,1,id,25.6+(t%5)*.49)
    }
    const west=[[5,0],[23,1],[33,2],[43,3],[54,5],[108,4],[119,8],[160,7],[184,6],[208,4],[232,9],[256,11],[427,10],[454,7],[476,3],[502,2],[526,11],[554,1],[576,0],[598,7],[614,6],[638,9],[652,4],[683,3],[706,11],[758,10],[789,2],[820,4],[848,1],[889,8],[905,9],[931,3],[974,0],[994,7],[1025,11]]
    for(const [t,id] of west){
      if(t<start||t>=end)continue
      const depot=t>=120&&t<560
      shop(t,-1,id,-(depot?11.2:10.68)-(t%3)*.37,depot?branch:centre)
    }
    if(boards.length){
      signs??=graphics()
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(boards,3))
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      geo.computeVertexNormals()
      const mesh=new T.Mesh(geo,signs)
      mesh.userData.market=true
      group.add(mesh)
    }
    addInstances(barrel,drums)
    addInstances(round,tires)
  }
}
