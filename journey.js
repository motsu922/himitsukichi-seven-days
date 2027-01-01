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
 '今の行動':['Now','当前行动','현재 행동','กำลังทำ','Agora'],
 '次の予約':['Up next','接下来','다음 행동','ถัดไป','A seguir'],
 '次を予約':['Add task','加任务','다음 예약','เพิ่มงาน','Agendar'],
 '中断・編集':['Stop queue','停止队列','예약 중단','หยุดคิว','Parar fila'],
 '次の行動を予約':['Plan next action','添加后续行动','다음 행동 예약','วางแผนต่อไป','Planear a seguir'],
 '予約を確認・編集':['Review or edit queue','查看或编辑队列','예약 확인 및 편집','ดูหรือแก้ไขคิว','Ver ou editar a fila'],
 '残り時間':['Time left','剩余时间','남은 시간','เวลาที่เหลือ','Tempo restante']
})

// The active job has already been taken out of s.queue at departure.
// Repeated identical jobs are deliberate, so keep each one and its position.
function watchOrders(deck){
 const open=deck.querySelector('#queueNext'),items=deck.querySelector('.watchOrders')
 open.onclick=()=>Planner.open()
 return function refreshQueue(){
  const queue=s.queue||[],n=queue.length
  deck.classList.toggle('hasOrders',n>0)
  open.title=n?'予約を確認・編集':'次の行動を予約'
  open.setAttribute('aria-label',open.title+(n?' '+n:''))
  open.innerHTML=icon('calendar',19)+'<span>'+(n?'次の予約':'次を予約')+'</span>'+
   (n?'<strong>'+n+'</strong>':icon('plus',16))
  items.replaceChildren()
  for(const [k,[a,i]] of queue.slice(0,3).entries()){
   const name=Planner.label(a,i,s)
   const item=document.createElement('span')
   item.className='watchOrder'
   const show=document.createElement('button')
   show.type='button';show.title=(k+1)+' '+name
   show.setAttribute('aria-label',show.title+' ・ 予約を確認・編集')
   show.setAttribute('aria-haspopup','dialog')
   show.innerHTML='<em>'+(k+1)+'</em>'+Pictos.job(a,i,20)+'<span></span>'
   show.querySelector('span').textContent=name
   show.onclick=()=>{
    Planner.open({pick:k})
   }
   const remove=document.createElement('button')
   remove.type='button';remove.title=(k+1)+' '+name+'を取り消す'
   remove.setAttribute('aria-label',remove.title)
   remove.innerHTML=icon('x',16)
   remove.onclick=()=>Planner.change(null,k)
   item.append(show,remove);items.append(item)
  }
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

// The same four buttons stay mounted while the action card comes and goes.
// Between jobs the pause button controls the camp clock. During a job it
// retains the journey's resumable pause and speed handling.
const FieldControls=(()=>{
 let root,lastRate=1
 function mount(){
  if(root)return root
  root=document.createElement('nav')
  root.id='fieldControls'
  root.innerHTML='<button id="mealView" hidden title="料理を近くで見る" aria-label="料理を近くで見る" aria-pressed="false">'+icon('food',20)+'</button>'+
   '<button id="hikeView" title="視点を切り替える（V）" aria-label="視点を切り替える">'+icon('eye',22)+'</button>'+
   '<button id="speedWatch" title="ゲーム速度"></button>'+
   '<button id="echoWatch" title="やまびこ" aria-label="やまびこ">'+icon('shout',22)+'</button>'+
   '<button id="pauseWatch"></button>'
  document.body.append(root)
  $('#echoWatch').onclick=()=>Echoes.open()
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
  const pause=$('#pauseWatch'),speed=$('#speedWatch'),view=$('#hikeView')
  if(Tempo.rate)lastRate=Tempo.rate
  pause.innerHTML=icon(Tempo.paused?'play':'pause',20)
  pause.title=Tempo.paused?'再生':'一時停止'
  pause.setAttribute('aria-label',pause.title)
  pause.onclick=()=>Tempo.set(Tempo.paused?lastRate:0)
  speed.textContent=lastRate+'倍'
  speed.setAttribute('aria-label','ゲーム速度 ・ '+lastRate+'倍速')
  view.setAttribute('aria-pressed',!!world?.campEyes)
  view.title='視点を切り替える（V）'
  view.setAttribute('aria-label','視点を切り替える')
  view.onclick=()=>{world?.toggleEyes();view.setAttribute('aria-pressed',!!world?.campEyes)}
 }
 return {mount,idle}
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
 if(entry&&next.diary?.length&&['moment','spa','savor','device'].includes(keepsake)&&entry.turn===before.turn&&entry.at===Game.clockText(before)&&entry.key===TrailDiary.match(before,keepsake,special?.id??i)){
  stage.keepsake=entry.key
  if(!before.firstMoments?.[entry.key]&&next.firstMoments?.[entry.key]&&!resume?.printed)
   DreamPhotos.arm(stage,next,entry)
  if(entry.key==='night')stage.glance=world.meteor?.()
 }
 if(resume?.printed)stage.printed=true
 if(resume?.celebrated)stage.celebrated=true
 if(resume?.nightShown)stage.nightShown=true
 const effort=schedule&&(schedule.walkHp||schedule.restMinutes)
 if(effort)stage.setEffort?.(schedule)
 let shownHp,restedAt=1
 let bathing=false
 function displayHp(){
  if(kind==='spa'&&[0,3,4].includes(i)||kind==='device'&&i==='RFtub'){
   const immersed=!!stage.inHotBath
   if(bathing!==immersed){
    bathing=immersed
    const meter=$('.miniBars .thermal'),state=bathing?before:next
    if(meter)meter.outerHTML=temperatureBar(state,Game.climate(state),bathing)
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
 bar.innerHTML=`<div class="watchDeck">
 <header class="watchNow">
  <span class="watchSymbol">${symbol?Pictos.art(symbol,27):Pictos.job(action,i,27)}</span>
  <section><div class="watchName"><small>今の行動</small><b>${title}</b><span${why?' class="bySelf"':''}>${icon('pin',14)} ${why?'自律 ・ '+why:site}</span></div>
   <span id="phase"></span></section>
  <span class="watchRemaining">${icon('clock',15)}<time id="watchTime" aria-label="残り時間"></time></span>
  <div class="watchProgress" role="progressbar" aria-label="${title}" aria-valuenow="0"><i></i></div>
 </header>
 ${quiet?'<div class="restRow"><span id="restMood" role="img"></span><button id="getUp" aria-label="切り上げる。休んだ分の満足度は残ります">'+icon('check',17)+' 切り上げる</button></div>':''}
 <nav class="watchList" aria-label="行動予約">
  <button id="queueNext" aria-haspopup="dialog"></button><div class="watchOrders"></div>
 </nav></div>`
 FieldControls.mount().hidden=false
 if(queued&&s.gatherGoal)bar.classList.add('gatherTarget')
 document.body.classList.add('watching');document.body.append(bar)
 // Keep the same dock and controls mounted. Observe the dock rather than
 // guessing its height when text, safe areas or screen orientation change.
 const dock=$('#campDock'),actions=dock.closest('.actions')
 function alignDeck(){
  const rect=dock.getBoundingClientRect()
  if(!rect.width)return
  const top=($('#campControls').getBoundingClientRect().top||rect.top)
  bar.style.setProperty('--job-width',rect.width+'px')
  bar.style.setProperty('--job-left',rect.left+'px')
  bar.style.setProperty('--job-bottom',(innerHeight-top+6)+'px')
  ShortcutsUI.fit()
  measure()
 }
 function measure(){
  if(!stage.preparation&&!stage.dining)return
  // Measure the unobstructed frame for close-ups, including a second row
  // of queued actions, only when the HUD changes size.
  const deck=bar.querySelector('.watchDeck').getBoundingClientRect()
  stage.frameSpace={bottom:deck.top/innerHeight,center:(deck.left+deck.width/2)/innerWidth}
  if(stage.mealView)stage.dirty=true
 }
 const anchor=new ResizeObserver(alignDeck)
 for(const node of [document.body,dock,actions])anchor.observe(node)
 // This observer only reads. Changing the bar's width from its own
 // resize callback would trigger a cycle on rotation in WebKit.
 const framing=stage.preparation||stage.dining?new ResizeObserver(measure):null
 framing?.observe(bar.querySelector('.watchDeck'))
 alignDeck()
 $('#reserved').textContent=s.queue?.length||''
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
   ...(stage.nightShown?{nightShown:true}:{}),...(stage.celebrated?{celebrated:true}:{}),...(stage.printed?{printed:true}:{}),...(soak?{leavingBath:soak.leaving,bathExtra:soak.extra,restedAt}:{})}
 }
 const pause=$('#pauseWatch'),speed=$('#speedWatch'),pov=$('#hikeView')
 const food=stage.preparation||stage.dining?$('#mealView'):null
 $('#mealView').hidden=true
 $('#mealView').setAttribute('aria-pressed','false')
 const refreshQueue=watchOrders(bar.querySelector('.watchDeck'))
 refreshQueue()
 // Getting up early: work the same order out again for the part rested, then
 // stand up. Orders and settings changed meanwhile are kept.
 const rise=$('#getUp')
 if(soak){
  rise.innerHTML=icon('check',17)+' 出る'
  rise.setAttribute('aria-label','出る')
  rise.disabled=true
 }
 if(rise)rise.onclick=()=>{
  const part=stage.rested
  if(soak){
   if(ended||s!==next||soak.leaving||t<soak.start+4.8)return
   if(part>=.97){
    soak.leaving=true;t=stage.getUp(t);last=0;paused=false;rise.disabled=true;stage.dirty=true
    refresh();AwayClock.record()
    return
   }
  }
  if(ended||s!==next||!(part<.97)||part<=0)return
  const p=structuredClone(before)
  if(!Game.partial(part,()=>Game.actAt(p,action,i,target)))return
  Hobby.acted(before,p,action,i,!!why||queued&&!!before.queue?.[0]?.[3],target)
  for(const k of ['queue','goal','autoPolicy','playerName','hobby','hobbyNo','hobbyAsked','hidePiles','campDream','shortcuts','cutHidden'])if(k in s)p[k]=s[k];else delete p[k]
  for(const k of Object.keys(s))if(!(k in p))delete s[k]
  Object.assign(s,p);restedAt=part
  if(soak)soak.leaving=true
  t=stage.getUp(t);last=0;paused=false;rise.disabled=true;stage.dirty=true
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
  bar.querySelector('.watchName small').textContent=still?'一時停止中':'今の行動'
  bar.classList.toggle('watchPaused',still)
  if(still)document.body.classList.remove('savoring')
  if(still&&typeof CampAudio!=='undefined')CampAudio.quiet()
  if(Tempo.rate)speed.textContent=Tempo.rate+'倍'
  speed.title='ゲーム速度'
  speed.setAttribute('aria-label',speed.title+' ・ '+speed.textContent+'速')
  pause.innerHTML=icon(still?'play':'pause',19)
  pause.title=still?'再生':'演出を一時停止'
  pause.setAttribute('aria-label',pause.title)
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
  anchor.disconnect();framing?.disconnect();world.endWatch();bar.remove();document.body.classList.remove('watching','savoring');Journey.bind(null);CampClock.reset();hud()
  ScoreUI.after(before,next,kind,stage)
  showCatch?.(true)
  healthNotice(before,next)
  if(!s.end&&stage.takePhoto&&stage.keepsake&&next.firstMoments?.[stage.keepsake])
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
  if(t>=stage.duration){
   // A queue handoff rebuilds the HUD. Never close a menu under a finger.
   if(document.querySelector('#campShelf,dialog[open],#lifeCard')){
    t=stage.duration
    return
   }
   finish();return
  }
  if(!paused||stage.dirty||stage.viewMoving){
   stage.render=true
   $('#phase').textContent=(stage.frame(t)??'').replace(/(\d) m\b/g,'$1\u00a0m')
   if(soak)rise.disabled=soak.leaving||t<soak.start+4.8
   displayHp()
   if(stage.sleeping&&!stage.nightShown&&stage.turnProgress>.01&&!next.end){
    stage.nightShown=true
    ScoreUI.bedtime(before,next)
   }
   if(stage.keepsake){
    if(stage.takePhoto){
     if(stage.savoring)stage.tasteAt??=t
     // When a break ends early, capture the last seated moment as the camper gets up.
     stage.photoReady||=restedAt<1||(soak?t>=soak.start+4.8:stage.savoring&&t-stage.tasteAt>=.55)
    }
    document.body.classList.toggle('savoring',!!stage.savoring&&!paused&&!Tempo.paused)
    if(stage.savoring&&!stage.takePhoto&&!stage.celebrated)ScoreUI.celebrate(before,next,stage,stage.printed&&document.getElementById('dreamPrint'))
    if(stage.savoring&&!stage.celebrated&&!stage.printed&&!stage.takePhoto&&!bar.querySelector('.momentCaption')){
     const b=document.createElement('div')
     b.className='momentCaption'
     b.innerHTML=icon('ai',20)
     b.append(' '+TrailDiary.scene(stage.keepsake,before.map)[1])
     if(!CampScore.earned(before,stage.keepsake))b.dataset.points='＋'+CampScore.value(CampScore.find(next,Game.calendarDay(before))||{},stage.keepsake,true)+' YP'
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
