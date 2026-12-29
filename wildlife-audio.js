// Stagger short calls in real time, irrespective of the travel speed.
function WildlifeAudio(ctx){
 const sources={uguisu:'assets/uguisu.wav',tombi:'assets/tombi.wav',crickets:'assets/crickets.wav'}
 const bank=new Map(),playing=new Set()
 const bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination)
 const roll=(a,b)=>a+Math.random()*(b-a)
 let nextBird=0,nextCricket=0,lastBird='',previous=''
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
 function call(k,level){
  const buffer=bank.get(k)
  if(!buffer)return false
  const source=ctx.createBufferSource(),gain=ctx.createGain()
  source.buffer=buffer;source.playbackRate.value=roll(.955,1.045)
  gain.gain.value=level*roll(.76,1.08)
  source.connect(gain)
  if(ctx.createStereoPanner){
   const pan=ctx.createStereoPanner()
   pan.pan.value=roll(-.68,.68)
   gain.connect(pan).connect(bus)
  }else gain.connect(bus)
  playing.add(source)
  source.onended=()=>{playing.delete(source);source.disconnect();gain.disconnect()}
  source.start()
  return true
 }
 return (state,bankDistance)=>{
  const t=ctx.currentTime,area=state?.map,phase=state?.turn%4
  const weather=state&&Game.weather(state),season=state&&Game.season(state)
  const quiet=!state||weather.rain>0||weather.wind>8||document.hidden||muted||state.end
  const key=[area,phase,season,!!quiet].join('/')
  if(previous!==key){
   previous=key;lastBird=''
   for(const node of playing)node.stop()
   playing.clear()
   nextBird=t+roll(1.2,3.4)
   nextCricket=t+(phase>=2?roll(.5,2):roll(4,7))
  }
  if(quiet){bus.gain.setTargetAtTime(0,t,.12);return}
  bus.gain.setTargetAtTime(1,t,.5)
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
