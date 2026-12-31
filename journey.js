const Journey=(()=>{
 const kinds={
  pitchTent:['テントの設営','設営する',''],packTent:['テントの撤去','撤去する',''],
  relocate:['基地間の移動','次の基地へ',''],
  study:['タブレット学習','技術を学ぶ',''],farm:['畑仕事','土を耕す',''],worms:['釣りエサ','ミミズを掘る',''],forage:['山の恵み','山の恵みを摘む','fruit'],
  moment:['ひととき','ひと息つく',''],spa:['ととのう','深呼吸する',''],
  cellar:['野営の仕込み','仕込み中',''],process:['素材加工','素材を整える',''],
  maintain:['家具の手入れ','木材を整える',''],
  roadside:['道路のそば','捨てられた物を探す',''],sand:['砂集め','砂をすくう','sand'],mine:['宝石掘り','壁を掘る','stone'],pan:['砂金取り','砂をゆする','sand'],wood:['木材集め','枝を集める','wood'],stone:['石拾い','自然石を拾う','stone'],mixed:['素材集め','木と石を拾う','wood'],
  bamboo:['素材集め','枝やつるを採る','bamboo'],berry:['木の実と香草','木の実を摘む','fruit'],
  roots:['森の恵み','食材を探す','fruit'],fish:['釣り','魚を釣る','fish'],hunt:['狩り','獲物を追う',''],
  fetch:['水くみ','水をくむ',''],cook:['料理','鍋をかき混ぜる',''],eat:['食事','食べる',''],boil:['煮沸','湯を沸かす',''],
  build:['基地づくり','木材を組む',''],rest:['ひと休み','ひと息つく',''],drink:['水分補給','水を飲む',''],heat:['焚き火','薪をくべる','']
 }
 Object.assign(kinds,{
  mow:['草刈り','鎌で草を刈る',''],
  grade:['整地','砂をならす',''],stairs:['階段','踏み板を固定する',''],
  device:['基地で過ごす','使う',''],pack:['携行食','携行食を作る',''],drift:['流木集め','流木を拾う','wood'],tidy:['片付け・食器洗い','食べ残しを片付ける',''],wash:['手洗い','手を洗う',''],bathe:['水浴び','水をすくう',''],pour:['水くみ','バケツの水を移す',''],rinse:['水洗い','道具を洗う',''],launder:['洗濯','洗濯物を手洗いする',''],
  sleep:['睡眠','体を休める',''],kindle:['薪割り','薪を割る',''],outFire:['消火','火を消す','']
 })
 const key=(a,i)=>a==='savor'?'cook':a==='chop'?'wood':a==='gear'||a==='ladder'?'build':a==='get'?['berry','roots','fish','hunt'][i]:a
 let current=null
 function restore(job){
  const {action,i,queued,why,before}=job
  if(!before||!kinds[key(action,i)])return false
  let target=job.target
  if(action==='relocate')target={...target,base:s,destination:s.site}
  if(action==='pitchTent'||action==='packTent')target={...target,pitched:action==='packTent'?before:s}
  if(target?.focus)target.focus=new THREE.Vector3().copy(target.focus)
  // The reloaded plant has already been removed from the saved harvest.
  if(target?.fungus)target.fungus.lift=()=>{}
  return watchAction(action,i,s,queued,target,why,before,job)
 }
 function bind(session){current=session;AwayClock.record()}
 return {key,kinds,bind,restore,get current(){return current}}
})()

YaeiLocale.rows({
 '中断・編集':['Stop queue','停止队列','예약 중단','หยุดคิว','Parar fila'],
 '次の行動を予約':['Plan next action','添加后续行动','다음 행동 예약','วางแผนต่อไป','Planear a seguir'],
 '予約を確認・編集':['Review or edit queue','查看或编辑队列','예약 확인 및 편집','ดูหรือแก้ไขคิว','Ver ou editar a fila'],
 '残り時間':['Time left','剩余时间','남은 시간','เวลาที่เหลือ','Tempo restante']
})

