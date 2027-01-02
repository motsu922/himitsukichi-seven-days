// The guide follows completed camp actions. It never grants items or issues an order.
const FirstCamp=(()=>{
 const key='yaei.intro',boatCost=Game.gear.find(g=>g[0]===9)[1]
 const rodCost=Game.gear.find(g=>g[0]===7)[1]
 const labels={layout:'作る',processMenu:'作る › 素材',materialsMenu:'建築素材',waterMenu:'水くみ・手洗い',fireMenu:'焚き火',getMenu:'食材・釣り',cookMenu:'料理・食事',tidy:'片付け・食器洗い',sleep:'眠る',rest:'休憩'}
 const milestones=['logs','raw','fire','water','boards','dining','food','cooked','meal','tidy','rod','bait','fish']
 const active=s=>!!s?.guide?.open&&!s.end
 function start(s){
  try{if(localStorage.getItem(key))return}catch{}
  s.guide={open:true}
 }
 function note(s,a){
  const g=s.guide
  if(!g||g.finished)return
  if(s.wood>0&&(!s.bare||s.pit||s.stone>=2))g.logs=true
  if(s.heat||a==='heat')g.logs=g.fire=true
  if(s.raw>0||s.water>0)g.raw=true
  if(s.water>0||a==='boil')g.water=true
  if(s.food.some(n=>n>0))g.food=true
  if(a==='eat'||s.meals.some(i=>Number.isInteger(i)&&i>=0))g.meal=true
  if(g.meal||a==='cook'||a==='savor'||Game.prepared(s).length)g.food=g.cooked=true
  if(g.meal&&!Game.dirty(s))g.tidy=true
  if(!g.chair||!g.table){
   g.chair=Game.equipped(s,'chair')
   g.table=Game.equipped(s,'desk')
  }
  if(s.bag.includes(7))g.rod=true
  if(s.worms>0||a==='worms')g.bait=true
  if(s.tutorialCatch)g.fish=g.bait=true
 }
 function next(s){
  const g=s.guide,night=s.turn%4===3,rain=Skills.raining(s)
  // Existing saves can already have furniture from before this lesson.
  const placed=g.chair&&g.table
  const chair=placed||Game.equipped(s,'chair'),table=placed||Game.equipped(s,'desk')
  const need=Layout.diningCost(s,chair,table)
  const left=Math.max(0,Math.ceil(need-(s.lumber||0)))
  // Older guides marked the combined cook-and-eat action as "meal".
  const progress={...g,cooked:g.cooked||g.meal,boards:left===0,dining:chair&&table}
  const count=milestones.filter(k=>progress[k]).length
  function step(title,tip,menu,action=menu,i=0){
   // A stumble on an earlier outing can disable the next highlighted action.
   if(action&&Game.healthReason(s,action,i)){
    if(s.unwell&&Game.hygiene(s)<50){
     if(!Game.washReason(s))return step('手を洗おう','清潔を50以上に戻してから、基地で休もう。','waterMenu','wash')
     const water=[0,1].find(k=>!Game.batheReason(s,k))
     if(water!=null)return step('水浴びをしよう','清潔を戻してから、基地で休もう。','waterMenu','bathe',water)
     return wait()
    }
    return step(s.unwell?'体調を戻そう':'ケガを手当てしよう','基地で休んでから続きを始めよう。',night?'sleep':'rest')
   }
   const collect=['materialsMenu','waterMenu','getMenu'].includes(menu)
   const group=collect?'collect':['layout','processMenu'].includes(menu)?'build':'live'
   return {title,tip,menu,action,i,group,count,path:menu?(collect?'採集':group==='build'?'建築':'暮らし')+' › '+labels[menu]:'完了'}
  }
  function wait(){
   if(!Game.tidyReason(s)&&(!g.tidy||s.water>1))return step('食後の片付け','飲み水1Lで使った食器をまとめて洗おう。','tidy')
   if(night)return step(Game.hasTent(s)?'テントでひと眠り':'基地でひと眠り','夜は採集を休んで、朝に備えよう。','sleep')
   return step(rain?'雨宿りしよう':'ひと息つこう',rain?'休憩で雨をやり過ごそう。雨天学習もできるよ。':'休憩すると体力が戻り、時間が進むよ。','rest')
  }
  function wood(tip){
   if(night||rain)return wait()
   if(Game.needsBoat(s,'wood',0))return step('岸の流木を拾おう','ボートがなくても手に入る木材だよ。','materialsMenu','drift')
   if(!Game.quickReason(s,0))return step('ひと仕事で木材集め','1日1回、短い時間で追加の採集ができるよ。','materialsMenu','quick',0)
   return step(tip?'木材を補充しよう':'木を集めよう',tip||'まずは木材。水を沸かす燃料にもなるよ。','materialsMenu','wood')
  }
  function boat(){
   if(s.wood<boatCost)return wood()
   return step('ボートを作ろう','対岸へ渡るには木材'+boatCost+'本で作るボートが必要だよ。','materialsMenu','gear',9)
  }
  if(count===milestones.length)return step('キャンプ入門クリア！','次は、自分だけの秘密基地で過ごしたいひとときを選ぼう。')
  // Show the plate just made before suggesting another recipe or outing.
  const plate=Game.prepared(s)[0]
  if(plate&&!s.ate&&(!g.meal||s.full<=39)){
   const choice=Game.mealChoice(plate),name='「'+Game.eatingName(s,choice)+'」'
   return step(g.meal?'腹ごしらえ':'初めての食事',name+(g.meal?'を食べて、次の作業に備えよう。':'でお腹を満たそう。'),'cookMenu','eat',choice)
  }
  // After the first lesson, batch later meals at night and keep a drink
  // in reserve for the next outing.
  const wash=Game.dirty(s)>0&&(!g.tidy||night&&s.water>1)
  const needWater=!g.water||!s.water&&(wash||s.hydration<50)
  if(needWater||!g.fire&&!s.heat){
   const first=s.bare&&!s.pit
   if(first&&s.stone<2){
    if(night||rain)return wait()
    if(Game.needsBoat(s,'mixed',0))return boat()
    if(!Game.quickReason(s,2))return step('ひと仕事で木と石集め','火床には自然石が2個必要だよ。木材も一緒に集めよう。','materialsMenu','quick',2)
    return step('木と石を集めよう','自分だけの秘密基地を作ろう。まずは火床の石と、薪にする木を集めよう。','materialsMenu','mixed')
   }
   if(needWater&&!s.raw){
    if(Game.tooDark(s)||rain)return wait()
    const sources=[0,1].filter(i=>Number.isFinite(Game.waterDist(s,i))&&(i||!Game.hazard(s).river))
     .sort((a,b)=>Game.waterDist(s,a)-Game.waterDist(s,b))
    const i=sources.find(i=>!Game.needsBoat(s,'fetch',i))
    if(i==null)return sources.length?boat():wait()
    return step((i?'池':'川')+'で水をくもう',wash?'食器洗いには飲み水が必要。水をくんで沸かそう。':'未処理の水を持ち帰ってから、沸かして飲もう。','waterMenu','fetch',i)
   }
   if(!s.heat){
    const pit=Game.hearth(s)
    if(s.wood<pit.cost)return wood('火を起こすには木材'+pit.cost+'本が必要だよ。')
    if(pit.reason)return wait()
    return first?step('火床を作って火を起こそう','自然石2個で火床を作り、木材'+pit.cost+'本を燃やそう。','fireMenu','heat'):
     step('焚き火に火をつけよう','水を沸かす前に、火床に木材'+pit.cost+'本をくべよう。','fireMenu','heat')
   }
   if(Game.boilReason(s))return wait()
   return step('焚き火で水を沸かそう',wash?'水を煮沸して、食器洗い用に飲み水を1L確保しよう。':'火がついているうちに煮沸しよう。水分が45以下になると自動で飲むよ。','waterMenu','boil')
  }
  if(wash)return wait()
  // Build a place to eat while the tent stays pitched. A hungry player
  // can eat first. Only saved placements count, never a catalogue preview.
  if((!chair||!table)&&!night&&(g.meal||s.full>39)){
   if(rain)return wait()
   if(left){
    const batch=left>=4?4:1
    if(s.wood<batch)return wood('食卓用の板材はあと'+left+'束。製材する丸太を集めよう。')
    const k=Game.processes.findIndex(p=>p.key==='lumber'&&p.amount===batch)
    return step('板材を'+batch+'束作ろう','椅子とテーブルにあと'+left+'束。丸太'+batch+'本を製材しよう。','processMenu','process',k)
   }
   const title=chair?'テーブルを置こう':table?'椅子を置こう':'椅子とテーブルを置こう'
   const tip=chair||table?'板材'+need+'束で食卓を完成させよう。':'「椅子とテーブルを並べる」を選ぼう。'
   const instruction=step(title,tip+'位置を決めたら「ここに作る」で組み立てよう。','layout')
   if(instruction.action==='layout')instruction.minutes=(chair?0:Layout.assemblyMinutes({type:'campChair'}))+(table?0:Layout.assemblyMinutes({type:'table'}))
   return instruction
  }
  if(!g.meal){
   if(s.ate)return wait()
   const i=s.map===2&&!Game.dish(s,61).err?61:Game.recipes.findIndex(([,needs],i)=>Game.recipeVisible(s,needs)&&!Game.dish(s,i).err)
   if(i>=0)return step('初めての料理','まずは一皿作ろう。食べるのは次の行動だよ。','cookMenu','cook',i)
   if(night||rain)return wait()
   if(Game.needsBoat(s,'get',0))return boat()
   return step('木の実を探そう','「'+Game.maps[s.map][4][0]+'」で食材を集めよう。','getMenu','get')
  }
  if(night)return wait()
  if(s.map===2&&s.turn%4===2&&s.wood>=1&&!s.bag.includes(1)&&!s.built.includes(0))return step('寝具を作ろう','寒い夜には温かい寝具を使おう。','materialsMenu','gear',1)
  if(s.map===2&&!s.food[38]&&!s.meals.includes(62)&&!s.meals.includes(54)&&s.full<70&&!Game.quickReason(s,5))
   return step('雪原のベリーを探そう','木の実と合わせて献立を変えよう。','getMenu','quick',5)
  const fishing=()=>Game.estimate(s,'get',2).hp<=-s.hp?wait():step('初めての釣り','「'+Game.maps[s.map][4][2]+'」でミミズを1匹使おう。チュートリアルの釣りは必ず成功！','getMenu','get',2)
  const ready=chair&&table&&g.rod&&s.worms>0&&!rain&&!Game.hazard(s).river
  // Continue to construction and fishing in daylight. Camps far from a
  // food source may need a meal or shelter from rain along the way.
  if(s.full<=39&&!s.ate){
   const meal=Game.recipes.map((_,i)=>i).filter(i=>!Game.dish(s,i).err)
    .sort((a,b)=>{const score=i=>{const d=Game.dish(s,i);return d.gain-d.stress};return score(b)-score(a)})[0]
   if(meal!==undefined)return step('腹ごしらえ','まずは一皿作ろう。食べるのは次の行動だよ。','cookMenu','cook',meal)
   if(s.full<35&&!Game.quickReason(s,4))return step('食材を補充しよう','ひと仕事で食材を集めよう。','getMenu','quick',4)
   if(ready)return fishing()
   if(!rain&&!night&&s.full<34){
    if(Game.needsBoat(s,'get',0))return boat()
    return step('食材を補充しよう','木の実なら火を使わず食べられるよ。','getMenu','get')
   }
  }
  if(!g.rod){
   if(s.wood<rodCost)return wood('釣り竿を作るには木材'+rodCost+'本が必要だよ。')
   return step('釣り竿を作ろう','木材'+rodCost+'本で手製の竿を作ると、釣果が増えるよ。','materialsMenu','gear',7)
  }
  if(rain||!chair||!table)return wait()
  if(!s.worms&&!Game.quickReason(s,6))return step('ミミズを掘ろう','ひと仕事で釣りエサを手に入れよう。','getMenu','quick',6)
  if(!s.worms)return step('ミミズを掘ろう','湿った土で釣りエサを探そう。雨上がりは多く採れるよ。','getMenu','worms')
  if(Game.hazard(s).river)return step('増水が引くのを待とう','水辺に近づけるようになるまで、基地で休憩しよう。','rest')
  return fishing()
 }
 function toggle(){
  const g=s.guide
  if(active(s)){
   g.open=false
   if(next(s).count===milestones.length)g.finished=true
   try{localStorage.setItem(key,'done')}catch{}
   if(!g.finished)notice('☰ からチュートリアルを再開できます')
  }else{
   s.guide=g&&(!g.finished||!g.fish)?{...g,open:true}:{open:true}
   delete s.guide.finished
   note(s)
  }
  CampNav.close();save();hud()
 }
 const photos=[
  ['assets/camp_lodge.jpg','雪のコテージ','フィンランド','シェルターをコテージに建て替え、隣のデッキに露天風呂と望遠鏡を置きました。'],
  ['assets/camp_river.jpg','川辺の食卓','ブラジル','大型タープにテーブルと椅子を4脚。食後は川を眺めながらハンモックでひと休み。'],
  ['assets/camp_forest.jpg','森の音楽室','日本','木陰のデッキにピアノと本棚を並べ、ソファでくつろげる場所を作りました。']
 ]
 function album(i){
  const view=document.createElement('dialog')
  view.id='campAlbum'
  view.setAttribute('aria-label','ベースキャンプの見本')
  view.innerHTML='<button class="albumClose" aria-label="写真を閉じる">'+icon('x',22)+'</button><img><section><button aria-label="前の写真">'+icon('next',22)+'</button><div aria-live="polite"><small></small><b></b><p></p></div><button aria-label="次の写真">'+icon('next',22)+'</button></section>'
  function display(index){
   i=(index+photos.length)%photos.length
   const [src,name,region,idea]=photos[i]
   const image=view.querySelector('img')
   image.alt=name;image.src=src
   view.querySelector('small').textContent=region+'　'+(i+1)+' / '+photos.length
   view.querySelector('b').textContent=name
   view.querySelector('p').textContent=idea
  }
  const [exit,previous,next]=view.querySelectorAll('button')
  exit.onclick=()=>view.close()
  previous.onclick=()=>display(i-1)
  next.onclick=()=>display(i+1)
  view.onkeydown=e=>{
   if(e.key==='ArrowRight')display(i+1)
   if(e.key==='ArrowLeft')display(i-1)
  }
  view.onclick=e=>{if(e.target===view)view.close()}
  view.onclose=()=>view.remove()
  document.body.append(view);display(i);view.showModal()
 }
 // Text-only fallback when WebGL is unavailable. Still require a decision.
 function simpleDining(){
  const plan=Layout.initial(s),{pieces,cost}=Layout.diningLesson(s,plan)
  if(!pieces.length)return notice('家具を置く場所がありません')
  const layout=plan.concat(pieces),work=Layout.assembly(s,layout)
  const dialog=document.createElement('dialog')
  dialog.innerHTML='<header>食卓を作る</header><p>'+pieces.map(p=>Layout.catalog[p.type][0]).join('・')+'　板材'+cost+'束 ・ '+Game.durationText(work.total)+'</p><button class="go">配置を保存</button> <button>戻る</button>'
  dialog.querySelector('.go').onclick=()=>{
   if(next(s).action!=='layout')return dialog.close()
   const {wood:lumber,...rest}=Layout.stock(s,layout,true)
   if(lumber<0)return notice('板材が足りません')
   Object.assign(s,rest,{lumber,layout,woodVersion:2})
   Game.siteWork(s,'layout');advanceAssembly(s,work);note(s,'layout');dialog.close();save();hud()
  }
  dialog.lastElementChild.onclick=()=>dialog.close()
  dialog.onclose=()=>dialog.remove()
  document.body.append(dialog);dialog.showModal()
 }
 function guide(){
  if(!active(s))return
  const step=next(s),done=!step.menu
  const card=document.createElement('div')
  card.id='firstCamp'
  const estimate=done?'':step.minutes?actionImpact({...Game.estimate(s,step.action,step.i),time:Game.durationText(step.minutes)}):actionEstimate(s,step.action,step.i)
  card.innerHTML='<button class="lesson"><span class="lessonStep">'+(done?icon('check',20):(step.count+1)+'<small>/'+milestones.length+'</small>')+'</span><span><b>'+step.title+'</b><em>'+step.path+' '+icon('next',14)+'</em>'+estimate+'<small>'+step.tip+'</small></span></button><button class="hideGuide" aria-label="チュートリアルを閉じる" title="チュートリアルを閉じる">'+icon('x',18)+'</button>'
  const dock=document.getElementById('campDock')
  dock.before(card)
  card.lastElementChild.onclick=toggle
  if(done){
   const gallery=document.createElement('div')
   gallery.className='campExamples'
   photos.forEach(([src,name],i)=>{
    const button=document.createElement('button')
    button.setAttribute('aria-label',name+'の写真を拡大')
    button.innerHTML='<img alt="" width="1440" height="900" src="'+src+'"><span>'+name+'</span>'
    button.onclick=()=>album(i)
    gallery.append(button)
   })
   card.append(gallery)
  }
  const tab=dock.querySelector('[data-group="'+step.group+'"]')
  if(!done)tab.classList.add('lessonTarget')
  card.firstElementChild.onclick=()=>{
   if(Planner.running)return
   if(done){toggle();show('dreamBook');return}
   if(step.menu==='layout'){
    if(world)MakeMenu.open({tab:'furniture',pick:''})
    else simpleDining()
   }
   else if(step.action!==step.menu)show(step.menu)
   else tab.click()
  }
 }
 function mark(element,menu){
  if(!active(s))return
  const step=next(s)
  if(!step.menu||menu&&menu!==step.menu)return
  const selector=menu?'[data-a="'+step.action+'"][data-i="'+step.i+'"]':step.menu==='layout'?'[data-a="makeMenu"],[data-make="lesson"]':step.menu==='processMenu'?'[data-a="processMenu"],[data-a="makeMenu"]':'[data-a="'+step.menu+'"]'
  const b=element.querySelector(selector+':enabled')
  if(!b)return
  b.classList.add('lessonTarget')
  if(menu){
   if(menu==='cookMenu')revealMeal(b)
   const row=b.closest('article')||b
   row.classList.add('lessonRow')
   row.scrollIntoView({block:'center'})
  }
 }
 // Prefer level land with nearby fresh water, and no river crossing for food.
 function suggest(m){
  const options=[]
  for(let z=-420;z<=420;z+=30)for(let x=-420;x<=420;x+=30){
   if(m!==1&&x<Field.channel(m,z))continue
   const d=Field.shore(m,x,z)
   if(d<62||d>100||m===1&&Field.waterInfo(m,x,z)[1]>100)continue
   const p=Field.survey(m,x,z)
   if(!p.err&&!Field.campError(m,p))options.push(p)
  }
  const score=p=>p.dist[2]+p.dist[0]*.35+p.rise*60+Math.max(0,p.h-30)*5
  return options.sort((a,b)=>score(a)-score(b))[0]
 }
 return {active,start,note,next,toggle,guide,mark,suggest,album}
})()
if(typeof YaeiLocale!=='undefined')YaeiLocale.rows({
 '初めての料理':['Your first dish','第一次做饭','첫 요리','อาหารจานแรก','O primeiro prato'],
 'まずは一皿作ろう。食べるのは次の行動だよ。':['Prepare one dish. Eating it is the next step.','先做一道菜，下一步再吃。','먼저 한 접시 만들어요. 먹는 건 다음 행동이에요.','ลองทำอาหารหนึ่งจานก่อน แล้วค่อยกินในขั้นตอนถัดไป','Prepara um prato. No passo seguinte, vais comê-lo.']
})
