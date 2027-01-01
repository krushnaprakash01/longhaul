import {ghat,grade,onDirt,corridor,local,rural,centre,gravel,roadHeight as stockHeight} from '../world/route.js'
import {config} from '../config.js'
import {spurHeight,mountainAt,onSpur,pavement,rutHeight,linkAt,spur,widening} from '../world/network.js'
function roadHeight(u,z){
  if(!onSpur(u,z))return stockHeight(u,z)
  return spurHeight(u)-.011+rutHeight(u,z,pavement(u))
}
const c=config.truck,d=config.dynamics
const approach=(a,b,d)=>a+Math.max(-d,Math.min(d,b-a))
export function spawn(loaded=true){
  return {x:0,z:0,yaw:0,tail:0,speed:0,steer:0,gear:1,shift:0,rpm:c.idle,
    mass:c.tare+(loaded?c.payload:0),distance:0,limited:false,heave:0,lift:0,pitch:0,nod:0,lean:0,sway:0,trail:0,bounce:0}
}
export function gearLabel(s){
  return s.gear<0?'R':(s.manual?'M':'D')+s.gear
}
export function shiftGear(s,delta){
  if(!s.manual)return 'M · Select manual first'
  if(s.gear<0)return 'Stop and press R for forward'
  if(s.shift>0)return 'Shifting'
  const gear=s.gear+delta
  if(gear<1||gear>c.ratios.length)return gearLabel(s)
  const rev=Math.abs(s.speed)*30*c.finalDrive*c.ratios[gear-1]/(Math.PI*c.radius)
  if(rev>c.manualLimit)return 'Slow down before downshifting'
  if(delta>0&&rev<c.idle*.85)return 'Build speed before shifting up'
  s.fromGear=s.gear
  s.gear=gear
  s.shift=s.shiftDuration=c.manualShift
  return gearLabel(s)
}
export function changeDirection(s){
  if(s.speed!==0)return false
  s.gear=s.gear<0?1:-1
  s.shift=0
  return true
}
// Follow a driver-selected line within the two uphill/downhill lanes.
// Steering changes the lateral target, never the actual position or yaw.
function steeringTarget(s,input,hill,v,lock,dt){
  const u=-s.x,tune=config.steering
  if(!hill||!input.ghatAssist||s.gear<0){
    s.ghatLine=null
    return input.turn*lock
  }
  const offset=s.z-centre(u)
  if(offset< -3||offset>6.5||Math.abs(s.yaw)>.85){
    s.ghatLine=null
    return input.turn*lock
  }
  const shift=input.turn*Math.min(tune.shiftSpeed,v*.24)*dt
  s.ghatLine=Math.min(tune.maxOffset,Math.max(-.65,(s.ghatLine??offset)+shift))
  const look=tune.preview+.55*v
  const targetZ=centre(u+look)+s.ghatLine
  const delta=targetZ-s.z
  const curvature=2*(delta*Math.cos(s.yaw)-look*Math.sin(s.yaw))/(look*look+delta*delta)
  const angle=Math.atan(c.wheelbase*curvature)
  return Math.max(-lock,Math.min(lock,angle))
}
export function step(s,input,dt=config.step){
  const reverse=s.gear<0, v=Math.abs(s.speed)
  const ratio=()=> (reverse?c.reverseRatio:c.ratios[s.gear-1])*c.finalDrive
  const shaft=v*30/(Math.PI*c.radius)
  s.shift=Math.max(0,s.shift-dt)
  if(!reverse && !s.manual && !s.shift){
    const before=s.gear
    const rpm=shaft*ratio()
    if(rpm>c.shiftUp && s.gear<c.ratios.length){s.gear++;s.shift=c.shiftTime}
    else if(rpm<c.shiftDown && s.gear>1){s.gear--;s.shift=c.shiftTime}
    if(s.gear!==before){s.fromGear=before;s.shiftDuration=c.shiftTime}
  }
  s.rpm=Math.max(c.idle,shaft*ratio())
  const drive=input.gas&&!input.brake&&!s.shift&&(!s.manual||s.rpm<c.manualLimit)
  const torque=c.torque*Math.min(1,1550/s.rpm)*(s.gear>1?Math.min(1,.72+.28*s.rpm/1100):1)
  const clutch=s.manual?Math.max(.22,Math.min(1,shaft*ratio()/c.idle+1/s.gear)):1
  const thrust=drive?Math.min(65000,clutch*torque*ratio()*c.efficiency/c.radius):0
  const dirt=onDirt(-s.x,s.z)
  const link=linkAt(-s.x),side=link&&onSpur(-s.x,s.z),surface=side?pavement(-s.x):'paved'
  const mud=surface==='mud',rough=surface==='rough'
  const off=link?!side&&Math.abs(s.z-centre(-s.x)-7.5)>11.6+widening(-s.x)&&Math.abs(s.z-spur(-s.x))>4.4:rural?Math.abs(s.z-centre(-s.x)-1.8)>3.6:
    !dirt&&corridor(-s.x)&&local(-s.x)>560&&Math.abs(s.z-centre(-s.x)-7.5)>11.6
  const loose=mud||off||dirt||gravel(-s.x)
  const pass=side&&mountainAt(-s.x)
  const hill=ghat(-s.x)
  const roadSlope=pass?(spurHeight(-s.x+.5)-spurHeight(-s.x-.5))*Math.cos(s.yaw):hill?grade(-s.x)*Math.cos(s.yaw):grade(-s.x)
  const trailerShare=s.parked?0:Math.max(0,1-c.tare/s.mass)
  const slope=(reverse?-1:1)*(hill&&trailerShare?
    roadSlope*(1-trailerShare)+grade(-s.x-c.drawbar*Math.cos(s.tail))*Math.cos(s.tail)*trailerShare:roadSlope)
  const drag=((off?.067:mud?.038+.008*(input.rain||0):rough?.019:loose?.029:c.rolling)+(v||drive?slope:0))*9.81*s.mass+c.drag*v*v
  const wetGrip=(1-(input.rain||0)*d.wetLoss)*(rough?.85:mud?1-.105*(input.rain||0):1)
  // Pneumatic chambers consume reservoir air on application. Exhaust it on release.
  const air=s.air??c.airCapacity,old=s.chamber||0
  s.chamber=approach(old,input.brake?1:0,dt/(input.brake?c.airFill:c.airVent))
  s.air=Math.min(c.airCapacity,Math.max(0,air-c.airCost*Math.max(0,s.chamber-old)+
    (s.off?0:dt*c.compressor*Math.min(1.55,s.rpm/c.idle))))
  const grip=s.mass*c.grip*(loose?d.looseGrip:1)*wetGrip
  const service=c.brakeForce*wetGrip*s.chamber*Math.max(.65,Math.min(1,s.air/6))
  const engaged=s.retarder&&!s.off&&s.fuel!==0&&!reverse&&!input.gas&&!s.shift&&v>1.8
  s.retarding=engaged?Math.max(0,Math.min(1,(s.rpm-c.idle-100)/1050)):0
  const compression=c.engineBrakeTorque*s.retarding*ratio()*c.efficiency/c.radius
  const brake=Math.min(grip*((Math.abs(s.steer)>.001||input.turn) ? .98 : 1),Math.min(service,grip*s.chamber)+Math.min(compression,.33*grip))
  // Quasi-static normal load transfer to the driven tandem under power.
  const transfer=(s.accel||0)*d.transferHeight/(9.81*c.wheelbase)
  const rearShare=Math.max(.34,Math.min(.78,d.driveShare+transfer+.1*trailerShare))
  const traction=Math.min(thrust,grip*rearShare)
  const next=Math.max(0,Math.min(reverse?c.reverseSpeed:c.maxSpeed,v+dt*(traction-drag-brake)/s.mass))
  s.speed=reverse?-next:next
  if(!next&&!reverse&&!s.manual){s.gear=1;s.shift=0}
  const lock=Math.min(c.steeringLimit,Math.atan2(c.lateralLimit*wetGrip*(loose?.72:1)*c.wheelbase,v*v))
  const target=steeringTarget(s,input,hill,v,lock,dt)
  const returning=s.steer*(target-s.steer)<0
  const rate=returning?config.steering.returnRate:config.steering.response
  const steerRate=c.steeringRate*(returning?1.42:1)/(1+v*.021)
  s.steer=approach(s.steer,s.steer+(target-s.steer)*(1-Math.exp(-rate*dt)),dt*steerRate)
  // Rear tandem centre is the fifth wheel. Constrain articulation at the mechanical stop.
  const ds=(reverse?-1:1)*(v+next)*.5*dt
  // Approximate tyre relaxation over distance. At parking speed use pure geometry.
  const curve=Math.tan(s.steer)/c.wheelbase
  const follow=v<2?1:1-Math.exp(-dt*(v+6)/d.relaxation)
  s.curve=(s.curve??curve)+follow*(curve-(s.curve??curve))
  const meanSpeed=ds/dt
  const requested=meanSpeed*meanSpeed*s.curve
  // Share available adhesion between deceleration and cornering. Reserve
  // steering authority under hard braking (simplified ABS).
  const use=Math.min(1,Math.max(brake,traction)/grip)
  const available=grip/s.mass
  const lateral=Math.min(Math.abs(requested),available*.92)
  const limit=available*Math.sqrt(1-use*use)
  const lateralForce=Math.min(lateral,limit)
  const dy=ds*s.curve*(requested?lateralForce/Math.abs(requested):1)
  s.lateral=meanSpeed*dy/dt
  s.yawRate=dy/dt
  const tail=s.parked?s.yaw+dy:s.tail+ds*Math.sin(s.yaw-s.tail)/c.drawbar
  s.limited=Math.abs(s.yaw+dy-tail)>c.hitchLimit
  if(reverse&&s.limited){s.speed=0;return}
  s.x-=ds*Math.cos(s.yaw+dy/2)
  s.z+=ds*Math.sin(s.yaw+dy/2)
  s.yaw+=dy
  s.tail=approach(s.yaw,tail,c.hitchLimit)
  s.distance+=Math.abs(ds)
  // Damped sprung mass modes. Positive rotation around Z lowers the nose.
  const u=-s.x,co=Math.cos(s.yaw),si=Math.sin(s.yaw)
  const frontL=roadHeight(u+c.wheelbase*co-si,s.z+c.wheelbase*si+co)
  const frontR=roadHeight(u+c.wheelbase*co+si,s.z+c.wheelbase*si-co)
  const front=(frontL+frontR)/2
  const rearL=roadHeight(u-si,s.z+co),rearR=roadHeight(u+si,s.z-co)
  const rear=(rearL+rearR)/2
  const back=u-c.drawbar*Math.cos(s.tail),bz=s.z-c.drawbar*Math.sin(s.tail)
  const trail=s.parked?0:(roadHeight(back,bz-1)+roadHeight(back,bz+1))/2
  const load=Math.sqrt(25000/s.mass),w=d.rideRate*load
  const accel=(next-v)*(reverse?-1:1)/dt
  s.accel=accel
  // Damp relative to the moving road instead of sinking into long climbs.
  const climb=hill||pass?roadSlope*meanSpeed:0
  const trailerClimb=pass?(spurHeight(back+.5)-spurHeight(back-.5))*meanSpeed*Math.cos(s.tail):hill?grade(back)*Math.cos(s.tail)*meanSpeed*Math.cos(s.yaw-s.tail):0
  const pitch=(rear-front)/c.wheelbase-d.pitchCompliance*accel-(hill||pass?0:.36*roadSlope)
  const bank=(frontR-frontL+rearR-rearL)*.25
  spring(s,'heave','lift',rear,w,dt,climb)
  spring(s,'pitch','nod',pitch,w*1.08,dt)
  spring(s,'lean','sway',bank+s.lateral*d.rollCompliance*(1+.21*trailerShare),d.rollRate*load,dt)
  spring(s,'trail','bounce',trail,w*.91,dt,s.parked?0:trailerClimb)
}
function spring(s,key,rate,target,w,dt,baseSpeed=0){
  s[rate]+=dt*(w*w*(target-s[key])-2*d.damping*w*(s[rate]-baseSpeed))
  s[key]+=dt*s[rate]
}
