// Repeated orders: craft up to nine pieces in a row, gather until a chosen
// stock is reached, and let the autonomous camper eat, drink or rest first
// when a need becomes urgent. Everything runs through the ordinary queue.
const Batch=(()=>{
 const maxCraft=9,maxGoal=99
 let count=1,goalKind='wood',goalCount=5,lastUrgent=''
 const kinds={wood:['木材','wood',0,'本'],stone:['自然石','stone',0,'個'],bamboo:['竹','bamboo',0,'本']}
 // Will scores of 120 or more mean an urgent need: hunger (満腹度35以下),
 // thirst (水分45以下), very low HP (32未満), injury, illness or very low hygiene.
 const urgentScore=120
 const kindName=(k,state=s)=>k==='bamboo'?Game.countries[state.map].material:kinds[k][0]

 function stepCount(d){count=Math.max(1,Math.min(maxCraft,count+d))}
 function craftStepper(){
  return '<div class="batchStepper" role="group" aria-label="まとめて作る数"><span>まとめて</span>'+
   '<button data-a="batchCount" data-i="-1" aria-label="減らす"'+(count<=1?' disabled':'')+'>'+icon('minus',19)+'</button>'+
   '<b>'+count+'</b><button data-a="batchCount" data-i="1" aria-label="増やす"'+(count>=maxCraft?' disabled':'')+'>'+icon('plus',19)+'</button><span>回（最大'+maxCraft+'回）</span></div>'
 }
 // Shortfall for the chosen count, worded like Game.processError.
 function craftError(state,i,times=count){
  const base=Game.processError(state,i)
  if(base||times===1)return base
  if(Game.processes[i]?.key==='cloth')return '手織りは1日1回'
  const recipe=Game.processes[i],left=recipe.amount*times-(state[recipe.source]||0)
  return left>0?(recipe.source==='wood'?'木材':'蔦')+' あと'+left:''
 }
 function craft(i,times=count){
  const err=craftError(s,i,times)
  if(err){notice(err);return}
  const jobs=Array.from({length:times},()=>['process',i])
  const start=!s.queue?.length
  closeMenu()
  s.queue??=[]
  Planner.change(jobs)
  if(start)Planner.run()
  else notice('予約の最後に'+times+'回分を追加しました')
 }

 function goalPanel(){
  const available=Object.keys(kinds)
  const [, key,, unit]=kinds[goalKind],have=Math.floor(s[key]||0)
  return '<section class="gatherGoal"><b>必要な数がそろうまで集める</b><div class="goalKinds">'+
   available.map(k=>'<button data-a="goalKind" data-i="'+Object.keys(kinds).indexOf(k)+'" aria-pressed="'+(k===goalKind)+'">'+kindName(k)+'</button>').join('')+
   '</div><div class="batchStepper"><span>あと</span>'+
   '<button data-a="goalCount" data-i="-5" aria-label="5減らす"'+(goalCount<=1?' disabled':'')+'>−5</button>'+
   '<button data-a="goalCount" data-i="-1" aria-label="減らす"'+(goalCount<=1?' disabled':'')+'>'+icon('minus',19)+'</button>'+
   '<b>'+goalCount+'</b>'+
   '<button data-a="goalCount" data-i="1" aria-label="増やす"'+(goalCount>=maxGoal?' disabled':'')+'>'+icon('plus',19)+'</button>'+
   '<button data-a="goalCount" data-i="5" aria-label="5増やす"'+(goalCount>=maxGoal?' disabled':'')+'>＋5</button><span>'+unit+'</span></div>'+
   '<p>今 '+have+unit+' → '+(have+goalCount)+unit+'になるまで、往復を続けます。夜は眠ってから続けます。</p>'+
   '<button class="goalStart" data-a="gatherGoal">'+icon('play',16)+' そろうまで集める</button></section>'
 }
 function stepGoal(d){goalCount=Math.max(1,Math.min(maxGoal,goalCount+d))}
 function setKind(n){goalKind=Object.keys(kinds)[n]||'wood'}
 function startGoal(){
  const [,key,i]=kinds[goalKind],op=goalKind
  s.gatherGoal={op,i,key,until:Math.floor(s[key]||0)+goalCount}
  const start=!s.queue?.length
  closeMenu()
  s.queue??=[]
  Planner.change([[op,i]])
  if(start)Planner.run()
  else notice('今の予約のあとに集め始めます')
 }
 function label(state=s){
  const g=state?.gatherGoal
  if(!g)return BuildGoal.label(state)
  const k=Object.keys(kinds).find(k=>kinds[k][1]===g.key)||'wood'
  return '　'+kindName(k,state)+' '+Math.floor(state[g.key]||0)+' / '+g.until+kinds[k][3]
 }
 const outdoors=new Set(['wood','stone','bamboo','mixed','drift','sand'])
 // Called by the planner before each queued step. Refill the gathering goal,
 // sleep through the night, wait out rain, and put urgent needs first.
 function before(state){
  if(!state||state.end)return
  state.queue??=[]
  if(!state.gatherGoal)BuildGoal.before(state)
  const g=state.gatherGoal
  if(g){
   if((state[g.key]||0)>=g.until){
    delete state.gatherGoal
    const k=Object.keys(kinds).find(k=>kinds[k][1]===g.key)||'wood'
    notice('目標の'+kindName(k,state)+g.until+kinds[k][3]+'がそろいました')
   }else if(!state.queue.length)state.queue.push([g.op,g.i])
  }
  const [a,i]=state.queue[0]||[]
  if(state.gatherGoal&&outdoors.has(a)){
   if(Game.tooDark(state)||state.turn%4===3&&Skills.blocked(state,a,i))state.queue.unshift(['sleep',0])
   else if(Skills.blocked(state,a,i))state.queue.unshift(['rest',0])
  }
  if(!Tempo.auto||!state.queue.length)return
  // A planned meal owns its ingredients, prepared plates and eating slot.
  // Don't let an urgent autonomous job take them before that order runs.
  const meal=a=>a==='eat'||a==='cook'||a==='savor'||a==='bbq'
  if(meal(state.queue[0][0]))return
  const pick=Autonomy.choice({...state,queue:[]})
  if(!pick||!(pick.score>=urgentScore))return
  if(meal(pick.job[0])&&state.queue.some(([op])=>meal(op)))return
  const key=state.turn+':'+pick.job.join(':')
  const [qa,qi]=state.queue[0]
  if(key===lastUrgent||qa===pick.job[0]&&qi===pick.job[1])return
  lastUrgent=key
  state.queue.unshift([pick.job[0],pick.job[1],pick.job[2]??null,1])
  notice('自律 ・ '+pick.why+'（予約より先に）')
 }
 function clear(state){if(state)delete state.gatherGoal;BuildGoal.halt(state)}
 return {craftStepper,craftError,craft,stepCount,goalPanel,stepGoal,setKind,startGoal,before,label,clear,
  get count(){return count},urgentScore,maxCraft,maxGoal}
})()

