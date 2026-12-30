'use strict'
// Background music now and then, never wall to wall. A track fades in, plays
// once, fades out, and the forest is heard alone for several minutes.
// Tracks are optional: a missing file is skipped without a message.
const CampBGM=(()=>{
 const tracks={day:'assets/bgm-day.mp3',stroll:'assets/bgm-stroll.mp3',night:'assets/bgm-night.mp3'}
 // Seconds of eligible play: the game is open, unpaused, audible and in front.
 const first=[150,300],gap=[420,780],longest=240,fadeIn=8,fadeOut=10,peak=.42
 const key='yaei.bgm'
 let prefs={on:true,volume:.7,sfx:1}
 try{Object.assign(prefs,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
 const unit=v=>Math.max(0,Math.min(1,Number.isFinite(Number(v))?Number(v):1))
 prefs.volume=unit(prefs.volume);prefs.sfx=unit(prefs.sfx)
 // Every other game sound goes through one effects level per audio context:
 // code that connects to ctx.destination reaches this bus, and only the music
 // below is wired to the speakers directly.
 const buses=new Map(),speakers=typeof BaseAudioContext!=='undefined'&&
  Object.getOwnPropertyDescriptor(BaseAudioContext.prototype,'destination')?.get
 if(speakers&&typeof AudioContext!=='undefined')Object.defineProperty(BaseAudioContext.prototype,'destination',{configurable:true,get(){
  if(!(this instanceof AudioContext))return speakers.call(this)
  let bus=buses.get(this)
  if(!bus){bus=this.createGain();bus.gain.value=prefs.sfx;bus.connect(speakers.call(this));buses.set(this,bus)}
  return bus
 }})
 const out=context=>speakers?speakers.call(context):context.destination
 const missing=new Set()
 let el,gain,ctx,phase='wait',waited=0,due=pick(first),current='',endAt=0,last=0,primed=false
 function pick([a,b]){return a+Math.random()*(b-a)}
 function save(){try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}}
 // Roaming hears the walking tune, otherwise morning and noon are bright and
 // late afternoon and night are mellow.
 function choose(){
  const order=document.body.classList.contains('roaming')?['stroll','day','night']:
   s&&s.turn%4>=2?['night','stroll','day']:['day','stroll','night']
  return order.find(k=>!missing.has(k))
 }
 function eligible(){
  return prefs.on&&!muted&&!document.hidden&&!!forestContext&&forestContext.state==='running'&&
   !!s&&!s.end&&document.body.classList.contains('play')&&!(typeof Tempo!=='undefined'&&Tempo.paused)&&
   !document.querySelector('#campMusic[open]')
 }
 function wire(){
  if(el&&ctx===forestContext)return true
  if(!forestContext)return false
  el?.pause()
  ctx=forestContext
  el=new Audio();el.preload='auto';el.loop=false;el.crossOrigin='anonymous'
  gain=ctx.createGain();gain.gain.value=0
  ctx.createMediaElementSource(el).connect(gain).connect(out(ctx))
  el.addEventListener('ended',finish)
  el.addEventListener('error',()=>{
   if(!current)return
   missing.add(current)
   if(phase==='play')rest(30)
  })
  return true
 }
 const level=()=>peak*prefs.volume**1.5
 function ramp(to,seconds){
  const t=ctx.currentTime
  gain.gain.cancelScheduledValues(t)
  gain.gain.setValueAtTime(gain.gain.value,t)
  gain.gain.linearRampToValueAtTime(to,t+Math.max(.05,seconds))
 }
 function rest(seconds){
  phase='wait';waited=0;due=seconds??pick(gap);current='';endAt=0
  if(el){el.pause();el.removeAttribute('src');el.load()}
 }
 function finish(){if(phase==='play'||phase==='fade')rest()}
 function start(){
  const k=choose()
  if(!k||!wire()){rest();return}
  current=k;phase='play'
  if(!el.src.endsWith(tracks[k])){el.src=tracks[k]}
  el.currentTime=0
  gain.gain.setValueAtTime(0,ctx.currentTime)
  // A file that cannot load is skipped from then on; a refused play waits.
  el.play().then(()=>ramp(level(),fadeIn)).catch(()=>{
   if(el.error)missing.add(k)
   if(current===k)rest(el.error?30:undefined)
  })
 }
 function fade(seconds=fadeOut){
  if(phase!=='play')return
  phase='fade';endAt=performance.now()+seconds*1000
  ramp(0,seconds)
 }
 function tick(){
  const now=performance.now(),dt=Math.min(5,(now-(last||now))/1000)
  last=now
  const ok=eligible()
  if(phase==='wait'){
   if(!ok)return
   waited+=dt
   if(waited>=due)start()
  }else if(phase==='play'||phase==='held'){
   if(!ok){
    if(phase==='play'){phase='held';el?.pause();gain?.gain.setValueAtTime(0,ctx.currentTime)}
    return
   }
   if(phase==='held'){
    phase='play'
    el.play().then(()=>ramp(level(),3)).catch(()=>rest())
    return
   }
   const length=Math.min(longest,Number.isFinite(el.duration)?el.duration:longest)
   if(el.currentTime>=length-fadeOut)fade()
  }else if(phase==='fade'){
   if(!ok||now>=endAt)rest()
  }
 }
 setInterval(tick,1000)
 // Safari lets a media element play later only if it first played in a tap.
 window.addEventListener('pointerup',()=>{
  if(primed||muted||!wire())return
  primed=true
  if(phase!=='wait')return
  const k=choose()
  if(!k)return
  el.src=tracks[k]
  el.play().then(()=>{if(phase==='wait')el.pause()}).catch(()=>{primed=false})
 },true)
 window.addEventListener('campsoundchange',()=>{if(muted&&phase==='play'){phase='held';el?.pause()}})
 function render(){
  const root=document.getElementById('bgmControls')
  if(!root)return
  root.querySelector('[data-bgm=on]').setAttribute('aria-checked',String(prefs.on))
  const music=root.querySelector('[data-level=music]'),effects=root.querySelector('[data-level=sfx]')
  if(document.activeElement!==music)music.value=Math.round(prefs.volume*100)
  if(document.activeElement!==effects)effects.value=Math.round(prefs.sfx*100)
  music.disabled=!prefs.on
  root.querySelector('[data-bgm=now]').disabled=!prefs.on||muted||phase==='play'
 }
 function panel(){
  const note='M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm11-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'
  return '<div id="bgmControls"><button role="switch" data-bgm="on" aria-describedby="bgmHint">'+
   '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" width="19" height="19"><path d="'+note+'"/></svg>'+
   'BGM<i aria-hidden="true"></i></button>'+
   '<label class="bgmVolume"><span>BGM</span><input data-level="music" type="range" min="0" max="100" step="5" aria-label="BGMの音量"></label>'+
   '<label class="bgmVolume"><span>効果音</span><input data-level="sfx" type="range" min="0" max="100" step="5" aria-label="効果音の音量"></label>'+
   '<button data-bgm="now">BGMを今すぐ流す</button>'+
   '<p id="bgmHint">BGMはときどき流れて、終わると自然の音だけに戻ります。効果音には環境音も含みます。</p></div>'
 }
 function setEffects(value){
  prefs.sfx=unit(value);save()
  for(const [context,bus] of buses)if(context.state!=='closed')bus.gain.setTargetAtTime(prefs.sfx,context.currentTime,.05)
  window.dispatchEvent(new Event('campsoundchange'))
 }
 function bind(root){
  const box=root.querySelector('#bgmControls')
  if(!box)return
  box.querySelector('[data-level=music]').addEventListener('input',e=>{
   prefs.volume=Number(e.target.value)/100;save()
   if(phase==='play'&&gain)ramp(level(),.3)
  })
  box.querySelector('[data-level=sfx]').addEventListener('input',e=>setEffects(Number(e.target.value)/100))
  render()
 }
 function press(target){
  if(target.dataset.bgm==='on'){
   prefs.on=!prefs.on;save()
   if(!prefs.on&&phase==='play')fade(2)
   if(!prefs.on&&phase==='held')rest()
  }else if(target.dataset.bgm==='now'&&prefs.on&&!muted&&phase!=='play'){
   if(phase==='fade'||phase==='held')rest()
   if(eligible()||forestContext)start()
  }
  render()
 }
 setInterval(render,2000)
 // schedule() and seek() are for tests and tuning only.
 return {panel,bind,press,render,tracks,setEffects,get sfx(){return prefs.sfx},schedule(seconds){if(phase==='wait')due=waited+seconds},
  seek(seconds){if(el&&phase==='play')el.currentTime=seconds},
  get state(){return {phase,current,waited:Math.round(waited),due:Math.round(due),on:prefs.on,volume:prefs.volume,
   missing:[...missing],playing:!!el&&!el.paused,gain:gain?+gain.gain.value.toFixed(3):0}}}
})()
