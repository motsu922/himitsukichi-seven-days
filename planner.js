// Preview and execution use the same rules. Only a successful action is removed from the save.
const Planner=(()=>{
 let running=false,timer=0,category=0,completed=0,now='',status
 const groups=['採集','食事','水と火','道具・建築','暮らし']
 const tabIcons=['tree','cook','drop','hammer','moon']
 function list(state){
  const gear=Game.gear.map(([i,,,name])=>['gear',i,name])
  const food=Game.recipes.map(([name],i)=>['cook',i,name]).filter(([,i])=>Game.recipeVisible(state,Game.recipes[i][1]))
  food.splice(1,0,...Game.rations.map(([name],i)=>['pack',i,'携行食・'+name]).filter(([,i])=>Game.recipeVisible(state,Game.rations[i][1])))
  const stock=[
   [['mixed',0,'木と石を集める'],['wood',0,'木材を集める'],['stone',0,'自然石を拾う'],['bamboo',0,Game.countries[state.map].material+'を採る'],...[...Game.maps[state.map][4].slice(0,2),'魚を釣る','狩りに行く'].map((name,i)=>['get',i,name]),['drift',0,'岸で流木を拾う'],['worms',0,'ミミズを掘る'],...Game.inSeason(state).map(i=>['forage',i,Game.foods[i]])],
   [...food,['tidy',0,'食後の片付け']],
   [...(state.map===1?[]:[['fetch',0,'川で水くみ']]),['fetch',1,'池で水くみ'],['boil',0,'水を煮沸'],['drink',0,'水を飲む'],['kindle',0,'薪を割る'],['heat',0,'火を起こす'],['outFire',0,'消火する'],...(state.map===1?[]:[['pipe',0,'川の水車'],['pipe',1,'川の風車']]),['pipe',2,'池の風車']],
   [...gear.filter(g=>g[1]<9),...Game.builds.map(([name],i)=>['build',i,i===0&&state.bare?(Game.hasTent(state)?'防水屋根の強化':'シェルター'):name]),...gear.filter(g=>g[1]>=9),...(state.site?.loft?[['ladder',0,'大岩のはしご']]:[])],
   [['rest',0,'休憩する'],['sleep',0,'夜に眠る'],['wash',0,'顔を洗う'],['rinse',0,'道具を洗う'],['study',2,'釣りを学ぶ'],['study',3,'狩猟を学ぶ'],['tidy',0,'食後の片付け']]
  ]
  return stock
 }
 const time=t=>(1+Math.floor(t/4))+'日目 '+Game.periods[t%4]
 const label=(a,i)=>a==='forage'?Game.foods[i]:a==='pack'?Game.rations[i][0]:a==='moment'?Memories.jobs(s)[i].name:a==='cook'?Game.recipes[i][0]:list(s).flat().find(([op,n])=>a===op&&i===n)?.[2]||'未対応の行動'
 function reason(p,a,i){
  if(p.end)return '体力が尽きます'
  if(Skills.blocked(p,a,i))return '雨のため屋外の行動は休止'
  if(a==='study')return Skills.raining(p)?'最高レベルです':'雨の日に基地で学習'
  if(Game.needsBoat(p,a,i))return p.wood<4?'ボートが必要です。流木を拾い、道具で製作':'ボートが必要です。道具で製作'
  if(a==='gear'&&i===9&&!p.bag.includes(9)&&p.wood<4)return '木材4本が必要です。流木を拾うか自由探索へ'
  if(p.turn%4===3&&['mixed','wood','drift','bamboo','stone','get','forage','worms','fetch','build','rest','pipe'].includes(a))return '夜です。「暮らし」で睡眠を先に追加'
  if(a==='forage')return Game.seasonFor(i,p)+'が採り頃です'
  if(a==='moment')return Memories.jobs(p)[i]?.err||''
  if(a==='cook')return Game.dish(p,i).err
  if(a==='pack')return Game.ration(p,i).err
  if(a==='sleep')return '夜に実行できます'
  if(a==='heat')return Game.hearth(p).reason
  if(a==='gear')return p.bag.includes(i)?'すでに製作済み':'材料不足'
  if(a==='build')return p.built.includes(i)?'建設済み':p.bare&&i&&!p.built.includes(0)?'先にシェルターが必要':'木材不足'
  if((a==='get'&&i===2||a==='fetch'&&!i)&&Game.hazard(p).river)return '川が増水中'
  if(a==='get'&&i===2&&!p.worms)return 'エサ不足。先にミミズを掘ろう'
  if(a==='boil')return !p.raw?'未処理の水が必要':p.water>=10?'飲み水が満杯':'薪不足または荒天'
  if(a==='fetch')return p.fetched?'この時間帯は取水済み':'タンクを確認'
  if(a==='tidy')return '食べ残しなし'
  return '必要な材料や使用条件を確認'
 }
 function simulate(){
  const p=structuredClone({...s,sandbox:undefined})
  let blocked=false
  const rows=s.queue.map(([a,i])=>{
   const name=label(a,i)+' '+Game.distanceLabel(p,a,i)
   if(blocked)return {name,at:'保留'}
   const at=time(p.turn),old=p.turn,forecast=Game.weather(p),hp=p.hp
   if(!Game.act(p,a,i)){
    blocked=true;return {name,at,error:reason(p,a,i)}
   }
   return {name,at,instant:old===p.turn,bite:p.lastSnack,forecast,health:p.hp-hp}
  })
  return {rows,p,blocked}
 }
 const button=(id,name,k='',disabled=false)=>'<button data-plan="'+id+'" data-index="'+k+'" '+(disabled?'disabled':'')+'>'+name+'</button>'
 function open(scroll=false,problem=''){
  if(running||!s||s.end)return
  s.queue??=[]
  const m=$('#modal'),offset=$('#itinerary')?.scrollTop||0
  popup='planner'
  const {rows,p,blocked}=simulate()
  const available=list(p)[category]
  m.innerHTML=`<section id="planner">
   <header><b>${icon('calendar',25)}行動予約</b>
    ${world?'<button class="planWatch" aria-pressed="'+watchOn+'">'+icon(watchOn?'eye':'off',18)+(watchOn?'行動を眺める':'演出なし')+'</button>':''}
    ${btn('close','閉じる','x')}</header>
   <div class="planGrid"><section>
    <nav>${groups.map((n,i)=>button('tab',icon(tabIcons[i],19)+'<span>'+n+'</span>',i)).join('')}</nav>
    <div id="choices">${available.map(([a,k,n],i)=>{
     let note=Game.distanceLabel(p,a,k)
     if(a==='forage')note=Field.habitatNames[k]+' ・ '+Game.patch(p,k).distance+'m'
     if(a==='get')note=Game.maps[s.map][4][k]
     if(a==='worms')note=Pictos.amount('worm','+'+Game.baitYield(p))
     if(a==='get'&&k===2)note+=Pictos.amount('worm','−1',!p.worms)
     if(a==='drift')note=Pictos.amount('wood','+4')
     if(a==='get'&&k>=2)note+=' ・ '+Skills.chance(p,k)+'%'
     if(a==='study')note=Skills.raining(p)?'Lv.'+Skills.level(p,k)+' ・ ＋'+Skills.studyXP+' XP':'雨の日のみ'
     if(Game.needsBoat(p,a,k))note='対岸・ボートが必要'
     if(Skills.blocked(p,a,k))note='雨天休止'
     if(a==='gear'){const [,wood,rock]=Game.gear.find(([id])=>id===k);note=Pictos.amount('wood',wood,p.wood<wood)+(rock?Pictos.amount('stone',rock,p.stone<rock):'')}
     if(a==='build')note=Pictos.amount('wood',Game.cost(p,k),p.wood<Game.cost(p,k))
     if(a==='cook'||a==='pack'){
      const needs=(a==='pack'?Game.rations:Game.recipes)[k][1]
      note=Object.entries(needs).map(([id,v])=>Pictos.amount(Pictos.foods[id],v,p.food[id]<v)).join('')
      if(a==='pack'){
       const {gain,fuel}=Game.ration(p,k)
       note+=(fuel?Pictos.amount('wood',fuel,p.wood<fuel):'')+' '+Pictos.amount('food','+'+gain)
      }
     }
     return button('plus',Pictos.art(Pictos.action(a,k),24)+'<span>'+n+(note?'<small>'+note+'</small>':'')+'</span>',i)
    }).join('')}</div>
   </section><section>
    <div class="queueHead"><b>実行順　${rows.length}件</b>${rows.length?button('clear','全て外す'):button('example','おまかせ')}</div>
    <div id="itinerary">${rows.map(({name,at,error,instant,bite,forecast,health},k)=>`
     <div class="job ${error?'blocked':''}"><em>${k+1}</em><div><small>${at}${instant?' ・ '+icon('rotate',13):forecast?' ・ '+icon(['sun','cloud',s.map===2?'snow':'rain','wind','storm'][forecast.w],14)+' '+forecast.temp+'°':''}${health?'　'+icon('heart',13)+Game.sign(health):''}</small><b>${name}</b>${bite?'<small>自動で'+Game.rations[bite.i][0]+'を食べる ＋'+bite.gain+'</small>':''}${error?'<small class="missing">'+error+'</small>':''}</div>
     ${button('up','↑',k,!k)}${button('down','↓',k,k===rows.length-1)}${button('remove','×',k)}</div>`).join('')||'<p>行動を選ぶとここに追加されます。同じ行動を何度でも予約できます。</p>'}</div>
    <div id="projection"><b>${blocked?'停止時の予測':p.end==='lost'?'体力が尽きる見込み':'終了予測'}　${time(p.turn)}</b><br>${Pictos.vitals(p)}<br>${Pictos.supplies(p)}${Pictos.amount('water',p.water+'L')}${Pictos.amount('pack',Game.portions(p))}${Pictos.amount('worm',p.worms||0)}</div>
   </section></div>
   <div class="planFoot"><p class="${blocked?'missing':''}">${problem||(blocked?'実行できない行動の直前で停止します。':'予約は自動保存されます。実行中も中断できます。')}</p>
    ${button('run',rows[0]?.error?'先頭の行動を確認':icon('play',17)+' 実行','',!rows.length||!!rows[0].error)}</div>
  </section>`
  m.querySelectorAll('[data-plan=tab]').forEach((b,i)=>{
   b.setAttribute('aria-pressed',i===category);b.title=groups[i];b.setAttribute('aria-label',groups[i])
  })
  for(const b of m.querySelectorAll('[data-plan=plus]'))b.title=available[b.dataset.index][2]+'を予約'
  const q=$('#itinerary')
  if(!m.open)m.showModal()
  const watch=m.querySelector('.planWatch')
  if(watch)watch.onclick=()=>{
   $('#tools [data-a=watchToggle]').click()
   watch.setAttribute('aria-pressed',watchOn)
   watch.innerHTML=icon(watchOn?'eye':'off',18)+(watchOn?'行動を眺める':'演出なし')
  }
  q.scrollTop=scroll?q.scrollHeight:offset
  for(const el of m.querySelectorAll('[data-plan]'))el.onclick=()=>{
   const k=+el.dataset.index,id=el.dataset.plan
   if(id==='run')return run()
   if(id==='tab'){category=k;open();return}
   if(id==='plus')s.queue.push(available[k].slice(0,2))
   if(id==='remove')s.queue.splice(k,1)
   if(id==='up'||id==='down'){
    const to=k+(id==='up'?-1:1)
    s.queue.splice(to,0,s.queue.splice(k,1)[0])
   }
   if(id==='clear')s.queue=[]
   if(id==='example'){
    s.queue=Autonomy.day(s).jobs
   }
   save();updateCount();open(id==='plus')
   if(id==='up'||id==='down')$('#itinerary').children[k+(id==='up'?-1:1)]?.scrollIntoView({block:'nearest'})
  }
 }
 function updateCount(){
  const el=$('#reserved');if(el)el.textContent=s?.queue?.length?' '+s.queue.length:''
  if(running)status.querySelector('b').textContent=completed+' / '+(completed+s.queue.length)+'　'+now
  Life.render()
 }
 function change(jobs,remove){
  if(!s||s.end)return
  if(remove!==undefined)s.queue.splice(remove,1)
  else s.queue.push(...jobs)
  save();updateCount()
 }
 function schedule(){
  if(!running)return
  clearTimeout(timer)
  if(s.end){stop();return}
  const due=CampTime.now()+(watchOn&&world?530:1300)
  function wait(){
   if(!running)return
   if(CampTime.now()>=due)step()
   else timer=setTimeout(wait,50)
  }
  wait()
 }
 function step(){
  if(!running)return
  if(document.hidden||Tempo.paused){timer=setTimeout(step,150);return}
  if(!s.queue.length){stop();notice('予約した行動が完了しました。');return}
  const [a,i,target]=s.queue[0]
  now=label(a,i)
  if(!perform(a,i,true,target)){
   stop();open(false,'「'+now+'」の前で停止しました。'+reason(s,a,i))
  }else{completed++;updateCount()}
 }
 function run(){
  if(!s.queue?.length||running||s.end)return
  closeMenu();running=true;completed=0
  document.body.classList.add('autoPlay')
  status=document.createElement('div');status.id='autoStatus'
  status.innerHTML='<b></b><button>中断・編集</button>'
  const panel=document.createElement('div')
  panel.id='autoPanel';panel.append(status);document.body.append(panel)
  status.querySelector('button').onclick=()=>{
   stop()
   $('#skipWatch')?.click()
   if(!s.end)open(false,'実行済みの行動は記録しました。残りの予約を編集できます。')
  }
  step()
 }
 function stop(){
  running=false;clearTimeout(timer);$('#autoPanel')?.remove();document.body.classList.remove('autoPlay')
  Life.close();Life.render()
 }
 return {open,schedule,run,label,simulate,reason,change,list,get running(){return running}}
})()
