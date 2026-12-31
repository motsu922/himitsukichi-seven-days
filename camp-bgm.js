'use strict'
// Background music now and then, never wall to wall. A track fades in, plays
// once, fades out, and the forest is heard alone for several minutes.
// Tracks are optional: a missing file is skipped without a message.
const CampBGM=(()=>{
 const tracks={day:'assets/bgm-day.mp3',stroll:'assets/bgm-stroll.mp3',night:'assets/bgm-night.mp3'}
 const key='yaei.bgm'
 let prefs={on:true,volume:.7,sfx:1}
 try{Object.assign(prefs,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
 const unit=v=>Math.max(0,Math.min(1,Number.isFinite(Number(v))?Number(v):1))
 prefs.volume=unit(prefs.volume);prefs.sfx=unit(prefs.sfx)
 // Route the whole camp through Web Audio, including the bundled iPhone
 // tracks. Unlocking a context is independent of letting the forest in.
 const buses=new Map(),gap=[420,780],fadeIn=15,fadeOut=10,peak=.42
 let entered=false,awaitTap=false
 const blocked=()=>!!(typeof muted==='undefined'||muted||document.hidden||window.yaeiInactive||window.yaeiAudioInterrupted||awaitTap)
 function rise(param,t,duration){
  param.cancelScheduledValues(t)
  param.setValueAtTime(0,t)
  for(const [at,value] of [[.12,.025],[.3,.12],[.55,.42],[.8,.83],[1,1]])
   param.linearRampToValueAtTime(value,t+at*duration)
 }
 function mix(context,bus){
  const on=entered&&!blocked()&&context.state==='running'
  if(on===bus.on)return
  bus.on=on
  const param=bus.fade.gain,t=context.currentTime
  if(on)rise(param,t,6)
  else{param.cancelScheduledValues(t);param.setValueAtTime(0,t)}
 }
 function output(context){
  let bus=buses.get(context)
  if(!bus){
   const volume=context.createGain(),fade=context.createGain()
   volume.gain.value=prefs.sfx;fade.gain.value=0
   volume.connect(fade).connect(context.destination)
   bus={volume,fade,on:false};buses.set(context,bus)
   mix(context,bus)
  }
  return bus.volume
 }
 // An actual game action opens the soundscape. A timer can only finish a
 // cooldown, never start a song. Restoring a save doesn't call this.
 function action(music=true){
  entered=true
  if(blocked())return
  audio()
  if(music&&phase==='wait'&&prefs.on&&waited>=due&&s&&!s.end&&document.body.classList.contains('play')){
   if(eligible())start()
   else if(forestContext&&forestContext.state!=='running'&&!Tempo.paused)pending=performance.now()+3000
  }
 }
 function sync(){
  for(const [context,bus] of buses)mix(context,bus)
  if(blocked())pending=0
  tick()
 }
 function reset(){
  entered=false;pending=0
  rest(0);sync()
 }
 function nativeChange(event){
  if(event.detail?.resume===false)awaitTap=true
 }
 function gesture(){
  if(!document.hidden&&!window.yaeiInactive&&!window.yaeiAudioInterrupted)awaitTap=false
 }
 async function load(path,music=false){
  const response=await fetch(path)
  if(!response.ok)throw Error('Audio '+response.status)
  const bytes=await response.arrayBuffer()
  // Keep one song only. Decode at 24 kHz on phones to bound the largest
  // stereo track at ~39 MB, with no HTML media player or autoplay gate.
  if(music&&(document.documentElement.hasAttribute('data-native-viewport')||matchMedia('(pointer: coarse)').matches)){
   try{return await new OfflineAudioContext(2,1,24000).decodeAudioData(bytes.slice(0))}catch{}
  }
  return forestContext.decodeAudioData(bytes)
 }
 // A weather change can start a loop much later than the first action.
 // Give it its own attack and keep distance changes smooth while walking.
 function loop(path){
  let cache,node,level,volume=.36,requested=false
  function pause(){
   requested=false
   if(!node)return
   const old=node,gain=level.gain,t=node.context.currentTime
   node=null;level=null
   gain.cancelScheduledValues(t);gain.setTargetAtTime(0,t,.06)
   old.stop(t+.35)
  }
  async function play(){
   if(requested||!entered||blocked()||!forestContext)return
   requested=true
   try{
    const buffer=await (cache??=load(path))
    if(!requested||node||blocked()||!entered)return
    const ctx=forestContext,t=ctx.currentTime
    node=ctx.createBufferSource();node.buffer=buffer;node.loop=true
    level=ctx.createGain();level.gain.value=volume
    const fade=ctx.createGain()
    rise(fade.gain,t,3)
    node.connect(level).connect(fade).connect(output(ctx))
    node.start()
   }catch{cache=null;requested=false}
  }
  return {pause,play,get paused(){return !requested},get volume(){return volume},
   set volume(value){
    if(value===volume)return
    volume=value
    if(level)level.gain.setTargetAtTime(value,level.context.currentTime,.12)
   }}
 }
 let phase='wait',waited=0,due=0,current='',last=0,pending=0
 let song,source,envelope,volume,offset=0,startedAt=0,generation=0
 const missing=new Set(),level=()=>peak*prefs.volume**1.5
 function save(){try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}}
 function eligible(){
  return prefs.on&&!blocked()&&forestContext?.state==='running'&&!!s&&!s.end&&
   document.body.classList.contains('play')&&!Tempo.paused&&!document.querySelector('#campMusic[open]')
 }
 function stopSource(){
  if(!source)return
  offset=Math.max(0,forestContext.currentTime-startedAt)
  source.onended=null;source.stop();source.disconnect()
  envelope.disconnect();volume.disconnect()
  source=envelope=volume=null
 }
 function rest(seconds=gap[0]+Math.random()*(gap[1]-gap[0])){
  generation++;stopSource()
  phase='wait';waited=0;due=seconds;current='';offset=0;song=null;pending=0
 }
 function play(){
  if(!song||!eligible())return
  const ctx=forestContext,t=ctx.currentTime
  const remaining=Math.min(song.duration,240)-offset
  if(remaining<=0){rest();return}
  phase='play';startedAt=t-offset
  source=ctx.createBufferSource();source.buffer=song
  envelope=ctx.createGain();volume=ctx.createGain();volume.gain.value=level()
  source.connect(envelope).connect(volume).connect(ctx.destination)
  const attack=Math.min(fadeIn,remaining/2)
  rise(envelope.gain,t,attack)
  envelope.gain.setValueAtTime(1,t+Math.max(attack,remaining-fadeOut))
  envelope.gain.linearRampToValueAtTime(0,t+remaining)
  source.onended=()=>rest()
  source.start(t,offset,remaining)
 }
 async function start(){
  const token=++generation
  phase='load';pending=0
  const order=document.body.classList.contains('roaming')?['stroll','day','night']:
   s?.turn%4>=2?['night','stroll','day']:['day','stroll','night']
  missing.clear()
  for(const k of order){
   let buffer
   try{buffer=await load(tracks[k],true)}catch{
    if(token!==generation)return
    missing.add(k);continue
   }
   if(token!==generation)return
   current=k;song=buffer;phase='held';play();return
  }
  rest(30)
 }
 function tick(){
  const now=performance.now(),dt=Math.min(5,(now-(last||now))/1000)
  last=now
  if(!eligible()){
   if(phase==='play'){stopSource();phase='held'}
   else if(phase==='fade')rest()
   return
  }
  if(phase==='held')play()
  else if(phase==='wait'){
   waited+=dt
   if(pending>now&&waited>=due)start()
  }else if(phase==='play'&&Math.min(song.duration,240)-(forestContext.currentTime-startedAt)<=fadeOut)phase='fade'
 }
 setInterval(tick,1000)
 window.addEventListener('tempochange',tick)
 function render(){
  const root=document.getElementById('bgmControls')
  if(!root)return
  root.querySelector('[data-bgm=on]').setAttribute('aria-checked',String(prefs.on))
  const music=root.querySelector('[data-level=music]'),effects=root.querySelector('[data-level=sfx]')
  if(document.activeElement!==music)music.value=Math.round(prefs.volume*100)
  if(document.activeElement!==effects)effects.value=Math.round(prefs.sfx*100)
  music.disabled=!prefs.on
  root.querySelector('[data-bgm=now]').disabled=!prefs.on||muted||phase==='play'||phase==='load'
 }
 function panel(){
  return '<div id="bgmControls"><button role="switch" data-bgm="on" aria-describedby="bgmHint">'+
   CampIcons.icon('music',19)+
   'BGM<i aria-hidden="true"></i></button>'+
   '<label class="bgmVolume"><span>BGM</span><input data-level="music" type="range" min="0" max="100" step="5" aria-label="BGMの音量"></label>'+
   '<label class="bgmVolume"><span>効果音</span><input data-level="sfx" type="range" min="0" max="100" step="5" aria-label="効果音の音量"></label>'+
   '<button data-bgm="now">BGMを今すぐ流す</button>'+
   '<p id="bgmHint">行動を始めると、ときどき音楽がゆっくり流れます。効果音には自然の音も含みます。</p></div>'
 }
 function setEffects(value){
  prefs.sfx=unit(value);save()
  for(const [context,bus] of buses)if(context.state!=='closed')bus.volume.gain.setTargetAtTime(prefs.sfx,context.currentTime,.05)
  window.dispatchEvent(new Event('campsoundchange'))
 }
 function bind(root){
  const box=root.querySelector('#bgmControls')
  if(!box)return
  box.querySelector('[data-level=music]').addEventListener('input',e=>{
   prefs.volume=Number(e.target.value)/100;save()
   if(volume)volume.gain.setTargetAtTime(level(),forestContext.currentTime,.075)
  })
  box.querySelector('[data-level=sfx]').addEventListener('input',e=>setEffects(Number(e.target.value)/100))
  render()
 }
 function press(target){
  if(target.dataset.bgm==='on'){
   prefs.on=!prefs.on;save()
   if(!prefs.on){
    pending=0
    if(source){
     const t=forestContext.currentTime,value=envelope.gain.value
     phase='fade'
     envelope.gain.cancelScheduledValues(t);envelope.gain.setValueAtTime(value,t)
     envelope.gain.linearRampToValueAtTime(0,t+2)
     source.stop(t+2)
    }else if(phase!=='wait')rest()
   }
  }else if(target.dataset.bgm==='now'&&prefs.on&&!blocked()&&phase!=='play'&&phase!=='load'){
   rest(0);action()
  }
  render()
 }
 setInterval(render,2000)
 // schedule() and seek() are for tests and tuning only.
 return {panel,bind,press,render,tracks,setEffects,output,action,sync,blocked,reset,nativeChange,gesture,loop,
  get entered(){return entered},get sfx(){return prefs.sfx},
  schedule(seconds){if(phase==='wait')due=waited+seconds},
  seek(seconds){if(phase==='play'){stopSource();offset=seconds;play()}},
  get state(){return {phase,current,waited:Math.round(waited),due:Math.round(due),on:prefs.on,volume:prefs.volume,
   missing:[...missing],playing:!!source,gain:source?+(envelope.gain.value*volume.gain.value).toFixed(4):0,
   ambience:buses.get(forestContext)?.fade.gain.value??0}}}
})()
