// Preview and execution use the same rules. Only a successful action is removed from the save.
if(typeof YaeiLocale!=='undefined')YaeiLocale.rows({
 '製作':['Craft','制作','제작','สร้าง','Criar'],
 '川から満水まで':['Fill from river','从河里装满','강에서 채우기','เติมจากแม่น้ำ','Encher no rio'],
 '池から満水まで':['Fill from pond','从池塘装满','연못에서 채우기','เติมจากบ่อ','Encher na lagoa'],
 '往復':['trips','趟','회 왕복','เที่ยว','viagens'],
 '煮沸前':['Untreated','未煮沸','끓이기 전','น้ำดิบ','Por ferver'],
 '1往復で最大5L':['Up to 5 L per trip','每趟最多5升','한 번에 최대 5L','ครั้งละไม่เกิน 5 ลิตร','Até 5 L por viagem'],
 '夜間はランタンが必要':['Lantern required at night','夜间需要提灯','밤에는 랜턴 필요','ต้องใช้ตะเกียงในเวลากลางคืน','À noite é preciso uma lanterna'],
 'できる準備から実行 ・ 残りは保留':['Do what is possible, keep the rest pending','先做能做的，其余保留','할 수 있는 일부터 하고 나머지는 보류','ทำเท่าที่ทำได้ก่อน ที่เหลือพักไว้','Fazer o possível e manter o resto pendente'],
 '予約と必要な準備':['Queue and preparation','预约及准备','예약과 준비','คิวและการเตรียม','Fila e preparação'],
 '予約中':['Queued','已预约','예약 중','ในคิว','Na fila'],
 '予約を編集':['Edit queue','编辑队列','예약 편집','แก้ไขคิว','Editar fila'],
 '最後の予約を外す':['Remove the last action','移除最后一项','마지막 예약 취소','ลบกิจกรรมสุดท้าย','Remover a última ação'],
 '全て外す':['Clear all','清空','모두 지우기','ล้างคิว','Limpar'],
 '行動予約':['Plan actions','安排活动','행동 예약','วางแผน','Planear ações'],
 '「予約」で行動をタップし、「実行」を押すと選んだ順に始めます。同じ行動は何回でも追加できます。「戻す」で最後の1件を取り消し、「予約中」で並べ替えや削除ができます。作業中に追加した分は今の作業のあとに続きます。「中断・編集」で次の行動から止められます。画面を閉じても実時間30分で1件進みます。一時停止中は進みません。':[
  'In Plan, tap actions in the order you want, then press Start. Tap again to repeat. Undo removes the last one. Tap Queued to reorder or remove. New actions follow the current task. Stop queue lets the current task finish. While away, one action runs every 30 real minutes unless paused.',
  '依次点选行动，然后开始。可重复添加。撤销会移除最后一项。点“已预约”可排序或删除。工作期间新增的行动会接着执行。中断会在当前行动后生效。离线时每30分钟执行一次，暂停时不执行。',
  '예약에서 순서대로 행동을 누르고 실행하세요. 반복 추가할 수 있어요. 되돌리기로 마지막 항목을 취소하고 예약 중에서 순서를 바꾸거나 삭제하세요. 작업 중 추가한 행동은 다음에 실행되며 중단해도 현재 작업은 끝냅니다. 자리를 비우면 실제 30분마다 한 번씩 진행합니다. 일시 정지 중에는 멈춥니다.',
  'แตะกิจกรรมตามลำดับแล้วกดเริ่ม แตะซ้ำเพื่อเพิ่มอีกครั้ง เลิกทำเพื่อลบรายการสุดท้าย แตะในคิวเพื่อสลับหรือลบ กิจกรรมที่เพิ่มจะต่อจากงานปัจจุบัน เมื่อหยุดก็จะทำงานปัจจุบันให้เสร็จ ขณะออฟไลน์จะทำหนึ่งรายการทุก 30 นาที ยกเว้นเมื่อหยุดเวลา',
  'Escolhe ações pela ordem desejada e toca em Iniciar. Podes repetir. Anular retira a última. Em Na fila podes reordenar ou remover. Novas ações seguem a atual. Ao parar, a tarefa atual termina. Em modo offline avanças uma ação a cada 30 minutos reais, exceto em pausa.'
 ]
})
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
 const order=job=>job[0]==='eat'?['eat',Game.mealOrder(job[1]),...job.slice(2)]:job
 function list(state){
  const gear=Game.gear.map(([i,,,name])=>['gear',i,name])
  const food=Game.recipes.map(([name],i)=>['cook',i,'作る ・ '+name]).filter(([,i])=>Game.recipeVisible(state,Game.recipes[i][1]))
  food.splice(1,0,...Game.rations.map(([name],i)=>['pack',i,'携行食・'+name]).filter(([,i])=>Game.recipeVisible(state,Game.rations[i][1])))
  if(typeof Cellar!=='undefined')food.splice(2,0,...Cellar.jobs(state))
  food.unshift(...Game.mealChoices(state).map(i=>['eat',i,'食べる ・ '+Game.eatingName(state,i)]))
  const stock=[
   [['mixed',0,'木と石を集める'],['wood',0,'木材を集める'],['stone',0,'自然石を拾う'],['bamboo',0,Game.countries[state.map].material+'を採る'],...[...Game.maps[state.map][4].slice(0,2),'魚を釣る','狩りに行く'].map((name,i)=>['get',i,name]),['drift',0,'岸で流木を拾う'],['sand',0,'岸で砂を採る'],...(Game.roadside(state)?[['roadside',0,'古い道路のそばを探す']]:[]),['worms',0,'ミミズを掘る'],...Game.inSeason(state).map(i=>['forage',i,Game.foods[i]]),...Game.shortJobs.map((_,i)=>['quick',i,'ひと仕事・'+Game.shortName(state,i)])],
   [...food,['tidy',0,'片付け・食器洗い'],...(Game.stale(state).length?[['tidy',1,'古い料理と洗い物を片付ける']]:[])],
   [...(state.map===1?[]:[['fetch',0,'川で水くみ']]),['fetch',1,'池で水くみ'],...(typeof RainBucket!=='undefined'&&RainBucket.find(state)?[['pour',0,'バケツの水を移す']]:[]),['boil',0,'水を煮沸'],['drink',0,'水を飲む'],['kindle',0,'薪を割る'],['heat',0,heatName(state)],['outFire',0,'消火する']],
   [...Game.processes.map(({name,key},i)=>['process',i,key==='cloth'?'布を編む':key==='lumber'?name:name+'を作る']),...gear.filter(g=>g[1]<9),...Game.builds.map(([name],i)=>['build',i,i===0&&state.bare?(Game.hasTent(state)?'防水屋根の強化':'シェルター'):name]),...gear.filter(g=>g[1]>=9),...(state.site?.loft?[['ladder',0,'大岩のはしご']]:[])],
   [['rest',0,'休憩する'],['sleep',0,'夜に眠る'],...(Game.hasTent(state)||state.built.includes(0)?[['mow',0,'敷地全体の草刈り']]:[]),...(typeof Maintenance!=='undefined'&&Maintenance.pick(state)?[['care',0,'家具を手入れする']]:[]),...Game.spaOptions(state).flatMap((ok,i)=>ok?[['spa',i,Game.spaPlan(state,i).name]]:[]),['wash',0,'手洗い'],['rinse',0,'道具を洗う'],['launder',0,'洗濯物を手洗いする'],...Skills.lessons.map(i=>['study',i,Skills.label(i)+'を学ぶ']),['tidy',0,'片付け・食器洗い'],
    ...(state.map===1?[]:[['bathe',0,'川で水浴び']]),['bathe',1,'池で水浴び'],...(state.meds?[['med',0,'救急箱を使う']]:[])]
  ]
  return stock
 }
 const day=p=>1+Math.floor(p.turn/4)
 const time=p=>day(p)+'日目 '+Game.clockText(p)
 const label=(a,i,state=s)=>a==='mow'?'敷地全体の草刈り':a==='care'?'家具を手入れする':a==='eat'?'食べる ・ '+Game.eatingName(state,i):a==='cellar'?Cellar.name(i):a==='savor'?'✦ '+Game.recipes[i][0]:a==='spa'?Game.spaPlan(state,i).name:a==='forage'?Game.foods[i]:a==='pack'?Game.rations[i][0]:a==='moment'?Memories.jobs(state)[i].name:a==='cook'?'作る ・ '+Game.recipes[i][0]:list(s).flat().find(([op,n])=>a===op&&i===n)?.[2]||'未対応の行動'
 function reason(p,a,i){
  if(p.end)return '体力が尽きます'
  const health=Game.healthReason(p,a,i)
  if(health)return health
  if(a==='wash')return Game.washReason(p)
  if(a==='care'){const x=Maintenance.pick(p,i);return x?Maintenance.quote(p,'care',x.index).error:'手入れが必要な家具はありません'}
  if(a==='launder')return Game.launderReason(p)
  if(a==='mow')return Mowing.reason(p)
  if(a==='pour')return RainBucket.reason(p)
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
  if(Game.tooDark(p)&&['mixed','wood','drift','sand','bamboo','stone','get','forage','worms','fetch','roadside'].includes(a))return '夜間はランタンが必要'
  if(p.turn%4===3&&['build','rest'].includes(a))return '夜です。「暮らし」で睡眠を先に追加'
  if(a==='roadside')return Game.roadside(p)?.reason||'道路がありません'
  if(a==='forage')return Game.seasonFor(i,p)+'が採り頃です'
  if(a==='moment')return Memories.jobs(p)[i]?.err||''
  if(a==='savor')return cookingLevel(p,i)||Game.savor(p,i).err
  if(a==='eat')return Game.eating(p,i).err
  if(a==='cook')return cookingLevel(p,i)||Game.dish(p,i).err
  if(a==='pack')return Game.ration(p,i).err
  if(a==='sleep')return '夜に実行できます'
  if(a==='heat')return Game.hearth(p).reason
  if(a==='gear')return p.bag.includes(i)?'すでに製作済み':'材料不足'
  if(a==='build')return p.built.includes(i)?'建設済み':p.bare&&i&&!p.built.includes(0)?'先にシェルターが必要':'木材不足'
  if((a==='get'&&i===2||a==='fetch'&&!i)&&Game.hazard(p).river)return '川が増水中'
  if(a==='get'&&i===2&&!p.worms)return 'エサ不足。先にミミズを掘ろう'
  if(a==='boil')return Game.boilReason(p)
  if(a==='fetch')return Game.fetchLitres(p)?'タンクを確認':'満水'
  if(a==='drink')return p.water?'水分は十分です':'飲み水不足'
  if(a==='rinse'&&!p.raw)return '未処理の水が必要'
  if(a==='tidy')return Game.tidyReason(p,i)
  return '必要な材料や使用条件を確認'
 }
 // A failed Game.act can touch the draft, so each trial gets a fresh
 // copy. A prerequisite is an ordinary paid action, never a stock edit.
 const copy=p=>structuredClone({...p,sandbox:undefined})
 const prepLimit=8
 function tryJob(p,[op,i,target]){
  const next=copy(p)
  return Game.actAt(next,op,i,target)?next:null
 }
 function need(p,[a,i]){
  const water=[['boil',0]],fire=[['heat',0]],wood=[['wood',0],['drift',0],['mixed',0]]
  const raw=()=>[['pour',0],...[0,1].filter(k=>Number.isFinite(Game.waterDist(p,k)))
   .sort((x,y)=>Game.waterDist(p,x)-Game.waterDist(p,y)).map(k=>['fetch',k])]
  if(a==='quick'&&Game.shortJobs[i])return need(p,Game.shortJobs[i])
  if(a==='drink'||a==='wash'||a==='tidy')return p.water?[]:water
  if(a==='launder'||a==='rinse')return p.raw<(a==='launder'?2:1)?raw():[]
  if(a==='boil')return !p.raw?raw():!p.heat?fire:[]
  if(a==='heat')return p.wood<Game.hearth(p).cost?wood:[]
  if(a==='get'&&i===2&&!p.worms)return [['worms',0]]
  if(a==='moment'){
   if((i===2||i===9)&&!p.heat&&!p.embers)return fire
   if((i===0||i===1)&&!p.water)return water
  }
  if(a==='spa'){
   const plan=Game.spaPlan(p,i)
   if(p.wood<plan.wood)return wood
   if(p.raw<plan.water)return raw()
   if(p.hydration<=plan.hydration)return [['drink',0]]
  }
  if(a==='cellar'){
   const missing=Cellar.cost(p,i).find(([k,n])=>['wood','water'].includes(k)&&p[k]<n)
   if(missing)return missing[0]==='wood'?wood:water
   if(Cellar.hot(i)&&!p.heat)return fire
  }
  if(a==='cook'||a==='pack'||a==='savor'){
   const d=a==='pack'?Game.ration(p,i):a==='savor'?Game.savor(p,i):Game.dish(p,i)
   if(d.fuel>p.wood)return wood
   if(d.liquid>p.water)return water
   if(d.hot&&!p.heat)return fire
  }
  return []
 }
 // Plan all the way to the requested action before spending anything.
 // Re-evaluate after every step: a trip for water puts out the fire.
 function resolve(p,job,assist=false){
  let state=p,prepMinutes=0
  const prep=[],automatic=assist||job[3]===1||job[4]
  const budget=automatic?prepLimit-(job[4]?.used||0):0
  function solve(task,depth){
   for(;;){
    const next=tryJob(state,task)
    if(next)return next
    if(depth>=4||prep.length>=budget||state.end||Game.healthReason(state,...task.slice(0,2)))return
    let advanced=false
    for(const ingredient of need(state,task)){
     if(!Autonomy.allowed(state,ingredient))continue
     const result=solve(ingredient,depth+1)
     if(!result||result.end||prep.length>=budget)continue
     prepMinutes+=Game.timing(state,...ingredient).minutes
     state=result;prep.push(ingredient);advanced=true;break
    }
    if(!advanced)return
   }
  }
  const next=solve(job,0)
  if(next&&!(next.end&&prep.length))return {next,prep,prepMinutes,start:state}
 }
 function simulate(assist=false){
  let p=copy(s)
  const rows=[],pending=s.queue.map((_,i)=>i),plan=[]
  let minutes=0
  while(pending.length){
   let done=false
   for(const [j,k] of pending.entries()){
    const job=s.queue[k],[a,i]=job
    const result=resolve(p,job,assist)
    if(!result)continue
    const {next,prep,start}=result
    minutes+=result.prepMinutes
    plan.push(...prep)
    let name=a==='heat'?heatName(start):label(a,i,start)
    const at=time(start),startDay=day(start),timing=Game.timing(start,a,i),forecast=Game.weather(start)
    const injuryRisk=Game.injuryRisk(start,a,i)
    if(a==='get'&&i===2)name+=' ・ '+next.lastAttempt.casts.length+'投 / 残りエサ'+next.worms+'匹'
    if(a==='study')name+='・'+Skills.effectName(i)+' '+Skills.units(i,Skills.effect(next,i))
    const until=day(next)===startDay?Game.clockText(next):time(next)
    rows[k]={name,at,until,bite:next.lastSnack,forecast,health:next.hp-start.hp,minutes:timing.minutes,prep,
     impact:{...timing,hp:next.hp-start.hp,stress:next.stress-start.stress,hygiene:Game.hygiene(next)-Game.hygiene(start),injuryRisk}}
    minutes+=timing.minutes
    plan.push([a,i]);p=next;pending.splice(j,1);done=true;break
   }
   if(!done)break
  }
  for(const k of pending){
   const [a,i]=s.queue[k]
   rows[k]={name:label(a,i,p),at:'保留',error:reason(p,a,i)||'必要な材料や使用条件を確認'}
  }
  return {rows,p,blocked:!!pending.length,minutes,plan}
 }
 const illustrated=name=>String(name).replace(/^✦ /,()=>icon('ai',16)+' ')
 const button=(id,name,k='',disabled=false,label='')=>'<button data-plan="'+id+'" data-index="'+k+'" '+(label?'aria-label="'+label+'" ':'')+(disabled?'disabled':'')+'>'+name+'</button>'
 function open({pick=null,problem='',tab}={}){
  if(Number.isInteger(tab)&&groups[tab])category=tab
  if(!s||s.end)return
  s.queue??=[]
  const during=live(),m=$('#modal')
  let catalogTop=0,reviewTop=0
  popup='planner'
  function render(review=false,focus=null){
   const {rows,p,plan}=simulate()
   const count=rows.length
   review=!!(review&&count)
   const available=review?[]:list(p)[category].map(job=>slowPlate&&job[0]==='cook'?['savor',job[1],'✦ '+job[2]]:job)
   const issue=rows.findIndex(r=>r.error)
   const fireAt=issue>=0&&needsFire(rows[issue].error)?issue:-1
   const lessonAt=issue>=0&&['cook','savor'].includes(s.queue[issue][0])&&cookingLevel(p,s.queue[issue][1])?issue:-1
   const fireReason=fireAt>=0&&Game.hearth(p).reason
   // Repairs are explicit and apply immediately before the affected action.
   let fix=''
   if(fireAt>=0)fix=fireReason===Game.wetFire?FireRoof.help(p,true):fireReason?heatName(p)+' ・ '+fireReason+' '+heatCost(p):
    button('light',icon('fire',16)+heatName(p)+heatCost(p))
   else if(issue>=0&&rows[issue].error===Game.wetFire)fix=FireRoof.help(p,true)
   else if(lessonAt>=0)fix=Skills.canStudy(p,6)?button('lesson',icon('book',16)+'料理を学ぶ'):'料理や携行食を作るか、雨の日に料理を学べます。'
   const warning=issue>=0?'保留 ・ '+illustrated(rows[issue].name)+' ・ '+rows[issue].error:problem
   const tally=new Map()
   for(const [a,i] of s.queue){
    const id=a+':'+(a==='eat'?Game.mealOrder(i):i)
    tally.set(id,(tally.get(id)||0)+1)
   }
   const undo='<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4 3 10l6 6M4 10h10a7 7 0 0 1 7 7v3"/></svg>'
   const edit=count?button('review',icon('edit',18)+'<span>予約中</span><b aria-live="polite">'+count+'</b>'):''
   m.innerHTML=`<section id="planner" class="${review?'reviewing':'choosing'}">
    <header><b>${icon('calendar',23)}${review?'予約を編集':'行動予約'}</b>
     ${review?button('clear','全て外す'):count?button('undo',undo+'<span>戻す</span>','',false,'最後の予約を外す'):''}
     ${btn('close','閉じる','x')}</header>
    ${review?'':'<nav aria-label="行動の種類">'+groups.map((n,i)=>button('tab',icon(tabIcons[i],21)+'<span>'+(i===3?'製作':n)+'</span>',i)).join('')+'</nav>'}
    <div id="choices">${!review&&category===2?waterStocks(p):''}${review?rows.map(({name,error,impact,bite},k)=>`
     <div class="job ${error?'blocked':''}">${['cook','savor'].includes(s.queue[k][0])?Pictos.dish(s.queue[k][1],32):''}<div><b>${illustrated(name)}</b>${impact?actionImpact(impact):''}${bite?'<small>自動で'+Game.rations[bite.i][0]+'を食べる ＋'+bite.gain+'</small>':''}${error?'<small class="missing">'+error+'</small>':''}</div>
      ${button('up',icon('up',17),k,!k,'上に移動')}${button('down',icon('down',17),k,k===count-1,'下に移動')}${button('remove',icon('x',17),k,false,'予約を取り消す')}</div>`).join(''):
    (category===1?TrailDiary.toggle(slowPlate,true):'')+available.map(([a,k,n],i)=>{
     let note=''
     if(a==='eat'){
      const d=Game.eating(p,k)
      note=d.err||d.plates.map(plate=>Pictos.dish(Game.mealChoice(plate),20)).join('')+Pictos.amount('food','+'+Math.min(d.gain,100-p.full))
      if(!d.err&&d.hydration)note+=Pictos.amount('drop','+'+Math.min(d.hydration,100-p.hydration))
     }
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
      note=key==='cloth'?Game.weaveReport(p):Pictos.amount(source,amount,(p[source]||0)<amount)+' → '+Pictos.amount(key,count)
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
     if(a==='fetch')note=Pictos.amount('raw','+'+Game.fetchLitres(p)+'L')
     if(a==='boil'){
      const err=Game.boilReason(p)
      note=icon('fire',15)+(err?'<span class="missing">'+err+'</span>':Pictos.amount('water','+'+Math.min(6,p.raw,Game.tankCapacity-p.water)+'L'))
     }
     if(a==='cook'||a==='savor'||a==='pack'){
      const needs=(a==='pack'?Game.rations:Game.recipes)[k][1]
      const d=a==='pack'?Game.ration(p,k):a==='savor'?Game.savor(p,k):Game.dish(p,k)
      const locked=a!=='pack'&&cookingLevel(p,k)
      note=Object.entries(needs).map(([id,v])=>Pictos.amount(Pictos.foods[id],v,p.food[id]<v)).join('')
      if(d.hot)note+=icon('fire',15)
      if(d.fuel)note+=Pictos.amount('wood',d.fuel,p.wood<d.fuel)
      if(d.liquid)note+=Pictos.amount('water',d.liquid+'L',p.water<d.liquid)
      if(a!=='pack')note+=' → '+Pictos.dish(k,20)
      if(locked||needsFire(d.err))note+='<span class="missing">'+(locked||d.err)+'</span>'
      if(a==='pack')note+=' '+Pictos.amount('food','+'+d.gain)
      if(Kitchen.skill(p,k,a==='pack').xp)note+=recipeMastery(p,k,a==='pack')
     }
     if(a==='cellar'){
      const remaining=Cellar.wait(Cellar.info(p,Cellar.tab(k)),k),err=Cellar.reason(p,k)
      note=(Cellar.hot(k)?icon('fire',15):'')+(err?'<span class="missing">'+(remaining?'残り '+Game.durationText(remaining):err)+'</span>':
       Cellar.cost(p,k).map(([key,n])=>key==='coffeeCherry'?icon('herbBud',15)+' ×'+n:Pictos.amount(typeof key==='number'?Pictos.foods[key]:key,n)).join(''))
     }
     if(a==='quick')note=Game.quickReason(p,k)||'1日1回 '+smallHaul(p,k)
     const health=Game.healthReason(p,a,k)
     if(health)note='<span class="missing">'+health+'</span>'
     const item=a==='eat'?Game.mealOrder(k):k
     const times=tally.get(a+':'+item)||0
     const amount=times?'<b class="ordered">×'+times+'</b>':''
     const bad=issue>=0&&s.queue[issue][0]===a&&s.queue[issue][1]===item
     return button('plus','<i'+(bad?' class="planProblem"':'')+'>'+Pictos.job(a,k,a==='cook'||a==='savor'?32:28)+'</i><span class="planName"><b>'+illustrated(n)+'</b>'+
      (note?'<small>'+note+'</small>':'')+actionImpact(Game.estimate(p,a,k))+'</span>'+
      '<span class="planAdd">'+amount+icon('plus',18)+'</span>',i)
    }).join('')}</div>
    ${warning?'<div class="planIssue" role="status"><span>'+warning+'</span>'+fix+
     (issue>=0&&!review?button('remove',icon('x',16),issue,false,'予約を取り消す'):'')+'</div>':''}
    <footer class="planFoot">
     ${review?button('back',icon('left',18)+'戻る'):edit||button('example',icon('ai',19)+'おまかせ')}
     ${during?button('done',icon('check',18)+'完了'):button('run',icon('play',18)+'実行','',!plan.length)}
    </footer>
   </section>`
   m.querySelectorAll('[data-plan=tab]').forEach((b,i)=>{
    b.setAttribute('aria-pressed',i===category);b.title=groups[i];b.setAttribute('aria-label',groups[i])
   })
   for(const b of m.querySelectorAll('[data-plan=plus]'))b.title=available[b.dataset.index][2]+'を予約'
   if(during)m.querySelector('header [data-a=close]')?.addEventListener('click',e=>{e.stopPropagation();closeMenu()})
   if(!m.open){
    m.querySelector('[data-plan=tab][aria-pressed=true]')?.setAttribute('autofocus','')
    m.showModal()
   }
   const choices=$('#choices')
   choices.scrollTop=review?reviewTop:catalogTop
   if(focus){
    const target=m.querySelector(focus)
    if(target){
     const row=target.closest('.job')
     if(row){
      row.tabIndex=-1
      row.focus({preventScroll:true})
      row.scrollIntoView({block:'nearest'})
     }else target.focus({preventScroll:true})
    }
   }
   for(const el of m.querySelectorAll('[data-plan]'))el.onclick=()=>{
    const k=+el.dataset.index,id=el.dataset.plan
    if(id==='run')return run()
    if(id==='done'){closeMenu();return}
    if(review)reviewTop=choices.scrollTop
    else catalogTop=choices.scrollTop
    if(id==='review'){reviewTop=0;render(true,'[data-plan=remove][data-index="'+Math.max(0,issue)+'"]');return}
    if(id==='back'){render(false,'[data-plan=review]');return}
    if(id==='slow'){slowPlate=!slowPlate;render(false,'[data-plan=slow]');return}
    if(id==='tab'){category=k;slowPlate=false;catalogTop=0;render(false,'[data-plan=tab][data-index="'+k+'"]');return}
    let nextFocus=null
    if(id==='plus'){
     s.queue.push(order(available[k].slice(0,2)))
     nextFocus='[data-plan=plus][data-index="'+k+'"]'
    }
    if(id==='light'&&fireAt>=0&&!fireReason)s.queue.splice(fireAt,0,['heat',0])
    if(id==='lesson'&&lessonAt>=0&&Skills.canStudy(p,6))s.queue.splice(lessonAt,0,['study',6])
    if(id==='undo')s.queue.pop()
    if(id==='remove'){
     s.queue.splice(k,1)
     if(review)nextFocus='[data-plan=remove][data-index="'+Math.min(k,s.queue.length-1)+'"]'
    }
    if(id==='up'||id==='down'){
     const to=k+(id==='up'?-1:1)
     s.queue.splice(to,0,s.queue.splice(k,1)[0])
     nextFocus='[data-plan=remove][data-index="'+to+'"]'
    }
    if(id==='clear'){s.queue=[];if(typeof Batch!=='undefined')Batch.clear(s)}
    if(id==='example')s.queue=Autonomy.day(s).jobs.map(([a,i,t])=>order([a,i,t??null,1]))
    if(during&&!running)resumeAfter=!!s.queue.length
    problem=''
    save();updateCount()
    render(review,nextFocus)
   }
  }
  render(pick!=null,pick!=null?'[data-plan=remove][data-index="'+pick+'"]':null)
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
  else s.queue.push(...jobs.map(order))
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
 let startMusic=false
 function step(){
  cancelStep()
  if(!running||Journey.current)return
  if(!s.end&&typeof Batch!=='undefined')Batch.before(s)
  if(s.end||!s.queue.length){stop();return}
  if(document.hidden||Tempo.paused){
   now='一時停止中';updateCount()
   window.addEventListener('tempochange',step)
   document.addEventListener('visibilitychange',step)
   return
  }
  // Keep blocked orders in their original slots. A later order may
  // unlock an earlier one; always start the next scan at the front.
  const queue=s.queue
  for(const [k,job] of queue.entries()){
   const candidate=resolve(s,job)
   if(!candidate)continue
   const helper=candidate.prep[0]
   if(helper){
    const requested=job.slice()
    requested[2]??=null;requested[3]??=0
    requested[4]={used:(job[4]?.used||0)+1}
    s.queue=queue.slice();s.queue[k]=requested
    s.queue.unshift([...helper,null,1])
   }else if(k){
    s.queue=queue.slice();s.queue.unshift(...s.queue.splice(k,1))
   }
   const [a,i,target]=s.queue[0]
   now=label(a,i)
   if(!perform(a,i,true,target??undefined)){
    // Physical access is checked by the live world, not by the forecast.
    s.queue=queue
    continue
   }
   if(startMusic){startMusic=false;CampBGM.action()}
   completed++;updateCount()
   return
  }
  const [a,i]=queue[0]
  stop()
  notice('保留 ・ '+label(a,i)+'　'+(reason(s,a,i)||'必要な材料や使用条件を確認'))
 }
 function run(restore=false){
  if((!s.queue?.length&&!restore)||running||s.end||Journey.current&&!restore)return
  closeMenu();running=true;completed=0;startMusic=restore!==true
  document.body.classList.add('autoPlay')
  status=document.createElement('div');status.id='autoStatus'
  status.innerHTML='<b></b><button class="echoPlan" title="やまびこ" aria-label="やまびこ">'+icon('shout',17)+'</button><button>中断・編集</button>'
  status.querySelector('.echoPlan').onclick=e=>{e.stopPropagation();Echoes.open()}
  const panel=document.createElement('div')
  panel.id='autoPanel';panel.append(status);document.body.append(panel)
  status.querySelector('button:not(.echoPlan)').onclick=()=>{
   stop()
   if(Journey.current){notice('今の行動を終えたら予約を止めます');AwayClock.record()}
   else if(!s.end)open({pick:0})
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
