// Stagger short calls in real time, irrespective of the travel speed.
function WildlifeAudio(ctx,windNoise){
 const sources={uguisu:'assets/uguisu.wav',tombi:'assets/tombi.wav',crickets:'assets/crickets.wav'}
 const bank=new Map(),playing=new Set()
 const bus=ctx.createGain();bus.gain.value=0
 bus.connect(typeof CampBGM==='undefined'?ctx.destination:CampBGM.output(ctx))
 const roll=(a,b)=>a+Math.random()*(b-a)
 let nextBird=0,nextCricket=0,lastBird='',previous=''
 let nextGust=0,nextBrush=0,nextDrum=0
 function stop(){
  for(const source of playing)source.stop()
  playing.clear()
 }
 // The shared audio context sleeps while muted or in the background.
 // Discard unfinished calls instead of replaying stale sounds on return.
 function stopWhenSilent(){
  if(muted||document.hidden){stop();previous=''}
 }
 document.addEventListener?.('visibilitychange',stopWhenSilent)
 globalThis.addEventListener?.('campsoundchange',stopWhenSilent)
 // Short synthesized soundscapes, not recordings. The parrot voices have
 // rapid pitch modulation and noisy overtones. The winter call is softer.
 function synth(k){
  const rate=22050,tau=Math.PI*2,insect=k==='trill'||k==='pulses'
  const buffer=ctx.createBuffer(1,rate*(insect?4:2),rate),out=buffer.getChannelData(0)
  function note(start,len,low,high,depth,speed,rasp,vol){
   let phase=0
   for(let i=0,n=Math.floor(start*rate);i<len*rate&&n<out.length;i++,n++){
    const t=i/rate,u=t/len,env=Math.sin(Math.PI*u)**.74
    const pitch=low+(high-low)*u+depth*Math.sin(tau*speed*t)
    phase+=pitch*tau/rate
    const voice=Math.sin(phase)+rasp*(.52*Math.sin(phase*2.01)+.29*Math.sin(phase*3)+roll(-.24,.24))
    out[n]+=vol*voice*env
   }
  }
  if(k==='lorikeet'){
   for(const t of [.08,.35,1.02]){
    note(t,.19,1510,2830,230,73,.84,.33)
    note(t+.17,.07,2830,1800,180,67,.74,.24)
   }
  }else if(k==='jay'){
   note(.07,.35,1780,1070,85,5,.24,.36)
   note(.65,.26,1190,1540,71,6,.23,.27)
  }else if(k==='macaw'){
   for(const t of [.06,.89]){
    note(t,.48,1040,620,170,48,1,.32)
    note(t+.07,.35,1530,840,170,54,.72,.16)
   }
  }else if(insect){
   const rapid=k==='trill'
   for(let t=.1;t<3.6;t+=rapid?.77:.46){
    for(let i=0;i<(rapid?11:3);i++)note(t+i*.031,.025,rapid?4050:2930,rapid?4450:3320,80,38,.1,.19)
   }
  }
  bank.set(k,buffer)
 }
 function load(k){
  if(bank.has(k))return
  if(!sources[k]){synth(k);return}
  bank.set(k,null)
  fetch(sources[k]).then(r=>r.arrayBuffer()).then(bytes=>ctx.decodeAudioData(bytes)).then(buffer=>bank.set(k,buffer)).catch(()=>bank.delete(k))
 }
 function play(buffer,level,shape){
  if(!buffer)return false
  const source=ctx.createBufferSource(),gain=ctx.createGain(),t=ctx.currentTime
  source.buffer=buffer;source.playbackRate.value=roll(.955,1.045)
  let filter,pan,offset=0
  level*=roll(.76,1.08)
  if(shape){
   // Sample a different stretch of the existing wind noise each time.
   const {length,hz,brush}=shape
   filter=ctx.createBiquadFilter()
   filter.type='bandpass';filter.Q.value=brush?.76:1.1
   filter.frequency.setValueAtTime(hz,t)
   filter.frequency.linearRampToValueAtTime(hz*roll(.69,1.29),t+length)
   source.connect(filter).connect(gain)
   offset=roll(0,buffer.duration-length*1.05)
   const env=brush?[0,.78,.15,1,.37,.5,.1,0]:[0,.19,.46,.9,.63,1,.65,.37,.13,0]
   gain.gain.setValueAtTime(0,t)
   for(let j=1;j<env.length;j++){
    gain.gain.linearRampToValueAtTime(level*env[j]*roll(.62,1.12),t+length*j/(env.length-1))
   }
  }else{
   gain.gain.value=level
   source.connect(gain)
  }
  if(ctx.createStereoPanner){
   pan=ctx.createStereoPanner()
   const side=roll(-.68,.68)
   pan.pan.value=side
   if(shape&&!shape.brush){
    pan.pan.setValueAtTime(side,t)
    pan.pan.linearRampToValueAtTime(-side*.73,t+shape.length)
   }
   gain.connect(pan).connect(bus)
  }else gain.connect(bus)
  playing.add(source)
  source.onended=()=>{playing.delete(source);source.disconnect();filter?.disconnect();gain.disconnect();pan?.disconnect()}
  source.start(t,offset)
  if(shape)source.stop(t+shape.length)
  return true
 }
 const call=(k,level)=>play(bank.get(k),level)
 // One small mono buffer per encounter. A twig breaks in two dry clicks.
 // A distant drum rolls on the same resonant trunk and slows as it fades.
 function timber(drum){
  const rate=22050,count=drum?Math.floor(roll(7,14)):2
  const buffer=ctx.createBuffer(1,Math.ceil(rate*(drum?1.12:.19)),rate)
  const out=buffer.getChannelData(0),pitch=drum?roll(380,590):roll(760,1440)
  const spacing=roll(.052,.071)
  let at=0
  for(let j=0;j<count;j++){
   const strength=(drum?1-.64*j/count:j?.35:1)*roll(.74,1)
   const w=2*Math.PI*pitch*roll(.96,1.04)
   for(let i=0;i<rate*.08;i++){
    const t=i/rate
    const tap=.54*Math.sin(w*t)+.22*Math.sin(w*2.61*t)+roll(-.24,.24)
    out[at+i]+=tap*strength*Math.min(1,t*1100)*Math.exp(-(drum?84:167)*t)
   }
   at+=Math.round(rate*(drum?spacing*(1+.31*j/count):roll(.028,.103)))
  }
  return buffer
 }
 function woods(state,bankDistance,x,z,t,weather,season,phase){
  if(!windNoise||!state.site||t<Math.min(nextGust,nextBrush,nextDrum))return
  const {map,site}=state
  const cover=Field.canopyAt(map,site.x+x,site.z+z)
  const density=Math.max(.26,Math.min(1,.67+cover*.32))
  const level=density*(bankDistance<8?.48:1)*(site.cave?.4:1)*(phase===3?.63:1)
  const needles=map===2,autumn=map===0&&season===2
  const leaves=needles?.56:map===0&&season===3?.49:map===3?1.12:1
  const breeze=Math.min(1,weather.wind/8)
  if(t>=nextGust){
   const hz=needles?1020:autumn?2630:map===0?1750:1420
   play(windNoise,level*leaves*(.034+.03*breeze),{hz:hz*roll(.8,1.24),length:roll(1.65,3.82)})
   nextGust=t+roll(5,10)*(1.45-.5*density-.38*breeze)
  }
  if(t>=nextBrush){
   if(Math.random()<.27)play(timber(false),.048*level)
   else play(windNoise,.047*level*leaves,{hz:roll(2450,3900),length:roll(.27,.76),brush:true})
   nextBrush=t+roll(13,32)*(autumn?.74:1.12)/density
  }
  if(t>=nextDrum){
   // No woodpeckers on the Australian coast or after dusk.
   if(map!==1&&phase<2&&density>.51&&nextBird>t+3)play(timber(true),.038*level)
   nextDrum=t+roll(55,132)*(season===0?.8:1.25)
  }
 }
 return (state,bankDistance,x=0,z=0)=>{
  const t=ctx.currentTime,area=state?.map,phase=state?.turn%4
  const weather=state&&Game.weather(state),season=state&&Game.season(state)
  const quiet=!state||weather.rain>0||weather.wind>8||document.hidden||muted||state.end
  const key=[area,phase,season,!!quiet].join('/')
  if(previous!==key){
   previous=key;lastBird=''
   stop()
   nextBird=t+roll(1.2,3.4)
   nextCricket=t+(phase>=2?roll(.5,2):roll(4,7))
   nextGust=t+roll(.45,1.4);nextBrush=t+roll(6,18);nextDrum=t+roll(22,68)
   bus.gain.setTargetAtTime(quiet?0:1,t,quiet?.12:.5)
  }
  if(quiet)return
  woods(state,bankDistance,x,z,t,weather,season,phase)
  const open=bankDistance<8
  if(phase!==3){
   const regional=['tombi','lorikeet','jay','macaw'][area]
   const song=area===0&&season<=1
   load(regional)
   if(song)load('uguisu')
   if(t>=nextBird){
    const k=song&&lastBird!=='uguisu'&&(!open||lastBird)?'uguisu':regional
    if(call(k,k==='tombi'?(open?.21:.15):k==='uguisu'?.20:.125)){
     lastBird=k;nextBird=t+roll(15,34)*(area===2?1.85:phase===2?1.6:1)
    }else nextBird=t+2
   }
  }
  const insects=['crickets','trill',null,'pulses'][area]
  if(insects&&phase>=2&&weather.temp>=11&&(area!==0||season===1||season===2)){
   load(insects)
   if(t>=nextCricket)nextCricket=t+(call(insects,area===0?.22:.11)?roll(11,17):2)
  }
 }
}
