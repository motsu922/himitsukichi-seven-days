// Stagger short calls in real time, irrespective of the travel speed.
function WildlifeAudio(ctx){
 const sources={uguisu:'assets/uguisu.wav',tombi:'assets/tombi.wav',crickets:'assets/crickets.wav'}
 const bank=new Map(),playing=new Set()
 const bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination)
 const roll=(a,b)=>a+Math.random()*(b-a)
 let nextBird=0,nextCricket=0,lastBird='',previous=''
 function load(k){
  if(bank.has(k))return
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
  const rain=state&&Game.weather(state).rain
  const key=[area,phase,!!rain].join('/')
  if(previous!==key){
   previous=key
   for(const node of playing)node.stop()
   nextBird=t+roll(1.2,3.4)
   nextCricket=t+(phase>=2?roll(.5,2):roll(4,7))
  }
  if(!state||rain||document.hidden||muted||state.end){bus.gain.setTargetAtTime(0,t,.12);return}
  bus.gain.setTargetAtTime(1,t,.5)
  const open=area===1||bankDistance<8
  if(phase!==3){
   if(area!==1)load('uguisu')
   load('tombi')
   if(t>=nextBird){
    const k=area===1||lastBird==='uguisu'||!lastBird&&open||lastBird==='tombi'&&Math.random()<.14?'tombi':'uguisu'
    if(call(k,k==='tombi'?(open?.21:.15):.20)){
     lastBird=k;nextBird=t+roll(15,34)*(phase===2?1.6:1)
    }else nextBird=t+2
   }
  }
  if(area!==2){
   load('crickets')
   if(t>=nextCricket){
    const evening=phase>=2
    nextCricket=t+(call('crickets',evening?.22:.09)?(evening?roll(11,17):roll(24,47)):2)
   }
  }
 }
}
