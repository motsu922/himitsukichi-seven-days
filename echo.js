// The voice is part of the game. Firestore stores a random signal, its time, the
// caller's player name and, unless they turned it off, a short invitation code.
const Echoes=(()=>{
 const minute=60000
 let ctx,voice,panel,trigger,bubble,backlog=false,shared='off',last=0,age=0,due,spoken=-Infinity,alertTimer,first=true
 const voices=new Set()
 let heard=null,offer=null,invite=null
 let generation=0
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
  if(muted||document.hidden)return
  if(!voice)voice=fetch('assets/yahoo.wav').then(r=>r.arrayBuffer()).then(raw=>ctx.decodeAudioData(raw)).catch(err=>{voice=null;throw err})
  return voice
 }
 function display(text,side,faint=false){
  clearTimeout(alertTimer)
  bubble.textContent=text
  bubble.dataset.side=side
  bubble.classList.toggle('faint',faint)
  bubble.classList.add('reached')
  alertTimer=setTimeout(()=>bubble.classList.remove('reached'),3400)
 }
 async function sound(far,other=false){
  if(muted||document.hidden)return
  const token=generation
  let clip
  try{clip=await unlock()}catch{if(!far&&token===generation)notice('掛け声を読み込めませんでした。');return}
  if(!clip||token!==generation||document.hidden||!s||s.end||muted)return
  const start=ctx.currentTime+.07,direction=Math.random()<.5?-1:1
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
   voices.add(src);src.onended=()=>voices.delete(src)
   src.start(start+delay)
  }
  if(far){
   const who=other&&heard?heard.name||'誰か':''
   display(who?who+'のやまびこが聞こえた':other?'誰かの声　ヤッホー…':'山の向こうから　ヤッホー…',direction,!!who)
   if(other&&heard?.visit)showOffer(heard)
   heard=null
  }
 }
 function distant(){
  first=false
  sound(true,backlog);next()
 }
 function incoming(extra){
  // A visitor announces arrival with the host's invitation code. Only the
  // host who issued that code reacts, silently, with a mark on screen.
  if(extra?.visited){
   if(invite?.code===extra.visited)visitorMark(extra.name)
   return
  }
  if(!present()||muted)return
  heard=extra||{}
  backlog=true
  if((first||age>=15*minute)&&performance.now()-spoken>5500)distant()
 }
 function tick(){
  const now=performance.now(),dt=now-last
  last=now
  // Sharing starts on by default while playing. A player who turned it off stays off.
  if(shared==='off'&&choice()!=='0'&&present())relay.start()
  if(shared==='online'&&present()&&Date.now()-presenceAt>2*minute)heartbeat()
  if(!present()||muted||ctx?.state!=='running')return
  age+=Math.min(2200,dt)
  if((age>=due||backlog&&age>=15*minute)&&now-spoken>5500)distant()
 }
 function silence(){
  // Stop the delayed reflections too. Suspending alone would replay them
  // when sound is enabled again, even after a different camp is opened.
  generation++
  for(const src of voices){src.onended=null;src.stop();src.disconnect()}
  voices.clear()
  ctx?.suspend().catch(()=>{})
 }
 function syncAudio(){
  if(muted||document.hidden||!s||s.end)silence()
  else unlock().catch(()=>{})
 }
 function showSound(){
  panel.querySelector('[data-echo-sound]').textContent=muted?
   '音はオフです。声を聞くにはゲーム音をオンにしてください。':
   '遠くの声は15〜30分に1回聞こえます。'
 }
 function mute(){
  if(muted){relay.stop();backlog=false}
  syncAudio()
  if(panel)showSound()
 }
 function stop(){
  relay.stop();backlog=false;panel?.close();silence()
 }
 function gesture(){
  const t=(performance.now()-spoken)/1000
  if(t<0||t>2.6)return null
  const reach=Math.min(1,t*4,(2.6-t)*3)
  return {focus:-.33*reach,lean:-.053*reach,rightHand:[-.13,1.51,.233,reach],leftHand:[.13,1.51,.233,reach]}
 }
 // A heard call with an invitation offers a visit for a minute.
 function showOffer({name,visit}){
  offer?.remove()
  offer=document.createElement('button')
  offer.id='echoVisit';offer.type='button'
  offer.textContent=(name||'誰か')+'の基地へ行く'
  offer.onclick=async e=>{
   e.stopPropagation()
   const mine=offer
   try{
    if(!world){notice('訪問には3D表示が必要です。');return}
    if(Planner.running||document.body.matches('.watching,.roaming,.visiting,.editing,.fireside')){notice('今の行動が終わったら行けます');return}
    mine.disabled=true
    const {hash}=Guestbook.split(await CampSocial.resolve('#visit=F_'+visit))
    const guest=await VisitCode.decode(hash)
    mine.remove()
    relay.send({name:typeof PlayerName!=='undefined'?PlayerName.clean(s?.playerName):'',visited:visit},true)
    Visits.enter(guest)
   }catch{notice('この基地には今は行けません。');mine.remove()}
  }
  document.body.append(offer)
  const shown=offer
  setTimeout(()=>{if(offer===shown){offer.remove();offer=null}},60000)
 }
 let mark
 function visitorMark(name){
  mark?.remove()
  mark=document.createElement('button')
  mark.id='visitorMark';mark.type='button'
  mark.innerHTML=icon('friends',18)+'<span></span>'
  mark.querySelector('span').textContent=(name||'誰か')+'が基地に来ています'
  mark.title='タップで消す'
  mark.onclick=()=>{mark.remove();mark=null}
  document.body.append(mark)
  if(typeof notice==='function')notice((name||'誰か')+'があなたの基地を訪問しました')
 }
 const visitKey='yaei.echoVisit'
 // Online count (developer only): players with sharing on leave one timestamp
 // every 2 minutes; the developer's signed-in account can count recent ones.
 const developer='motsu922@icloud.com',window5=5*minute
 let presenceAt=0
 async function heartbeat(){
  presenceAt=Date.now()
  try{
   const {sdk,db,uid}=await CampSocial.connect()
   if(uid)await sdk.setDoc(sdk.doc(db,'presence',uid),{at:sdk.serverTimestamp()})
  }catch{}
 }
 async function devRow(){
  const row=panel.querySelector('[data-echo-dev]')
  try{
   const {auth,sdk,db}=await CloudSave.session()
   if(auth?.currentUser?.email!==developer){row.hidden=true;return}
   row.hidden=false
   const out=row.querySelector('b')
   out.textContent='数えています…'
   const since=sdk.Timestamp.fromMillis(Date.now()-window5)
   const snap=await sdk.getCountFromServer(sdk.query(sdk.collection(db,'presence'),sdk.where('at','>=',since)))
   out.textContent=snap.data().count+'人'
  }catch{if(!row.hidden)row.querySelector('b').textContent='読み込めませんでした'}
 }
 const inviting=()=>{try{return localStorage.getItem(visitKey)!=='0'}catch{return true}}
 // One short invitation per half hour is enough for callers to find the camp.
 async function invitation(){
  if(!inviting()||!s||s.end)return ''
  if(invite&&invite.camp===s&&Date.now()-invite.time<30*minute)return invite.code
  try{
   const url=await Visits.shareLink(s)
   const short=await CampSocial.publish(url.slice(url.indexOf('#')))
   const code=/^#visit=F_([a-f0-9]{32})$/.exec(short)?.[1]||''
   invite={camp:s,time:Date.now(),code}
   return code
  }catch{return ''}
 }
 const choiceKey='yaei.echoShare'
 function choice(){try{return localStorage.getItem(choiceKey)}catch{return null}}
 function remember(on){try{localStorage.setItem(choiceKey,on?'1':'0')}catch{}}
 function init(call){
  trigger=call
  bubble=document.createElement('div');bubble.id='echoBubble';bubble.setAttribute('role','status')
  panel=document.createElement('dialog');panel.id='echoPanel'
  panel.innerHTML=`<header><b>${icon('mountain')} やまびこ</b><button class="circle" data-echo="close" aria-label="閉じる">×</button></header>
   <button class="go" data-echo="call">${icon('shout')} ヤッホー！</button>
   <p data-echo-sound></p>
   <footer><span id="linkState">交流オフ</span><button data-echo="join">交流をオン</button></footer>
   <label class="echoInvite"><input type="checkbox" data-echo-invite> 聞いた人が自分の基地を訪問できる</label>
   <p class="echoDev" data-echo-dev hidden>開発者用・いま遊んでいる人（5分以内） <b></b> <button data-echo="count">更新</button></p>
   <small>交流は最初からオンです。Firebaseで合図と時刻、プレイヤー名、訪問用の招待を共有します。マイクや位置情報は使いません。オフにすると、次からもオフのままです。</small>`
  // While walking, working, exploring or running a plan the main buttons are
  // hidden, so a small button of its own keeps the call reachable everywhere.
  const quick=document.createElement('button')
  quick.id='echoQuick';quick.type='button';quick.title='やまびこ';quick.setAttribute('aria-label','やまびこ')
  quick.innerHTML=icon('shout',20)
  document.body.append(bubble,panel,quick)
  const allow=panel.querySelector('[data-echo-invite]')
  allow.checked=inviting()
  allow.onchange=()=>{try{localStorage.setItem(visitKey,allow.checked?'1':'0')}catch{};invite=null}
  showSound()
  trigger.onclick=quick.onclick=e=>{e.stopPropagation();open()}
  panel.onclick=e=>{
   const action=e.target.closest('button')?.dataset.echo
   if(action==='count'){devRow();return}
   if(action==='join'){
    if(shared!=='off'){relay.stop();backlog=false;remember(false);return}
    relay.start();remember(true);return
   }
   if(action==='call'){
    if(performance.now()-spoken<6000){notice('ひと呼吸おいてから、もう一度。');panel.close();return}
    if(shared!=='off'){
     const name=typeof PlayerName!=='undefined'?PlayerName.clean(s?.playerName):''
     // Give the invitation a few seconds, then call anyway.
     Promise.race([invitation(),new Promise(r=>setTimeout(()=>r(''),4000))])
      .then(visit=>relay.send({name,visit}))
    }
    spoken=performance.now()
    display('ヤッホー！','self')
    sound(false)
   }
   if(action||e.target===panel&&!e.target.closest('label'))panel.close()
  }
  document.addEventListener('visibilitychange',syncAudio)
  setInterval(tick,1000)
 }
 function open(){
  if(!panel||panel.open)return
  showSound();panel.showModal();devRow()
 }
 return {init,mute,stop,gesture,open}
})()
