// Live controls use the planner's queue. A preview never mutates the current camp.
const Life=(()=>{
 const groups=['採集','食事','水と火','建築','暮らし']
 const groupIcons=['tree','cook','drop','hammer','moon']

 const actionIcon=([a,i],n=19)=>Pictos.job(a,i,n)
 const copy=p=>structuredClone({...p,sandbox:undefined})
 function can(p,[a,i]){return Game.act(copy(p),a,i)}
 function meals(p){
  const ready=Game.mealChoices(p).filter(i=>!Game.eating(p,i).err).map(i=>['eat',i])
  const cook=Game.recipes.map((_,i)=>['cook',i]).filter(([,i])=>!Game.dish(p,i).err)
   .sort((a,b)=>score(b[1])-score(a[1]))
  return [...ready,...cook]
  function score(i){
   const d=Game.dish(p,i)
   return Math.min(100-p.full,d.gain)-d.stress*1.2+(p.goal===i?20:0)-d.liquid*3
  }
 }
 function water(p){
  const sources=[['fetch',0],['fetch',1]].filter(([,i])=>Number.isFinite(Game.waterDist(p,i)))
  sources.sort((a,b)=>Number(Game.needsBoat(p,...a))-Number(Game.needsBoat(p,...b))||Game.waterDist(p,a[1])-Game.waterDist(p,b[1]))
  const light=p.raw&&p.water<10&&!p.heat
  const next=light&&Game.hearth(p).reason==='自然石不足'?'mixed':light?'heat':'boil'
  return [['drink',0],[next,0],...sources]
 }
 let card,anchor,origin,down,pressed,watcher,touched=-1,pinning=false,openedAt=0
 function close(){
  watcher?.disconnect();watcher=null;pressed=null
  if(card&&touched>=0)glow(-1)
  card?.remove();card=null;anchor=null;touched=-1;pinning=false
 }
 // Light up the thing the card belongs to. A paused work view needs a nudge
 // to draw it.
 function glow(index){
  world?.buildView?.glow?.(index)
  const stage=Journey.current?.stage
  if(stage)stage.dirty=true
 }
 function fit(){
  if(!card)return
  const {width}=card.getBoundingClientRect(),[x,y]=origin
  const css=getComputedStyle(document.documentElement)
  const edge=side=>9+(parseFloat(css.getPropertyValue('--safe-'+side))||0)
  const minX=edge('left'),maxX=innerWidth-edge('right')-width
  const minY=edge('top'),bottom=innerHeight-edge('bottom')
  function place(left,top){
   card.style.left=Math.max(minX,Math.min(left,maxX))+'px'
   card.style.top=Math.max(minY,Math.min(top,bottom-card.offsetHeight))+'px'
  }
  const dock=$('#campControls')?.getBoundingClientRect()
  const floor=dock?.height&&dock.top>minY+218?dock.top-8:bottom
  // Keep the clock and portrait above the card on short, narrow phones.
  const head=$('#ui .profile')?.getBoundingClientRect()
  const ceiling=innerHeight>innerWidth&&head?.height?Math.max(minY,Math.min(head.bottom+8,floor-270)):minY
  if(card.classList.contains('touchCard')){
   // Beside the thing on a wide screen, else above or below it, whichever
   // side has the room, so that what was touched stays in view.
   card.style.maxHeight=''
   if(innerWidth<=720){
    const base=document.querySelector('.watchDeck')?.getBoundingClientRect().top-8||floor
    const below=base-(y+34),above=y-40-minY,low=below>=above
    card.style.maxHeight=Math.round(Math.max(250,low?below:above))+'px'
    card.dataset.side=low?'below':'above'
    card.style.setProperty('--tip',Math.max(18,Math.min(width-18,x-Math.max(minX,Math.min(x-width/2,maxX))))+'px')
    return place(x-width/2,low?y+34:y-40-card.offsetHeight)
   }
   delete card.dataset.side
   const left=x+14<=maxX?x+14:x-width-14>=minX?x-width-14:(minX+maxX)/2
   return place(left,y-62)
  }
  if(anchor?.closest('#campControls')){
   card.style.setProperty('--life-room',floor-ceiling+'px')
   const center=anchor.matches('#nextIdea')?anchor.getBoundingClientRect():dock
   return place((center.left+center.right-width)/2,floor-card.offsetHeight)
  }
  if(card.classList.contains('contextCard')){
   // Keep the tapped object (or its meter) in sight. On a narrow phone,
   // shrink only the list; its heading and category bar remain reachable.
   const rect=anchor?.isConnected?anchor.getBoundingClientRect():{left:x,right:x,top:y,bottom:y}
   const panel=anchor?.closest('.status')?.getBoundingClientRect()
   const left=rect.left-width-14,right=panel&&panel.right+10<=maxX?panel.right+10:rect.right+14
   if(right<=maxX||left>=minX){
    card.style.setProperty('--life-room',floor-minY+'px')
    return place(right<=maxX?right:left,Math.min(floor-card.offsetHeight,rect.top-42))
   }
   const below=floor-rect.bottom-16,above=rect.top-ceiling-16
   const room=Math.max(above,below)
   card.style.setProperty('--life-room',Math.max(224,room)+'px')
   const top=below>=above?rect.bottom+16:rect.top-card.offsetHeight-16
   return place((rect.left+rect.right-width)/2,Math.max(ceiling,Math.min(top,floor-card.offsetHeight)))
  }
  const left=x+14<=maxX?x+14:x-width-14>=minX?x-width-14:(minX+maxX)/2
  place(left,y-62)
 }
 function popupAt(at,title,extra=''){
  close()
  anchor=at instanceof Element?at:null
  if(anchor){
   const r=anchor.getBoundingClientRect();origin=[r.right,r.top+r.height/2]
  }else origin=at
  card=document.createElement('section');card.id='lifeCard';card.className='glass'
  card.dataset.born=openedAt=performance.now()
  card.setAttribute('role','dialog')
  card.setAttribute('aria-label',title)
  card.innerHTML='<header><b></b><button class="lifeClose" aria-label="閉じる">'+icon('x',17)+'</button></header>'+extra
  card.querySelector('b').textContent=title
  card.querySelector('.lifeClose').onclick=close
  document.body.append(card)
 }
 function projected(){
  const {p,blocked}=Planner.simulate()
  if(blocked||p.end){
   close()
   notice(blocked?'先に実行できない予約を見直してください。':'ここで冒険が終了します。')
   return
  }
  return p
 }
 // Idle camp taps are orders. Leave an existing itinerary in its current
 // state so editing a saved plan never starts the day's work by accident.
 const reserving=()=>Planner.running||!!s.queue?.length
 // While the camper is at work, an order waits for the work in hand.
 const working=()=>Planner.running||!!Journey.current
 const mode=()=>working()?'今の行動のあと':reserving()?'予約に追加':Tempo.paused?'再生時に開始':'すぐに実行'
 function order(jobs){
  const start=!reserving()&&!working(),after=working()
  close()
  if(after)Planner.reserve(jobs)
  else{Planner.change(jobs);if(start)Planner.run()}
 }
 function pick(entry,target){
  if(entry.page)return page(entry)
  close()
  if(entry.run)entry.run()
  else if(entry.jobs)order(entry.jobs.map((j,k)=>target!=null&&k===entry.jobs.length-1?[...j,target]:j))
 }
 // The star turns the card into a place to pin shortcuts: a tap then pins or
 // unpins that choice instead of ordering it.
 function setPinning(on){
  pinning=on
  if(!card)return
  card.classList.toggle('pinning',on)
  card.querySelector('.pinMode')?.setAttribute('aria-pressed',on)
  for(const b of card.querySelectorAll('.touchTile')){
   if(on){b.dataset.off=b.disabled?'1':'';b.disabled=!b.dataset.pin}
   else if(b.dataset.off!=null)b.disabled=b.dataset.off==='1'
  }
  let tip=card.querySelector('.pinTip')
  if(on&&!tip){tip=document.createElement('p');tip.className='pinTip';tip.textContent='ショートカットに入れる行動を選ぶ';card.querySelector('header').after(tip)}
  if(!on)tip?.remove()
  fit()
 }
 function head(extra=''){
  const header=card.querySelector('header'),title=header.querySelector('b')
  title.insertAdjacentHTML('afterend','<span class="thingState">'+extra+'</span><span class="whenMode'+(working()||reserving()?' later':Tempo.paused?'':' now')+'">'+mode()+'</span><button type="button" class="pinMode" aria-pressed="false" title="ショートカットに登録" aria-label="ショートカットに登録">'+icon('star',18)+'</button>')
  header.querySelector('.pinMode').onclick=()=>setPinning(!pinning)
 }
 function fill(parts,p,target){
  const body=card.querySelector('.touchBody');body.textContent=''
  for(const part of parts){
   if(part.html){body.insertAdjacentHTML('beforeend',part.html);continue}
   if(!part.list.length&&!part.title)continue
   if(part.title&&(parts.filter(q=>!q.html).length>1||!part.list.length))body.insertAdjacentHTML('beforeend','<h4>'+icon(part.title[0],16)+part.title[1]+'</h4>')
   if(part.note)body.insertAdjacentHTML('beforeend','<p class="touchNote">'+part.note+'</p>')
   const grid=document.createElement('div');grid.className='lifeGrid '+(part.kind==='dishes'?'dishGrid':'jobGrid')
   for(const entry of part.list)grid.append(TouchMenu.tile(entry,p,{mode:mode(),act:e=>pick(e,target)}))
   body.append(grid)
  }
  fit()
 }
 let shown=null
 function page(entry){
  const {p,target}=shown
  fill(TouchMenu.pages(p,entry.page),p,target)
  const back=document.createElement('button')
  back.type='button';back.className='touchBack';back.innerHTML=icon('back',16)+'もどる'
  back.onclick=()=>fill(shown.parts,p,target)
  card.querySelector('.touchBody').append(back)
  if(pinning)setPinning(true)
  fit()
 }
 // The card of what is wrong (signs.js): the reasons, and what helps.
 function care(at,title,list){
  const p=projected()
  if(!p)return
  const parts=list(p).flatMap(e=>[{kind:'jobs',title:e.title,note:e.note,list:TouchMenu.helps(p,e.jobs,working()?[]:e.links)},...(e.html?[{html:e.html}]:[])])
  if(!parts.length)return notice('予約が終わるころには落ち着いています')
  popupAt(at,title,'<div class="touchBody"></div>')
  card.classList.add('touchCard');card.dataset.kind='care'
  head()
  shown={p,parts}
  fill(parts,p)
 }
 // The card of one thing in the camp.
 // A tap on a stock pile offers to put it out of sight. The stock stays; the
 // 並べ替え screen brings the pile back (Dec 31, user's ask).
 function pile(at,kind){
  const name=kind==='wood'?'積んだ木材':'積んだ石'
  popupAt(at,name,'<div class="touchBody pileBody"><p>見えなくしても、在庫の数はそのままです。並べ替えの画面からまた出せます。</p><button class="lifeChoice" data-pile="hide">見えなくする</button></div>')
  card.classList.add('touchCard')
  card.querySelector('[data-pile]').onclick=()=>{
   s.hidePiles={...s.hidePiles,[kind]:true};close();save();hud();world?.piles?.()
   notice(name+'を見えなくしました')
  }
  fit()
 }
 function thing(at,piece,index){
  const p=projected()
  if(!p)return
  const {state,parts,kind}=TouchMenu.sections(p,piece,index,working())
  popupAt(at,Layout.label(piece),'<div class="touchBody"></div>')
  card.classList.add('touchCard');card.dataset.kind=kind
  head(state)
  shown={p,parts,target:index}
  fill(parts,p,index)
  touched=index;glow(index)
 }
 function choice(group,job,p,target){
  const [a,i]=job,valid=can(p,job)
  const button=document.createElement('button')
  button.className='lifeChoice'
  button.dataset.job=a;button.dataset.index=i
  const name=a==='heat'?Planner.heatName(p):Planner.label(a,i,p)
  button.innerHTML='<i>'+actionIcon(job,25)+'</i><span><b>'+name+'</b></span>'
  if(!valid){
   button.disabled=true
   button.title=Planner.reason(p,a,i)
   const small=document.createElement('small')
   small.textContent=Game.needsBoat(p,a,i)?'要ボート':button.title;button.lastChild.append(small)
  }else{
   const estimate=Game.estimate(p,a,i),distance=!estimate.meters&&Game.distanceLabel(p,a,i)
   if(a==='get'&&i<2||a==='quick'){
    const small=document.createElement('small')
    small.innerHTML=a==='quick'?smallHaul(p,i):Object.entries(Game.sources(p)[i]).map(([id,n])=>Pictos.amount(Pictos.foods[id],'+'+n)).join('')
    button.lastChild.append(small)
   }else if(a==='tidy'||a==='wash'){
    const small=document.createElement('small')
    small.innerHTML=Pictos.amount(a==='tidy'&&Game.dishWater(p)||'water','−1L');button.lastChild.append(small)
   }else if(a==='heat'){
    const small=document.createElement('small')
    small.innerHTML=Planner.heatCost(p);button.lastChild.append(small)
   }else if(a==='study'){
    const small=document.createElement('small'),next=Skills.preview(p,i)
    small.textContent='＋'+next.gain+' XP ・ '+next.text
    button.lastChild.append(small)
   }else if(distance){
    const small=document.createElement('small')
    small.textContent=distance;button.lastChild.append(small)
   }
   button.lastChild.insertAdjacentHTML('beforeend',actionImpact(estimate,true))
   const amounts=Array.from(button.querySelectorAll('.resourceMark'),el=>el.title)
   button.setAttribute('aria-label',[name,...amounts,button.querySelector('.actionImpact').title].join('　'))
   button.setAttribute('aria-describedby','lifeMode')
   button.onclick=()=>order([target==null?[a,i]:[a,i,target]])
  }
  group.append(button)
 }
 function updateMode(){
  const badge=card?.querySelector('.lifeMode')
  if(!badge)return
  badge.dataset.mode=working()||reserving()?'plus':Tempo.paused?'pause':'play'
  badge.innerHTML=icon(badge.dataset.mode,15)+mode()
 }
 window.addEventListener('tempochange',updateMode)
 function options(context,tab){
  const {at,title,p,list}=context
  const jobs=tab==null?context.jobs:list[tab],target=tab==null?context.target:null
  const keyboard=document.activeElement?.matches(':focus-visible')
  popupAt(at,tab==null?title:groups[tab],'<div class="lifeGrid" id="lifeChoices"></div><div class="lifeLinks"></div><nav></nav>')
  card.classList.add('contextCard')
  const header=card.querySelector('header')
  header.querySelector('b').insertAdjacentHTML('afterend','<span class="lifeMode" id="lifeMode" role="status"></span>')
  updateMode()
  if(tab!=null){
   const back=document.createElement('button')
   back.className='lifeBack';back.setAttribute('aria-label','元の候補に戻る')
   back.innerHTML=icon('back',19);back.onclick=()=>options(context)
   header.prepend(back)
  }
  const grid=card.querySelector('.lifeGrid')
  const local=jobs.filter(job=>!Game.needsBoat(p,...job))
  const across=jobs.filter(job=>Game.needsBoat(p,...job))
  const showLocal=()=>{
   for(const job of local)if(!across.length||job[0]!=='drift'||p.wood>=4)choice(grid,job,p,target)
  }
  const west=Game.needsBoat(p,'wood',0)
  if(!west)showLocal()
  if(across.length){
   const tip=document.createElement('div')
   tip.className='lifeBoat';tip.textContent=p.wood<4?'対岸へはボートが必要。流木から木材4本を集めよう。':'対岸へ渡るにはボートが必要です。'
   grid.append(tip)
   if(p.wood>=4)choice(grid,['gear',9],p)
   else choice(grid,['drift',0],p)
   if(p.wood<4&&world&&!working()&&!Skills.raining(s)){
    const explore=document.createElement('button')
    explore.className='lifeChoice';explore.innerHTML=icon('tree',18)+'自由探索へ'
    explore.onclick=()=>{close();world.explore()}
    grid.append(explore)
   }
  }
  if(west)showLocal()
  if(tab!=null)for(const job of across)choice(grid,job,p,target)
  // In the full catalogue, keep all disabled actions and their reasons
  // available below the choices this camper can actually use.
  if(tab!=null)grid.append(...grid.querySelectorAll('button:disabled'))
  const links=card.querySelector('.lifeLinks')
  const more=document.createElement('button')
  more.setAttribute('aria-controls',grid.id)
  more.className='lifeMore';links.append(more)
  function updateScroll(){
   if(!grid.isConnected)return
   const remaining=grid.scrollHeight-grid.clientHeight
   const state=remaining<3?'none':grid.scrollTop>=remaining-2?'up':'down'
   if(more.dataset.direction===state)return
   more.dataset.direction=state
   more.hidden=state==='none'
   more.innerHTML=icon(state==='up'?'up':'down',16)+(state==='up'?'先頭に戻る':'ほかの行動')
  }
  more.onclick=()=>{
   if(more.dataset.direction==='up'){grid.scrollTop=0;return}
   const {bottom,top}=grid.getBoundingClientRect()
   const next=Array.from(grid.children).find(el=>el.getBoundingClientRect().bottom>bottom+1)
   const delta=next?.getBoundingClientRect().top-top
   grid.scrollTop+=delta>0?delta:grid.clientHeight
  }
  grid.onscroll=updateScroll
  if(target!=null){
   const edit=document.createElement('button')
   edit.className='lifeEdit';edit.innerHTML=icon('plan',18)+'配置を編集'
   edit.onclick=()=>{close();startEditor({index:target})}
   links.append(edit)
  }
  const nav=card.querySelector('nav')
  nav.setAttribute('aria-label','行動の種類')
  for(let k=0;k<groups.length;k++){
   const b=document.createElement('button')
   b.setAttribute('aria-label',groups[k]);b.title=groups[k]
   b.setAttribute('aria-pressed',k===tab)
   b.innerHTML=icon(groupIcons[k],20)+'<span>'+groups[k]+'</span>'
   b.onclick=()=>options(context,k===tab?undefined:k)
   nav.append(b)
  }
  fit()
  updateScroll()
  fit()
  // Translation and device rotation may reflow the list after opening.
  // Defer writes so a shorter list can release the "more" row safely.
  watcher=new ResizeObserver(()=>requestAnimationFrame(()=>{
   if(grid.isConnected){updateScroll();fit()}
  }))
  watcher.observe(grid)
  if(keyboard)grid.querySelector('button:enabled')?.focus({preventScroll:true})
 }
 function needs(p,key){
  const eat=meals(p).slice(0,3),drink=water(p),night=p.turn%4===3
  const pack=Game.rations.map((_,k)=>['pack',k]).filter(([,k])=>!Game.ration(p,k).err)
  const rest=[night?'sleep':'rest',0],wood=['wood',0],food=['get',0]
  const fire=[]
  if(!p.heat&&['満腹度','desk','kitchen','chair','shelf'].includes(key)){
   const meal=key!=='shelf'&&Game.recipes.some((recipe,i)=>recipe[4]&&Planner.needsFire(Game.dish(p,i).err))
   const batch=key!=='chair'&&Game.rations.some((recipe,i)=>recipe[4]&&Planner.needsFire(Game.ration(p,i).err))
   if(meal||batch){
    const reason=Game.hearth(p).reason
    fire.push(['heat',0])
    if(reason==='自然石不足')fire.push(['mixed',0])
    if(reason==='木材不足')fire.push(wood)
   }
  }
  const pail=RainBucket.amount(p)?[['pour',0]]:[]
  const tidy=Game.flies(p)?[['tidy',Game.stale(p).length?1:0]]:[],upkeep=Neglect.dust(p).loss?[['care',0]]:[]
  const clean=[...tidy,['wash',0],...drink.slice(2).map(([,i])=>['bathe',i])]
  const care=p.meds&&(p.unwell||p.bruisedUntil>p.turn||p.hp<100)?[['med',0]]:[]
  const hot=[...drink,...clean,['gear',8],['build',3]]
  const cold=[['heat',0],['kindle',0],['build',2],['gear',1],['mixed',0]]
  const supply=[food,['get',1],['worms',0],['get',2],['get',3]]
  // A short berry job can be farther away than a regular food patch.
  // Lead with a ready meal, then the quickest way to get ingredients.
  const gathering=[]
  if(key==='満腹度'||key==='self'){
   const trips=supply.slice(0,2)
   if(!Game.quickReason(p,4))trips.push(['quick',4])
   gathering.push(...trips.map(job=>({job,time:Game.timing(p,...job).minutes}))
    .sort((a,b)=>a.time-b.time).map(e=>e.job))
  }
  const actions={
   '体力':[rest,...care,...eat,...drink.slice(0,2),food],
   '清潔':[...clean,...upkeep,...drink.slice(1),...care,rest],
   '満腹度':[...eat,...fire,...pack,...gathering,...supply.slice(2)],
   '水分':[...drink.slice(0,2),...pail,...drink.slice(2),wood],
   '暑さ':hot,'寒さ':cold,'満足度':[...tidy,...upkeep,rest,['wash',0],['rinse',0],...eat],
   'コバエ':[...(tidy.length?tidy:[['tidy',0]]),...drink],
   ground:[['mixed',0],wood,['stone',0],['bamboo',0],...supply,['drift',0],['sand',0],...(Game.roadside(p)?[['roadside',0]]:[]),...drink.slice(2)],
   desk:[...eat,...fire,...pack,['drink',0],['tidy',0],['study',6],...supply],kitchen:[...eat,...fire,...pack,['boil',0],['tidy',0],['study',6],...supply],
   shelf:[...pack,...fire,...supply,['tidy',0]],work:Planner.list(p)[3],// The tank (Dec 30): hand washing, dishes, laundry, tools, drinking, fetching
   // water and boiling it, all from one tap.
   tank:[['wash',0],['tidy',0],['launder',0],['rinse',0],...pail,...drink],bucket:[...pail,...drink],
   wash:[['tidy',0],...clean,['launder',0],['rinse',0],...drink],heater:[['heat',0],['outFire',0],['kindle',0],['boil',0],...eat,...pack],
   bed:[rest,['gear',1],['build',4]],chair:[rest,...eat,...fire,['drink',0],['tidy',0]],rack:[rest,['kindle',0],['heat',0]],
   self:[rest,...care,...eat.slice(0,1),...pack,...drink.slice(0,2),...clean,['heat',0],['mixed',0],food]
  }
  if(key==='self'){
   const {need,condition}=Thought.read(p)
   const lead={drink:'水分',eat:'満腹度',rest:'体力',relax:'満足度',cool:'暑さ',warm:'寒さ',dry:'寒さ',wash:'清潔',flies:'コバエ'}[need]
   const first=need==='hobby'?Hobby.wishes(p).map(w=>w.job):condition==='good'?[]:lead?actions[lead]:care
   return [...first,...actions.self]
  }
  return actions[key]||actions.self
 }
 function quick(at,key='self',title='行動',target){
  const p=projected()
  if(!p)return
  // A single action can address multiple needs. Keep its first position.
  const jobs=Array.from(new Map(needs(p,key).map(j=>[j[0]+'.'+j[1],j])).values())
  const available=jobs.filter(j=>can(p,j)||Game.needsBoat(p,...j))
  const rest=p.turn%4===3?'sleep':'rest'
  const choices=available.length?available:[[rest,0],...jobs.filter(([a])=>a!==rest).slice(0,2)]
  options({at,title,jobs:choices,p,target,list:Planner.list(p)})
 }
 function autopilot(at){
  const projectedState=projected()
  if(!projectedState)return
  const {jobs,p,complete}=Autonomy.day(projectedState)
  if(!jobs.length){notice('体調や残りの食料を確認してください');return}
  const label=complete?'翌朝の予測':'終了時の予測'
  const policies=[['none','指定なし'],['wood','木材'],['stone','石'],['sand','砂'],['food','食材'],['refresh','リフレッシュ'],...(Hobby.of(s)?[['hobby','趣味']]:[]),...(s.wish?[['goal','目標の家具']]:[])],chosen=s.autoPolicy||'none'
  popupAt(at,'朝までおまかせ','<div class="autoPolicy" role="group" aria-label="方針"><small>方針</small>'+policies.map(([k,n])=>'<button data-policy="'+k+'" aria-pressed="'+(k===chosen)+'">'+n+'</button>').join('')+'</div>'+(s.autoPolicy==='goal'&&!Planner.running?BuildGoal.plan():'')+'<div class="dayList"></div><div class="dayResult"></div><button class="startDay"></button>')
  for(const b of card.querySelectorAll('[data-policy]'))b.onclick=e=>{
   e.stopPropagation()
   s.autoPolicy=b.dataset.policy==='none'?undefined:b.dataset.policy
   save();autopilot(at)
  }
  const keep=card.querySelector('[data-goal-run]')
  if(keep)keep.onclick=()=>BuildGoal.start()
  const list=card.querySelector('.dayList'),before=copy(projectedState)
  for(const job of jobs){
   const row=document.createElement('span')
   row.innerHTML=actionIcon(job,16)+'<div>'+Planner.label(job[0],job[1])+actionEstimate(before,...job)+'</div>'
   Game.act(before,...job)
   list.append(row)
  }
  const results=card.querySelector('.dayResult')
  results.innerHTML=label+' '+icon('heart',15)+p.hp+' '+icon('food',15)+p.full+' '+icon('drop',15)+p.hydration+' '+icon(CampIcons.mood(100-p.stress),15)+(100-p.stress)
  const start=card.querySelector('.startDay')
  start.innerHTML=icon('play',17)+(Planner.running?'予約に追加':s.queue.length?'予約の続きに追加して実行':'この予定で実行')
  start.onclick=()=>{
   // The last mark tells hobby.js that the game picked these, not the player.
   close();Planner.change(jobs.map(([a,i,t])=>[a,i,t??null,1]))
   if(!Planner.running)Planner.run()
  }
  fit()
 }
 function pending(at){
  popupAt(at,'予約を取り消す','<div class="lifeGrid"></div>')
  const grid=card.querySelector('.lifeGrid')
  s.queue.forEach((job,k)=>{
   const row=document.createElement('button')
   const label=(k+1)+' '+Planner.label(job[0],job[1])
   row.className='lifeChoice';row.innerHTML=actionIcon(job,17)+label+icon('x',14)
   row.setAttribute('aria-label',label+'を取り消す')
   row.onclick=()=>{close();Planner.change(null,k)}
   grid.append(row)
  })
  fit()
 }
 function render(){
  $('#lifeRail')?.remove()
  ShortcutsUI.render()
  if(!s||s.end||!$('.status'))return
  const rail=document.createElement('section')
  rail.id='lifeRail';rail.className='glass'
  rail.setAttribute('aria-label','行動予約')
  const actions=document.createElement('div')
  actions.className='lifeButtons';rail.append(actions)
  const button=(markup,title,fn,key)=>{
   const b=document.createElement('button')
   b.innerHTML=markup;b.title=title;b.setAttribute('aria-label',title)
   b.dataset.life=key;b.onclick=()=>fn(b);actions.append(b);return b
  }
  const n=s.queue.length,auto=Planner.running
  if(!auto&&!n)return
  if(n&&!auto)button(icon('play',19)+'<span>予約を実行</span>','予約を実行',Planner.run,'play')
  if(n){
   const visible=n>3?2:n
   for(let k=0;k<visible;k++){
    const job=s.queue[k]
    const name=Planner.label(job[0],job[1])
    const pending=button(actionIcon(job)+'<small>'+icon('x',13)+'</small>',name+'を取り消す',()=>Planner.change(null,k),'cancel')
    pending.dataset.job=job[0]
   }
   if(n>visible)button('+'+(n-visible),'残りの予約を確認',auto?pending:()=>Planner.open({pick:0}),'more')
  }
  if(auto)button(CampIcons.icon('plus',20)+(!n?'<span>行動</span>':''),'行動を追加',at=>quick(at),'add')
  if(auto)button(CampIcons.icon('ai',20)+(!n?'<span>おまかせ</span>':''),'朝までおまかせ',autopilot,'auto')
  if(auto){
   const vitals=document.createElement('div')
   vitals.className='lifeVitals';rail.append(vitals)
   for(const [name,mark,value] of [['体力','heart',s.hp],['満腹度','food',s.full],['水分','drop',s.hydration],['満足度',CampIcons.mood(100-s.stress),100-s.stress]]){
    const b=document.createElement('button')
    b.title='行動後の'+name+' '+value+' ・ 行動を予約'
    b.setAttribute('aria-label',b.title)
    b.innerHTML=icon(mark,15)+value
    b.onclick=()=>quick(b,name,name)
    vitals.append(b)
   }
  }
  if(auto)$('#autoPanel').append(rail)
  else document.querySelector('#campDock')?.before(rail)
 }
 function hud(){
  close()
  if(!s||s.end)return
  s.queue??=[]
  for(const el of document.querySelectorAll('.miniBars .bar')){
   const name=el.dataset.need||el.title.split(' ')[0]
   el.setAttribute('role','button');el.tabIndex=0
   el.title+=' ・ 行動を選ぶ'
   el.setAttribute('aria-label',el.title)
   el.onclick=()=>quick(el,name,name)
   el.onkeydown=e=>{if(e.key==='Enter'||e.code==='Space'){e.preventDefault();el.click()}}
  }
  render()
 }
 // Taps work while the camper is busy too: the order then waits its turn.
 function active(){
  return s&&!s.end&&(!Journey.current||Journey.current.stage?.inWorld)&&document.body.matches('.play:not(.editing,.roaming,.quiet,.photoMode,.fireside,.visiting,.grilling,.mapping)')&&!document.querySelector('dialog[open],#field,#craft')
 }
 // The tap that opens a card can be followed by its own click landing on a
 // choice under the finger. Ignore clicks on a card in its first moment.
 document.addEventListener('click',e=>{
  if(!card||!card.contains(e.target))return
  if(card!==pressed&&e.detail&&performance.now()-Number(card.dataset.born)<400){e.preventDefault();e.stopImmediatePropagation();return}
  const tile=pinning&&e.target.closest('.touchTile')
  if(!tile)return
  e.preventDefault();e.stopImmediatePropagation()
  if(tile.dataset.pin)ShortcutsUI.pin(tile.dataset.pin,on=>tile.classList.toggle('pinned',on))
 },true)
 // The tap that puts a card away is spent on that: it must not open the notes
 // of whatever flower happens to grow there as well.
 let dismissed=false
 document.addEventListener('pointerdown',e=>{
  const open=!!card
  if(card&&!card.contains(e.target)&&!e.target.closest('#soundToggle'))close()
  pressed=card?.contains(e.target)?card:null
  dismissed=open
  // A second finger makes it a pinch or a slide, never a tap.
  down=null
  if(e.target.id==='scene'&&e.button===0&&e.isPrimary&&active())down={x:e.clientX,y:e.clientY,id:e.pointerId,at:performance.now(),open}
 },true)
 document.addEventListener('pointercancel',()=>down=null,true)
 // What is under the finger. From far away a fire or a chair is smaller than a
 // fingertip, so a near miss counts as well.
 function under([x,y],finger){
  const hit=(a,b)=>world?.buildView?.pick(a,b,true)??-1
  let index=hit(x,y)
  if(index===-1&&finger)for(const r of [8,15])for(let k=0;k<8&&index===-1;k++)index=hit(x+r*Math.cos(k*Math.PI/4),y+r*Math.sin(k*Math.PI/4))
  return index
 }
 document.addEventListener('pointerup',e=>{
  const start=down;down=null
  if(!start||start.id!==e.pointerId||!active())return
  // Turning the view, a long press and the second tap of a double tap (which
  // brings the view back) never open anything.
  const moved=Math.hypot(start.x-e.clientX,start.y-e.clientY),now=performance.now()
  if(moved>(e.pointerType==='touch'?9:5)||now-start.at>700||start.open&&now-openedAt<420)return
  const at=[e.clientX,e.clientY],busy=working()
  const index=under(at,e.pointerType==='touch')
  if(index===-3||index===-4){if(!start.open)pile(at,index===-3?'wood':'stones');return}
  if(index<0){
   if(index===-2)quick(at)
   // A tap on bare ground closes an open card first, and does nothing while
   // the camper is at work.
   else if(!start.open&&!busy)quick(at,'ground','採集')
   return
  }
  const piece=Layout.initial(s)[index]
  if(!piece)return
  if(piece.type==='farm'||typeof Appliances!=='undefined'&&Appliances.has(piece.type)){
   if(busy)return notice(Layout.label(piece)+'は、今の行動が終わってから使えます')
   if(piece.type==='farm')return FarmUI.open(Layout.initial(s).slice(0,index).filter(p=>p.type==='farm').length)
   return Appliances.open(index)
  }
  thing(at,piece,index)
 })
 document.addEventListener('keydown',e=>{
  if(!card)return
  if(e.key==='Escape'){
   e.preventDefault();e.stopImmediatePropagation()
   if(pinning)return setPinning(false)
   const el=anchor;close();el?.focus()
  }else if(e.code==='Space'&&card.contains(e.target))e.stopImmediatePropagation()
 },true)
 window.addEventListener('resize',fit)
 window.addEventListener('yaeiviewport',fit)
 return {hud,render,close,autopilot,quick,care,order,projected,get dismissed(){return dismissed}}
})()
YaeiLocale.rows({
 '元の候補に戻る':['Back to suggestions','返回推荐行动','추천 행동으로 돌아가기','กลับไปที่คำแนะนำ','Voltar às sugestões'],
 '行動の種類':['Action groups','行动分类','행동 분류','ประเภทกิจกรรม','Tipos de ação'],
 'ほかの行動':['More actions','更多行动','다른 행동','กิจกรรมอื่น','Mais ações'],
 '先頭に戻る':['Back to top','回到顶部','맨 위로','กลับขึ้นด้านบน','Voltar ao início'],
 '予約に追加':['Add to queue','加入队列','예약에 추가','เพิ่มลงคิว','Adicionar à fila'],
 '予約を実行':['Start queue','开始队列','예약 실행','เริ่มคิว','Iniciar fila'],
 '再生時に開始':['On resume','继续时开始','재개 시 시작','เริ่มเมื่อเล่นต่อ','Ao retomar'],
 'すぐに実行':['Start now','立即开始','바로 시작','เริ่มเลย','Iniciar já']
})
