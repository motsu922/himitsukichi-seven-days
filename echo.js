// The voice is part of the game. Firestore stores only a random signal and its time.
const Echoes=(()=>{
 const minute=60000
 let ctx,voice,panel,trigger,bubble,backlog=false,shared='off',last=0,age=0,due,spoken=-Infinity,alertTimer,first=true
 const relay=EchoLink(incoming,state=>{
  shared=state
  if(trigger)trigger.dataset.link=state
  const status=panel?.querySelector('#linkState')
  if(status)status.textContent=({off:'交流オフ',connecting:'接続中…',local:'同じ端末のタブのみ',online:'交流オン'})[state]
  const toggle=panel?.querySelector('[data-echo=join]')
  if(toggle)toggle.textContent=state==='off'?'交流をオン':'交流をオフ'
 })
 function next(){
  age=0;due=(15+15*Math.random())*minute;backlog=false
 }
 next()
 const present=()=>!!s&&!document.hidden&&document.body.classList.contains('play')&&!document.body.matches('.editing,.visiting')&&!document.querySelector('#field,#craft')
 async function unlock(){
  if(!ctx)ctx=new AudioContext()
  await ctx.resume()
  if(!voice)voice=fetch('assets/yahoo.wav').then(r=>r.arrayBuffer()).then(raw=>ctx.decodeAudioData(raw)).catch(err=>{voice=null;throw err})
  return voice
 }
 function display(text,side){
  clearTimeout(alertTimer)
  bubble.textContent=text
  bubble.dataset.side=side
  bubble.classList.add('reached')
  alertTimer=setTimeout(()=>bubble.classList.remove('reached'),3400)
 }
 async function sound(far,other=false){
  let clip
  try{clip=await unlock()}catch{if(!far)notice('掛け声を読み込めませんでした。');return}
  if(document.hidden||!s||far&&muted)return
  const start=ctx.currentTime+.07,direction=Math.random()<.5?-1:1
  if(!far)spoken=performance.now()
  const dry=far?.33:.84
  // The first ridge is louder. Reflections lose treble and arrive from different bearings.
  const echoes=far?[[0,dry,1850,.67],[.41,.135,1310,.27],[1.13,.078,970,-.5],[1.85,.037,800,.8]]:
   [[0,dry,13000,0],[1.76,.23,2050,.58],[2.41,.093,1630,-.6],[3.15,.043,970,.81]]
  for(const [delay,volume,hz,pan] of echoes){
   const src=ctx.createBufferSource(),gain=ctx.createGain(),filter=ctx.createBiquadFilter(),stereo=ctx.createStereoPanner()
   src.buffer=clip;src.playbackRate.value=1-(delay>0?.018:0)
   filter.type='lowpass';filter.frequency.value=hz;filter.Q.value=.34
   gain.gain.value=volume;stereo.pan.value=direction*pan
   src.connect(filter).connect(gain).connect(stereo).connect(ctx.destination)
   src.start(start+delay)
  }
  display(far?(other?'誰かの声　ヤッホー…':'山の向こうから　ヤッホー…'):'ヤッホー！',far?direction:'self')
 }
 function distant(){
  first=false
  sound(true,backlog);next()
 }
 function incoming(){
  if(!present()||muted)return
  backlog=true
  if((first||age>=15*minute)&&performance.now()-spoken>5500)distant()
 }
 function tick(){
  const now=performance.now(),dt=now-last
  last=now
  if(!present()||muted||ctx?.state!=='running')return
  age+=Math.min(2200,dt)
  if((age>=due||backlog&&age>=15*minute)&&now-spoken>5500)distant()
 }
 function mute(){
  if(muted){
   ctx?.suspend();relay.stop();backlog=false
  }else unlock().catch(()=>{})
 }
 function stop(){
  relay.stop();backlog=false;panel?.close();ctx?.suspend()
 }
 function gesture(){
  const t=(performance.now()-spoken)/1000
  if(t<0||t>2.6)return null
  const reach=Math.min(1,t*4,(2.6-t)*3)
  return {focus:-.33*reach,lean:-.053*reach,rightHand:[-.13,1.51,.233,reach],leftHand:[.13,1.51,.233,reach]}
 }
 function init(call){
  trigger=call
  bubble=document.createElement('div');bubble.id='echoBubble';bubble.setAttribute('role','status')
  panel=document.createElement('dialog');panel.id='echoPanel'
  panel.innerHTML=`<header><b>${icon('mountain')} やまびこ</b><button class="circle" data-echo="close" aria-label="閉じる">×</button></header>
   <button class="go" data-echo="call">${icon('shout')} ヤッホー！</button>
   <p>遠くの声は音をオンにして15〜30分に1回。</p>
   <footer><span id="linkState">交流オフ</span><button data-echo="join">交流をオン</button></footer>
   <small>交流をオンにすると音が出ます。Firebaseで合図と時刻だけを共有します。マイクや位置情報は使いません。</small>`
  document.body.append(bubble,panel)
  trigger.onclick=()=>panel.showModal()
  panel.onclick=e=>{
   const action=e.target.closest('button')?.dataset.echo
   if(action==='join'){
    if(shared!=='off'){relay.stop();backlog=false;return}
    muted=false;mute();audio();tools();relay.start();return
   }
   if(action==='call'){
    if(performance.now()-spoken<6000){notice('ひと呼吸おいてから、もう一度。');panel.close();return}
    if(shared!=='off')relay.send()
    sound(false)
   }
   if(action||e.target===panel)panel.close()
  }
  setInterval(tick,1000)
 }
 return {init,mute,stop,gesture}
})()