// What comes after the job in hand, at the end of its line. The active job has
// already been taken out of s.queue at departure.
function watchOrders(line){
 const next=line.querySelector('.watchNext')
 line.onclick=()=>Planner.open(s.queue?.length?{pick:0}:{})
 return function refreshQueue(){
  const queue=s.queue||[],n=queue.length
  line.classList.toggle('hasOrders',n>0)
  line.title=n?'予約を確認・編集':'次の行動を予約'
  line.setAttribute('aria-label',line.querySelector('b').textContent+' ・ '+line.title+(n?' '+n:''))
  if(n){
   const [a,i]=queue[0]
   next.innerHTML=icon('right',12)+Pictos.job(a,i,20)+'<i></i>'+(n>1?'<strong>＋'+(n-1)+'</strong>':'')
   next.querySelector('i').textContent=Planner.label(a,i,s)
  }else next.innerHTML=icon('calendar',17)+icon('plus',12)
  FieldControls.plan()
 }
}

// Freeze the resolved haul before any wayside detour can add to it. Each
// stop in a mixed trip gets its own count, including on a resumed walk.
function pickupTotals(kind,i,before,next){
 const gain=k=>(next[k]||0)-(before[k]||0)
 if(kind==='farm'&&gain('coffeeCherry')>0)return {coffeeCherry:gain('coffeeCherry')}
 if(kind==='mixed')return {wood:gain('wood'),stone:gain('stone')}
 if(['wood','stone','bamboo','drift','sand','worms'].includes(kind))return {[kind]:gain(kind==='drift'?'wood':kind)}
 if(['berry','roots','forage'].includes(kind)||kind==='farm'&&String(i).startsWith('harvest:')){
  const food={}
  for(let id=0;id<next.food.length;id++){
   // Old food can expire at the end of this very outing.
   const expired=before.fresh?.[id]?.filter(turn=>turn<=next.turn).length||0
   const count=(next.food[id]||0)-(before.food[id]||0)+expired
   if(count>0)food[id]=count
  }
  return {food}
 }
 return null
}

