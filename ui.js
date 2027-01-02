const $=s=>document.querySelector(s)
const icon=CampIcons.icon
function campWordmark(){
 return `<svg viewBox="-2 0 303 88" aria-hidden="true">
 <path fill="currentColor" fill-rule="evenodd" d="M0 4H30L48 37 66 4H96L62 60V84H34V60ZM183 4H256V24H210V34H249V53H210V64H256V84H183ZM270 4H299V84H270Z"/>
 <path fill="#ff893c" d="M105 65Q86 56 102 26L109 36Q124 23 124-6Q145 6 148 31L155 19Q174 49 151 65L129 54Z"/>
 <path fill="#ffdb70" style="stroke:none" d="M105 65Q101 55 112 42L114 48Q126 34 129 16Q147 38 151 65Z"/>
 <path fill="#18382c" style="stroke:none" d="M119 56 129 35 138 56Z"/>
 <g fill="none" stroke-linecap="round" stroke-width="11">
 <path stroke="#342b20" stroke-width="17" d="M93 78 164 59"/><path stroke="#89502c" d="M93 78 164 59"/>
 <path stroke="#bf7740" stroke-width="2.6" d="M94 75 162 57"/><path stroke="#633719" stroke-width="1.6" d="M98 79 114 75M139 67Q147 63 151 64L159 62"/>
 <circle fill="#cb8448" stroke="#55341f" stroke-width="1.8" cx="93" cy="78" r="5.4"/><circle stroke="#955322" stroke-width="1.2" cx="93" cy="78" r="2.5"/>
 <path stroke="#342b20" stroke-width="17" d="M164 78 93 59"/><path stroke="#a86131" d="M164 78 93 59"/>
 <path stroke="#d78a47" stroke-width="2.2" d="M93 56 114 61Q118 61 123 64L157 73"/><path stroke="#71391f" stroke-width="1.7" d="M92 61 104 64M110 64 134 71M138 73Q144 73 148 76L155 78"/>
 <circle fill="#d78f4c" stroke="#62351d" stroke-width="1.8" cx="164" cy="78" r="5.5"/><circle stroke="#985226" stroke-width="1.3" cx="164" cy="78" r="2.6"/></g>
 </svg>`
}
let world,area=0,s=null,saved=null,muted=false,toastTimer,popup=''
// Sound starts on. The speaker button's choice is kept on this device.
try{muted=localStorage.getItem('yaei.muted')==='true'}catch{}
const sound=['fire','rain'].map(k=>CampBGM.loop('assets/'+k+'.wav'))
let ambience,forestContext
function forestSound(){
 const ctx=new AudioContext(),buf=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate),noise=buf.getChannelData(0)
 forestContext=ctx
 ctx.addEventListener('statechange',()=>{
  // A suspension may complete after a rapid return to the foreground.
  if(ctx.state==='running'||ctx.state==='suspended')audio()
  else CampBGM.sync()
 })
 Mumble.use(ctx)
 CampAudio.init(ctx)
 for(let i=0;i<noise.length;i++)noise[i]=Math.random()*2-1
 function layer(freq,type='lowpass'){
  const loop=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
  loop.buffer=buf;loop.loop=true;filter.type=type;filter.frequency.value=freq;gain.gain.value=0
  loop.connect(filter).connect(gain).connect(CampBGM.output(ctx));loop.start(0,Math.random()*3)
  return gain.gain
 }
 const air=layer(370),water=layer(1260,'bandpass')
 const wildlife=WildlifeAudio(ctx,buf)
 return (x,z)=>{
  if(CampBGM.blocked()||!CampBGM.entered||ctx.state!=='running')return
  const t=ctx.currentTime,site=s?.site
  const bank=site?Field.shore(area,site.x+x,site.z+z):14
  const wind=s?Game.weather(s).wind:2
  air.setTargetAtTime((.11+.018*wind)*(.86+.28*Math.sin(t*1.22)+.19*Math.sin(t*2.13)),t,.29)
  water.setTargetAtTime((.12+.02*Math.sin(t*3))/(1+Math.max(0,bank)/6),t,.3)
  const pit=s?.layout?.find(p=>p.type==='fire')
  sound[0].volume=(s?.embers&&!s.heat?.18:.42)/(1+Math.hypot(x-(pit?.x??-1.5),z-(pit?.z??2.25))*.18)
  if(document.body.classList.contains('fireside'))sound[0].volume=s?.embers&&!s.heat?.36:.72
  wildlife(s,bank,x,z)
 }
}
// Short invented syllables, independent of the optional network echo.
let nextMurmur=0
function murmur(){
 if(Tempo.paused||CampBGM.blocked()||!CampBGM.entered||!ambience||!s||s.end||!document.body.classList.contains('play')||
    document.body.matches('.editing,.visiting,.fireside,.quiet')||document.querySelector('dialog[open],#field,#craft'))return
 const now=performance.now()
 if(!nextMurmur)nextMurmur=now+10000+Math.random()*15000
 if(now<nextMurmur)return
 Mumble.speak(Wardrobe.load().gender)
 nextMurmur=now+50000+Math.random()*80000
}
setInterval(murmur,1700)
function audio(gesture=false){
 const blocked=CampBGM.blocked()
 if(!blocked&&!ambience&&window.AudioContext&&(gesture===true||navigator.userActivation?.hasBeenActive))ambience=forestSound()
 const ctx=forestContext
 if(blocked){
  CampAudio.quiet()
  if(ctx?.state==='running')ctx.suspend().catch(()=>{})
 }else if(ctx&&(ctx.state==='suspended'||ctx.state==='interrupted'))ctx.resume().catch(()=>{})
 CampBGM.sync()
 const live=ctx&&!blocked&&CampBGM.entered&&s&&!s.end
 if(!live){Mumble.stop();nextMurmur=0}
 const rain=live&&Game.weather(s).rain
 const active=[live&&(s.heat||s.embers||(!s.bare&&!s.putOut&&!rain)),rain&&area!==2]
 sound.forEach((a,i)=>active[i]?a.play():a.pause())
 ambience?.(0,0,false)
}
function setCampMuted(value){
 muted=!!value
 try{localStorage.setItem('yaei.muted',String(muted))}catch{}
 audio(true)
 if(!muted&&s&&document.body.classList.contains('play'))CampBGM.action(false)
 Echoes.mute()
 window.dispatchEvent(new Event('campsoundchange'))
}
// A short wooden tap. Use the same context as the forest, even while paused.
function buttonSound(){
 const ctx=forestContext
 if(CampBGM.blocked()||!CampBGM.sfx||!ctx||ctx.state==='closed')return
 const t=ctx.currentTime,tone=ctx.createOscillator(),level=ctx.createGain()
 tone.type='triangle'
 tone.frequency.setValueAtTime(880,t)
 tone.frequency.exponentialRampToValueAtTime(315,t+.019)
 level.gain.setValueAtTime(0,t)
 level.gain.linearRampToValueAtTime(.014*CampBGM.sfx,t+.0016)
 level.gain.exponentialRampToValueAtTime(.0001,t+.033)
 tone.connect(level).connect(ctx.destination)
 tone.onended=()=>{tone.disconnect();level.disconnect()}
 tone.start(t);tone.stop(t+.035)
}
// Capture once before a button closes a dialog or replaces its own menu.
window.addEventListener('click',e=>{
 const b=e.target.closest?.('button,[role="button"],summary')
 if(b&&!b.matches(':disabled,[aria-disabled=true],#soundToggle'))buttonSound()
},true)
document.addEventListener('visibilitychange',()=>audio())
window.addEventListener('pageshow',()=>audio())
window.addEventListener('yaeiaudiochange',event=>{
 CampBGM.nativeChange(event)
 audio()
})
for(const type of ['pointerdown','pointerup','touchend','keydown','click'])window.addEventListener(type,e=>{
 if(!e.isTrusted)return
 const waiting=CampBGM.blocked()
 CampBGM.gesture()
 if(!CampBGM.blocked()&&(waiting||forestContext?.state!=='running'))audio(true)
},true)
setInterval(()=>{if(!muted&&!document.body.matches('.roaming,.watching,.fireside'))ambience?.(0,0,false)},600)
const mainKey='hideout-3d-2'
let key=mainKey
// Local saves predate water and individual stones. Keep those migrations
// in begin(), and leave unreadable records untouched in device storage.
function readableCamp(data){
 return !!data&&Number.isInteger(data.map)&&!!Game.maps[data.map]&&Number.isSafeInteger(data.turn)&&data.turn>=0&&
  ['hp','full','stress'].every(k=>Number.isFinite(data[k]))&&
  ['log','food','bag','meals','built'].every(k=>Array.isArray(data[k]))&&typeof data.log[0]==='string'&&
  (data.goal==null||Number.isInteger(data.goal)&&!!Game.recipes[data.goal])&&
  (!data.site||Number.isFinite(data.site.x)&&Number.isFinite(data.site.z)&&Array.isArray(data.site.dist))&&
  (data.layout==null||Array.isArray(data.layout)&&data.layout.every(item=>item&&typeof item.type==='string'))
}
function readCamp(slot){
 const data=JSON.parse(localStorage.getItem(slot))
 if(readableCamp(data)){
  Game.retireQuotas(data)
  if(data.end==='won')data.end=''
  data.goal??=null
  return data
 }
 if(data!=null)throw Error('invalid camp')
 return null
}
try{saved=readCamp(key)}catch{}
function save(state=s,cloud=true){
 saved=state
 let stored=true
 try{
  if(saved){
   const text=JSON.stringify(saved)
   localStorage.setItem(key,text)
   if(saved===s)AwayClock.saved(text)
  }else localStorage.removeItem(key)
 }catch{stored=false;notice('保存できませんでした。ブラウザの空き容量をご確認ください。')}
 if(stored&&cloud&&key===mainKey){
  CloudSave.changed(saved)
  if(saved?.publicCard)Visits.changed(saved)
 }
 if(cloud)FriendField.changed()
 return stored
}
const btn=(a,name,ico)=>`<button class="circle" data-a="${a}" title="${name}" aria-label="${name}">${icon(ico)}</button>`
const qualityButton=()=>world?'<button class="quality" data-a="quality" title="画質を切り替える" aria-label="画質を切り替える" aria-pressed="'+world.ultra+'">'+icon('mountain',17)+(world.ultra?'Ultra':'標準')+'</button>':''
function tools(){
 // A small, faint heart keeps 開発を応援する one tap away during play.
 const support=key===mainKey&&Support.visible()?'<button class="circle supportQuiet" data-a="support" title="開発を応援する" aria-label="開発を応援する">'+icon('heart',15)+'</button>':''
 $('#tools').innerHTML=s?support+CampNav.find()+CampNav.more():qualityButton()+btn('cloudSave','クラウド保存','cloud')+btn('visits','基地を訪問・招待','friends')+support+btn('help','遊び方','help')
}
function notice(msg){
 clearTimeout(toastTimer);$('#toast').innerText=msg;$('#toast').classList.add('on')
 toastTimer=setTimeout(()=>$('#toast').classList.remove('on'),3200)
}
function flag(i){
 const flags=['<path fill="#fff" d="M0 0h30v20H0z"/><circle fill="#bc002d" cx="15" cy="10" r="6"/>',
  '<rect width="30" height="20" fill="#163570"/><path stroke="white" stroke-width="2" d="M0 0l14 9M14 0 0 9"/><path stroke="#d52342" stroke-width=".8" d="M0 0l14 9M14 0 0 9"/><path stroke="#fff" stroke-width="3" d="M7 0v9M0 4.5h14"/><path stroke="#d52342" stroke-width="1.6" d="M7 0v9M0 4.5h14"/><g fill="white">'+[[7,14.5,2.8],[22.5,4,1.15],[18,9.5,1.15],[26,8.3,1.15],[22.5,16,1.15],[24.4,11.4,.63]].map(([x,y,r])=>'<path transform="translate('+x+' '+y+') scale('+r+')" d="M0-1 .25-.44 .78-.62 .5-.11 .97.22 .4.31 .43.9 0 .5-.43.9-.4.31-.97.22-.5-.11-.78-.62-.25-.44Z"/>').join('')+'</g>',
  '<rect width="30" height="20" fill="white"/><path stroke="#003580" stroke-width="5" d="M11 0v20M0 10h30"/>',
  '<path fill="#009739" d="M0 0h30v20H0z"/><path d="M2 10 15 2 28 10 15 18Z" fill="#ffdf00"/><circle cx="15" cy="10" r="5" fill="#002776"/><path d="M10.2 8.7q5.4-.3 9.3 3" stroke="#fff" stroke-width=".92" fill="none"/><path stroke="white" stroke-linecap="round" stroke-dasharray=".2 1.4" d="M11.6 11l6 1M13 13l3 .2"/>']
 return '<svg aria-hidden="true" class="nationalFlag" viewBox="0 0 30 20">'+flags[i]+'</svg>'
}
function vista(i){
 const snow=i===2,sea=i===1
 const pine=(x,y,h,color)=>'<path transform="translate('+x+' '+y+') scale('+h+')" fill="'+color+'" d="M0 0l-7 15h3l-7 11h5l-8 12h12v6h4v-6h12L6 26h5L4 15h3Z"/>'
 let sky=['#9fd7cd','#94d6e4','#c3d7e8','#8dcbc0'][i]
 let art='<rect width="120" height="90" fill="'+sky+'"/><circle cx="87" cy="23" r="13" fill="#ffe5a1"/>'
 if(i===3){
  art+='<path fill="#62a683" d="M0 45Q25 13 57 36Q93 20 120 32V90H0Z"/><path fill="#1d604a" d="M0 35Q24 23 58 49Q90 30 120 49V90H0Z"/><path d="M51 49Q103 52 61 62T110 90H20Q1 73 45 63T51 49Z" fill="#8ec8b4"/>'
  for(const [x,y,k] of [[17,25,1],[34,37,.7],[106,26,1],[89,39,.69]])art+='<g transform="translate('+x+' '+y+') scale('+k+')"><path d="M0 0v45" stroke="#553e2c" stroke-width="5"/><path fill="#124b3d" d="M-28 3Q-23-14-9-12Q2-25 13-13Q28-13 29 2Q5 14-28 3"/></g>'
 }else if(sea)art+='<path fill="#2b95a1" d="M0 44h120v46H0z"/><path fill="#7dddcd" d="M0 60q40-8 120 3v27H0Z"/><path fill="#ffdf9b" d="M0 59q61-5 120 31H0Z"/><path d="M26 73q12-10 13-43" fill="none" stroke="#885b32" stroke-width="6"/><path d="M40 30Q10 28 7 48Q18 39 40 30Q18 50 34 60Q28 50 40 30Q60 34 66 52Q73 37 40 30Q57 16 72 27Q59 9 40 30Q27 6 13 17Z" fill="#26694d"/>'
 else {
  art+='<path fill="'+(snow?'#86a1bb':'#739c80')+'" d="M0 45 27 21 44 39 67 9 120 54V90H0Z"/><path fill="#f1fcfb" d="M49 33 67 9 91 29 69 21 67 29 61 23Z"/><path fill="'+(snow?'#e4f3fb':'#518452')+'" d="M0 52Q40 38 120 52V90H0Z"/>'
  if(!snow)art+='<path d="M58 46Q101 56 43 65T75 90" fill="none" stroke="#91dece" stroke-width="9"/>'
  if(!snow)art+='<path fill="#245633" d="M0 19Q14 9 26 24Q54 18 50 44L25 41V70H19V40L0 45ZM120 19Q96 10 97 30Q80 26 80 45L99 42V70H105V40H120Z"/>'
  else for(const [x,y,h] of [[13,22,1.55],[33,36,.91],[106,28,1.45],[93,44,.8],[50,34,.52]])art+=pine(x,y,h,snow?'#395973':'#194e3e')
 }
 return '<svg viewBox="0 0 120 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+art+'</svg>'
}
function starterGear(current){
 return Game.starter.filter(i=>current.bag.includes(i)).map(i=>{
  const [name,hint]=Game.items[i]
  return '<span title="'+hint+'">'+Pictos.art(({11:'tentKit',5:'lanternKit',12:'toolKit',13:'spiceKit'})[i],21)+(i===11?'テント（'+(current.tentAt===-1?'収納中':Spots.name(current.tentAt||0))+'）':name)+'</span>'
 }).join('')
}
// An unconfirmed camper belongs to this start flow, never to a resumed save.
let newLook
function menu(name=saved?.playerName,packed,look,country=false,share=true){
 Wardrobe.closeSetup()
 newLook=look
 Loss.clear()
 CampBGM.reset()
 Echoes.stop()
 document.body.className='menu'
 $('#ui').innerHTML=`
 <section class="brand"><h1 aria-label="Y△EI-Wild Camping Simulator"><b>Y△EI</b>${campWordmark()}<span>Wild Camping Simulator</span></h1><p>自分だけの秘密基地で、憧れのひとときを。</p></section>`
 const resume=saved&&!saved.end?'<button class="resume" data-a="resume">続きから遊ぶ（'+Game.maps[saved.map][0]+'・'+(1+Math.floor(saved.turn/4))+'日目）</button>':''
 if(!country){
  view();tools();audio()
  world?.outfit(Wardrobe.load())
  Wardrobe.open({name,look,resume,next:(value,draft)=>menu(value,packed,draft,true,share)})
  return
 }
 $('#ui').insertAdjacentHTML('beforeend',`
 <section class="location">
 <div class="choose">${btn('prev','前の国','left')}<div class="destination"></div>${btn('next','次の国','right')}</div>
 <nav class="dots"></nav>
 </section>
 <section class="pack paper">
 <input type="hidden" id="playerName">
 <button class="editCamper" data-a="editCamper">${icon('left',17)}${icon('shirt',19)}<b translate="no"></b><span>名前と見た目を変更</span></button>
 <header><b>${icon('pin',27)}国を選ぼう</b>${YaeiLocale.picker()}</header>
 <div class="biomes">${Game.maps.map(([name,diff,desc,temp],i)=>`<button data-a="place" data-i="${i}">${vista(i)}<span><b>${flag(i)}${Game.countries[i].name}</b><small>${Game.countries[i].region} ・ ${diff}</small></span><i>${icon('check',18)}</i></button>`).join('')}</div>
 <p class="climateCard"></p>${!saved&&key===mainKey?StarterFind.button(packed):''}
 ${key===mainKey?'<label class="publicStart"><input type="checkbox" id="publicStart" '+(share?'checked':'')+'>'+icon('globe',19)+'<span>基地をランダム訪問に公開<small>足あとを受信・名前は非公開</small></span></label>':''}
 <button class="go" data-a="go">拠点を探す ${icon('next',25)}</button>
 ${resume}
 </section>`)
 $('#playerName').value=PlayerName.clean(name)
 $('.editCamper b').textContent=PlayerName.label(name)
 place();tools();audio()
}
function place(){
 document.querySelectorAll('.biomes button').forEach((b,i)=>b.setAttribute('aria-pressed',i===area))
 const [name,diff,desc,temp]=Game.maps[area]
 const country=Game.countries[area]
 $('.climateCard').innerHTML=icon(['tree','wave','snow','tree'][area],17)+country.biome+' ・ '+country.periods[Game.season({map:area,turn:0})]+'　'+temp+'℃'
 $('.destination').innerHTML=`<div>${icon(['tree','wave','mountain','tree'][area],27)}${country.region} <small>${diff}</small></div><p>${icon('sun',16)} ${temp}℃ <i></i> ${desc}</p>`
 $('.dots').innerHTML=Game.maps.map(([n],i)=>`<button aria-label="${n}" data-a="place" data-i="${i}" aria-pressed="${area===i}"></button>`).join('')
 view()
 if(newLook)world?.outfit(newLook)
}
function view(){
 // The white frame follows the active camp, including a friend's on a visit.
 Layout.use(s?.site)
 if(world)world.set(area,s)
 else $('#scene').style.backgroundImage='url("data:image/svg+xml,'+encodeURIComponent(vista(area).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '))+'")'
}
// Keep the committed outcome and the visual work in progress separate.
function showTentWork(pitched,packing=false,arrival=false){
 if(!world||!pitched?.site||!Game.hasTent(pitched))return false
 CampBGM.action(!arrival)
 if(packing)world.set(area,pitched)
 return watchAction(packing?'packTent':'pitchTent',0,s,false,{pitched,arrival},'',pitched)
}
let news=true,buildNews=false,waterBack=null
const buildNote=['「レイアウト編集」は、「作る」と「並べ替え」に分かれました。','家具や建物、素材の加工は「作る」から。置いてある物を動かす、回す、片付けるのは「並べ替え」からできます。']
function begin(resume,site,arrival=false,restored=false,name=$('#playerName')?.value,guestSupplies=null,packed=$('[data-a="starterFind"]')?.dataset.choice,share=false){
 Wardrobe.closeSetup()
 if(!resume&&!site&&world){
  share=!!$('#publicStart')?.checked
  surveyMap(area,choice=>begin(false,choice,true,false,name,null,packed,share),()=>menu(name,packed,newLook,true,share))
  return
 }
 if(!resume)CloudSave.stop()
 const collection=saved?.collection||{},records=saved?.fishBook||{},best=saved?.bestFish||0
 // The finds that run owned (stocked or placed at any spot) come along,
 // after a game over or a new start by choice.
 const heirlooms=!resume&&saved?Game.heirlooms(saved,true):{}
 s=resume?saved:Game.start(area,site)
 if(!resume&&newLook)Wardrobe.commit(newLook)
 if(newLook)world?.outfit(Wardrobe.load())
 newLook=null
 s.playerName=PlayerName.clean(resume||restored||name==null?s.playerName:name)
 if(!resume&&(arrival||!world))FirstCamp.start(s)
 if(!resume)s.makeNews=true
 Field.configure(s.site?.seed||0)
 s.collection??={};if(!resume){s.collection={...collection};s.fishBook=structuredClone(records);s.bestFish=best;s.salvage={...s.salvage,...heirlooms};Object.assign(s,Hobby.carry(saved),Shortcuts.carry(saved))}
 if(!resume&&key===mainKey){Salvage.pack(s,saved,packed);CampScore.carry(saved,s)}
 // Install the selected guest stock before the first save and tent animation.
 if(!resume&&key!==mainKey&&guestSupplies)Object.assign(s,guestSupplies)
 while(s.food.length<Game.foods.length)s.food.push(0)
 Game.migrateCalendar(s)
 Game.checkWind(s)
 area=s.map;s.stone??=2;s.stones??=Array.from({length:s.stone},(_,i)=>i+1);s.serial??=s.stone+1;s.hydration??=95;s.water??=5;s.raw??=0;s.bamboo??=0
 Game.clearWaterworks(s)
 document.body.className='play'
 const stamp=AwayClock.start(resume&&!restored)
 if(key===mainKey&&!s.end)Farm.deliver(s)
 const gifts=key===mainKey&&!s.end&&Souvenirs.deliver(s)
 const outcome=s
 if(stamp?.job&&(!readableCamp(stamp.job.before)||stamp.job.action==='pipe'))delete stamp.job
 // The same refund in the moment the current job began, told only once.
 if(stamp?.job&&Game.clearWaterworks(stamp.job.before))delete stamp.job.before.waterNews
 if(stamp?.job)s=stamp.job.before
 hud();tools();Echoes.mute();world?.reset()
 s=outcome
 const stored=save()
 if(stored&&!resume&&arrival&&share&&key===mainKey)Visits.startSharing(s)
 if(!stored&&key!==mainKey&&!resume)return false
 if(stored&&gifts)Souvenirs.clear()
 const thanks=stored&&key===mainKey?Support.deliverAndSave(s,save):[]
 if(thanks.length){hud();setTimeout(()=>notice('応援のお礼に'+thanks.map(k=>Salvage.names[k]).join('・')+'が届きました'),1200)}
 if(stamp)AwayClock.settle(stamp,true)
 if(!Planner.running)BuildGoal.halt(s)
 CampClock.reset()
 if(!resume&&arrival)showTentWork(s,false,true)
}
function temperatureBar(state,climate,bathing=false){
 const hot=Game.season(state)===1||climate.hot>0
 const bath=bathing||state.bathWarmUntil>CampClock.minutes(state)
 const source=bath?'spa':state.heat?'fire':''
 const name=hot?'暑さ':'寒さ',n=hot?climate.hot:bathing?0:climate.cold
 const title=name+' '+n+(source?' ・ '+(bathing?'入浴中':bath?'湯上がりの温もり':'焚き火'):'')
 const color=hot?'#ff9950':'#81cef9'
 return '<div class="bar thermal'+(n>=40?' alertMeter':'')+'" data-need="'+name+'" title="'+title+'" aria-label="'+title+'">'+
  '<span>'+icon(hot?'sun':'snow',18)+(source?icon(source,13):'')+'</span><strong>'+name+'</strong>'+
  '<div><i style="width:'+n+'%;background:'+color+'"></i></div><b>'+n+'</b></div>'
}
function bar(name,n,c){
 const symbol={'体力':'heart','満腹度':'food','水分':'drop','満足度':CampIcons.mood(n),'暑さ':'sun','寒さ':'snow'}[name]
 const low=name==='寒さ'||name==='暑さ'?n>=40:n<=30
 return `<div class="bar${low?' alertMeter':''}" data-need="${name}" title="${name} ${n}" aria-label="${name} ${n}"><span style="color:${c}">${icon(symbol,18)}</span><strong>${name}</strong><div><i style="width:${n}%;background:${c}"></i></div><b>${n}</b></div>`
}
// Each stock in the status panel opens the place to gather more of it
// (user's ask, Dec 30). It only opens the choice; nothing starts by itself.
function stockLink(menu,place,mark){
 const label=(mark.match(/aria-label="([^"]*)"/)||[])[1]||''
 return '<button type="button" class="stockLink" data-a="'+menu+'" aria-label="'+label+' ・ '+place+'へ">'+mark.replace(/ role="img"/,'').replace(/ aria-label="[^"]*"/,'')+'</button>'
}
// Folding the status panel (user's ask, Dec 30): the choice is kept for next
// time. Folded, one line still shows HP and fullness, and anything urgent.
let hudFolded=false
try{hudFolded=localStorage.getItem('yaei.hudFolded')==='1'}catch{}
// The result is already reserved. Move only the visible gauge as the
// camper walks, without resaving or restarting any HUD controllers.
function liveMood(n){
 const bar=document.querySelector('#ui .miniBars [data-need="満足度"]')
 if(!bar||bar.dataset.n===String(n))return
 bar.dataset.n=n;bar.querySelector('b').textContent=n
 bar.querySelector('i').style.width=n+'%'
 bar.querySelector('span').innerHTML=icon(CampIcons.mood(n),18)
}
function liveHealth(hp){
 const bar=document.querySelector('#ui .miniBars .bar')
 if(bar){
  const n=bar.querySelector('b')
  if(n&&n.textContent!==String(hp)){
   n.textContent=hp
   bar.querySelector('i').style.width=hp+'%'
   bar.title=bar.getAttribute('aria-label')?.replace(/\d+/,String(hp))||'体力 '+hp
   bar.setAttribute('aria-label',bar.title)
  }
 }
 const compact=document.querySelector('#ui [data-live-hp]')
 if(compact&&compact.textContent!==String(hp)){
  compact.textContent=hp
  const warning=document.querySelector('#ui [data-low-hp]')
  if(warning)warning.hidden=hp>=35
 }
}
function foldLine(){
 const urgent=[s.unwell?'体調不良':'',s.bruisedUntil>s.turn?'ケガ':''].filter(Boolean)
 return '<p class="foldLine">'+icon('heart',14)+' <span data-live-hp>'+s.hp+'</span> '+icon('food',14)+' '+s.full+'<em data-low-hp '+(s.hp>=35?'hidden':'')+'>体力が少ない</em>'+(urgent.length?' <em>'+urgent.join(' ・ ')+'</em>':'')+'</p>'
}
// Keep the player’s preference through actions, queues and rotation.
function syncHudFold(){
 const b=document.querySelector('#ui .status .foldStatus')
 if(!b)return
 const panel=b.closest('.status'),open=!hudFolded
 panel.classList.toggle('folded',!open)
 b.setAttribute('aria-expanded',String(open))
 b.setAttribute('aria-label',open?'メーターをしまう':'メーターを開く')
}
// The panel is redrawn often during work, which can swallow a click, so a
// touch or mouse press acts at once; a keyboard press still comes as a click.
function foldPress(e){
 const b=e.target.closest?.('.foldStatus');if(!b)return
 if(e.type==='pointerdown'&&(!e.isPrimary||e.button))return
 if(e.type==='click'&&e.detail)return
 e.preventDefault();e.stopPropagation()
 hudFolded=!hudFolded
 try{localStorage.setItem('yaei.hudFolded',hudFolded?'1':'0')}catch{}
 syncHudFold()
}
document.addEventListener('pointerdown',foldPress,true)
document.addEventListener('click',e=>{if(e.target.closest?.('.foldStatus')){if(e.detail)e.stopPropagation();else foldPress(e)}},true)
function hudIcon(action,ico,title,badge='',style=''){
 return `<button class="hudIcon ${style}" data-a="${action}" aria-label="${title}" data-tip="${title}">${icon(ico,25)}${badge}</button>`
}
// Why being wet matters right now, in one line (Game.soaked decides).
function wetReason(){
 const {kind}=Game.soaked(s)
 return kind==='cold'?'濡れて体が冷える ・ 焚き火や物干しで乾かそう':kind==='rain'?'濡れて満足度が下がる ・ 雨をしのいで乾かそう':kind==='cool'?'濡れて涼しい':s.wet>=50?'濡れている ・ 焚き火や物干しで乾かそう':''
}
function hud(){
 FieldControls.idle()
 const t=s.turn%4,night=t===3,a=Game.weather(s),c=Game.climate(s),[r,v]=Game.protect(s),next=Game.weather(s,s.turn+1)
 const pit=Game.hearth(s),risk=Game.hazard(s),soon=Game.hazard(s,s.turn+1)
 const storm=Game.blizzardAhead(s)
 const warning=storm[0]===0?['吹雪で外に出られない ・ 料理や手入れなど基地の中の作業はできます']:Skills.raining(s)?['雨天休止 ・ 基地で学習できます',...FireRoof.need(s)==='now'?['焚き火は屋根の下だけ使えます']:[],...storm[0]===1?['明日は吹雪の予報 ・ 薪をためておこう']:[]]:[storm[0]===1?'明日は吹雪の予報 ・ 薪をためておこう':'',Game.heatRisk(s)?'熱中症注意 ・ 昼の外作業は疲れ2倍':'',risk.river?'川が増水中・取水停止':soon.river?'次は増水・取水は早めに':'',FireRoof.need(s)==='soon'?'次は雨 ・ 屋根のない焚き火は消えます':'',risk.fireBlocked?'強風 ・ 風よけ'+Game.fireShelter+'%で着火可':risk.gale?'強風 ・ 風よけ有効':soon.fireBlocked&&!soon.soaked?'次は強風 ・ 風よけ不足':''].filter(Boolean)
 // Conditions stay in view until they pass, with how to get over them.
 if(s.unwell)warning.push(s.hasCold?'風邪 ・ 暖をとって休もう':'体調不良 ・ 清潔度50以上で休むか、薬で治る')
 if(s.bruisedUntil>s.turn)warning.push('ケガ ・ 薬で手当てするか、休むと治る')
 const soak=wetReason()
 if(soak)warning.push(soak)
 const sky=w=>icon(['sun','cloud',s.map===2?'snow':'rain','wind','storm'][w.w],20)
 CampNav.close();Autonomy.reset()
 const thought=Thought.read(s)
 $('#ui').innerHTML=`
 <section class="status">
 <header id="campSky"><button type="button" class="foldStatus" aria-controls="camperWindow">${icon('right',28)}</button><b>${Game.dateLabel(s)} ${Game.periods[t]}</b>
 ${s.site?hudIcon('map','pin',Spots.name(s.spotId)+'・地図'):''}
 <button class="forecast" data-a="vitals" aria-label="天気・体調・基地の詳細" title="${a.name}　風速${a.wind}m/s">${sky(a)} ${a.temp}° <span class="windSpeed">${icon('wind',16)} ${a.wind}m/s</span></button></header>
 ${foldLine()}
 <section class="glass" id="camperWindow">
 ${CampDashboard.profile(s,thought)}
 ${s.spots?'<button class="spotStatus" data-a="spots">'+icon(s.spotId?'pin':'home',14)+Spots.name(s.spotId)+icon('next',14)+'</button>':''}
 <div class="miniBars">
 ${bar('体力',s.hp,'#ff8270')+bar('満腹度',s.full,'#f7bc56')+bar('水分',s.hydration,'#46cde7')+bar('満足度',100-s.stress,'#a9d65f')+CleanUI.gauge(s)+temperatureBar(s,c)}
 </div>
 ${warning.length?'<p class="hazard">'+warning.join(' ／ ')+'</p>':''}
 <button class="conditions" data-a="vitals" title="体感温度・濡れ">${icon('tent',16)} ${c.t}° ${icon('rain',16)} ${s.wet}%</button>
 <section class="stock">
 ${stockLink('materialsMenu','素材集め',Pictos.amount('wood',s.wood+(s.scrap||0)/4))}${stockLink('materialsMenu','素材集め',Pictos.amount('stone',s.stone))}${stockLink('waterMenu','水くみ',Pictos.amount('water',s.water+'L'))}${s.bamboo?stockLink('materialsMenu','素材集め',Pictos.amount('bamboo',s.bamboo)):''}${stockLink('getMenu','食材・釣り',Pictos.amount('foodStock',s.food.reduce((x,y)=>x+y,0),false,'食材'))}
 ${Game.portions(s)?'<button data-a="rationMenu" title="携行食" aria-label="携行食 '+Game.portions(s)+'食">'+icon('bag',18)+' '+Game.portions(s)+'</button>':''}
 ${s.meds?'<button data-a="med" '+(s.hp===100&&!s.unwell&&!(s.bruisedUntil>s.turn)?'disabled':'')+'>＋'+s.meds+'</button>':''}
 </section>
 </section>
 </section>
 <section class="actions"><button data-a="journal" class="log glass">${s.log.length===1&&s.bare&&!Game.hasTent(s)?'採集から木と石を集めよう':s.log[0].split('　体力')[0]}</button>
 ${BuildGoal.chip()}
 ${CampDashboard.controls(s,thought)}
 ${CampNav.dock()}</section>`
 syncHudFold()
 CampDashboard.annotate($('#ui .status'))
 LifeBar.update(s)
 view();audio();Life.hud();FirstCamp.guide();Planner.schedule();FindReveal.flush();ReclaimNews.flush();BuildGoal.check()
 if(s.end)Loss.end(s)
 else if(s.updateNews&&!FirstCamp.active?.(s)){news=s.updateNews;delete s.updateNews;buildNews=!s.makeNews;s.makeNews=true;if(news!=='base50')s.guideYear=Game.dateOf(s).year;show('updateNews')}
 else if(s.waterNews&&!FirstCamp.active?.(s)){waterBack=s.waterNews;delete s.waterNews;show('waterNews')}
 else if(!s.makeNews&&!FirstCamp.active?.(s)){s.makeNews=true;if(s.turn)show('makeNews')}
 else if(Game.hotSeasons[s.map]?.includes(Game.season(s))&&s.heatGuideYear!==Game.dateOf(s).year&&!FirstCamp.active?.(s)){s.heatGuideYear=Game.dateOf(s).year;show('heatGuide')}
 // From autumn on (or the first look at a camp already in winter), once a year.
 else if(Game.coldWinter(s)&&Game.season(s)>=2&&s.guideYear!==Game.dateOf(s).year&&!FirstCamp.active?.(s)){s.guideYear=Game.dateOf(s).year;show('winterGuide')}
 else NeglectUI.check(s)
}


function roadLink(){
 return '<button data-a="roads" class="layoutLink">'+icon('trail',22)+' 道と手すり '+icon('right',15)+'</button>'
}
// Autumn and winter: how much firewood the coming nights need.
function fireLine(){
 const plan=Game.winterPlan(s)
 const storm=Game.blizzardAhead(s)
 if(Game.heatRisk(s))return '<p class="winterLine short">'+icon('sun',18)+'熱中症注意 ・ 昼の外作業は疲れ2倍（水分60以上・帽子で軽減）</p>'+fireLine0(plan)
 if(storm.length)return '<p class="winterLine short">'+icon('snow',18)+(storm[0]===0?'今日は吹雪で外に出られない':'明日は吹雪の予報')+' ・ 吹雪の'+storm.length+'晩で薪'+storm.length*Game.firewoodPerNight(s)+'本（手持ち'+s.wood+'本）</p>'+fireLine0(plan)
 return fireLine0(plan)
}
function fireLine0(plan){
 if(!plan||!(plan.winter||plan.until<=Game.seasonDays))return '<p class="winterLine">'+icon('fire',18)+'暮らしの薪　1日'+Game.upkeepWood(s)+'本 ・ 手持ち '+s.wood+'本</p>'
 const short=plan.wood<plan.need
 return '<p class="winterLine'+(short?' short':'')+'">'+icon('snow',18)+(plan.winter?'冬 残り'+plan.nights+'晩':'冬まで'+plan.until+'日')+'　薪 '+plan.wood+' / '+plan.need+'本（1晩'+plan.per+'本）</p>'
}
function seasonsLink(){
 const turn=Game.season(s),left=Game.seasonLeft(s),plan=Game.winterPlan(s)
 const winter=plan&&(plan.winter||plan.until<=Game.seasonDays)?'<small class="winterPrep">'+(plan.winter?'冬 残り'+plan.nights+'晩':'冬まで'+plan.until+'日')+' ・ 薪 '+plan.wood+'/'+plan.need+'本</small>':''
 return '<button class="layoutLink seasonLink" data-a="seasonGuide" aria-label="自然と旬の食材">'+icon(['herbBud','sun','leaf','snow'][turn],20)+' '+Game.countries[s.map].periods[turn]+'　'+Game.inSeason(s).map(id=>Pictos.art(Pictos.foods[id],26)).join('')+'<small>残り'+left+'日 '+icon('right',14)+'</small>'+winter+'</button>'
}
function weatherStrip(state){
 const symbols=['sun','cloud',state.map===2?'snow':'rain','wind','storm']
 return '<div class="weatherStrip" aria-label="これからの天気">'+Array.from({length:5},(_,j)=>{
  const t=state.turn+j,w=Game.weather(state,t),danger=Game.hazard(state,t)
  const label=Game.dateLabel(s,t)+' '+Game.periods[t%4]+' ・ '+w.name+' ・ '+w.temp+'℃ ・ 風速'+w.wind+'m/s'+(danger.river?' ・ 増水':'')
  const badge=danger.gale?'強風':danger.river?'増水':''
  return '<div class="'+(badge?'adverse':'')+'" title="'+label+'" aria-label="'+label+'"><small>'+(j===0?'今':Game.periods[t%4])+'</small>'+icon(symbols[w.w],22)+'<b>'+w.temp+'°</b><small>'+(badge||w.wind+'m/s')+'</small></div>'
 }).join('')+'</div>'
}
function fishLink(){
 const n=FishBook.catalog.filter(f=>s.fishBook?.[f.id]).length
 return '<button class="layoutLink fishLink" data-a="fishBook" aria-label="魚図鑑">'+Pictos.art('fish',25)+' 魚図鑑　'+n+'/'+FishBook.catalog.length+' '+FishBook.badge(s)+'</button>'
}
function fruitBook(){
 const items=WildFruit.catalog.filter(t=>t.map===s.map)
 const count=items.filter(t=>s.wildFruit?.[t.index]).length
 const sample=t=>'<i style="--skin:'+t.color+';--shade:'+t.shade+';--leaf:'+t.leaf+'" class="fruitIcon fruit-'+t.shape+'"></i>'
 return '<details class="natural fruitBook"><summary>'+sample(WildFruit.pick(s))+'木の実の採集記録　'+count+' / '+items.length+'</summary>'+
  '<div>'+items.map(t=>'<span>'+sample(t)+t.name+'<b>'+(s.wildFruit?.[t.index]?'累計 '+s.wildFruit[t.index]:'未採集')+'</b></span>').join('')+
  '</div><small>どの種類も料理では「木の実」として使えます。</small></details>'
}
function inventory(){
 return '<div class="inventory">'+Game.foods.map((n,i)=>i>=6&&!s.food[i]?'':Pictos.amount(Pictos.foods[i],s.food[i])).join('')+Pictos.amount('worm',s.worms||0)+'</div>'+Object.entries(s.fresh).map(([k,q])=>q.length?'<p class="shelf">'+Game.foods[k]+'の期限まであと '+(q[0]-s.turn)+' 時間帯（古い順に使用）</p>':'').join('')
}
function ingredient(id,n,missing){
 const mark=Pictos.amount(id<0?'water':Pictos.foods[id],n,missing)
 if(!missing)return mark
 const label=id<0?'飲み水を用意する':Game.foods[id]+'を採りに行く'
 return '<button type="button" class="needIngredient" data-a="ingredient" data-i="'+id+'" title="'+label+'" aria-label="'+label+'">'+mark+'</button>'
}
function requirements(i,recipes=Game.recipes){
 return Object.entries(recipes[i][1]).map(([k,n])=>ingredient(+k,n,(s.food[k]||0)<n)).join('')
}
function sourceFood(id,button){
 // Use the regular travel and action checks so that a shortcut cannot grant a free harvest.
 const help=(message,op,label)=>{
  $('#modal .ingredientHelp')?.remove()
  const hint=document.createElement('div')
  hint.className='ingredientHelp';hint.setAttribute('role','status');hint.textContent=message
  if(op){
   const action=document.createElement('button')
   action.dataset.a=op;action.dataset.i='0';action.textContent=label
   hint.append(action)
  }
  ;(button.closest('article>div,.plan')||button.parentElement).append(hint)
  hint.scrollIntoView({block:'nearest'})
 }
 if(id===-1&&s.raw){
  if(Game.boilReason(s))return show('fireMenu')
  return perform('boil',0)||help('火床に近づけません','layout','配置を確認')
 }
 if(Skills.raining(s))return help('雨の間は採集をお休み','tablet','雨天学習')
 if(Game.tooDark(s))return help('夜間はランタンが必要','sleep','朝まで眠る')
 if(id===4){
  if(Game.hazard(s).river)return help('増水中は釣りをお休み','getMenu','ほかの食材')
  if(!s.worms)return Game.baitSpot(s)?help('釣りエサが必要です','worms','ミミズを掘る'):help('釣りエサがありません','getMenu','採集先')
 }
 const bed=Farm.beds(s).findIndex(p=>p.crop===id&&p.growth>=3)
 if(bed>=0)return perform('farm','harvest:'+bed)||show('getMenu')
 const trips=[]
 if(id===-1){
  if(!Game.fetchLitres(s))return show('waterMenu')
  for(const i of [0,1]){
   const d=Game.waterDist(s,i)
   if(Number.isFinite(d)&&(i||!Game.hazard(s).river))trips.push(['fetch',i,d])
  }
  if(!trips.length)return show('waterMenu')
 }else{
  if((id===15||id>=27&&id<=33)&&world?.fieldNotes?.pickNearby(id))return
  Game.sources(s).forEach((src,i)=>{if(id in src)trips.push(['get',i,s.site?.dist[i+2]||0])})
  const plant=Game.inSeason(s).includes(id)&&Game.patch(s,id)
  if(plant)trips.push(['forage',id,plant.distance])
 }
 if(!trips.length){
  if(Farm.ids.includes(id))return help('畑で育てて収穫できます','farmMenu','畑を見る')
  if(id===15||id>=27&&id<=33)return help('近くに採れるきのこがありません','explore','探索する')
  return help('今は採集できません','seasonGuide','旬の食材')
 }
 const trip=trips.filter(([op,i])=>!Game.needsBoat(s,op,i)).sort((a,b)=>a[2]-b[2])[0]
 if(!trip)return help('対岸へ渡るにはボートが必要です','materialsMenu','素材集め')
 if(!perform(trip[0],trip[1]))help('今は採集できません','getMenu','採集先を確認')
}
function recipeMastery(state,i,packed=false){
 const {xp,saving}=Kitchen.skill(state,i,packed)
 return '<span class="recipeMastery" title="この料理を作るたびに所要時間が4%短縮。最大40%まで。">'+icon('star',14)+'<span>熟練度</span> '+xp+'/10'+(saving?' <strong>−'+saving+'%</strong>':'')+'</span>'
}
function cookingSkill(){
 const lv=Skills.level(s,6),xp=Skills.xp(s,6),max=lv===Skills.maxLevel
 const levels=Array.from({length:Skills.maxLevel-lv},(_,i)=>i+lv+1)
 const names=n=>Game.recipes.filter(r=>r[5]===n).map(r=>r[0])
 return `<div id="cookingSkill">
  <b>${icon('cook',21)} 料理 Lv.${lv}</b>
  <div>${max?'MAX':`<progress value="${xp}" max="100" aria-label="次のレベルまでの経験値"></progress> ${xp}/100 XP`}</div>
  <span>${Pictos.amount('mood5','＋'+Skills.effect(s,6))}</span>
 </div>`+(max?'<p>全レシピ解放済み</p>':`<details id="recipeBook">
  <summary>Lv.${lv+1} で「${names(lv+1)[0]}」ほか${names(lv+1).length-1}品</summary>
  <p>料理・BBQ ＋20　携行食 ＋10　雨の日の学習 ＋${Skills.studyXP} XP</p>
  <p>この料理を作るたびに所要時間が4%短縮。最大40%まで。</p>
  <p>Lv.が上がるたびに食事の満足度 ＋1。直近3食と同じ献立だと食べ飽きます。</p>
  ${levels.map(n=>'<div><b>Lv.'+n+'</b><span>'+names(n).join('・')+'</span></div>').join('')}
 </details>`)
}
const gatherLink=k=>world&&s.site?'<button class="layoutLink" data-a="gatherMap" data-i="'+k+'">'+icon('pin',19)+' 採集スポットを選ぶ '+icon('right',15)+'</button>':''
function recipeFire(){
 if(FireRoof.need(s)==='now')return FireRoof.help(s)
 const label=s.bare&&!s.pit?'火床を作る ・ 自然石2個と薪':s.heat?'火床で調理できます':'火床に薪をくべる'
 return '<button class="layoutLink" data-a="fireMenu">'+icon('fire',18)+' '+label+' '+icon('next',16)+'</button>'
}
function readyMeals(){
 const dishes=Game.prepared(s),choices=Game.mealChoices(s)
 const header='<div class="mealHeader"><b>作り置き</b>'+Pictos.amount('food',s.full+'/100')+'</div>'
 const info=s.ate?'<p>'+icon('clock',16)+' 次の時間帯に食事できます。</p>':''
 const empty='<div class="noPlates">'+icon('food',36)+'<b>作り置きはありません</b><button data-a="mealPage" data-tab="cook">'+icon('cook',20)+' 料理を作る</button></div>'
 return '<section class="readyMeals">'+header+info+(!dishes.length?empty:'')+choices.map(i=>{
  const {plates,gain,err,stress,hydration}=Game.eating(s,i)
  const count=dishes.filter(p=>Game.mealChoice(p)===i).length
  const title=(plates.some(p=>p.slow)?'✦ ':'')+Game.eatingName(s,i)+(i>=0&&count>1?' ×'+count:'')
  const art=plates.map(p=>Pictos.dish(Game.mealChoice(p),i===-1?32:44)).join('')
  const buzz=plates.some(p=>Game.plateFlies(s,p))
  const water=hydration?Pictos.amount('drop','+'+Math.min(100-s.hydration,hydration)):''
  const effect=Pictos.amount('food','+'+Math.min(100-s.full,gain))+water+(buzz?'<span class="flyNote">🪰 24h+</span>':'')+(stress>0?'<span class="missing">食べ飽き</span>':'')
  return row(title,art+effect,'eat',i,err||'食べる',!!err)
 }).join('')+(Game.stale(s).length?row('古い料理と洗い物を片付ける',CleanUI.flies(s)+Pictos.amount('water','1L',s.water<1),'tidy',1,Game.tidyReason(s,1)||'片付ける',!!Game.tidyReason(s,1)):'')+
 (Game.dirty(s)?row('片付け・食器洗い',CleanUI.flies(s)+'食器 '+Game.dirty(s)+'点 ・ '+Pictos.amount('water','1L',s.water<1),'tidy',0,Game.tidyReason(s)||'洗う',!!Game.tidyReason(s)):'')+
 (s.meals.length?'<p class="recentDishes">直近3食　'+s.meals.slice(-3).map(Game.mealName).join(' → ')+'</p>':'')+'</section>'
}
// Keep the two pages mounted so a search hit or tutorial can target a specific dish.
function mealPage(page,reset=true){
 const dialog=$('#modal')
 for(const section of dialog.querySelectorAll('[data-meals]'))section.hidden=section.dataset.meals!==page
 for(const button of dialog.querySelectorAll('.mealSwitch button'))button.setAttribute('aria-pressed',String(button.dataset.tab===page))
 if(reset)dialog.scrollTop=0
}
function revealMeal(item){
 const page=item.closest('[data-meals]')
 if(page)mealPage(page.dataset.meals)
}
function kitchenMenu(packed,prepare){
 const ready=Game.equipped(s,'desk')||Game.equipped(s,'kitchen')
 const level=Skills.level(s,6)
 const entries=[]
 ;(packed?Game.rations:Game.recipes).forEach(([name,req,gain],i)=>{
  if((packed||Game.recipeLevel(i)<=level)&&Game.recipeVisible(s,req))entries.push({i,name,gain,d:prepare(s,i)})
 })
 const label=ready?'下ごしらえ用のテーブルかキッチン':'調理台が必要'
 const table='<span role="img" title="'+label+'" aria-label="'+label+'" class="'+(ready?'':'missing')+'">'+BuildArt.pict('table',16)+'</span>'
 const tools=d=>(d.space?table:'')+(d.hot?icon('fire',16):'')
 const hint=!ready&&entries.some(({d})=>d.space)
  ?'<button class="layoutLink" data-a="makeMenu" data-tab="furniture" data-pick="table">'+BuildArt.pict('table',18)+' テーブルを作る <small>キッチンでも下ごしらえ可</small>'+icon('next',16)+'</button>':''
 return {entries,tools,hint}
}
// The two lists that 作る shares with the shelter sheet of the layout editor.
function processRows(){
  let body='<div class="inventory">'+Pictos.amount('vine',s.vine||0)+Pictos.amount('wood',s.wood)+[...new Set(Game.processes.map(p=>p.key))].map(k=>Pictos.amount(k,s[k]||0)).join('')+'</div>'
  const w=Game.weaving(s),i=Game.processes.findIndex(p=>p.key==='cloth'),reason=Game.processError(s,i)
  const stitches=Array.from({length:w.days},(_,j)=>'<i class="'+(j<w.done?'woven':j===w.done&&!w.locked?'next':'')+'"></i>').join('')
  body+='<div class="clothProject">'+row('手織り布　'+w.done+' / '+w.days,
   '<span class="clothProgress">'+stitches+'</span>'+(!w.done?'初日に '+Pictos.amount('weave',w.amount,(s.weave||0)<w.amount)+' ・ ':'')+'1日1回、4日分で1枚',
   'process',i,reason||w.stage,!!reason)+'</div>'
  body+='<p>丸太を板材にして、家具や床、壁を作ろう。作業台で製材時間を20〜30%短縮。</p>'+Batch.craftStepper()
  const times=Batch.count
  body+=Game.processes.map(({key,name,source,amount,uses,yield:n=1},i)=>{
   if(key==='cloth')return ''
   const reason=Batch.craftError(s,i)
   return row(name+(times>1?'　×'+times:''),Pictos.amount(source,amount*times,!!reason)+' → '+Pictos.amount(key,n*times)+'<br>'+uses,'process',i,reason||(times>1?times+'回作る':'作る'),!!reason)
  }).join('')
  return body+'<button class="layoutLink" data-a="materialsMenu">'+icon('tree',19)+' 建築素材 '+icon('right',15)+'</button>'
}
function upgradeRows(camp){
 const night=camp.turn%4===3
 let tent='',body=''
 if(camp.bag.includes(11)&&!camp.built.includes(0)){
  const pitched=Game.hasTent(camp),other=!pitched&&camp.tentAt!==-1
  tent='<button class="layoutLink" data-a="toggleTent"'+(other?' disabled':'')+'>'+icon(pitched?'pack':'tent',19)+(other?Spots.name(camp.tentAt||0)+'で設営中':pitched?'テントを撤去して収納':'テントを設営する')+'</button>'
 }
 body+=Game.builds.map(([name,,d],i)=>{
 const n=Game.cost(camp,i),done=camp.built.includes(i)
 const need=camp.bare&&i!==0&&!camp.built.includes(0)
 const reason=done?'完成済み':need?'屋根が必要':night?'夜間は休止':''
 return row(camp.bare&&i===0?(Game.hasTent(camp)?'木組みのシェルターに強化':'シェルターを建てる'):name,d,'build',i,reason||Pictos.amount('wood',n,camp.wood<n),!!reason||camp.wood<n,camp)
 }).join('')
 if(camp.bare&&camp.site?.loft)body+=row('大岩のはしご','探索中に歩いてロフトへ上がれる。','ladder',0,camp.ladder?'設置済み':Pictos.amount('wood',2,camp.wood<2),camp.ladder||camp.wood<2,camp)
 const grass=Mowing.reason(camp)
 const lawn=Game.hasTent(camp)||camp.built.includes(0)?row('敷地全体の草刈り',grass||'刈った草は3日後に伸びます','mow',0,'草刈り',!!grass,camp):''
 return lawn+body+tent
}
let slowPlate=false
let cellarFruit
function show(type,editorState){
 if(type!=='cellarMenu'||popup!==type)cellarFruit=undefined
 if(type==='cookMenu'&&popup!=='cookMenu')slowPlate=editorState==='slowMeal'
 if(editorState==='slowMeal')editorState='cook'
 let title='',body='',mealSwitch=''
 if(type==='processMenu'){MakeMenu.tab='stuff';type='makeMenu'}
 const m=$('#modal'),keep=popup===type&&type!=='cellarMenu'?m.scrollTop:0
 popup=type
 m.classList.toggle('loss',type==='end')
 if(type!=='makeMenu'||editorState!==true)MakeMenu.release()
 m.classList.toggle('making',type==='makeMenu')
 if(type==='makeMenu'){
  title=icon('hammer',22)+'作る'
  body=MakeMenu.body({process:processRows,upgrade:()=>upgradeRows(s)})
 }else if(type==='spaMenu'){
  title='湯浴み・休息'
  const owned=Game.spaOptions(s),focus=Number.isInteger(editorState)?editorState:({sauna:0,coldBath:1,goemon:4,hammock:5})[editorState]
  const order=[...new Set([focus,3,0,1,2,4,5])].filter(i=>owned[i])
  const plans=order.map(i=>Game.spaPlan(s,i))
  body='<div class="inventory">'+Pictos.amount('wood',s.wood)+Pictos.amount('raw',(s.raw||0)+'L')+Pictos.amount('drop',s.hydration)+'</div>'
  body+=plans.map((p,k)=>{
   const i=order[k],cost=(p.wood?Pictos.amount('wood',p.wood,s.wood<p.wood):'')+
    (p.water?Pictos.amount('raw',p.water+'L',s.raw<p.water):'')+
    (p.hydration?Pictos.amount('drop','−'+p.hydration,s.hydration<=p.hydration):'')
   const bath=i===4?'<br>'+icon('fire',15)+' 湯上がりの温もり 3h<br>'+icon('wall',15)+(p.screened?' 囲いで満足度アップ':' 2方向を壁で囲うと満足度アップ'):''
   return row(p.name,cost+(p.complete?'　ととのう':i===2?'椅子があると体力回復 ＋4':i===5?'蔦の網に身を預ける':bath),'spa',i,p.err||'始める',!!p.err)
  }).join('')
  const link=(a,k,label)=>'<button class="layoutLink" data-a="'+a+'">'+icon(k,18)+' '+label+' '+icon('right',15)+'</button>'
  if(plans.some(p=>p.water>(s.raw||0)||p.hydration>=s.hydration))body+=link('waterMenu','drop','水を用意する')
  if(plans.some(p=>p.wood>s.wood))body+=link('materialsMenu','wood','薪を集める')
  body+=link('makeMenu','hammer','湯船やハンモックを作る')
 }else if(type==='seasonGuide'){
 const country=Game.countries[s.map]
 title=country.name+' ・ '+country.region
 body='<p>'+country.habitat+'</p><p>季節は15日ずつ、1年は60日です。'+(Game.coldWinter(s)?'冬は夜ごとに薪を燃やして越します。1晩5本、シェルターは4本、コテージは3本で、壁4枚以上やストーブでさらに1本ずつ減ります。秋のうちに準備しましょう。':'この地域の冬は寒くありません。')+'</p>'+country.periods.map((n,k)=>'<h3>'+n+(k===Game.season(s)?' ・ 今が旬':'')+'</h3><div class="guideGrid">'+Game.foods.map((food,id)=>Game.inSeason(s,k).includes(id)?'<div>'+Pictos.art(Pictos.foods[id],32)+'<b>'+food+'</b><small>'+Field.habitatNames[id]+'</small></div>':'').join('')+'</div>').join('')+'<button data-a="getMenu" class="layoutLink">'+icon('bag')+' 採集へ</button>'
 }else if(type==='vitals'){
  title='体調と天気'
  const c=Game.climate(s),[r,v]=Game.protect(s)
  body=weatherStrip(s)+Tablet.button(s)+'<p>'+Thought.read(s).label+'</p>'
  body+=CleanUI.detail(s)+NeglectUI.detail(s)+ComfortUI.detail(s)
  const warm=(s.bathWarmUntil||0)-CampClock.minutes(s)
  if(warm>0)body+='<p>'+icon('spa',18)+' 湯上がりの温もり ・ '+Game.durationText(warm)+'　'+icon('snow',17)+' 最大＋8℃</p>'
  body+='<p>'+icon('snow',17)+' 寒さが100になると風邪をひきます。</p>'
  for(const [label,value,symbol] of [['体力',s.hp,'heart'],['満腹度',s.full,'food'],['水分',s.hydration,'drop'],['満足度',100-s.stress,CampIcons.mood(100-s.stress)],['暑さ',c.hot,'sun'],['寒さ',c.cold,'snow']]){
   body+='<div class="vitalLine">'+icon(symbol,20)+label+'<b>'+value+'</b></div>'
  }
  body+='<p>雨よけ '+r+'%　風よけ '+v+'%　濡れ '+s.wet+'%<br>体感温度　基地 '+c.t+'℃　屋外 '+Game.climate(s,true).t+'℃</p>'
  const soak=Game.soaked(s)
  if(soak.kind)body+='<p>'+wetReason()+'<br><span>時間帯ごとに</span> '+(soak.hp?'体力−'+-soak.hp+' / ':'')+'満足度'+(soak.stress>0?'−':'＋')+Math.abs(soak.stress)+'</p>'
 }else if(type==='help'){
 title='遊び方'
 body='<p>自分だけの秘密基地で、憧れのひとときを。</p>'+(s&&!s.end?CampDreams.link(s):'')+CampDashboard.help()+qualityButton()+(world?'<button class="layoutLink" data-a="wardrobe">'+icon('shirt')+' 髪型・帽子・服装を選ぶ</button>':'')+`<h3>好きなだけ、ここで暮らそう</h3><p>国を選び、折りたたみテント・ランタン・工具箱・調味料ボックスを持って出発。最初に選んだ土地にテントを張ります。「建築」→「作る」→「建物」で撤去と再設営ができます。毎回変わる地図で設営地点を選びます。「別の地形」で引き直せます。地形番号と環境をそろえると同じ地図になります。石材の採取場所から180m以内や高台にある大岩はロフトに使えます。左上のピンから地図を再確認できます。画面をドラッグすると基地を見回せます。☰の「倍率固定」をオフにすると、行動中にカメラが寄り、ホイールでズームできます。</p>
 <h3>Y△EI POINT（YP）</h3><p>小さな幸せは1〜5 YP、憧れのひとときは${CampScore.minReward}〜${CampScore.maxReward} YP。各種類につき一日一回、朝6時にリセット。画面上部のYPで内訳を確認できます。</p><p>左上の名前で改名できます。</p><h3>木製家具の手入れ</h3><p>毎朝、全拠点の木製家具が少しずつ傷みます。タープで家具全体を覆うと長持ちします。耐久40以下でカビが生えたら「建築」の「家具の手入れ」で一度だけ補修できます。耐久0で壊れたら材料を集めて作り直しましょう。</p>
 <h3>行動の見積もり</h3><p>時計は作業時間と道のりから計算した合計です。新しい家具は大きいものほど組み立てに時間がかかります。レイアウトを保存する前に合計時間を確認できます。ハートは体力、顔は満足度、石けんは清潔の変化です。できない行動には基本値を表示します。1日1回「ひと仕事」で追加の採集ができます。</p>
 <h3>雨の日とスキル</h3><p>雨と嵐の間は屋外の仕事を休み、「暮らし」の「雨天学習」を開きます。DIYで家具・建築の木材を節約し、採集で持ち帰る量を増やせます。野生の食材は採集Lv.5で主な食材が1つ増えます。採った株は4日で再生します。料理は上達するたびに3品が増え、食事の満足度も上がります。雨の日の休憩、睡眠、学習には雨音の効果があります。釣りと狩猟は失敗からも学べます。釣りは1投につきミミズを1匹使います。</p>
 <h3>バーベキュー</h3><p>焚き火か熾火があれば「料理と食事」から串焼きができます。食材を1〜3つ選び、表と裏の目盛りを緑に合わせて食べましょう。</p>
 <h3>携行食</h3><p>「料理と食事」で包んで持ち出せます。満腹度35以下で1食ずつ自動で食べます。</p>
 <h3>生活と建築</h3><p>人物や家具、地面もタップできます。「建築」から「作る」で家具を作り、「並べ替え」で動かせます。</p>
 <h3>頭上の吹き出し</h3><p>欲しいものと今の体調が表示されます。タップで詳しく確認できます。採集の途中で膝をすりむいたら休憩するか眠りましょう。</p>
 <h3>近くの素材</h3><p>木・自然石・竹やつる類は近場から集めます。遠くへ出かけるときは「素材集め」で「地図の採集地へ行く」を選びます。</p>
 <h3>川を渡る</h3><p>近くの木や流木を集め、素材集めで木材4本から木のボートを作ります。対岸への移動時に自動で乗ります。手前の岸での水くみと釣りはボートなしでできます。</p>
 <h3>メインとサブ</h3><p>最初の場所がメインスポットです。「建築」の「拠点管理」から別の場所にサブスポットを開設できます。拠点ごとに設備と予約を保存し、歩いた距離に応じて時間が進みます。</p><h3>速度と自律行動</h3><p>速度ボタンの隣のスピーカーで、いつでもゲーム音をオン・オフできます。速度ボタンで一時停止、1倍、2倍、3倍を選べます。自律行動がオンなら、基地で操作や予約がないときは等速で約24秒後に自分で行動します。食事や採集で時間や在庫が変わります。建設と製作にはあなたの指示が必要です。</p><h3>行動予約</h3><p>「予約」で行動をタップし、「実行」を押すと選んだ順に始めます。同じ行動は何回でも追加できます。「戻す」で最後の1件を取り消し、「予約中」で並べ替えや削除ができます。作業中に追加した分は今の作業のあとに続きます。「中断・編集」で次の行動から止められます。画面を閉じても実時間30分で1件進みます。一時停止中は進みません。</p><h3>野営の手引き</h3><p>嵐の前に取水を。増水時は川からの取水と釣りを中止し、水辺の低地は濡れが増えます。強風時に火を起こすには風よけが必要です。外出や就寝の前は自動で消火します。食事後に片付けをせず眠ると、動物が寄って満足度が12下がります。</p>
 <details class="references"><summary>参考資料とゲーム内のルール</summary><p>数値や天候はゲーム用の簡略モデルです。現実の安全基準とは異なります。</p>
 <a href="https://www.ktr.mlit.go.jp/tonedamu/tonedamu00154.html" target="_blank" rel="noopener">国土交通省　川の増水と場所選び</a>
 <a href="https://www.rinya.maff.go.jp/kanto/sizuoka/news/yamakaji.html" target="_blank" rel="noopener">林野庁　山火事の予防</a>
 <a href="https://www.nps.gov/subjects/camping/cooking-in-camp.htm" target="_blank" rel="noopener">米国国立公園局　調理と食料の管理</a>
 <a href="https://lnt.org/why/7-principles/travel-camp-on-durable-surfaces/" target="_blank" rel="noopener">Leave No Trace　地面への影響</a></details>
 <h3>木を切って家具を作る</h3><p>近くの木をタップして伐採。歩いている途中でも寄り道できます。「建築」の「作る」で家具を選びます。板材が足りなければ、同じ画面で丸太から作れます。</p><h3>森を歩く</h3><p>「採集」の「自由探索」や採集の往復中に花、虫、木をタップ。「採集マップ」では各資源の行き先を3か所から選べます。歩行中はバッグの印から「収穫予約」で寄り道できます。観察中は足を止めます。基地や自由探索で食用きのこや山菜をタップすると、「撮影」と「採集」を選べます。撮った写真は「採集」の「写真図鑑」で見返せます。自由探索ではコンパスから行き先を設定できます。行動中も画面をドラッグして見回せます。視点ボタンで一人称にすると、作業中も本人の目線で眺められます。天気を押すと次の4つの時間帯の予報を確認できます。</p><h3>暮らしの楽しみ方</h3><p>滞在日数に上限はありません。「暮らし」の「ひととき」から、朝の香草茶や夕日の乾杯などを選べます。晴れた夜には焚き火で星見を。同じ過ごし方を続けると気分転換の効果が下がります。太陽で一日の空を眺めても、時間は進みません。</p><h3>写真と招待</h3><p>シェアの矢印で外観と生活風景の絵はがきを作れます。画面を回して外観の向きを決めましょう。リンクで訪問できるのは撮影時の基地です。投稿先によっては写真を手動で添付してください。</p><h3>テントから始める</h3><p>木の実は火を使わずに食べられます。「建築」で丸太を板材に加工し、まずは椅子とテーブルを作りましょう。テントはそのまま使えます。「焚き火」で暖を取るには初回に自然石2個と薪が必要です。雨に濡れた薪は割ると燃えやすくなります。煮沸も加熱調理も、火床に火がついている間に行います。</p><h3>自由探索と地形の編集</h3><p>「自由探索」で歩きながら集め、部材を積めます。シェルター周辺の高い床板は雨よけ、竹壁は風よけになります。部材の配置には採集した素材を使います。</p><h3>行動を見る</h3><p>採集や料理の様子を眺められます。一時停止と速度変更ができます。残り時間は画面下に表示されます。</p><h3>一日の過ごし方</h3><p>6時に朝、12時に昼、17時に夕方、22時に夜が始まります。近くの木や食材をタップして、短い往復で採集しましょう。待機中も等速で1秒に1分進みます。</p>
 <h3>作る</h3><p>「建築」の「作る」で作りたい物を選び、「置く場所を選ぶ」で地図に置きます。壁や床は、なぞると続けて置けます。「ここに作る」を押すと、材料と時間を使って組み立てが始まります。「建物」では、テントを木組みのシェルターやコテージに強化できます。</p><h3>並べ替え</h3><p>置いてある物は「並べ替え」で動かしたり、回したり、片付けたりできます。発見品もここから置きます。最後に「この配置に決める」を押すと、基地に反映されます。動かすだけなら時間はかかりません。屋根の下の物は「屋根」で隠すと選べます。</p><h3>オリジナル家具</h3><p>「採集」の「建築素材」で木や自然石を入手し、「建築」→「作る」→「自分で設計」で材料を組みます。石は拾った形のまま1個ずつ使い、向きだけ変えられます。完成したら、見た目に関係なく用途を選べます。「並べ替え」で選んで「形を直す」を押すと、形や用途を変更できます。片付けると材料が戻ります。効果は組み立てが終わってから有効です。同じ用途の効果は重複しません。</p>
 <h3>気温と体調</h3><p>雨に濡れたり強い風に当たると体感温度が下がります。14〜27℃が快適です。外で木材や食材を集める間は基地の効果がありません。濡れた服は次の行動でも体を冷やします。雨を避けると少しずつ乾き、基地で火を強めると濡れが55減り、次の行動まで暖房と調理に使えます。</p><p>濡れたままだと、寒い日は体力と満足度、雨の日は満足度が少しずつ下がります。暑くて雨の降っていない日は、濡れていると涼しくて満足度が少し上がります。</p><p>満腹度が15未満、満足度が35以下、暑さや寒さが厳しいと体力が減ります。満足度は高いほど上がりにくく、時間帯が変わるたびに少しずつ下がります（40以下では下がりません）。同じ日の休憩はくり返すほど効きにくいので、食事やお風呂、ひと息と組み合わせましょう。困ったときは頭上の吹き出しをタップ。危険になるとこちらに手を振ります。体力が0になるとゲームオーバー。休憩や睡眠で回復できます。</p>
 <h3>畑と種</h3><p>芽のマークから畑を耕します。初めて耕すと神の恵みがひとつ届きます。苗や種を植え、水やりまたは雨で3段階育ててから収穫しましょう。種つきの招待で別の基地を訪ねると、画面の受け取りボタンでおすそわけをもらえます。</p><h3>釣り</h3><p>食材探しでミミズを掘ると、湿った土まで歩いて採集します。1投につきミミズ1匹。失敗してもエサがあれば自動で投げ直し、最初の成功で魚を1〜3匹持ち帰ります。雨上がりは多く掘れます。釣り竿があると一度に多く釣れやすく、珍しい魚がかかりやすくなります。</p><h3>水の管理</h3><p>川や池で水をくんでから、焚き火を起こし、火床で煮沸して飲み水にします。水分が45以下になると自動で1L飲みます。水分が20未満になると体力が減ります。雨水バケツを外に置くと、雨や雪の日にその日の分だけ水がたまります。</p><h3>献立に変化を</h3><p>各時間帯に1食。魚と肉は時間帯が変わるごとに鮮度が下がります。直近3食と同じ料理は、重複1回につき満足度が13下がります。「目標」で献立を決めると、食材探しで不足分を確認できます。プレイ中は行動ごとに自動保存されます。</p>`
 }else if(type==='fireMenu'){
 title='焚き火の手入れ'
 const pit=Game.hearth(s),first=s.bare&&!s.pit,shelter=Game.protect(s)[1]
 body='<div class="inventory">'+Pictos.amount('wood',s.wood)+Pictos.amount('stone',s.stone)+Pictos.amount('rain',pit.damp+'%',false,'薪の湿り')+Pictos.amount('wind',shelter+'%',Game.hazard(s).fireBlocked&&Game.hazard(s).fireWord!==Game.wetFire,'風よけ')+'</div>'
 body+=FireRoof.help(s)+GrillUI.link()
 if(world&&(s.heat||s.embers)&&Layout.initial(s).some(p=>p.type==='fire'))body+='<button data-a="fireside" class="layoutLink firesideLink">'+icon('fire',24)+' 焚き火を眺める <small>時間停止</small></button>'
 body+=s.bag.includes(10)?row('松明','自由探索ではFキーでも切替','torch',0,s.torchOn?'消す':'点ける',false):row('松明','木材 0.25本分。手に持って足元を照らします。','gear',10,'作る',s.wood<.25)
 body+='<button class="layoutLink" data-a="makeMenu" data-tab="decor" data-pick="light">'+icon('fire',18)+' ランタン柱を作る</button>'
 body+='<p>強風時は風よけ'+Game.fireShelter+'%以上で着火できます。防風壁や配置した壁が有効です。雨の日は、タープなどの屋根の下にある火だけ使えます。外出・就寝時は自動で消火します。</p>'
 body+=row(first?'火床を作り着火':s.embers?'熾火に薪を足す':'薪をくべる',(first?'自然石 2個 ＋ ':'')+'木材 '+pit.cost+'本'+(pit.wet?' ・ 湿りで＋1本':'')+(pit.wind?' ・ 風で＋1本':'')+(s.embers?' ・ 熾火で−1本':''),'heat',0,pit.reason||'火を起こす',!!pit.reason)
 if(!Game.boilReason(s))body+=row('煮沸する','未処理の水 '+s.raw+'L ・ 一度に最大6L','boil',0,'煮沸する',false)
 body+=row('薪を割る','乾いた芯を出し、湿りを'+(s.bag.includes(3)?45:25)+'ポイント減らす。時間帯ごとに1回。','kindle',0,s.split?'作業済み':'割る',s.split||!s.wood||!pit.damp)
 body+=row('消火する','火と熾火を消して暖房を止めます。','outFire',0,'消す',!s.heat&&!s.embers)
 }else if(type==='waterMenu'){
 title='水・清潔'
 const boil=Game.boilReason(s),projected=s.queue?.length?Planner.simulate().p:s
 body=waterStocks(s)+'<p>'+Pictos.amount('drop',s.hydration)+'　1往復で最大'+Game.tripLitres+'L</p>'
 body+='<p>水分45以下で自動的に飲み水を1L消費します。</p>'
 for(let i of [0,1]){
  const d=Game.waterDist(s,i)
  if(!isFinite(d))continue
  if(i===0&&Game.hazard(s).river){body+=row('川　'+d+'m','増水につき川の取水は停止中。池の水か備蓄を利用。','fetch',0,'増水中',true);continue}
  const n=Game.fetchLitres(s)
  body+=row(['川','池'][i]+'　'+d+'m',Pictos.amount('raw','＋'+n+'L'),'fetch',i,Game.tooDark(s)?'夜間はランタンが必要':!n?'満水':'水をくむ',Game.tooDark(s)||!n)
  if(n&&waterRuns(projected)>1&&Game.act(structuredClone(projected),'fetch',i)){
   body+='<button class="layoutLink" data-a="fillTank" data-i="'+i+'">'+Pictos.art('raw',21)+'<span>'+(i?'池から満水まで':'川から満水まで')+'</span> ・ <span>'+waterRuns(projected)+'</span><span>往復</span>'+icon('next',16)+'</button>'
  }
 }
 if(RainBucket.find(s)){
  const why=RainBucket.reason(s),n=RainBucket.amount(s)
  body+=row('雨水バケツ　'+n+' / '+RainBucket.daily+'L',(n&&RainBucket.snowy(s)?'たまった雪を使えます。':'')+'雨や雪の日に、1日'+RainBucket.daily+'Lまでたまります。','pour',0,why?(n?'満水':'空'):'タンクへ移す',!!why)
 }else if(world)body+='<button class="layoutLink" data-a="makeMenu" data-tab="furniture" data-pick="bucket">'+icon('drop',18)+' 雨水バケツを作る</button>'
 if(s.raw&&s.water<Game.tankCapacity&&!s.heat)body+=recipeFire()
 body+=row('煮沸する','火のついた火床で最大6Lを飲み水に。','boil',0,boil||'煮沸する',!!boil)
 body+=row('水を飲む','飲み水1L ・ 水分＋'+Game.drinkGain(s),'drink',0,'飲む',!s.water||s.hydration===100)
 const hand=Game.washReason(s)
 body+='<h3>'+icon('clean',18)+' 清潔　'+Game.hygiene(s)+'/100</h3>'
 body+=row('手を洗う',hand||'飲み水1L ・ 清潔＋30','wash',0,hand?'手洗い不可':'手を洗う',!!hand)
 for(const i of [0,1]){
  const d=Game.waterDist(s,i)
  if(!isFinite(d))continue
  const reason=Game.batheReason(s,i)
  body+=row((i?'池':'川')+'で水浴び　'+d+'m',reason||'清潔＋70 ・ 水の持ち出しなし','bathe',i,reason?'水浴び不可':'水浴び',!!reason)
 }
 body+=row('道具を洗う','未処理の水1L ・ 満足度 ＋','rinse',0,'水洗い',!s.raw||s.washed||!s.stress)
 const laundry=Game.launderReason(s)
 body+=row('洗濯物を手洗いする',laundry||'生活用水2L ・ 濡れ−15 ・ 清潔＋5 ・ 1日1回 ・ 干して乾かす','launder',0,laundry?'洗濯不可':'洗濯する',!!laundry)
 }else if(type==='materialsMenu'){
 title='素材集め ・ 採集 Lv.'+Skills.level(s,5)+(Skills.bonus(s)?' ＋'+Skills.bonus(s):'')
 const nearest=Game.materials(s,'wood')
 const gathered=(op,i=0)=>Object.entries(Game.harvest(s,op,i)).filter(([,n])=>n).map(([k,n])=>Pictos.amount(k,'+'+n)).join('')
 const loc=[['林の奥','河原','沢沿いの小道'],['ヤシの林','岩場','漂流物の浜'],['針葉樹林','岩の斜面','雪原'],['高台の森','川原','林道']][s.map]
 const {grove,material}=Game.countries[s.map]
 const place=(op,name,i=0)=>name+'　'+Game.distanceLabel(s,op,i)
 body=quickPanel(s,false)+fireLine()+gatherLink(0)+roadLink()+(s.bag.includes(12)?'<details class="natural"><summary>初期装備</summary><div class="starterGear">'+starterGear(s)+'</div>'+Game.starter.map(i=>'<p>'+Game.items[i][0]+'　'+Game.items[i][1]+'</p>').join('')+'</details>':'')+'<div class="inventory">'+Pictos.supplies(s)+'</div>'+Batch.goalPanel()+'<button class="layoutLink" data-a="processMenu">'+Pictos.art('plantRope',22)+' 素材を加工　'+Pictos.art('weave',22)+Pictos.art('cloth',22)+Pictos.art('staves',22)+' '+icon('right',15)+'</button><details class="natural"><summary>蔦を見つけるには</summary><p>雨の降っていない日中、採集地まで歩く途中にまれに見つけ、自動で1〜3束採ります。蔦3束を編むとロープ1本。ハンモックにはロープ3本が必要です。</p></details><details class="natural"><summary>木材の単位</summary><p>1本は約30L。直径約20cm、長さ1mの丸太に相当します。板や柱は加工ロスを35％としたゲーム内の見積もりです。</p></details><details class="natural"><summary>手持ちの自然石を確認</summary>'+s.stones.map(id=>'<p>'+Stones.summary(id)+'</p>').join('')+'</details><p>屋外の体感 '+Game.climate(s,true).t+'℃</p>'
 body+=row(place('wood',nearest.wood?'近くの木':loc[0]),gathered('wood'),'wood',0,'木を集める',false)
 body+=row(place('stone',nearest.stone?'近くの自然石':loc[1]),gathered('stone'),'stone',0,'石を拾う',false)
 if(s.site)body+=row('その辺の砂',Pictos.amount('sand','+'+Game.harvest(s,'sand').sand)+' ・ '+Pictos.amount('sand',s.sand||0),'sand',0,'砂を拾う',Game.tooDark(s))
 body+=row(place('mixed','木と石'),gathered('mixed'),'mixed',0,'両方集める',false)
 body+=row(place('bamboo',nearest.bamboo?'近くの'+material:grove),gathered('bamboo'),'bamboo',0,material+'を採る',false)
 if(Object.keys(nearest).length)body+='<details class="natural"><summary>地図の採集地へ行く</summary>'+
  row(place('wood',loc[0],1),gathered('wood',1),'wood',1,'林へ行く',false)+
  row(place('stone',loc[1],1),gathered('stone',1),'stone',1,'岩場へ行く',false)+
  row(place('bamboo',grove,1),gathered('bamboo',1),'bamboo',1,grove+'へ行く',false)+'</details>'
 if(s.map!==1)body+=row('岸の流木',gathered('drift')+'　船不要','drift',0,'拾う',false)
 const roadside=Game.roadside(s)
 if(roadside)body+=row('古い道路のそばを探す　'+roadside.distance+'m','捨てられた鉄板や発見品が見つかりやすい ・ 1日1回','roadside',0,roadside.reason||'探しに行く',!!roadside.reason||Game.tooDark(s))
 // Gems and gold go on shelves and decorations as comfort displays.
 const cave=Game.caveSpot(s),owned=Object.entries(s.gems||{}).filter(([,n])=>n>0).map(([k,n])=>Game.gems[k][0]+' '+n).join('・')
 if(cave)body+=row('洞窟で宝石を掘る　'+cave.distance+'m',(v=>'<span class="veinRow" role="img" aria-label="宝石の見え具合 '+v.n+' / '+v.need+'">'+GemVein.art(v.k,v.n,v.need)+'</span> '+Pictos.amount('stone','+1'))(Game.vein(s)),'mine',0,s.bag.includes(15)?'掘る':'ツルハシが必要',!s.bag.includes(15)||Game.tooDark(s))
 body+=row('川で砂金を取る','20% ・ 10粒で金の置物 ・ 砂金 '+(s.gems?.gold||0)+'粒','pan',0,Game.hazard(s).river?'増水中':s.bag.includes(16)?'ゆする':'砂金皿が必要',!s.bag.includes(16)||Game.tooDark(s)||Game.hazard(s).river)
 if(owned)body+='<p class="gemLine">'+icon('ai',18)+'宝石・砂金　'+owned+'</p>'
 body+='<h3>現地で道具を作る</h3>'+Game.gear.map(([id,wood,rocks,label,detail])=>row(label,Pictos.amount('wood',wood,s.wood<wood)+(rocks?Pictos.amount('stone',rocks,s.stone<rocks):'')+'<small>'+detail+'</small>','gear',id,s.bag.includes(id)?'製作済み':'作る',s.bag.includes(id)||s.wood<wood||s.stone<rocks)).join('')
 body+='<button class="layoutLink" data-a="processMenu">'+icon('hammer')+' 作る '+icon('right',15)+'</button>'
 }else if(type==='buildMenu'){
 const camp=editorState||s
 title=camp.built.includes(6)?'コテージの補強':camp.built.includes(0)?'シェルターの補強':'テント補強'
 body='<p class="upgradeStock">'+Pictos.amount('wood',camp.wood)+'　'+(editorState&&editorState!==s?'仮配置を反映した残りの木材':'強化すると時間が進みます。')+'</p>'+upgradeRows(camp)
 if(editorState)body+='<button class="layoutLink" data-edit="backToPlan">'+icon('plan',19)+' 置く場所に戻る</button>'
 }else if(type==='getMenu'){
 title='食材を探す'
 let out=Game.climate(s,true),goal=s.goal
 body=quickPanel(s,true)+gatherLink(2)+Tablet.button(s)+inventory()+fruitBook()+seasonsLink()+fishLink()+'<p>魚と肉は入手後、'+Game.freshLife(s,4)+'時間帯で傷みます。</p><p>外の体感 '+out.t+'℃</p>'
 if(goal!==null)body+='<div class="plan">目標　'+Pictos.dish(goal,26)+Game.recipes[goal][0]+'　'+requirements(goal)+'</div>'
 body+=Game.sources(s).map((src,i)=>{
 if(i===2&&Game.hazard(s).river)return row('川釣り','増水のため、水辺での釣りは中止。','get',2,'増水中',true)
 let mark=goal!==null&&Game.dish(s,goal).missing.some(k=>k in src)
 return row((mark?'★ ':'')+Game.maps[area][4][i]+(i===0?' ・ '+WildFruit.pick(s).name:'')+(s.site?'　'+s.site.dist[i+2]+'m':''),(i>=2?'Lv.'+Skills.level(s,i)+' ・ '+(i===2?'初投':'成功')+' '+Skills.chance(s,i)+'%　':'')+(i===2?Pictos.amount('worm','×'+(s.worms||0),!s.worms)+' → '+Pictos.amount('fish','1〜3')+'<br><small>1投1匹 ・ 成功かエサ切れまで自動</small>':Object.keys(src).map(k=>Pictos.amount(Pictos.foods[k],'+'+src[k])).join('')),'get',i,i===2&&!s.worms?'エサ不足':['採集','採集','釣り','狩り'][i],Game.tooDark(s)||i===2&&!s.worms)
 }).join('')
 const soil=Game.baitSpot(s)
 if(soil)body+=row('ミミズを掘る　'+soil.distance+'m','湿った土　'+Pictos.amount('worm','+'+Game.baitYield(s)),'worms',0,'掘る',Game.tooDark(s))
 if(Game.inSeason(s).length)body+='<h3>この地域の旬</h3>'+Game.inSeason(s).map(id=>{
  const p=Game.patch(s,id),mark=goal!==null&&Game.dish(s,goal).missing.includes(String(id))
  if(!p)return row(Game.foods[id],'今は採れる株がありません','forage',id,'再生待ち',true)
  return row((mark?'★ ':'')+Game.foods[id]+'　'+p.distance+'m',p.habitat+'　'+Pictos.amount(Pictos.foods[id],'+'+Game.yieldAt(s,id)),'forage',id,'採る',Game.tooDark(s))
 }).join('')
 body+=roadLink()+'<button data-a="cookMenu" data-tab="cook" class="link">料理から目標を選ぶ '+icon('right',15)+'</button>'
 }else if(type==='rationMenu'){
 title='携行食　'+Game.portions(s)+'食'
 body=inventory()+'<p>満腹度が'+Game.rationThreshold+'以下になると自動で1食。食べ飽きにくいものから選びます。</p>'
 body+='<button class="layoutLink" data-a="holdPreserves" aria-pressed="'+!!s.holdPreserves+'">'+icon('bag',18)+' 干物・燻製・干し果物などを備蓄　'+(s.holdPreserves?'ON':'OFF')+'</button>'
 if(s.holdPreserves)body+='<p>備蓄分は自動で食べません。　'+Game.reserved(s)+'食</p>'
 const kitchen=kitchenMenu(true,Game.ration)
 body+=recipeFire()+kitchen.hint
 body+=kitchen.entries.map(({name,gain,i,d})=>{
  return row(name+'　×'+Game.portions(s,i),requirements(i,Game.rations)+kitchen.tools(d)+Pictos.amount('food','+'+gain)+recipeMastery(s,i,true)+(Game.preserved(i)?'<small>保存食・日持ちする</small>':''),'pack',i,d.err||'包む',!!d.err)
 }).join('')+'<button data-a="cookMenu" data-tab="cook" class="link">料理に戻る</button>'
 }else if(type==='cellarMenu'){
 title='野営の仕込み'
 body=CellarMenu.body({...s,cellarFruit},editorState)
 }else if(type==='cookMenu'){
 title='料理と食事'
 const dish=slowPlate?Game.savor:Game.dish,mealOp=slowPlate?'savor':'cook'
 const kitchen=kitchenMenu(false,dish)
 const available=kitchen.entries.filter(e=>!e.d.err).length,plates=Game.prepared(s).length
 const tab=(key,pic,label,n)=>'<button data-a="mealPage" data-tab="'+key+'" aria-controls="meals-'+key+'">'+icon(pic,21)+' <span>'+label+'</span><strong>'+n+'</strong></button>'
 mealSwitch='<div class="mealSwitch" role="group" aria-label="料理と食事">'+tab('cook','cook','作る',available)+tab('eat','food','食べる',plates)+'</div>'
 const batches=Cellar.tabs.filter(t=>s.cellar?.[t])
 const ready=batches.some(t=>{const a=Cellar.info(s,t);return !a.remaining||a.stock?.ready>0})
 const hearth=s.bare&&!s.pit?'火床を作る':s.heat?'火床':'火を起こす'
 body='<section data-meals="cook" id="meals-cook"><div class="mealLinks">'+
  '<button data-a="fireMenu">'+icon('fire',23)+'<span>'+hearth+'</span></button>'+
  (world?'<button data-a="barbecue" class="bbqLink" aria-label="バーベキュー">'+Pictos.art('meat',23)+'<span>BBQ</span></button>':'')+
  '<button data-a="rationMenu" aria-label="携行食を作る">'+icon('bag',23)+'<span>携行食</span>'+(Game.portions(s)?'<em>'+Game.portions(s)+'</em>':'')+'</button>'+
  '<button data-a="cellarMenu" aria-label="野営の仕込み" title="ワイン・燻製・コーヒー">'+icon('cup',23)+'<span>'+(ready?'次の工程へ':batches.length?'仕込み中':'仕込み')+'</span></button></div>'
 body+='<details class="pantry"><summary>'+icon('herbBud',19)+' <b>食材とスキル</b>'+Pictos.amount('water',s.water+'L')+Pictos.amount('wood',s.wood)+' <span>Lv.'+Skills.level(s,6)+'</span>'+icon('right',14)+'</summary>'+inventory()+seasonsLink()+cookingSkill()+'</details>'
 body+=TrailDiary.toggle(slowPlate)+(FireRoof.need(s)==='now'?FireRoof.help(s):'')+kitchen.hint
 const missingHint=kitchen.entries.some(e=>e.d.missing.length)?'不足食材をタップして採集':''
 body+='<div class="recipeHeading"><b>'+(available?'今作れる料理':'レシピ')+'</b><small>'+(available?available+' / '+kitchen.entries.length:missingHint)+'</small></div>'
 // A chosen goal stays at the top of its group. Otherwise suggest dishes
 // with fewer missing ingredients before those that need several trips.
 kitchen.entries.sort((a,b)=>Number(!!a.d.err)-Number(!!b.d.err)||Number(b.i===s.goal)-Number(a.i===s.goal)||
  a.d.missing.length-b.d.missing.length||b.d.required-a.d.required||a.i-b.i)
 body+=kitchen.entries.map(({name,i,d},index)=>{
 const goal=i===s.goal
 let loc=d.missing.map(k=>k>=34?Field.habitatNames[k]:k>=27?'自由探索のきのこ':k>=19?'畑':k>=7?Field.habitatNames[k]:Game.maps[area][4][Game.sources(s).findIndex(a=>k in a)]||'在庫なし')
 const more=available&&index===available?'<div class="recipeHeading"><b>ほかのレシピ</b><small>'+missingHint+'</small></div>':''
 return more+`<article class="dish${d.err?' needPrep':''}"><div><span class="mealPhoto" aria-hidden="true" style="--col:${i%10};--line:${Math.floor(i/10)}"></span><b>${name}</b>${d.required>1?'<small class="recipeLevel">Lv.'+d.required+'</small>':''}<p>${requirements(i)}${kitchen.tools(d)}${d.liquid?ingredient(-1,d.liquid+'L',s.water<d.liquid):''}${d.fuel?Pictos.amount('wood',d.fuel,s.wood<d.fuel):''}</p><p>${Pictos.amount('food','+'+d.gain)}${recipeMastery(s,i)}<span class="${d.stress>0?'missing':''}">${d.stress>0?'食べ飽き':d.seasoned?Pictos.art('spiceKit',19):''}</span></p>${actionEstimate(s,mealOp,i)}${loc.length?'<small class="recipeSource">入手先　'+[...new Set(loc)].join('・')+'</small>':''}</div><aside><button data-a="goal" data-i="${i}" class="link" title="${goal?'目標解除':'料理の目標'}" aria-label="${name} ${goal?'目標解除':'目標'}" aria-pressed="${goal}">${icon(goal?'check':'target',19)}</button><button data-a="${mealOp}" data-i="${i}" ${d.err?'disabled':''}>${d.err||(slowPlate?'丁寧に作る':'作る')}</button></aside></article>`
 }).join('')+'</section><section data-meals="eat" id="meals-eat">'+readyMeals()+'</section>'
 }else if(type==='gearShop'){
  title=icon('bag',22)+' ギヤ交換'
  body=GearShop.body(s,editorState)
 }else if(type==='scoreBook'){
  title=icon('moon',22)+' Y△EI POINT'
  body=ScoreUI.book(s,editorState)
 }else if(type==='dreamBook'){
 title=icon('ai',22)+' 憧れのひととき'
 body=CampDreams.book(s,editorState)

 }else if(type==='journal'){
 title='行動記録'
 body=GearShop.link(s)+CampDreams.link(s)+Tablet.button(s)+(world?'<button class="layoutLink" data-a="wardrobe">'+icon('shirt')+' 髪型・帽子・服装を選ぶ</button>':'')+'<button data-a="momentMenu" class="layoutLink">'+icon('cup')+' ひととき</button><button data-a="shareCamp" class="layoutLink">'+icon('share')+' 基地をシェア</button><button data-a="visits" class="layoutLink">'+icon('friends')+' 基地を訪問・招待</button>'+'<button class="layoutLink" data-a="collection">'+icon('bag',19)+' 発見図鑑　'+Salvage.types.filter(k=>s.collection?.[k]).length+' / '+Salvage.types.length+'</button>'+fishLink()+inventory()+'<p>携行食　'+Game.portions(s)+'食</p><p>埋め戻していない穴　'+Object.keys(s.dug||{}).length+'か所</p>'+(s.layout||[]).filter(p=>p.type==='custom').map(p=>'<p><b>'+Craft.safe(p.title)+'（'+Game.roles[p.role][0]+'）</b>　'+Game.roles[p.role][1]+'</p>').join('')+s.bag.map(i=>'<p><b>'+(Game.gear.find(g=>g[0]===i)?.[3]||Game.items[i][0])+'</b>　'+(Game.gear.find(g=>g[0]===i)?.[4]||Game.items[i][1])+'</p>').join('')+'<hr>'+s.log.map(l=>'<p>'+l+'</p>').join('')
 }else if(type==='makeNews'){
 title='建築メニューが変わりました'
 body='<div class="yearCard guideCard">'+buildNote.map(l=>'<p>'+l+'</p>').join('')+'<button class="go" data-a="close">分かった</button></div>'
 }else if(type==='waterNews'){
 title='水車と風車はなくなりました'
 const n=waterBack||{bamboo:0,wood:0,stone:0}
 body='<div class="yearCard guideCard"><p>使った材料は全部戻しました。</p><p class="refund">'+['bamboo','wood','stone'].filter(k=>n[k]).map(k=>Pictos.amount(k,'+'+n[k])).join('')+'</p><p>水は川や池でくめます。雨や雪の日は、雨水バケツを外に置いておくと、その日の分だけたまります。貯水タンクは今までどおり使えます。</p><button class="go" data-a="close">分かった</button></div>'
 }else if(type==='heatGuide'){
 title='暑い季節です'
 body='<div class="yearCard guideCard"><p>晴れかくもりの日の昼は熱中症に注意。外の作業の疲れ（体力の減り）が2倍になります。</p><p>直前に水を飲んで水分を60以上にしておくか、麦わら帽子をかぶると、増える分がそれぞれ半分になります。朝や夕方、基地の中の作業は影響を受けません。</p><p class="guideHint">危ない時間は上に「熱中症注意」と出ます。</p><button class="go" data-a="close">分かった</button></div>'
 }else if(type==='fliesGuide'){
 title='コバエが湧いた'
 body=NeglectUI.guide(s)
 }else if(type==='winterGuide'||type==='updateNews'){
 const plan=Game.winterPlan(s)
 title=type==='updateNews'?'アップデートのお知らせ':plan?'冬に向けて':'年の終わりに向けて'
 const lines=[]
 if(type==='updateNews')lines.push('小さな幸せは1〜5 YP、憧れのひとときは'+CampScore.minReward+'〜'+CampScore.maxReward+' YP。各種類につき一日一回、朝6時にリセット。画面上部のYPで内訳を確認できます。')
 if(type==='updateNews'&&news!=='base50')lines.push('1年が60日（季節ごとに15日）になり、日付が出るようになりました。')
 if(type==='updateNews'&&buildNews)lines.push(...buildNote)
 // Told again from autumn on, so the short update keeps to what changed.
 if(plan&&!(type==='updateNews'&&news==='base50'))lines.push('冬は毎晩薪を燃やします。今の基地で1晩'+plan.per+'本、冬の'+Game.seasonDays+'晩で'+plan.per*Game.seasonDays+'本（手持ち'+s.wood+'本）。',
  '薪が足りない夜は体力−15・満足度−12。体力が0になるとゲームオーバーです。','建物につながった壁は2枚ごとに薪を1晩1本減らし（最大3本）、4枚以上あると薪が足りない夜の痛手が半分になります。','冬にはときどき吹雪の日があり、外に出られません。前の日に予報が出るので、薪をためておきましょう。')
 body='<div class="yearCard guideCard">'+lines.map(l=>'<p>'+l+'</p>').join('')+'<button class="go" data-a="close">分かった</button></div>'
 }else if(type==='end'){
 body=Loss.result(s)
 }else if(type==='confirm'){
 title='新しく出発しますか？'
 body='<p>前の冒険の記録は上書きされます。発見品、発見図鑑、釣りの記録、趣味は引き継げます。</p><p>YP残高と交換したギヤも引き継げます。</p><button class="go" data-a="new">新しく出発する</button>'
 }
 m.innerHTML=type==='end'?body:'<header><b>'+title+'</b>'+btn('close','閉じる','x')+mealSwitch+'</header>'+body
 if(type==='cookMenu')mealPage(editorState||((Game.prepared(s).length&&!s.ate)||Game.flies(s)||Game.dirty(s)?'eat':'cook'),false)
 if(type!=='end')CampDashboard.opened(m)
 if(CampNav.busy())for(const b of m.querySelectorAll('button[data-a]')){
  if(CampNav.orders.has(b.dataset.a)&&!b.disabled){
   b.classList.add('reserveAfter')
   b.title='今の行動のあと'
  }
 }
 if(type==='help'){
  let section
  for(const el of Array.from(m.children)){
   if(el.tagName==='H3'){
    section=document.createElement('details');section.className='helpTopic'
    const label=document.createElement('summary');label.textContent=el.textContent;section.append(label);el.replaceWith(section)
   }else if(section)section.append(el)
  }
 }
 if(!m.open)m.showModal()
 m.scrollTop=type==='dreamBook'||type==='scoreBook'||type==='gearShop'?0:keep
 if(type==='gearShop'&&editorState?.back){
  const item=Array.from(m.querySelectorAll('[data-a=gearInspect]')).find(b=>b.dataset.item===editorState.back)
  item?.scrollIntoView({block:'center',behavior:'instant'})
  item?.focus({preventScroll:true})
 }
 if(type==='dreamBook'){CampDreams.thumbnails(m);DreamPhotos.mount(m,s)}
 if(type==='scoreBook')ScoreUI.mount(m)
 FirstCamp.mark(m,type==='makeMenu'?MakeMenu.tab==='stuff'?'processMenu':'':type)
}
// Repeated water runs are real orders, so each leg can be watched or cancelled.
function waterRuns(state){
 return Math.ceil((Game.tankCapacity-(state.raw||0))/Game.tripLitres)
}
function fillTank(i){
 const p=Life.projected()
 if(!p)return
 const count=waterRuns(p)
 if(count<=0)return notice('タンクが満水です')
 if(!Game.act(structuredClone(p),'fetch',i))return notice(Planner.reason(p,'fetch',i)||'水源を確認してください')
 const jobs=Array.from({length:count},()=>['fetch',i])
 closeMenu();Life.close()
 if(CampNav.busy())Planner.reserve(jobs)
 else{Planner.change(jobs);Planner.run()}
}
function waterStocks(state){
 return '<div class="waterStocks">'+[['raw','煮沸前'],['water','飲み水']].map(([key,title])=>{
  const n=state[key]||0
  return '<div data-stock="'+key+'">'+Pictos.art(key,20)+'<span>'+title+'</span><b>'+n+'<small> / '+Game.tankCapacity+' L</small></b><i><em style="width:'+100*n/Game.tankCapacity+'%"></em></i></div>'
 }).join('')+'</div>'
}
function row(name,d,op,i,label,off,state=s){
 if(Game.tooDark(state)&&['wood','mixed','sand','drift','stone','bamboo','roadside','pan','mine','get','fetch','worms','forage'].includes(op)){
  off=true;label='夜間はランタンが必要'
 }
 const restriction=Game.healthReason(state,op,i)
 if(restriction){label='療養中';off=true;d=restriction}
 else if(Skills.blocked(state,op,i)){label=Skills.stopWord(state);off=true;d+=' ・ '+label}
 else if(Game.needsBoat(state,op,i)){label='要ボート';off=true;d+=' ・ 素材集めで製作'}
 const mark=Pictos.action(op,i),pic=()=>Pictos.art(mark,24)
 const text=String(label).replace(/<[^>]+>/g,'').trim()
 const compact=!off&&!String(label).includes('<')
 return `<article class="actionRow"><div><b>${name.startsWith('★ ')?icon('star',17)+name.slice(1):name}</b><p>${d}</p>${actionEstimate(state,op,i)}</div><button data-a="${op}" data-i="${i}" aria-label="${name}　${text}" title="${name}　${text}" ${off?'disabled':''}>${compact?pic()+(String(name).startsWith(text)?'':'<small class="actionVerb">'+text+'</small>'):label}</button></article>`
}
function closeMenu(){popup='';$('#modal').close();$('#modal').classList.remove('loss','making')}
$('#modal').oncancel=e=>{if(s?.end)e.preventDefault();else popup=''}
$('#modal').onclick=e=>{if(e.target===$('#modal')&&!s?.end){let r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeMenu()}}
// Heading for the berry bush or the roots patch, stop at a ripe plant of
// the same food found near the way out and finish there. Wood, stone and
// bamboo already go to the nearest tree or rock; no plant is added anywhere.
function enRoute(s,a,i){
 const found=TravelTime.wayside(s,a,i)
 return found?{...found,focus:typeof THREE!=='undefined'?new THREE.Vector3(0,1.32,.43):null}:null
}
function perform(a,i,queued=false,target,local=false,why=''){
 if(!s||s.end||Journey.current||why&&!Autonomy.allowed(s,[a,i]))return false
 if(!local&&!target){
  const wayside=enRoute(s,a,i)
  if(wayside){target=wayside;local=true}
 }
 const next=structuredClone(s)
 // The rules pay for the care; the work itself is watched like the list's.
 const tended=a==='care'?Maintenance.pick(s,i):null
 const recipe=a==='cook'||a==='savor'?Game.recipes[i]:a==='pack'?Game.rations[i]:null
 if(!queued&&a==='cellar'&&i==='wineStart'&&popup==='cellarMenu')next.cellarFruit=cellarFruit
 if(!Game.actAt(next,a,i,target,local)){
  if(Game.healthReason(s,a,i))notice(Game.healthReason(s,a,i))
  else if(a==='chop')notice(Game.timberPlan(s,target?.tree?.key).reason)
  else if(a==='wash')notice(Game.washReason(s))
  else if(a==='mow')notice(Mowing.reason(s))
  else if(a==='bathe')notice(Game.batheReason(s,i))
  else if(a==='tidy')notice(Game.tidyReason(s,i))
  else if(a==='eat')notice(Game.eating(s,i).err)
  else if(a==='care')notice(tended?Maintenance.quote(s,'care',tended.index).error||'今は手入れできません':'手入れが必要な家具はありません')
  else if(a==='boil')notice(Game.boilReason(s))
  else if(a==='cellar')notice(Cellar.reason(s,i))
  else if(recipe&&(a==='pack'?Game.ration:Game.dish)(s,i).err==='調理台が必要')notice('調理台が必要')
  else if(Skills.blocked(s,a,i))notice(Game.blizzard(s)?'吹雪の日は外に出られない。基地の中で過ごそう':'雨の間は基地で過ごそう')
  return false
 }
 if(a==='cellar')delete next.cellarFruit
 if(a==='mow'&&world&&!world.canMow()){
  notice('草を刈る場所まで通れません')
  return false
 }
 if(a==='process'&&world&&!world.canProcess()){
  if(popup)closeMenu()
  notice('雨の日は屋根の下まで通れるようにしてください')
  return false
 }
 if(a==='spa'&&world&&!world.canReachSpa(i)){
  if(popup)closeMenu()
  notice(i===4?'壁に入口を作り、湯船までの通り道を空けてください':'設備の前に通れるスペースを空けてください')
  return false
 }
 // Game.act has validated the recipe on a clone. Reject inaccessible stations
 // before committing any time, materials or queue changes to the real camp.
 if(recipe&&world?.canReachKitchen&&!world.canReachKitchen(i,a==='pack')){
  notice('設備の前に通れるスペースを空けてください')
  return false
 }
 if((a==='boil'||a==='cellar'&&Cellar.hot(i)||recipe?.[4])&&world&&!world.canReachFire()){
  notice('火床の前に通れるスペースを空けてください')
  return false
 }
 if(local&&target?.fungus){
  next.picked??={}
  next.picked[target.fungus.key]=s.turn+Game.foodRegrowth
 }
 if(queued)next.queue.shift()
 if(a==='farm'&&(i==='heirloom'||i.startsWith('gift:'))&&!Farm.issued(next.seedOffer)){notice('贈り物を保存できませんでした');return false}
 if(tended)return commitAction('maintain',tended.index,next,queued,{piece:next.layout[tended.index],mode:'care',minutes:[Game.workMinutes(s,'care',i)]},false,why)
 return commitAction(a,i,next,queued,target,local,why)
}
function healthNotice(before,next){
 if(!before||!next||next.end)return
 const problems=[]
 if(next.unwell&&!before.unwell)problems.push(next.hasCold?'風邪をひいた':'病気')
 if(next.bruisedUntil>next.turn&&!(before.bruisedUntil>before.turn))problems.push('ケガ')
 if(problems.length)notice(problems.join('・')+'　'+(next.unwell&&Game.hygiene(next)<50?'清潔を50以上にして':'')+'休憩しよう')
 else if(before.unwell&&!next.unwell||before.bruisedUntil>before.turn&&!(next.bruisedUntil>next.turn))notice(next.unwell?'ケガが治った':next.bruisedUntil>next.turn?'病気が治った':'元気になった！')
}
function commitAction(a,i,next,queued=false,target,local=false,why=''){
 const before=s
 const vines=Vines.find(s,next,a,i,local)
 const blessing=!s.blessing&&next.blessing,incident=next.incidentSerial!==s.incidentSerial&&next.incident
 const auto=!!why||queued&&!!before.queue?.[0]?.[3],chosen=a==='quick'?Game.shortJobs[i]:[a,i]
 if(auto)BuildGoal.count(before,next,a,i)
 Hobby.acted(before,next,...chosen,auto,target)
 FirstCamp.note(next,a)
 const levelUp=Skills.level(next,6)>Skills.level(s,6)
 closeMenu();s=next;save()
 if(!queued&&!why)CampBGM.action()
 if(levelUp)notice('料理 Lv.'+Skills.level(s,6)+'　新しいレシピを解放！')
 if(blessing)notice('神の恵み　'+Farm.names[blessing]+' ＋1')
 const [actual,detail]=a==='quick'?Game.shortJobs[i]:[a,i]
 if(local&&!target?.tree&&!target?.fungus||!watchAction(actual,detail,next,queued||!!why,target,why,before,null,Game.timing(before,a,i,local,target?.path))){
  hud()
  ScoreUI.after(before,next,actual)
  if(actual==='get'&&detail===2)CatchResult.watch(next)(true)
  if(vines)notice('道ばたで蔦を発見　＋'+vines)
  else if(incident)notice(Game.incidentName(s,incident))
  healthNotice(before,next)
 }
 if(next.lastFind)FindReveal.queue(next.lastFind)
 return true
}
function commitTentWork(before){
 Game.checkWind(s)
 const text=Game.hasTent(s)?'テントを設営しました':'テントを撤去して収納しました'
 s.log.unshift(text);s.log.length=Math.min(60,s.log.length)
 closeMenu();save();hud()
 if(!showTentWork(before||s,!!before))notice(text)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-a]')
 if(!b||b.disabled)return
 const a=b.dataset.a,i=Number(b.dataset.i)
 if(CampNav.busy()){
  if(!CampNav.allowed(a))return CampNav.later()
  if(CampNav.orders.has(a)){
   if(a==='process'&&Game.processes[i]?.key!=='cloth'&&Batch.count>1)return Planner.open({tab:3})
   return CampNav.queue(a,a==='cellar'?b.dataset.i:Number.isFinite(i)?i:0)
  }
  if(a==='makeMenu')return Planner.open({tab:3})
 }
 switch(a){
 case 'ingredient':sourceFood(i,b);break
 case 'cellarMenu':show(a,b.dataset.i);break
 case 'chooseFruit':
  if(popup==='cellarMenu'&&Cellar.options(s).includes(i)){cellarFruit=i;show('cellarMenu','wine')}
  break
 case 'cellar':perform(a,b.dataset.i);break
 case 'tutorial':FirstCamp.toggle();break
 case 'friendField':closeMenu();FriendField.open();break
 case 'cloudSave':if(FriendField.active)FriendField.open();else CloudSave.open();break
 case 'support':if(key===mainKey){closeMenu();Support.open()}break
 case 'pets':closeMenu();CampPets.open();break
 case 'gearShop':CampNav.close();Life.close();show(a,{back:b.dataset.return});break
 case 'gearInspect':show('gearShop',{item:b.dataset.item});break
 case 'gearRedeem':GearShop.redeem(b.dataset.item);break
 case 'ypGuide':show('scoreBook',{step:i});break
 case 'scoreBook':CampNav.close();Life.close();show('scoreBook',b.hasAttribute('data-day')?Number(b.dataset.day):undefined);break
 case 'dreamBook':CampNav.close();Life.close();show('dreamBook');break
 case 'dreamGroup':CampDreams.changeGroup(s,i);break
 case 'dreamPick':
  if(CampDreams.select(s,b.dataset.dream)){save();if(!CampNav.busy())hud();show('dreamBook');$('#modal').scrollTop=0}
  break
 case 'dreamInspire':FirstCamp.album(0);break
 case 'dreamStep':CampDreams.follow(i);break
 case 'dreamView':show('dreamBook',{record:b.dataset.dream,recorded:!!b.closest('.dreamGallery')?.querySelector('.dreamFilter[aria-pressed=true]')});break
 case 'dreamPhoto':DreamPhotos.open(s,b);break
 case 'momentMenu':closeMenu();Memories.open();break
 case 'hobbyMenu':closeMenu();HobbyUI.open();break
 case 'shareCamp':closeMenu();CampShare.open();break
 case 'sunView':world?.dayView();break
 case 'wardrobe':closeMenu();Wardrobe.open();break
 case 'renamePlayer':closeMenu();PlayerName.rename();break
 case 'furnitureCare':closeMenu();CarePanel.open();break
 case 'actionFinder':CampNav.close();Life.close();ActionFinder.open();break
 case 'campIdea':CampDashboard.follow(b);break
 case 'camperOptions':Life.quick(b,'self','行動');break
 case 'autopilot':Life.autopilot(b);break
 case 'autonomy':
  Tempo.toggleAuto()
  notice(!Tempo.auto?'自律行動をオフにしました':FirstCamp.active(s)?'自律行動オン ・ 案内中はお休みします':'自律行動オン ・ 留守中も最大12回行動します')
  break
 case 'fieldAlbum':world?.fieldNotes.album();break
 case 'scenery':lookAround();break
 case 'photoMode':PhotoMode.open();break
 case 'tablet':closeMenu();Tablet.open();break
 case 'barbecue':closeMenu();GrillUI.open();break
 case 'fireside':closeMenu();world?.fireside();break
 case 'farmMenu':closeMenu();FarmUI.open();break
 case 'roads':closeMenu();Roads.open();break
 case 'makeMenu':MakeMenu.open({tab:b.dataset.tab,pick:b.dataset.pick});break
 case 'processMenu':case 'spaMenu':case 'seasonGuide':show(a);break
 case 'fillTank':fillTank(i);break
 case 'batchCount':Batch.stepCount(i);show('processMenu');break
 case 'process':if(Game.processes[i]?.key!=='cloth'&&Batch.count>1)Batch.craft(i);else perform(a,i);break
 case 'goalKind':Batch.setKind(i);show('materialsMenu');break
 case 'goalCount':Batch.stepGoal(i);show('materialsMenu');break
 case 'buildGoal':BuildGoal.tap();break
 case 'gatherGoal':Batch.startGoal();break
 case 'fishBook':closeMenu();FishBook.open();break
 case 'collection':closeMenu();collectionView();break
 case 'visits':Visits.open();break
 case 'quality':
  world.quality(!world.ultra);tools()
  if(popup==='help')b.outerHTML=qualityButton()
  notice(world.ultra?'画質　Ultra':'画質　標準');break
 case 'planner':Planner.open();break
 case 'explore':closeMenu();if(Skills.raining(s))Tablet.open();else world?.explore();break
 case 'craft':startEditor({item:'craft'});break
 case 'vitals':case 'fireMenu':case 'waterMenu':case 'materialsMenu':
  show(a)
  break
 case 'gatherMap':closeMenu();surveyMap(area,null,view,s.site,undefined,Field.seed,null,i||0);break
 case 'map':surveyMap(area,null,view,s.site);break
 case 'toggleTent':{
  if(!Game.hasTent(s)&&s.tentAt!==-1){notice(Spots.name(s.tentAt||0)+'でテントをたたむと持ち運べます');break}
  const before=Game.hasTent(s)?structuredClone(s):null
  const error=Layout.toggleTent(s)
  if(error){notice(error);break}
  commitTentWork(before)
  break
 }
 case 'spots':Spots.open();break
 case 'terrace':closeMenu();Terrace.open();break
 case 'layout':startEditor();break
 case 'reset':world?.reset();break
 case 'zoomLock':
  ZoomLock.toggle()
  notice(ZoomLock.fixed?'今の倍率で固定しました':'ホイールと行動時のズームを有効にしました')
  break
 case 'home':closeMenu();FriendField.exit(true);AwayClock.leave();s=null;CampClock.reset();menu();world?.reset();break
 case 'close':closeMenu();break
 case 'prev':case 'next':case 'place':area=a==='place'?i:(area+Game.maps.length+(a==='next'?1:-1))%Game.maps.length;place();world?.reset();break
 case 'starterFind':if(!saved&&key===mainKey)StarterFind.open(b);break
 case 'editCamper':menu($('#playerName').value,$('[data-a="starterFind"]')?.dataset.choice,newLook,false,!!$('#publicStart')?.checked);break
 case 'go':if(saved&&!saved.end)show('confirm');else begin(false);break
 case 'new':case 'resume':if(a==='resume'&&(!saved||saved.end))break;closeMenu();begin(a==='resume');break
 case 'mealPage':mealPage(b.dataset.tab);break
 case 'slow':slowPlate=!slowPlate;show('cookMenu','cook');break
 case 'holdPreserves':s.holdPreserves=!s.holdPreserves;save();show('rationMenu');break
 case 'goal':s.goal=s.goal===i?null:i;save();if(!CampNav.busy())hud();if(s.goal!==null)show('getMenu');else show('cookMenu','cook');break
 case 'cookMenu':show(a,b.dataset.tab);break
 case 'rationMenu':case 'journal':case 'help':case 'buildMenu':case 'getMenu':show(a);break
 default:perform(a,i)
 }
})
function visitBase(base){
 if(!world)return notice('3D見学にはWebGLが必要です。')
 if(Planner.running||document.body.matches('.watching,.roaming,.editing,.visiting,.fireside'))return
 closeMenu();Life.close()
 const previous=document.body.className
 if(s?.bag.includes(10)){base.bag.push(10);base.torchOn=s.torchOn}
 document.body.className='play visiting'
 let returned=false
 world.visit(base,()=>{
  if(returned)return
  returned=true
  Visits.clearHash()
  document.body.className=previous
  const player=s||saved
  try{
   const message=Souvenirs.collect(base,player)
   if(message&&(!player||player.end||save(player)))notice(message)
  }catch{notice('お土産を保存できませんでした。端末の空き容量をご確認ください。')}
  if(s){hud();tools()}else menu()
  world.reset()
 })
}
const immersive=document.createElement('button')
immersive.id='immersive';immersive.className='glass';immersive.title='景色を眺める（H）'
immersive.innerHTML=icon('viewfinder',19)+'<span>景色を見る</span>'
document.body.append(immersive)
const solarTime=document.createElement('div')
solarTime.id='solarTime';document.body.append(solarTime)
Echoes.init(CampNav.call)
function lookAround(){
 if(s?.end||document.body.classList.contains('fireside')||!s&&!document.body.classList.contains('visiting')||Planner.running||document.querySelector('dialog[open],#field,#craft,.editing,#watchBar,#walkGuide:not([hidden])'))return
 const quiet=document.body.classList.toggle('quiet')
 immersive.querySelector('span').textContent=quiet?'操作を戻す':'景色を見る'
 immersive.title=quiet?'操作を戻す（H）':'景色を眺める（H）'
 immersive.setAttribute('aria-pressed',quiet)
}
immersive.onclick=lookAround
document.addEventListener('keydown',e=>{
 if(!e.repeat&&!e.ctrlKey&&!e.metaKey&&(e.code==='KeyH'||e.key==='Escape'&&document.body.classList.contains('quiet'))){e.preventDefault();lookAround()}
})
function launchCamp(invited=false){
 try{world=World($('#scene'))}catch(err){console.error(err);notice('3Dが利用できないため、背景イラストで起動します。')}
 // Only cold starts resume. An explicit return to the title must stay there.
 const plain=!invited&&!/^#(?:visit|field)=/.test(location.hash)
 const restoredField=plain&&FriendField.restore()
 if(plain&&saved&&!saved.end){
  try{begin(true)}
  catch(err){
   console.warn('Unable to resume the saved camp',err)
   if(restoredField)FriendField.exit(true)
   s=null;area=0;menu()
  }
 }else menu()
 Visits.init();Tempo.init();YaeiLocale.init();CampTime.sync();Autonomy.init();CampClock.init();AwayClock.init();FriendField.init();HobbyUI.init()
}
// The iPhone app receives its invitation from Swift, after the page loads.
if(location.protocol==='yaei-local:'&&window.webkit?.messageHandlers?.yaei&&(saved&&!saved.end||FriendField.homeOf())){
 window.addEventListener('yaeilaunch',e=>launchCamp(e.detail),{once:true})
}else launchCamp()
// Stripe sends supporters back here. Thanks go to the open camp, else to the
// saved one, else they wait until the next camp starts.
const supportPlayer=()=>key!==mainKey?null:s&&!s.end?s:!s&&saved&&!saved.end?saved:null
function supportArrived(receipt={}){
 const found=Support.deliverAndSave(supportPlayer(),save)
 if(found.length&&s)hud()
 Support.thank(found,receipt)
}
Support.init({player:supportPlayer,credited:supportArrived,notice,leave:()=>{if(s)save()},thumbnail:k=>world?.thumbnail(k)})
