'use strict'
// Original two-note cue rendered offline with Frank Force's ZzFX v1.4.1
// https://github.com/KilledByAPixel/ZzFX (MIT). No synth code in the game.
// 24 kHz, buildSamples(gain,0,hz,.003,0,release,0,1,slide,0,0,0,0,0,0,0,0,.29,.006)
// [start,hz,gain,release,slide] = [0,659.26,.48,.176,-.18], [0,1752,.135,.055,-.47],
// [.091,987.77,.38,.299,-.049], [.091,2601,.092,.074,-.61].
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const data=fs.readFileSync('assets/field-chime.wav')
assert.equal(data.readUInt32LE(24),24000)
assert.equal(data.readUInt16LE(22),1)
assert.equal(data.length,19244)
const peak=Math.max(...new Int16Array(data.buffer,data.byteOffset+44,9600).map(Math.abs))
assert(peak>12000&&peak<19000)
;(async()=>{
 const started=[],stopped=[],samples=[]
 const ctx={currentTime:1,state:'running',createGain:()=>({connect(){},gain:{},disconnect(){}}),
  decodeAudioData:async b=>({duration:b.length===data.length?.4:18}),
  createBufferSource:()=>({connect(){},disconnect(){},playbackRate:{},
   start(...args){started.push(args)},stop(){stopped.push(this)}})}
 const sandbox={muted:false,document:{hidden:false},Tempo:{paused:true},Journey:{current:null},
  fetch:async f=>{samples.push(f);return {arrayBuffer:async()=>fs.readFileSync(f)}}}
 const a=vm.runInNewContext(fs.readFileSync('camp-audio.js','utf8')+'\nCampAudio',sandbox)
 await a.init(ctx);await a.init(ctx)
 assert.deepEqual(samples,['assets/field-chime.wav','assets/camp.wav'])
 a.discovery();assert.deepEqual(started,[[1,0,.4]])
 a.quiet();a.quiet();assert.equal(stopped.length,1)
 sandbox.muted=true;a.discovery()
 sandbox.muted=false;sandbox.document.hidden=true;a.discovery()
 sandbox.document.hidden=false;ctx.state='suspended';a.discovery()
 ctx.state='running';assert.equal(started.length,1)
 a.discovery();assert.equal(started.length,2)
 console.log('Album chime, mute, pause and foreground resume OK')
})().catch(e=>{console.error(e);process.exitCode=1})
