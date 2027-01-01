import * as T from '../../vendor/three.module.min.js'

// Bake the static fittings once per vehicle type, in metres. Nose points down -X.
const rubber=0x15191e,glass=0x243849,alloy=0xabb5bf,chrome=0xd6dfe2
function builder(){
  const positions=[],colors=[],tint=new T.Color()
  function point(v){positions.push(...v);colors.push(tint.r,tint.g,tint.b)}
  function quad(a,b,c,d){point(a);point(b);point(c);point(c);point(d);point(a)}
  function loft(color,sections){
    tint.setHex(color)
    let prev
    for(const [x,y,h,w,top=w] of sections){
      const r=Math.min(.07,(h-y)*.24)
      const ring=[[y,-w+r],[y+r,-w],[h-r,-top],[h,-top+r],[h,top-r],[h-r,top],[y+r,w],[y,w-r]].map(([y,z])=>[x,y,z])
      if(prev){
        for(let i=0;i<8;i++){const j=(i+1)%8;quad(prev[i],prev[j],ring[j],ring[i])}
      }else for(let i=0;i<3;i++)quad(ring[i],ring[7-i],ring[6-i],ring[i+1])
      prev=ring
    }
    for(let i=0;i<3;i++)quad(prev[i],prev[i+1],prev[6-i],prev[7-i])
  }
  function bake(g,color){
    tint.setHex(color)
    const p=g.attributes.position
    for(let i=0;i<(g.index?.count??p.count);i++){
      const j=g.index?g.index.getX(i):i
      point([p.getX(j),p.getY(j),p.getZ(j)])
    }
  }
  function box(color,x,y,z,l,h,w,angle=0){
    bake(new T.BoxGeometry(l,h,w).rotateZ(angle).translate(x,y,z),color)
  }
  function finish(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.computeVertexNormals()
    return g
  }
  return {box,bake,loft,finish}
}
export function wheelGeometry(){
  const {bake,box,finish}=builder()
  for(const [radius,width,color] of [[.34,.21,rubber],[.235,.218,alloy],[.2,.224,0x303740],[.072,.244,chrome]]){
    bake(new T.CylinderGeometry(radius,radius,width,16).rotateX(Math.PI/2),color)
  }
  for(let i=0;i<3;i++)box(alloy,0,0,0,.43,.048,.236,i*Math.PI/3)
  return finish()
}
export function coachwork(type,near){
  const van=type===2,suv=type===1
  const l=van?2.6:2.225,w=van?1:.93,h=van?2.42:suv?1.76:1.48
  const belt=van?1.23:suv?1.1:.98
  const front=van?-1.92:-1.24,roof=van?-1.24:-.48,end=van?2.49:suv?1.68:.98
  const back=van?l-.045:suv?2.1:1.94
  const body=builder(),trim=builder(),{box,loft}=trim
  const white=0xffffff
  body.loft(white,[[-l,.29,belt-.13,w-.12],[-l+.28,.24,belt-.06,w],[front,.24,belt,w],[l-.25,.24,belt+.04,w],[l,.3,belt,w-.09]])
  loft(glass,[[front,belt-.03,belt+.02,w-.03],[roof,belt-.03,h-.05,w-.03,w-.16],[end,belt-.03,h-.05,w-.03,w-.16],[back,belt-.03,belt+.04,w-.03]])
  body.loft(white,[[roof-.04,h-.085,h-.028,w-.14],[roof+.22,h-.08,h,w-.14],[end,h-.08,h-.013,w-.14]])
  if(van)body.loft(white,[[-.36,belt-.04,h-.025,w,w-.105],[l-.09,belt-.04,h-.025,w,w-.105],[l,belt-.04,h-.08,w-.08,w-.15]])
  box(rubber,0,.14,0,l*1.86,.2,w*1.82)
  if(near){
    for(const s of [-1,1]){
      box(0x485660,-l-.024,belt-.244,s*(w-.258),.046,.162,.31)
      box(0xd3e4e4,-l-.054,belt-.235,s*(w-.263),.023,.092,.25)
      box(0xce6c24,-l-.057,belt-.22,s*(w-.106),.021,.085,.05)
      box(0x35424b,.08,belt-.13,s*(w+.006),l*1.56,.038,.022)
      if(suv||van)box(0x444d56,(roof+end)*.5,h+.05,s*.6,end-roof,.058,.062)
    }
    box(0x23272b,-l,.54,0,.045,.38,1.17)
    for(let i=0;i<4;i++)box(alloy,-l-.025,.42+i*.078,0,.012,.014,1.09)
    box(rubber,l,.38,0,.05,.14,1.63)
    box(chrome,l+.015,belt-.17,0,.04,.035,1.48)
    for(const side of [-1,1]){
      box(0xf3e9d0,side*(l+.04),.624,0,.025,.137,.48)
      for(let i=-3;i<=3;i++)box(rubber,side*(l+.056),.624,i*.05,.01,.064,.02)
      box(rubber,0,.29,side*w,l*1.8,.1,.035)
      box(rubber,front+.24,belt+.08,side*(w+.068),.12,.045,.24)
      box(glass,front+.24,belt+.165,side*(w+.136),.15,.14,.23)
      box(alloy,front+.32,belt+.165,side*(w+.136),.012,.11,.19)
      const mid=van?-.41:.22
      box(rubber,mid,(h+belt)/2,side*(w-.099),.109,h-belt-.08,.135)
      for(const seam of [front,mid,van?1.45:1.19]){
        box(0x363b41,seam,(belt+.35)/2,side*w,.014,belt-.35,.012)
        if(seam!==front)box(alloy,seam-.16,belt-.095,side*w,.176,.042,.036)
      }
      for(const ax of [-1,1]){
        const arch=new T.TorusGeometry(.365,.035,5,14,Math.PI)
        trim.bake(arch.translate(ax*l*.64,.34,side*w),rubber)
      }
      if(suv)box(alloy,.6,h+.023,side*.64,1.82,.055,.052)
      if(van){
        box(glass,l,1.78,side*.426,.025,.71,.746)
        box(rubber,l+.01,1.35,0,.021,1.94,.023)
        box(alloy,l+.023,1.16,side*.12,.05,.042,.16)
      }
      const run=roof-front,rise=h-belt
      body.box(white,(front+roof)/2,(h+belt)/2,side*(w-.1),Math.hypot(run,rise),.061,.128,Math.atan2(rise,run))
      if(!van)body.box(white,(end+back)/2,(h+belt)/2,side*(w-.1),Math.hypot(back-end,rise),.106,.145,-Math.atan2(rise,back-end))
    }
  }else{
    for(const ax of [-1,1])box(rubber,ax*l*.64,.33,0,.63,.64,w*2.04)
  }
  return [body.finish(),trim.finish()]
}

