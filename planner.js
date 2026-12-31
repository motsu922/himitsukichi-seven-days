// Preview and execution use the same rules. Only a successful action is removed from the save.
const Planner=(()=>{
 let slowPlate=false
 let running=false,frame=null,category=0,completed=0,now='',status,resumeAfter=false
 // While an action is under way, the planner opens in 'live' mode: rows added
 // there run right after the current action instead of waiting for a tap.
 const live=()=>running||document.body.classList.contains('watching')
 const groups=['採集','食事','水と火','道具・建築','暮らし']
 const tabIcons=['tree','cook','drop','hammer','moon']
 const heatName=p=>p.bare&&!p.pit?'火床を作り着火':p.embers?'熾火に薪を足す':'火床に着火'
 function heatCost(p){
  const {cost}=Game.hearth(p)
  return (p.bare&&!p.pit?Pictos.amount('stone',2,p.stone<2):'')+Pictos.amount('wood',cost,p.wood<cost)
 }
 const needsFire=err=>err==='火床が必要'||err==='着火が必要'
 function cookingLevel(p,i){
  const need=Game.recipeLevel(i),have=Skills.level(p,6)
  return need>have?'料理 Lv.'+need+' が必要（現在 Lv.'+have+'）':''
 }
 function list(state){
  const gear=Game.gear.map(([i,,,name])=>['gear',i,name])
  const food=Game.recipes.map(([name],i)=>['cook',i,name]).filter(([,i])=>Game.recipeVisible(state,Game.recipes[i][1]))
  food.splice(1,0,...Game.rations.map(([name],i)=>['pack',i,'携行食・'+name]).filter(([,i])=>Game.recipeVisible(state,Game.rations[i][1])))
  if(typeof Cellar!=='undefined')food.splice(2,0,...Cellar.jobs(state))
  const stock=[
   [['mixed',0,'木と石を集める'],['wood',0,'木材を集める'],['stone',0,'自然石を拾う'],['bamboo',0,Game.countries[state.map].material+'を採る'],...[...Game.maps[state.map][4].slice(0,2),'魚を釣る','狩りに行く'].map((name,i)=>['get',i,name]),['drift',0,'岸で流木を拾う'],['sand',0,'岸で砂を採る'],['worms',0,'ミミズを掘る'],...Game.inSeason(state).map(i=>['forage',i,Game.foods[i]]),...Game.shortJobs.map((_,i)=>['quick',i,'ひと仕事・'+Game.shortName(state,i)])],
   [...food,['tidy',0,'片付け・食器洗い']],
   [...(state.map===1?[]:[['fetch',0,'川で水くみ']]),['fetch',1,'池で水くみ'],['boil',0,'水を煮沸'],['drink',0,'水を飲む'],['kindle',0,'薪を割る'],['heat',0,heatName(state)],['outFire',0,'消火する'],...(state.map===1?[]:[['pipe',0,'川の水車'],['pipe',1,'川の風車']]),['pipe',2,'池の風車']],
   [...Game.processes.map(({name,key},i)=>['process',i,key==='lumber'?name:name+'を作る']),...gear.filter(g=>g[1]<9),...Game.builds.map(([name],i)=>['build',i,i===0&&state.bare?(Game.hasTent(state)?'防水屋根の強化':'シェルター'):name]),...gear.filter(g=>g[1]>=9),...(state.site?.loft?[['ladder',0,'大岩のはしご']]:[])],
   [['rest',0,'休憩する'],['sleep',0,'夜に眠る'],...Game.spaOptions(state).flatMap((ok,i)=>ok?[['spa',i,Game.spaPlan(state,i).name]]:[]),['wash',0,'手洗い'],['rinse',0,'道具を洗う'],['launder',0,'洗濯物を手洗いする'],...Skills.lessons.map(i=>['study',i,Skills.label(i)+'を学ぶ']),['tidy',0,'片付け・食器洗い'],
    ...(state.map===1?[]:[['bathe',0,'川で水浴び']]),['bathe',1,'池で水浴び'],...(state.meds?[['med',0,'救急箱を使う']]:[])]
  ]
  return stock
 }
 const day=p=>1+Math.floor(p.turn/4)
 const time=p=>day(p)+'日目 '+Game.clockText(p)
 const label=(a,i,state=s)=>a==='cellar'?Cellar.name(i):a==='savor'?'✦ '+Game.recipes[i][0]:a==='spa'?Game.spaPlan(state,i).name:a==='forage'?Game.foods[i]:a==='pack'?Game.rations[i][0]:a==='moment'?Memories.jobs(state)[i].name:a==='cook'?Game.recipes[i][0]:list(s).flat().find(([op,n])=>a===op&&i===n)?.[2]||'未対応の行動'
 function reason(p,a,i){
  if(p.end)return '体力が尽きます'
  const health=Game.healthReason(p,a,i)
  if(health)return health
  if(a==='wash')return Game.washReason(p)
  if(a==='launder')return Game.launderReason(p)
  if(a==='bathe')return Game.batheReason(p,i)
  if(a==='med')return p.meds?'手当ては不要です':'救急箱がありません'
  if(a==='process')return Game.processError(p,i)
  if(a==='cellar')return Cellar.reason(p,i)
  if(a==='spa')return Game.spaPlan(p,i).err
  if(a==='quick')return Game.quickReason(p,i)
  if(Skills.blocked(p,a,i))return '雨のため屋外の行動は休止'
  if(a==='study')return Skills.level(p,i)>=Skills.maxLevel?'最高レベルです':p.studyTurn===p.turn?'この時間帯は学習済み':'雨の日に基地で学習'
  if(Game.needsBoat(p,a,i))return p.wood<4?'ボートが必要です。流木を拾い、道具で製作':'ボートが必要です。道具で製作'
  if(a==='gear'&&i===9&&!p.bag.includes(9)&&p.wood<4)return '木材4本が必要です。流木を拾うか自由探索へ'
  if(p.turn%4===3&&['mixed','wood','drift','sand','bamboo','stone','get','forage','worms','fetch','build','rest','pipe'].includes(a))return '夜です。「暮らし」で睡眠を先に追加'
  if(a==='forage')return Game.seasonFor(i,p)+'が採り頃です'
  if(a==='moment')return Memories.jobs(p)[i]?.err||''
  if(a==='savor')return cookingLevel(p,i)||Game.savor(p,i).err
  if(a==='cook')return cookingLevel(p,i)||Game.dish(p,i).err
  if(a==='pack')return Game.ration(p,i).err
  if(a==='sleep')return '夜に実行できます'
  if(a==='heat')return Game.hearth(p).reason
  if(a==='gear')return p.bag.includes(i)?'すでに製作済み':'材料不足'
  if(a==='build')return p.built.includes(i)?'建設済み':p.bare&&i&&!p.built.includes(0)?'先にシェルターが必要':'木材不足'
  if((a==='get'&&i===2||a==='fetch'&&!i)&&Game.hazard(p).river)return '川が増水中'
  if(a==='get'&&i===2&&!p.worms)return 'エサ不足。先にミミズを掘ろう'
  if(a==='boil')return Game.boilReason(p)
  if(a==='fetch')return p.fetched?'この時間帯は取水済み':'タンクを確認'
  if(a==='tidy')return Game.tidyReason(p)
  return '必要な材料や使用条件を確認'
 }
 function simulate(){
  const p=structuredClone({...s,sandbox:undefined})
  let blocked=false
  const rows=s.queue.map(([a,i])=>{
   let name=a==='heat'?heatName(p):label(a,i,p)
   if(blocked)return {name,at:'保留'}
   const at=time(p),startDay=day(p),timing=Game.timing(p,a,i),forecast=Game.weather(p),hp=p.hp,stress=p.stress,hygiene=Game.hygiene(p)
   const injuryRisk=Game.injuryRisk(p,a,i)
   if(!Game.act(p,a,i)){
    blocked=true;return {name,at,error:reason(p,a,i)}
   }
   if(a==='get'&&i===2)name+=' ・ '+p.lastAttempt.casts.length+'投 / 残りエサ'+p.worms+'匹'
   if(a==='study')name+='・'+Skills.effectName(i)+' '+Skills.units(i,Skills.effect(p,i))
   const until=day(p)===startDay?Game.clockText(p):time(p)
   return {name,at,until,bite:p.lastSnack,forecast,health:p.hp-hp,minutes:timing.minutes,impact:{...timing,hp:p.hp-hp,stress:p.stress-stress,hygiene:Game.hygiene(p)-hygiene,injuryRisk}}
  })
  return {rows,p,blocked,minutes:rows.reduce((n,r)=>n+(r.minutes||0),0)}
 }
 const illustrated=name=>String(name).replace(/^✦ /,()=>icon('ai',16)+' ')
 const button=(id,name,k='',disabled=false,label='')=>'<button data-plan="'+id+'" data-index="'+k+'" '+(label?'aria-label="'+label+'" ':'')+(disabled?'disabled':'')+'>'+name+'</button>'
 function open(scroll=false,problem=''){
  if(!s||s.end)return
  const during=live()
  s.queue??=[]
  const m=$('#modal'),offset=$('#itinerary')?.scrollTop||0
  popup='planner'
  const {rows,p,blocked,minutes}=simulate()
  const available=list(p)[category].map(job=>slowPlate&&job[0]==='cook'?['savor',job[1],'✦ '+job[2]]:job)
  const fireAt=rows.findIndex(row=>needsFire(row.error))
  const fireReason=fireAt>=0&&Game.hearth(p).reason
  // A queued meal or boil can lose its fire after an outing. Only the player's
  // explicit click adds the missing hearth or relights the existing one.
  const fireHelp=fireAt<0?'':fireReason?heatName(p)+' ・ '+fireReason+' '+heatCost(p):
   button('light',icon('fire',16)+(fireAt+1)+'番の前に'+heatName(p)+heatCost(p))
  const lessonAt=rows.findIndex((row,i)=>row.error&&['cook','savor'].includes(s.queue[i][0])&&cookingLevel(p,s.queue[i][1]))
  const lessonHelp=lessonAt<0?'':Skills.canStudy(p,6)?
   button('lesson',icon('book',16)+(lessonAt+1)+'番の前に料理を学ぶ'):'料理や携行食を作るか、雨の日に料理を学べます。'
  m.innerHTML=`<section id="planner">
   <header><b>${icon('calendar',25)}行動予約</b>
    ${btn('close','閉じる','x')}</header>
   <div class="planGrid"><section>
    <nav>${groups.map((n,i)=>button('tab',icon(tabIcons[i],19)+'<span>'+n+'</span>',i)).join('')}</nav>
    <div id="choices">${category===1?TrailDiary.toggle(slowPlate,true):''}${available.map(([a,k,n],i)=>{
     let note=''
     if(a==='forage')note=Field.habitatNames[k]
     if(a==='get')note=k===2?Pictos.amount('fish','1〜3'):Object.entries(Game.sources(p)[k]).map(([id,n])=>Pictos.amount(Pictos.foods[id],'+'+n)).join('')
     if(a==='worms')note=Pictos.amount('worm','+'+Game.baitYield(p))
     if(a==='get'&&k===2)note+=Pictos.amount('worm','×'+(p.worms||0),!p.worms)+' 1投1匹 ・ 自動再投'
     if(['wood','stone','mixed','bamboo','drift','sand'].includes(a)){
      const found=Game.harvest(p,a,k)
      note+=(note?'　':'')+Object.entries(found).filter(([,n])=>n).map(([id,n])=>Pictos.amount(id,'+'+n)).join('')
     }
     if(a==='get'&&k>=2)note+=' ・ '+(k===2?'初投':'成功')+' '+Skills.chance(p,k)+'%'
     if(a==='study'){
      const next=Skills.preview(p,k)
      note=Skills.canStudy(p,k)?'Lv.'+Skills.level(p,k)+' ・ ＋'+next.gain+' XP':reason(p,a,k)
      if(k>=4)note+=' ・ '+next.text
     }
     if(a==='sand'&&Game.hazard(p).river)note='川が増水中'
     if(Game.needsBoat(p,a,k))note='対岸・ボートが必要'
     if(Skills.blocked(p,a,k))note=Skills.stopWord(p)
     if(a==='gear'){const [,wood,rock]=Game.gear.find(([id])=>id===k);note=Pictos.amount('wood',wood,p.wood<wood)+(rock?Pictos.amount('stone',rock,p.stone<rock):'')}
     if(a==='process'){
      const {source,amount,key,yield:count=1}=Game.processes[k]
      note=Pictos.amount(source,amount,(p[source]||0)<amount)+' → '+Pictos.amount(key,count)
     }
     if(a==='spa'){
      const plan=Game.spaPlan(p,k)
      note=(plan.wood?Pictos.amount('wood',plan.wood,p.wood<plan.wood):'')+(plan.water?Pictos.amount('raw',plan.water+'L',p.raw<plan.water):'')
     }
     if(a==='build')note=Pictos.amount('wood',Game.cost(p,k),p.wood<Game.cost(p,k))
     if(a==='heat')note=heatCost(p)
     if(a==='tidy')note=Pictos.amount('water','−1L',!p.water)+(Game.dirty(p)?'　食器 '+Game.dirty(p)+'点':'')
     if(a==='wash')note=Game.washReason(p)||Pictos.amount('water','−1L')
     if(a==='bathe')note=Game.batheReason(p,k)||note
     if(a==='boil'){
      const err=Game.boilReason(p)
      note=icon('fire',15)+(err?'<span class="missing">'+err+'</span>':Pictos.amount('water','+'+Math.min(6,p.raw,10-p.water)+'L'))
     }
     if(a==='cook'||a==='savor'||a==='pack'){
      const needs=(a==='pack'?Game.rations:Game.recipes)[k][1]
      const d=a==='pack'?Game.ration(p,k):a==='savor'?Game.savor(p,k):Game.dish(p,k)
      const locked=a!=='pack'&&cookingLevel(p,k)
      note=Object.entries(needs).map(([id,v])=>Pictos.amount(Pictos.foods[id],v,p.food[id]<v)).join('')
      if(d.hot)note+=icon('fire',15)
      if(d.fuel)note+=Pictos.amount('wood',d.fuel,p.wood<d.fuel)
      if(d.liquid)note+=Pictos.amount('water',d.liquid+'L',p.water<d.liquid)
      if(a!=='pack')note+=' → '+Pictos.amount('food','+'+d.gain)
      if(locked||needsFire(d.err))note+='<span class="missing">'+(locked||d.err)+'</span>'
      if(a==='pack')note+=' '+Pictos.amount('food','+'+d.gain)
     }
     if(a==='cellar'){
      const remaining=Cellar.wait(Cellar.info(p,Cellar.tab(k)),k),err=Cellar.reason(p,k)
      note=(Cellar.hot(k)?icon('fire',15):'')+(err?'<span class="missing">'+(remaining?'残り '+Game.durationText(remaining):err)+'</span>':
       Cellar.cost(p,k).map(([key,n])=>key==='coffeeCherry'?icon('herbBud',15)+' ×'+n:Pictos.amount(typeof key==='number'?Pictos.foods[key]:key,n)).join(''))
     }
     if(a==='quick')note=Game.quickReason(p,k)||'1日1回 '+smallHaul(p,k)
     const health=Game.healthReason(p,a,k)
     if(health)note='<span class="missing">'+health+'</span>'
     const symbol=a==='quick'?Pictos.action(...Game.shortJobs[k]):Pictos.action(a,k)
     return button('plus',Pictos.art(symbol,24)+'<span>'+illustrated(n)+(note?'<small>'+note+'</small>':'')+actionEstimate(p,a,k)+'</span>',i)
    }).join('')}</div>
   </section><section>
    <div class="queueHead"><b>実行順　${rows.length}件</b>${rows.length?button('clear','全て外す'):button('example',icon('ai',15)+'おまかせ')}</div>
    <div id="itinerary">${rows.map(({name,at,until,error,bite,forecast,impact},k)=>`
     <div class="job ${error?'blocked':''}"><em>${k+1}</em><div><small class="planWhen"><span>${at}</span>${until?' → <span>'+until+'</span>':''}${forecast?' <span>'+icon(['sun','cloud',s.map===2?'snow':'rain','wind','storm'][forecast.w],14)+' '+forecast.temp+'°</span>':''}</small><b>${illustrated(name)}</b>${impact?actionImpact(impact):''}${bite?'<small>自動で'+Game.rations[bite.i][0]+'を食べる ＋'+bite.gain+'</small>':''}${error?'<small class="missing">'+error+'</small>':''}</div>
     ${button('up',icon('up',17),k,!k,'上に移動')}${button('down',icon('down',17),k,k===rows.length-1,'下に移動')}${button('remove',icon('x',17),k,false,'予約を取り消す')}</div>`).join('')||'<p>行動を選ぶとここに追加されます。同じ行動を何度でも予約できます。</p>'}</div>
    <div id="projection"><b>${blocked?'停止時の予測':p.end==='lost'?'体力が尽きる見込み':rows.length?'終了予測':'現在'}　${time(p)}</b>${minutes?'<span class="totalMinutes">　計 約'+Game.durationText(minutes)+'</span>':''}<br>${Pictos.vitals(p)}<br>${Pictos.supplies(p)}${Pictos.amount('water',p.water+'L')}${Pictos.amount('pack',Game.portions(p))}${Pictos.amount('worm',p.worms||0)}</div>
   </section></div>
   <div class="planFoot"><p class="${blocked?'missing':''}">${lessonHelp||fireHelp||problem||(during?'今の行動が終わったら、上から順に続けます。':blocked?'実行できない行動の直前で停止します。':'留守中も進みます。今の行動を終えてから中断できます。')}</p>
    ${during?button('done',rows.length?'閉じる・今の行動のあとに続ける':'閉じる'):button('run',rows[0]?.error?'先頭の行動を確認':icon('play',17)+' 実行','',!rows.length||!!rows[0].error)}</div>
  </section>`
  m.querySelectorAll('[data-plan=tab]').forEach((b,i)=>{
   b.setAttribute('aria-pressed',i===category);b.title=groups[i];b.setAttribute('aria-label',groups[i])
  })
  for(const b of m.querySelectorAll('[data-plan=plus]'))b.title=available[b.dataset.index][2]+'を予約'
  if(during)m.querySelector('header [data-a=close]')?.addEventListener('click',e=>{e.stopPropagation();closeMenu()})
  const q=$('#itinerary')
  if(!m.open)m.showModal()
  q.scrollTop=scroll?q.scrollHeight:offset
  for(const el of m.querySelectorAll('[data-plan]'))el.onclick=()=>{
   const k=+el.dataset.index,id=el.dataset.plan
   if(id==='run')return run()
   if(id==='done'){closeMenu();if(!running&&s.queue.length)resumeAfter=true;return}
   if(id==='slow'){slowPlate=!slowPlate;open();return}
   if(id==='tab'){category=k;slowPlate=false;open();return}
   if(id==='plus')s.queue.push(available[k].slice(0,2))
   if(id==='light'&&fireAt>=0&&!fireReason)s.queue.splice(fireAt,0,['heat',0])
   if(id==='lesson'&&lessonAt>=0&&Skills.canStudy(p,6))s.queue.splice(lessonAt,0,['study',6])
   if(id==='remove')s.queue.splice(k,1)
   if(id==='up'||id==='down'){
    const to=k+(id==='up'?-1:1)
    s.queue.splice(to,0,s.queue.splice(k,1)[0])
   }
   if(id==='clear')s.queue=[]
   if(id==='example'){
    s.queue=Autonomy.day(s).jobs.map(([a,i,t])=>[a,i,t??null,1])
   }
   if(during&&!running)resumeAfter=!!s.queue.length
   save();updateCount();open(id==='plus')
   if(id==='up'||id==='down')$('#itinerary').children[k+(id==='up'?-1:1)]?.scrollIntoView({block:'nearest'})
  }
 }
 function updateCount(){
  const el=$('#reserved');if(el)el.textContent=s?.queue?.length?' '+s.queue.length:''
  if(running)status.querySelector('b').textContent=(s.gatherGoal||s.wish?.run?'':completed+' / '+(completed+s.queue.length)+'　')+now+(typeof Batch!=='undefined'?Batch.label(s):'')
  Life.render()
  Journey.current?.refreshQueue?.()
 }
 function change(jobs,remove){
  if(!s||s.end)return
  if(remove!==undefined)s.queue.splice(remove,1)
  else s.queue.push(...jobs)
  if(running&&!s.queue.length&&!$('#watchBar'))stop()
  save();updateCount()
 }
 // An order given while an action is under way runs right after it.
 function reserve(jobs){
  change(jobs)
  if(!running&&s?.queue.length)resumeAfter=true
 }
 function cancelStep(){
  if(frame!==null)cancelAnimationFrame(frame)
  frame=null
  window.removeEventListener('tempochange',step)
  document.removeEventListener('visibilitychange',step)
 }
 function schedule(){
  if(!running){
   // Rows reserved during a single action start once it has finished.
   if(resumeAfter&&s&&!s.end&&!document.body.classList.contains('watching')&&!Journey.current){
    resumeAfter=false
    if(s.queue?.length)setTimeout(()=>{if(!running&&s?.queue?.length&&!Journey.current)run()},0)
   }
   return
  }
  cancelStep()
  if(s.end){stop();return}
  if(typeof Batch!=='undefined')Batch.before(s)
  if(!s.queue.length){stop();if(!BuildGoal.status(s)?.ready)notice('予約した行動が完了しました。');return}
  // Yield one frame for input, even when animations are off and perform()
  // refreshes the HUD synchronously. Never recurse through the whole queue.
  frame=requestAnimationFrame(step)
 }
 function step(){
  cancelStep()
  if(!running)return
  if(!s.end&&typeof Batch!=='undefined')Batch.before(s)
  if(s.end||!s.queue.length){stop();return}
  if(document.hidden||Tempo.paused){
   now='一時停止中';updateCount()
   window.addEventListener('tempochange',step)
   document.addEventListener('visibilitychange',step)
   return
  }
  const [a,i,target]=s.queue[0]
  now=label(a,i)
  if(!perform(a,i,true,target??undefined)){
   stop();open(false,'「'+now+'」の前で停止しました。'+reason(s,a,i))
  }else{completed++;updateCount()}
 }
 function run(restore=false){
  if((!s.queue?.length&&!restore)||running||s.end)return
  closeMenu();running=true;completed=0
  document.body.classList.add('autoPlay')
  status=document.createElement('div');status.id='autoStatus'
  status.innerHTML='<b></b><button class="echoPlan" title="やまびこ" aria-label="やまびこ">'+icon('shout',17)+'</button><button>中断・編集</button>'
  status.querySelector('.echoPlan').onclick=e=>{e.stopPropagation();Echoes.open()}
  const panel=document.createElement('div')
  panel.id='autoPanel';panel.append(status);document.body.append(panel)
  status.querySelector('button:not(.echoPlan)').onclick=()=>{
   stop()
   if(Journey.current){notice('今の行動を終えたら予約を止めます');AwayClock.record()}
   else if(!s.end)open(false,'残りの予約を編集できます。')
  }
  if(restore===true){now='行動中';updateCount()}
  else step()
 }
 function stop(){
  if(typeof Batch!=='undefined')Batch.clear(s)
  running=false;cancelStep();$('#autoPanel')?.remove();document.body.classList.remove('autoPlay')
  Life.close();Life.render();AwayClock.record()
 }
 return {open,schedule,run,step,label,simulate,reason,change,reserve,list,heatName,heatCost,needsFire,get running(){return running}}
})()