// A rare find gets its own card once the action that found it is over.
const FindReveal=(()=>{
 const waiting=[]
 let dialog
 function frame(){
  if(dialog)return dialog
  dialog=document.body.appendChild(Object.assign(document.createElement('dialog'),{id:'findReveal'}))
  dialog.addEventListener('close',()=>setTimeout(flush,250))
  dialog.onclick=e=>{if(e.target===dialog||e.target.closest('[data-reveal=close]'))dialog.close()}
  return dialog
 }
 const tr=text=>globalThis.YaeiLocale&&YaeiLocale.language!=='ja'&&YaeiLocale.translate?YaeiLocale.translate(text)||text:text
 const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))
 function show(kind){
  const d=frame(),name=Salvage.names[kind]||kind
  let picture=''
  try{const src=world?.thumbnail(kind);if(src)picture='<img alt="" src="'+src+'">'}catch{}
  const index=Salvage.types.indexOf(kind)
  // Without WebGL, fall back to the field guide's picture sheet.
  if(!picture&&index>=0)picture='<i class="revealSprite" style="background-position:'+index%10*100/9+'% '+Math.floor(index/10)*100/9+'%"></i>'
  const [action,detail]=(typeof FindActions!=='undefined'&&FindActions[kind])||[]
  const spray=!!Salvage.sprays?.[kind]
  d.innerHTML='<p class="revealKicker">'+esc(tr('めったに見つからない発見品'))+'</p>'+
   '<h2>'+esc(tr('発見！'))+'</h2>'+
   '<div class="revealArt">'+picture+'</div>'+
   '<p class="revealName">'+esc(tr(name))+'</p>'+
   (action?'<div class="revealUse"><b>'+esc(tr('できること'))+'</b><p><strong>'+esc(tr(action))+'</strong>'+(detail?'<br><small>'+esc(tr(detail))+'</small>':'')+'</p></div>':'')+
   '<p class="revealNote">'+esc(tr(spray?'「建築 → 並べ替え」で家具を選ぶと塗れます。':'「建築 → 並べ替え」から置けます。'))+'</p>'+
   '<button class="revealClose" data-reveal="close">'+esc(tr('やった！'))+'</button>'
  if(!d.open)d.showModal()
 }
 function flush(){
  if(!waiting.length||dialog?.open||document.body.classList.contains('watching'))return
  show(waiting.shift())
 }
 function queue(kind){
  if(!kind||!Salvage.names[kind])return
  waiting.push(kind)
  setTimeout(flush,0)
 }
 return {queue,flush,show,get open(){return !!dialog?.open}}
})()