// Fixed colour fittings for local vehicles, including riders. Single baked
// draw per silhouette and LOD. Tyres and lamps use the common dynamic batches.
export function indian(type,near){
  const {loft,box,bake,finish}=builder()
  const saffron=0xf4ae18,cream=0xf4e5bd,blue=0x12619a,red=0xb42522,skin=0xb47850
  function oval(col,x,y,z,w,h,d){
    bake(new T.SphereGeometry(.5,near?9:6,near?6:4).scale(w,h,d).translate(x,y,z),col)
  }
  function rider(x,y,shirt,helmet=false){
    oval(shirt,x,y,0,.43,.68,.44)
    oval(skin,x-.06,y+.42,0,.23,.31,.24)
    oval(helmet?0x232732:rubber,x-.04,y+.51,0,.28,.21,.28)
    if(helmet)box(glass,x-.19,y+.46,0,.09,.11,.22)
    for(const side of [-1,1]){
      box(0x293441,x-.12,y-.31,side*.15,.43,.14,.14,.24)
      box(0x293441,x-.23,y-.54,side*.16,.13,.46,.13,-.18)
      box(rubber,x-.26,y-.76,side*.16,.22,.1,.14)
      box(shirt,x-.14,y+.06,side*.21,.37,.12,.11,.48)
      box(skin,x-.42,y,side*.21,.29,.087,.09,-.22)
    }
  }
  if(type===3){
    // Auto rickshaw, curved windscreen, open passenger bay and vinyl hood.
    loft(0x212728,[[-1.34,.36,.85,.37],[-1,.23,1,.65],[1.26,.26,1.05,.69],[1.35,.35,1,.61]])
    loft(glass,[[-1.31,.84,.88,.4],[-.99,.84,1.63,.59,.51],[-.9,.84,1.65,.56,.53]])
    loft(saffron,[[-1.1,1.59,1.67,.54],[-.84,1.57,1.81,.67,.57],[1.14,1.57,1.82,.69,.58],[1.34,1.56,1.64,.61]])
    box(rubber,1.22,1.31,0,.18,.71,1.27)
    box(glass,1.32,1.34,0,.03,.32,.89)
    box(saffron,1.34,.85,0,.035,.14,1.2)
    box(0x52332a,.81,.78,0,.41,.24,1.04)
    box(0x52332a,.97,1.04,0,.16,.57,1)
    for(const s of [-1,1]){
      box(saffron,-.12,1.26,s*.63,.063,.75,.06)
      box(saffron,0,.86,s*.666,2.3,.1,.043)
      box(rubber,.33,.29,s*.67,1.15,.08,.16)
      if(near)box(chrome,-.99,1.15,s*.715,.11,.14,.12)
    }
    rider(-.41,1.06,0xafa68a)
    box(saffron,-1.28,.59,0,.16,.21,.82)
  }else if(type===4){
    box(rubber,0,.44,0,1.12,.27,.27)
    box(alloy,-.58,.63,0,.077,.87,.16,-.29)
    box(rubber,.5,.4,0,.61,.085,.17,-.23)
    oval(0xba3422,-.25,.81,0,.61,.41,.39)
    oval(rubber,.37,.8,0,.92,.19,.38)
    box(chrome,.46,.33,.204,.8,.11,.1,.15)
    box(0xb52017,.84,.75,0,.22,.13,.26)
    box(rubber,-.49,1.01,0,.06,.05,.73)
    box(glass,-.66,1,0,.21,.28,.31)
    if(near)for(let k=0;k<5;k++)box(alloy,-.11,.39+.047*k,0,.32,.019,.37)
    rider(.07,1.13,0x497798,true)
  }else if(type===5){
    box(0x24343c,0,.62,0,3.16,.41,.82)
    loft(blue,[[-1.78,.78,1.35,.44],[-1.55,.78,1.55,.51],[.04,.81,1.54,.49]])
    box(rubber,-1.79,1.1,0,.04,.47,.74)
    box(rubber,-.74,1.95,.36,.084,1,.09)
    box(alloy,-.74,1.89,.36,.12,.47,.12)
    box(rubber,.89,1.26,0,.37,.57,.54)
    for(const s of [-1,1]){
      box(blue,.99,1.48,s*.74,1.5,.09,.49)
      box(blue,.99,1.21,s*.49,1.3,.56,.07)
      box(rubber,1.35,1.99,s*.56,.07,1.31,.07)
    }
    if(near)for(let j=-3;j<=3;j++)box(alloy,-1.82,1.1,j*.09,.02,.43,.022)
    box(cream,.8,2.64,0,1.77,.12,1.66)
    rider(.59,1.61,cream)
  }else{
    // Red state transport coach with cream window band and luggage rack.
    loft(red,[[-5.4,.55,1.54,1.13],[-5.16,.4,1.65,1.25],[5.17,.4,1.65,1.25],[5.4,.54,1.55,1.15]])
    loft(glass,[[-5.36,1.52,2.73,1.14],[-5.16,1.51,2.94,1.24],[5.13,1.51,2.94,1.24],[5.33,1.51,2.82,1.15]])
    loft(cream,[[-5.39,2.71,3.01,1.16],[-5.07,2.75,3.22,1.25,1.1],[5.14,2.75,3.21,1.25,1.11],[5.38,2.75,3,1.13]])
    box(cream,5.33,2.15,0,.13,1.36,2.29)
    box(glass,5.41,2.23,0,.03,.71,1.71)
    box(0x281f17,-5.406,2.87,0,.05,.27,1.39)
    box(rubber,-5.4,1.09,0,.05,.46,1.37)
    box(cream,-5.39,2.14,0,.06,1.14,.058)
    for(const s of [-1,1]){
      box(rubber,s*5.38,.58,0,.11,.24,2.38)
      box(saffron,0,1.33,s*1.246,10.42,.095,.038)
      box(cream,0,1.64,s*1.24,10.43,.19,.05)
      for(let j=0;j<=9;j++)box(cream,-5.09+j*1.13,2.22,s*1.23,.099,1.16,.068)
      if(near){
        box(chrome,0,2.04,s*1.253,10.3,.046,.025)
        box(rubber,-5.06,2.28,s*1.37,.18,.36,.14)
        for(let k=0;k<3;k++)box(alloy,.21,3.25+k*.087,s*.94,7.2,.043,.048)
        for(let k=-3;k<=3;k++)box(rubber,k,3.32,s*.94,.035,.26,.05)
        for(let j=0;j<9;j++)box(alloy,-5.435,1.1,(j-4)*.137,.022,.39,.026)
      }
    }
    for(const x of [-4.47,3.36]){
      box(cream,x,1.64,1.26,1.04,2.26,.036)
      for(const k of [-1,1])box(glass,x+k*.24,1.74,1.271,.41,1.87,.043)
    }
    if(near)for(let j=0;j<7;j++)box(saffron,-5.438,2.87,(j-3)*.125,.019,.083+.03*(j%3),.087)
  }
  if(near&&type!==4)for(const side of [-1,1]){
    const x=side*(type===6?5.44:type===5?1.79:1.35)
    box(saffron,x,.71,0,.042,.14,.42)
    for(let k=-3;k<=3;k++)box(rubber,x+side*.023,.71,k*.05,.01,.077,.024)
  }
  return finish()
}
