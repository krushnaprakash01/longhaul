// Verify pressure-sensitive release envelopes without audio output.
import assert from 'node:assert/strict'
import {mixer} from '../src/audio/mixer.js'
import {config} from '../src/config.js'
const bursts=[]
function node(){
  return {connect(){},start(){},setPeriodicWave(){},threshold:{},ratio:{},delayTime:{},frequency:{setTargetAtTime(){}},Q:{},
    gain:{setTargetAtTime(){},cancelScheduledValues(){},setValueAtTime(v){bursts.push(v)},exponentialRampToValueAtTime(){}}}
}
let context
globalThis.AudioContext=class {
  constructor(){context=this}
  sampleRate=8000
  currentTime=0
  createGain=node
  createDelay=node
  createBiquadFilter=node
  createOscillator=node
  createDynamicsCompressor=node
  createBufferSource=node
  createPeriodicWave(){}
  createBuffer(){return {getChannelData:()=>new Float32Array(16000)}}
  resume(){}
  suspend(){}
}
globalThis.fetch=()=>new Promise(()=>{})
globalThis.document={getElementById:()=>({})}
const mix=mixer()
mix.play()
const s={speed:8,rpm:1300,air:config.truck.airCapacity}
function pedal(brake,chamber){
  context.currentTime+=.04
  s.chamber=chamber
  mix.drive(s,{brake},true)
}
pedal(true,.3);pedal(false,.1);pedal(false,0)
pedal(true,.6);pedal(true,1);pedal(false,.5)
assert.equal(bursts.length,2)
assert.ok(bursts[1]>bursts[0])
pedal(true,.9);mix.pause();pedal(false,0)
assert.equal(bursts.length,2)
console.log('Single pressure-sensitive air release per brake application passed with mock audio nodes')