// The same four buttons stay mounted while jobs come and go. Three more show
// only while they can be used: the plate up close, getting up from a rest,
// and the plan where the line of the job in hand is switched off.
// Between jobs the pause button controls the camp clock. During a job it
// retains the journey's resumable pause and speed handling.
const FieldControls=(()=>{
 let root,lastRate=1
 function mount(){
  if(root)return root
  root=document.createElement('nav')
  root.id='fieldControls'
  root.innerHTML='<button id="getUp" hidden></button><button id="planWatch" hidden aria-haspopup="dialog"></button><button id="mealView" hidden title="料理を近くで見る" aria-label="料理を近くで見る" aria-pressed="false">'+icon('food',20)+'</button>'+
   '<button id="hikeView" title="視点を切り替える（V）" aria-label="視点を切り替える">'+icon('eye',22)+'</button>'+
   '<button id="speedWatch" title="ゲーム速度"></button>'+
   '<button id="echoWatch" title="やまびこ" aria-label="やまびこ">'+icon('shout',22)+'</button>'+
   '<button id="pauseWatch"></button>'
  document.body.append(root)
  $('#echoWatch').onclick=()=>Echoes.open()
  $('#planWatch').onclick=()=>Planner.open(s.queue?.length?{pick:0}:{})
  $('#speedWatch').onclick=()=>Tempo.set(Tempo.rate>=3||!Tempo.rate?1:Tempo.rate+1)
  window.addEventListener('tempochange',()=>{
   if(Tempo.rate)lastRate=Tempo.rate
   if(!document.body.classList.contains('watching'))idle()
  })
  document.addEventListener('keydown',e=>{
   if(e.code==='KeyV'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!Journey.current&&root.offsetWidth&&
    !document.querySelector('dialog[open]')&&!e.target.closest?.('input,textarea,select'))$('#hikeView').click()
  })
  return root
 }
 function idle(){
  if(document.body.classList.contains('watching'))return
  const bar=mount()
  bar.hidden=!s||!!s.end
  $('#mealView').hidden=true;$('#mealView').onclick=null
  $('#getUp').hidden=$('#planWatch').hidden=true
  const pause=$('#pauseWatch'),speed=$('#speedWatch'),view=$('#hikeView')
  if(Tempo.rate)lastRate=Tempo.rate
  pause.innerHTML=icon(Tempo.paused?'play':'pause',20)
  pause.title=Tempo.paused?'再生':'一時停止'
  pause.setAttribute('aria-label',pause.title);pause.setAttribute('aria-pressed',Tempo.paused)
  pause.onclick=()=>Tempo.set(Tempo.paused?lastRate:0)
  speed.textContent=lastRate+'倍'
  speed.setAttribute('aria-label','ゲーム速度 ・ '+lastRate+'倍速');speed.setAttribute('aria-pressed',lastRate>1)
  view.setAttribute('aria-pressed',!!world?.campEyes)
  view.title='視点を切り替える（V）'
  view.setAttribute('aria-label','視点を切り替える')
  view.onclick=()=>{world?.toggleEyes();view.setAttribute('aria-pressed',!!world?.campEyes)}
 }
 // The line opens the plan; without it the rail carries the way in.
 function plan(){
  const b=mount().querySelector('#planWatch'),n=s?.queue?.length||0
  b.hidden=!document.body.matches('.watching.noWatchLine')
  b.innerHTML=icon('calendar',20)+(n?'<em>'+n+'</em>':'')
  b.title=n?'予約を確認・編集':'次の行動を予約';b.setAttribute('aria-label',b.title+(n?' '+n:''))
 }
 return {mount,idle,plan}
})()
function watchAction(action,i,next,queued=false,target,why='',before=next,resume=null,schedule=resume?.schedule){
 const kind=Journey.key(action,i)
 if(!world||!Journey.kinds[kind]||kind==='farm'&&(i==='heirloom'||i.startsWith('gift:')))return false
 const quiet=Relax.is(kind,i)
 Relax.quick=queued&&!why&&before.queue?.[0]?.[3]
 // The save already contains the result. Reconstruct the courses from the
 // departure snapshot so reloading a meal never consumes another serving.
 const plates=kind==='eat'?Game.eating(before,i).plates:null
 const stock=plates&&Game.prepared(before)
 const plateIndices=plates?.map(p=>stock.indexOf(p))
 // Older saves may still be playing a single, already-paid cook + eat job.
 const legacyMeal=kind==='cook'&&!!resume&&next.meals?.length>before.meals?.length&&next.meals.at(-1)===i
 const destination=plates?{plates,plateIndices,preferred:target}:kind==='cook'?{savor:action==='savor',legacyMeal,preferred:target}:target
 const stage=world.watch(kind,i,next,queued,destination)
 if(!stage)return false
 // Results are durable at departure. Interpolate only the gauge while
 // replaying this journey. Reopening a save must never pay a second time.
 const entry=next.diary?.[0]
 const special=plates?.find(p=>p.slow)
 const keepsake=special?'savor':action
 if(entry&&next.diary?.length&&['moment','spa','savor'].includes(keepsake)&&entry.turn===before.turn&&entry.at===Game.clockText(before)&&entry.key===TrailDiary.match(before,keepsake,special?.id??i)){
  stage.keepsake=entry.key
  if(entry.key==='night')stage.glance=world.meteor?.()
 }
 const effort=schedule&&(schedule.walkHp||schedule.restMinutes)
 if(effort)stage.setEffort?.(schedule)
 let shownHp,restedAt=1
 let bathing=false
 function displayHp(){
  if(kind==='spa'&&[0,3,4].includes(i)||kind==='device'&&i==='RFtub'){
   const immersed=!!stage.inHotBath
   if(bathing!==immersed){
    bathing=immersed
    CampSigns.refresh(bathing?before:next,bathing)
   }
  }
  if(quiet&&stage.rested!=null){
   // 満足度 and energy climb with the time rested.
   const part=Math.min(1,stage.rested/restedAt),mix=k=>Math.round(before[k]+(next[k]-before[k])*part)
   liveMood(100-mix('stress'));if(!effort)liveHealth(mix('hp'))
   const mood=100-mix('stress'),mark=$('#restMood')
   if(mark&&mark.dataset.n!==String(mood)){mark.dataset.n=mood;mark.innerHTML=icon(CampIcons.mood(mood),22)+'<b>'+mood+'</b>';mark.title='満足度 '+mood;mark.setAttribute('aria-label',mark.title)}
  }
  if(!effort||typeof liveHealth!=='function')return
  const moved=stage.walkProgress??stage.routeProgress??0
  const worked=stage.workProgress??stage.routeProgress??0
  const strides=Math.floor(schedule.meters*moved/100+1e-6)
  const walked=Math.min(schedule.walkHp,schedule.handRail?Math.floor(strides/2):strides)
  const other=next.hp-before.hp+schedule.walkHp
  const hp=Math.max(0,Math.min(100,before.hp-walked+Math.round(other*(schedule.work?worked:moved))))
  if(hp!==shownHp){liveHealth(hp);shownHp=hp}
 }
 const showCatch=kind==='fish'?CatchResult.watch(next):null
 if(showCatch)stage.onCatch=()=>showCatch()
 if(!resume&&(stage.dining||stage.cellarSeat)){CampDishes.leave(next,stage.cellarSeat||stage.dining.stop,plates?.length||1);save()}
 const restoreRain=kind==='moment'&&i===5?Memories.listen(next):null
 stage.onDetour=()=>AwayClock.record()
 stage.onHarvest=(op='forage')=>{
  if(s!==next)return
  FirstCamp.note(next,op)
  save()
 }
 const bar=document.createElement('section')
 bar.id='watchBar'
 if(stage.inWorld)bar.className='following'
 const site=action==='sand'?'基地のまわり':action==='get'?Game.maps[s.map][4][i]:(action==='fetch'||action==='bathe')?(i?'池':'川'):Game.maps[s.map][0]
 const title=action==='cellar'?({wine:'ワイン',smoke:'燻製',coffee:'コーヒー'})[Cellar.tab(i)]:kind==='maintain'&&target?.mode==='assemble'?'家具の組み立て':kind==='maintain'&&target?.mode==='rebuild'?'家具の作り直し':action==='chop'?'近くの木を伐採':kind==='spa'?['サウナ','水風呂','外気浴','ととのう','五右衛門風呂','ハンモック'][i]:Journey.kinds[kind][0]
 const symbol=({pitchTent:'tent',packTent:'tent',relocate:'pin',study:'tablet',farm:'herbBud',maintain:'hammer',grade:'sand',stairs:'steps',chop:'axe',device:'home'})[action]
 // One faint line at the foot of the screen, in place of the action card
 // (user's ask, Dec 31). The buttons are in the rail; a press opens the plan.
 bar.innerHTML=`<div class="watchDeck thin"><button type="button" id="queueNext" class="watchLine" aria-haspopup="dialog">
  <span class="watchSymbol">${symbol?Pictos.art(symbol,23):Pictos.job(action,i,23)}</span><b>${title}</b><small class="watchState"></small>
  <span id="phase"></span>${quiet?'<span id="restMood" role="img"></span>':''}
  <time id="watchTime" aria-label="残り時間"></time><span class="watchNext"></span>
  <span class="watchProgress" role="progressbar" aria-label="${title}" aria-valuenow="0"><i></i></span>
 </button></div>`
 FieldControls.mount().hidden=false
 if(queued&&s.gatherGoal)bar.classList.add('gatherTarget')
 document.body.classList.add('watching');document.body.append(bar)
 ShortcutsUI.render()
 const pickups=resume?resume.pickups:pickupTotals(kind,i,before,next)
 if(pickups){
  let receipt
  stage.clearPickup=()=>receipt?.remove()
  stage.onPickup=resource=>{
   const mark=(key,n)=>Number.isSafeInteger(n)&&n>0?Pictos.amount(key,'+'+n):''
   const icons=pickups.coffeeCherry>0?icon('herbBud',18)+' コーヒーの実 ＋'+Number(pickups.coffeeCherry):pickups.food?Pictos.foods.map((key,id)=>mark(key,pickups.food[id])).join(''):
    mark(resource==='drift'?'wood':resource==='worms'?'worm':resource,pickups[resource])
   if(!icons)return
   stage.clearPickup()
   receipt=document.createElement('output')
   receipt.className='harvestReceipt'
   receipt.innerHTML=icons
   receipt.onanimationend=event=>event.currentTarget.remove()
   bar.querySelector('.watchDeck').append(receipt)
  }
 }
 let last=0,t=0,paused=!!resume?.paused,ended=false
 const countdown=$('#watchTime'),progress=bar.querySelector('.watchProgress')
 const soak=stage.soak
 if(soak){
  soak.leaving=!!resume?.leavingBath
  soak.extra=Number.isFinite(resume?.bathExtra)?Math.max(0,resume.bathExtra):0
  if(soak.leaving&&resume.restedAt>0)restedAt=resume.restedAt
  countdown.setAttribute('aria-label','回復完了まで')
 }
 function stayInBath(){
  if(!soak||soak.leaving||t<soak.limit)return false
  soak.extra+=t-soak.limit
  t=soak.limit
  return true
 }
 // The outcome is saved. Rebuild the route at the same fraction, even if
 // navigation puts the camper a little closer after rebuilding the terrain.
 if(resume&&resume.duration>0){
  if(resume.timber&&stage.restoreTree)stage.restoreTree(resume.timber)
  t=stage.duration*Math.max(0,Math.min(1,resume.elapsed/resume.duration))
  stayInBath()
  stage.skipCues=true
 }
 let dest=target
 if(kind==='relocate')dest={arrival:target.arrival,title:target.title}
 if(kind==='pitchTent'||kind==='packTent')dest={arrival:target.arrival}
 if(target?.tree){
  const {x,z,key}=target.tree
  dest={...target,tree:{x,z,key}}
 }
 function snapshot(){
  return {action,i,queued,why,before,target:dest,timber:stage.timber,pickups,schedule,elapsed:t,duration:stage.duration,paused,
   ...(soak?{leavingBath:soak.leaving,bathExtra:soak.extra,restedAt}:{})}
 }
 const pause=$('#pauseWatch'),speed=$('#speedWatch'),pov=$('#hikeView')
 const food=stage.preparation||stage.dining?$('#mealView'):null
 $('#mealView').hidden=true
 $('#mealView').setAttribute('aria-pressed','false')
 const refreshQueue=watchOrders(bar.querySelector('.watchLine'))
 refreshQueue()
 // Getting up early: work the same order out again for the part rested, then
 // stand up. Orders and settings changed meanwhile are kept.
 const rise=$('#getUp')
 rise.hidden=!quiet||!!soak
 rise.innerHTML=icon('check',19)+'<span>'+(soak?'出る':'切り上げる')+'</span>'
 rise.title=soak?'出る':'切り上げる。休んだ分の満足度は残ります';rise.setAttribute('aria-label',rise.title)
 rise.onclick=()=>{
  const part=stage.rested
  if(soak){
   if(ended||s!==next||soak.leaving||t<soak.start+4.8)return
   if(part>=.97){
    soak.leaving=true;t=stage.getUp(t);last=0;paused=false;rise.hidden=true;stage.dirty=true
    refresh();AwayClock.record()
    return
   }
  }
  if(ended||s!==next||!(part<.97)||part<=0)return
  const p=structuredClone(before)
  if(!Game.partial(part,()=>Game.act(p,action,i)))return
  Hobby.acted(before,p,action,i,!!why||queued&&!!before.queue?.[0]?.[3],target)
  for(const k of ['queue','goal','autoPolicy','playerName','hobby','hobbyNo','hobbyAsked','hidePiles'])if(k in s)p[k]=s[k];else delete p[k]
  for(const k of Object.keys(s))if(!(k in p))delete s[k]
  Object.assign(s,p);restedAt=part
  if(soak)soak.leaving=true
  t=stage.getUp(t);last=0;paused=false;rise.hidden=true;stage.dirty=true
  save();refresh();AwayClock.record()
 }
 if('first' in stage){
  function change(){
   const value=stage.first&&!stage.mealView
   stage.dirty=true
   pov.setAttribute('aria-label',value?'追従に戻す':'本人の目線にする')
   pov.setAttribute('aria-pressed',value);pov.title=value?'一人称 ・ 追従に戻す（V）':'歩く人の目線にする（V）'
   if(food){
    food.setAttribute('aria-pressed',stage.mealView)
    food.title=stage.mealView?'元の視点に戻す':'料理を近くで見る'
   }
  }
  change()
  pov.onclick=()=>{
   stage.first=stage.mealView||!stage.first
   stage.mealView=false
   change()
  }
  if(food)food.onclick=()=>{
   if(!stage.diningActive&&!stage.prepActive)return
   stage.mealView=!stage.mealView
   change()
  }
  if(food)stage.syncMealView=()=>{
   const hidden=!stage.diningActive&&!stage.prepActive
   if(food.hidden===hidden)return
   food.hidden=hidden
   change()
  }
 }
 const refresh=()=>{
  const still=paused||Tempo.paused
  bar.querySelector('.watchState').textContent=still?'一時停止中':why?'自律':''
  bar.classList.toggle('watchPaused',still)
  if(still)document.body.classList.remove('savoring')
  if(still&&typeof CampAudio!=='undefined')CampAudio.quiet()
  if(Tempo.rate)speed.textContent=Tempo.rate+'倍'
  speed.title='ゲーム速度'
  speed.setAttribute('aria-label',speed.title+' ・ '+speed.textContent+'速');speed.setAttribute('aria-pressed',Tempo.rate>1)
  pause.innerHTML=icon(still?'play':'pause',19)
  pause.title=still?'再生':'演出を一時停止'
  pause.setAttribute('aria-label',pause.title);pause.setAttribute('aria-pressed',still)
 }
 const changed=()=>{paused=false;stage.dirty=true;last=0;refresh();AwayClock.record()}
 window.addEventListener('tempochange',changed)
 refresh()
 pause.onclick=()=>{if(Tempo.paused)Tempo.set(1);else{paused=!paused;last=0;refresh();AwayClock.record()}}
 function finish(){
  if(ended)return
  ended=true
  restoreRain?.()
  window.removeEventListener('tempochange',changed)
  document.removeEventListener('keydown',keys)
  world.endWatch();bar.remove();document.body.classList.remove('watching','savoring');Journey.bind(null);CampClock.reset();hud()
  showCatch?.(true)
  healthNotice(before,next)
  if(!s.end&&stage.keepsake&&stage.keepsake===before.campDream&&!before.firstMoments?.[stage.keepsake]&&next.firstMoments?.[stage.keepsake])
   notice('憧れが叶いました　'+TrailDiary.scene(stage.keepsake,before.map)[1])
  if(kind==='maintain'&&target?.followup&&!s.end)finishAssemblyUpgrade(target.followup)
 }
 function keys(e){
  if(document.querySelector('dialog[open]')||e.target.closest?.('input,select,textarea'))return
  if(e.code==='KeyV'&&!e.repeat&&pov)pov.click()
  if(e.code==='Space'&&!e.target.closest?.('button')){e.preventDefault();if(!e.repeat)pause.click()}
 }
 document.addEventListener('keydown',keys)
 // Consume only time actually spent away. Leftover seconds belong to the
 // next running reservation. Do not charge it when a paused view is resumed.
 function advance(seconds){
  last=0
  if(ended||paused||Tempo.paused||seconds<=0)return 0
  if(soak&&!soak.leaving){
   t+=seconds;stayInBath();stage.dirty=true;stage.skipCues=true
   return 0
  }
  const left=Math.max(0,stage.duration-t)
  if(seconds+1e-8<left){t+=seconds;stage.dirty=true;stage.skipCues=true;return 0}
  t=stage.duration
  finish()
  return seconds-left
 }
 Journey.bind({stage,snapshot,advance,action,i,before,refreshQueue,get progress(){return soak?Math.min(1,t/soak.limit):t/stage.duration},get paused(){return paused}})
 CampClock.reset()
 stage.onFrame=ms=>{
  if(!paused&&!document.hidden&&last)t+=Math.min(.18*Tempo.rate,Math.max(0,(ms-last)/1000))*(stage.inWorld?stage.rate:1)
  last=ms
  const settled=stayInBath()
  if(t>=stage.duration){finish();return}
  if(!paused||stage.dirty||stage.viewMoving){
   stage.render=true
   $('#phase').textContent=(stage.frame(t)??'').replace(/(\d) m\b/g,'$1\u00a0m')
   if(soak)rise.hidden=soak.leaving||t<soak.start+4.8
   displayHp()
   if(stage.keepsake){
    document.body.classList.toggle('savoring',!!stage.savoring&&!paused&&!Tempo.paused)
    if(stage.savoring&&!bar.querySelector('.momentCaption')){
     const b=document.createElement('div')
     b.className='momentCaption'
     b.innerHTML=icon('ai',20)
     b.append(' '+TrailDiary.scene(stage.keepsake,before.map)[1])
     bar.append(b)
    }
   }
   stage.syncMealView?.()
   stage.dirty=false;stage.skipCues=false
   const remaining=soak&&!soak.leaving?soak.limit:stage.duration
   const seconds=Math.max(0,Math.ceil((remaining-t)/(Tempo.rate||1)))
   const clock=settled?'満喫中':Math.floor(seconds/60)+'分'+String(seconds%60).padStart(2,'0')+'秒'
   if(countdown.textContent!==clock)countdown.textContent=clock
   const pct=100*(soak?Math.min(1,t/soak.limit):(stage.routeProgress??t/stage.duration))
   progress.firstChild.style.width=pct+'%'
   const value=String(Math.round(pct))
   if(progress.getAttribute('aria-valuenow')!==value)progress.setAttribute('aria-valuenow',value)
  }
 }
 return true
}
