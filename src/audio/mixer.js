import {config} from '../config.js'

// Crossfade diesel idle and loaded exhaust layers, with filtered air and road noise.
// AudioContext is created only on the driver's first gesture.
export function mixer(){
  let ctx,master,music,fx,motor,pull,engine,load,turbo,rumble,rolling,hiss,horn,air,impact,filter
  let showers,echo
  let peak=0,wasBraking=false,stamp=-1
  const levels={...config.audio}
  try{
    const saved=JSON.parse(localStorage.getItem('longhaul.mix'))
    for(const key in levels)if(typeof saved?.[key]===typeof levels[key])levels[key]=saved[key]
  }catch{}
  function gain(parent,v=0){
    const g=ctx.createGain();g.gain.value=v;g.connect(parent);return g
  }
  function ramp(param,v,t=.035){param.setTargetAtTime(v,ctx.currentTime,t)}
  function apply(){
    if(!ctx)return
    ramp(master.gain,levels.muted?0:levels.master/100)
    ramp(music.gain,levels.music/100)
    ramp(fx.gain,levels.effects/100)
  }
  function set(key,value){
    levels[key]=value;apply()
    try{localStorage.setItem('longhaul.mix',JSON.stringify(levels))}catch{}
  }
  function loop(buffer,parent){
    const src=ctx.createBufferSource()
    src.buffer=buffer;src.loop=true;src.connect(parent);src.start()
    return src
  }
  function noiseLayer(buffer,type,hz,q){
    const volume=gain(fx)
    const node=ctx.createBiquadFilter()
    node.type=type;node.frequency.value=hz;node.Q.value=q
    node.connect(volume);loop(buffer,node)
    return volume
  }
  function init(){
    ctx=new AudioContext()
    const limiter=ctx.createDynamicsCompressor()
    limiter.threshold.value=-11;limiter.ratio.value=6;limiter.connect(ctx.destination)
    master=gain(limiter);music=gain(master);fx=gain(master)
    const delay=ctx.createDelay(.25)
    delay.delayTime.value=.115
    echo=gain(master)
    fx.connect(delay);delay.connect(echo)
    const rate=ctx.sampleRate
    const noise=ctx.createBuffer(1,2*rate,rate),n=noise.getChannelData(0)
    for(let i=0;i<n.length;i++)n[i]=Math.random()*2-1
    const bass=ctx.createBiquadFilter()
    bass.type='lowshelf';bass.frequency.value=155;bass.gain.value=3.5
    bass.connect(fx)
    filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=3600;filter.connect(bass)
    engine=gain(filter);load=gain(filter)
    async function sample(id){
      const response=await fetch(document.getElementById(id)?.textContent||'./assets/audio/'+id+'.wav')
      return ctx.decodeAudioData(await response.arrayBuffer())
    }
    Promise.all([sample('idle'),sample('pull')]).then(([a,b])=>{
      motor=loop(a,engine);pull=loop(b,load)
    }).catch(()=>{document.getElementById('audioInfo').textContent='Check the two engine WAV files'})
    turbo=noiseLayer(noise,'bandpass',1740,12)
    rumble=noiseLayer(noise,'lowpass',125,.72)
    showers=noiseLayer(noise,'bandpass',3600,.49)
    rolling=noiseLayer(noise,'bandpass',790,.6)
    hiss=noiseLayer(noise,'bandpass',2300,.9)
    air=noiseLayer(noise,'bandpass',3900,.6)
    impact=noiseLayer(noise,'lowpass',290,1.4)
    horn=gain(fx)
    for(const hz of [116,147]){
      const tone=ctx.createOscillator()
      tone.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(9),new Float32Array([0,1,.62,.49,.27,.32,.12,.07,.03])))
      tone.frequency.value=hz;tone.connect(horn);tone.start()
    }
    apply()
    fetch(document.getElementById('soundtrack')?.textContent||'./assets/audio/m18.wav')
      .then(r=>r.arrayBuffer()).then(bytes=>ctx.decodeAudioData(bytes))
      .then(buffer=>loop(buffer,music)).catch(()=>{document.getElementById('audioInfo').textContent='Music unavailable · driving sounds active'})
  }
  function play(){
    try{if(!ctx)init();ctx.resume()}catch{document.getElementById('audioInfo').textContent='Audio unavailable in this browser'}
  }
  function pause(){
    if(!ctx)return
    horn.gain.cancelScheduledValues(ctx.currentTime)
    horn.gain.value=0;peak=0;wasBraking=false;stamp=-1
    ctx.suspend()
  }
  function burst(g,v,seconds){
    if(!ctx||!g)return
    const t=ctx.currentTime
    g.gain.cancelScheduledValues(t)
    g.gain.setValueAtTime(v,t)
    g.gain.exponentialRampToValueAtTime(.0001,t+seconds)
  }
  function drive(s,keys,inside,tunnel=false,rain=0,empty=false){
    if(!horn||ctx.currentTime-stamp<.02)return
    stamp=ctx.currentTime
    ramp(showers.gain,tunnel?0:rain*(inside?.055:.09),.36)
    ramp(echo.gain,tunnel?(inside?.14:.31):0,.12)
    const speed=Math.abs(s.speed)/config.truck.maxSpeed
    const throttle=keys.gas&&!keys.brake&&!s.shift
    const rpm=Math.min(2050,Math.max(650,s.rpm))
    const rev=(rpm-650)/1400,torque=throttle?(s.mass>20000?1:.82):0
    const cabin=inside?.78:1
    if(motor)ramp(motor.playbackRate,Math.min(1.86,.96+(rpm-650)/810),.105)
    if(pull)ramp(pull.playbackRate,.64+.55*rev,.13)
    ramp(engine.gain,empty?0:cabin*(1.07-.85*rev),.08)
    ramp(load.gain,empty?0:cabin*(.12+.54*rev+torque*.72+(s.retarding||0)*.52),.13)
    ramp(filter.frequency,(inside?1050:3300)+rev*(inside?700:1750),.1)
    ramp(turbo.gain,torque*rev*.13,.25)
    ramp(rumble.gain,empty?0:.08+speed*.46+(s.retarding||0)*.45)
    ramp(rolling.gain,speed*(inside?.14:.27))
    ramp(hiss.gain,keys.brake?Math.min(.16,speed*.69)*(s.chamber||0):0)
    ramp(horn.gain,keys.horn?.33:0,.012)
    if(keys.brake){
      peak=Math.max(peak,(s.chamber||0)*(s.air??config.truck.airCapacity)/config.truck.airCapacity)
      wasBraking=true
    }else if(wasBraking){
      if(peak>.06)burst(air,cabin*.42*peak,.14+.48*peak)
      peak=0;wasBraking=false
    }
  }
  return {levels,set,play,pause,drive,hit:speed=>burst(impact,Math.min(1.4,.25+speed*.12),.36)}
}
