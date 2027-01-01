'use strict'
// 目標の家具 (user's ask, Dec 31): a piece that cannot be built yet becomes the
// goal. おまかせ, 自律 and time away then gather and process what it needs, and
// the player is told when everything is there. Building it stays the player's.
// The camp keeps {id, prev, told, run} in s.wish. One goal at a time.
const BuildGoal=(()=>{
 const use=(name,file)=>globalThis[name]||(typeof require==='function'?require(file):null)
 const layout=()=>typeof Layout!=='undefined'?Layout:use('Layout','./layout.js')
 const kits=()=>typeof RoomKits!=='undefined'?RoomKits:use('RoomKits','./room-kits.js')
 const game=()=>typeof Game!=='undefined'?Game:use('Game','./game.js')
 const skills=()=>typeof Skills!=='undefined'?Skills:use('Skills','./skills.js')
 const materials=['wood','stone','plantRope','weave','staves','iron','cloth']
 // What one unit costs in things picked up outside: logs, stones and vines.
 const raw={wood:1,stone:1,plantRope:3,weave:1,staves:6,iron:10,cloth:12}
 const processOf={plantRope:0,weave:1,staves:2}
 const kitOf=id=>id.startsWith('kit:')?id.slice(4):''
 // Rooms and cottages are drawn on the map. Their goal is the smallest size.
 function parts(id){
  const kit=kitOf(id)
  return !kit?[{type:id}]:kit==='room'||kit==='cottage'?kits().rectangle([0,0],[0,0],0,kit==='cottage'):kits().build(kit)
 }
 const valid=id=>typeof id==='string'&&(kitOf(id)?parts(id).length>0:!!layout().catalog[id]&&layout().options.includes(id)&&!layout().recovered.includes(id)&&id!=='custom')
 function bill(id,state){
  const need={},spa=layout().spa
  for(const p of parts(id)){
   need.wood=(need.wood||0)+layout().woodFor(p,state)
   for(const k of materials)if(k!=='wood'&&spa[p.type]?.[k])need[k]=(need[k]||0)+spa[p.type][k]
  }
  return need
 }
 // Only finished planks count as wood; logs are the camp's firewood.
 const stock=(state,k)=>k==='wood'?state.lumber||0:state[k]||0
 function status(state){
  const id=state?.wish?.id
  if(!id||!valid(id))return null
  const need=bill(id,state),have={},short={}
  let all=0,done=0
  for(const k of materials)if(need[k]){
   have[k]=stock(state,k)
   const got=Math.min(need[k],have[k])
   if(got<need[k])short[k]=Math.ceil(need[k]-got-1e-9)
   all+=need[k]*raw[k];done+=got*raw[k]
  }
  // Raw logs and vines on hand, still to be processed.
  const progress=game().weaving(state)
  const warp=short.cloth?Math.max(0,(short.cloth-(progress.done?1:0))*2-(state.weave||0)):0
  if(short.cloth)done+=raw.cloth*progress.done/progress.days
  const logs=(short.wood||0)+(short.staves||0)*6,vines=(short.plantRope||0)*3+(short.weave||0)+warp
  const waiting=Math.min(logs,spare(state))+Math.min(vines,state.vine||0)
  const ready=!Object.keys(short).length
  return {id,need,have,short,logs,vines,warp,ready,done:ready?1:Math.min(.99,done/all),raw:Math.min(1,(done+waiting)/all)}
 }
 // The goal never burns the firewood the camp lives on. From autumn on the
 // whole winter's stock comes first, otherwise three mornings' worth.
 function winter(state){
  const p=game().winterPlan?.(state)
  return p&&(p.winter||p.until<=game().seasonDays)?p.need:0
 }
 const reserve=state=>Math.max(6,3*(game().upkeepWood?.(state)||1),winter(state))
 const spare=state=>Math.max(0,Math.floor((state.wood||0)-reserve(state)))
 // おまかせ advances the goal by two jobs a day (provisional), so a chair
 // takes about a day and a sauna two to three weeks. Without the limit a camp
 // left alone had every piece in 15 days. By hand there is no limit.
 const perDay=2
 const spent=state=>state.wish?.used?.d===game().calendarDay(state)?state.wish.used.n:0
 // before: the camp that made the choice, after: the camp it led to.
 function count(before,after,op,i){
  if(!after?.wish||!wishes(before).some(({job})=>job[0]===op&&job[1]===i))return
  after.wish.used={d:game().calendarDay(before),n:spent(before)+1}
 }
 const active=state=>state?.autoPolicy==='goal'&&!!state.wish
 // Jobs for will.js. They rank below food, water, rest and care (78 and up),
 // like the other おまかせ plans, and use the ordinary actions and costs.
 function wishes(state){
  if(!active(state)||state.end)return []
  const g=status(state)
  if(!g||g.ready||spent(state)>=perDay)return []
  const list=[],add=(score,op,i,why)=>list.push({score,job:[op,i],why})
  const rain=skills().raining(state),extra=spare(state),{short}=g
  const roof=!rain||typeof world==='undefined'||!world?.canProcess||world.canProcess()
  const indoors=rain||state.turn%4>=2
  if(roof){
   if(short.cloth&&!game().processError(state,6))add(84,'process',6,'手織り布の続きを編もう')
   if(g.warp&&state.vine>0)add(78,'process',1,'手織り布の編み地を用意しよう')
   for(const k of ['plantRope','weave'])if(short[k]&&(state.vine||0)>=raw[k])add(77,'process',processOf[k],'目標の家具の材料を作ろう')
   if(short.staves&&extra>=6)add(77,'process',2,'目標の家具の材料を作ろう')
   if(short.wood&&extra>=1){
    // Saw in large packs once a good load of logs is in. A plank or two over
    // stays in stock, which beats sawing single bundles day after day.
    const pack=short.wood>=9&&extra>=12?5:short.wood>=2&&extra>=4?4:3
    if(extra>=Math.min(short.wood,12)||indoors)add(76.5,'process',pack,'目標の家具の板材を作ろう')
   }
  }
  const logs=Math.max(0,g.logs-extra),saving=(state.wood||0)<reserve(state)
  const why=saving?'先に、くらしの薪をためよう':'目標の家具の木材を集めよう'
  if(logs&&short.stone)add(75,'mixed',0,'目標の家具の木と石を集めよう')
  if(logs){add(74,'wood',0,why);add(66,'drift',0,why)}
  if(short.stone)add(74,'stone',0,'目標の家具の石を集めよう')
  // Iron plates cannot be made. Go where the most scrap washes up, or to the
  // next best place, and bring the usual things home meanwhile.
  if(short.iron&&!logs&&!short.stone&&g.vines<=(state.vine||0)){
   const walks=[['drift',0],['mixed',0],['stone',0],['wood',0]].filter(([op])=>op!=='drift'||state.map!==1)
   // People leave the most of it by the old road, once a day (old-road.js).
   const road=game().roadside?.(state)
   if(road&&!road.reason&&road.distance<450)add(74,'roadside',0,'古い道路のそばで、鉄板を探そう')
   walks.forEach((job,n)=>add(73-n,...job,'集めながら、廃材の鉄板を探そう'))
  }
  // Vines only turn up beside the path, so take short walks that bring
  // something useful home as well.
  if(g.vines>(state.vine||0)&&!logs&&!short.stone){
   const walks=[['get',0],['drift',0],['get',1],['bamboo',0]]
   walks.slice(state.turn%4).concat(walks.slice(0,state.turn%4)).forEach(([op,i],n)=>add(70-n,op,i,'歩きながら、つるを探そう'))
  }
  return list
 }
 // The one craft that the camper may start alone: a part of the goal.
 const wants=(state,i)=>wishes(state).some(({job})=>job[0]==='process'&&job[1]===i)
 function set(state,id){
  if(!state||!valid(id))return false
  const prev=state.autoPolicy==='goal'?state.wish?.prev:state.autoPolicy
  state.wish={id,...(prev?{prev}:{})}
  state.autoPolicy='goal'
  return true
 }
 function clear(state){
  if(!state?.wish)return
  if(state.autoPolicy==='goal')state.autoPolicy=state.wish.prev
  // null, not deleted: the editor merges the finished camp over the old one.
  state.wish=null
 }
 // Called with the camp after a layout is confirmed. The goal is met once
 // every kind of piece in it has been added.
 function built(state,before=[]){
  if(!state?.wish)return false
  const count=(list,type)=>(list||[]).filter(p=>p.type===type).length
  const types=[...new Set(parts(state.wish.id).map(p=>p.type))]
  if(!types.length||!types.every(t=>count(state.layout,t)>count(before,t)))return false
  clear(state)
  return true
 }

 // ---- Everything below needs the page.
 const drawn=id=>MakeMenu.picture(id)
 // Two tones: finished materials, then logs and vines still to be processed.
 const meter=g=>'<u class="goalMeter" role="img" aria-label="'+Math.round(g.done*100)+'%"><s style="width:'+Math.round(g.raw*100)+'%"></s><i style="width:'+Math.round(g.done*100)+'%"></i></u>'
 const lacks=g=>materials.filter(k=>g.short[k]).map(k=>Pictos.amount(k==='wood'?'lumber':k,g.short[k])).join('')
 function chip(){
  const g=status(s)
  if(!g)return ''
  return '<button class="goalChip'+(g.ready?' ready':'')+'" data-a="buildGoal" title="'+(g.ready?'作る場所を選ぶ':'目標の家具')+'"><span class="goalPic">'+drawn(g.id)+'</span>'+
   (g.ready?'<b>'+icon('hammer',20)+'作る</b>':'<span class="goalSide">'+meter(g)+'<span class="goalLacks">'+lacks(g)+'</span></span>')+'</button>'
 }
 // In the おまかせ card: the plan and one press that keeps going until ready.
 function plan(){
  const g=status(s)
  return !g||g.ready?'':'<div class="goalPlan"><span class="goalPic">'+drawn(g.id)+'</span>'+meter(g)+'<button data-goal-run>'+icon('play',15)+'そろうまで続ける</button></div>'
 }
 function hint(g){
  if(g.ready)return ''
  const w=winter(s)
  if((g.logs>0)&&w&&s.wood<w)return icon('snow',17)+'<span>先に、冬ごしの薪をためます</span><b>'+Math.floor(s.wood)+' / '+w+'</b>'
  if(spent(s)>=perDay)return icon('moon',17)+'<span>今日の分は終わり。続きは、また明日</span>'
  if(g.short.cloth&&game().weaving(s).locked)return Pictos.art('cloth',18)+'<span>今日の分は終わり。続きは、また明日</span>'
  if(g.short.iron&&!g.logs&&!g.short.stone)return Pictos.art('iron',19)+'<span>鉄板は、古い道路のそばでよく見つかります。ほかの場所でもまれに拾えます</span>'
  if(g.vines>(s.vine||0))return Pictos.art('vine',19)+'<span>つるは、歩く道ばたでたまに見つかります</span>'
  return ''
 }
 const mine=id=>s?.wish?.id===id
 function toggle(id){
  if(mine(id))clear(s)
  else set(s,id)
  save();hud()
 }
 // Keep choosing one job at a time, like 自律, until the materials are in.
 function start(id){
  if(Planner.running||!s||s.end)return
  if(id&&!mine(id))set(s,id)
  const g=status(s)
  if(!g||g.ready)return
  s.autoPolicy='goal';s.wish.run=true
  s.queue??=[]
  before(s)
  if(!s.queue.length){notice('体調や残りの食料を確認してください');save();return}
  closeMenu();Life.close();save();Planner.run()
 }
 // The planner asks for the next job whenever its list is empty. The last
 // mark says that the game picked it, not the player.
 function before(state){
  const w=state?.wish
  if(!w?.run||state.end||state.queue?.length)return
  const g=status(state),pick=g&&!g.ready&&Autonomy.choice({...state,queue:[]})
  if(!pick){delete w.run;return}
  state.queue=[[pick.job[0],pick.job[1],null,1]]
 }
 // Away from the page the run hands over to away-sim.js and its safety rules.
 const errand=state=>!!state?.wish?.run&&(state.queue||[]).every(j=>j[3]===1)
 // The result is saved when a job starts; show it once the job is over.
 const label=state=>{const g=state?.wish?.run&&status(Journey.current?.before?.wish?Journey.current.before:state);return g?'　'+Math.floor(g.done*100)+'%':''}
 const halt=state=>{if(state?.wish)delete state.wish.run}
 function place(){
  const g=status(s)
  if(!g||Planner.running)return
  document.getElementById('goalReady')?.close()
  startEditor({item:g.id})
 }
 function tap(){
  const g=status(s)
  if(!g)return
  if(g.ready)place()
  else MakeMenu.reveal(g.id)
 }
 // Tell the player once, as soon as the camp is at rest.
 let retry=0,said=null
 const busy=()=>Planner.running||!!Journey.current||document.hidden||!!document.querySelector('dialog[open],#craft,#field,#designer,#lifeCard')||
  !document.body.matches('.play:not(.autoPlay,.roaming,.editing,.visiting,.watching,.quiet,.fireside,.mapping)')
 // Always a moment later, so a camp being opened settles its time away first.
 function check(){clearTimeout(retry);if(s?.wish)retry=setTimeout(look,400)}
 function look(){
  if(!s||s.end||!s.wish)return
  const g=status(s)
  if(!g)return
  if(!g.ready){if(s.wish.told){delete s.wish.told;said=null}return}
  if(s.wish.told)return
  if(busy()){
   // A list of the player's own goes on; a short line is enough until then.
   if(Planner.running&&!s.wish.run&&said!==s.wish.id&&!Journey.current){said=s.wish.id;notice('必要な材料がそろいました')}
   retry=setTimeout(look,700);return
  }
  s.wish.told=true;save()
  announce(g)
 }
 function announce(g){
  const d=document.createElement('dialog')
  d.id='goalReady';d.setAttribute('aria-labelledby','goalReadyTitle')
  const sick=Game.healthReason(s,'layout',0)
  d.innerHTML='<div class="goalGlow"><span class="goalPic">'+drawn(g.id)+'</span></div>'+
   '<h2 id="goalReadyTitle">必要な材料がそろいました</h2><p class="goalName">'+MakeMenu.title(g.id)+'</p>'+
   '<div class="goalHave">'+materials.filter(k=>g.need[k]).map(k=>'<span>'+Pictos.art(k==='wood'?'lumber':k,22)+icon('check',15)+'</span>').join('')+'</div>'+
   (sick?'<p class="goalSick">'+sick+'</p>':'')+
   '<button type="button" class="go" data-goal="place"'+(sick?' disabled':'')+'>'+icon('hammer',20)+' 作る場所を選ぶ</button>'+
   '<button type="button" class="goalLater" data-goal="later">あとで</button>'
  d.onclick=e=>{
   const b=e.target.closest('[data-goal]')
   if(!b)return
   d.close()
   if(b.dataset.goal==='place')place()
  }
  d.onclose=()=>d.remove()
  document.body.append(d);d.showModal()
  if(typeof CampAudio!=='undefined'&&!muted)CampAudio.discovery?.()
 }
 // The report after time away carries the news itself, with the same button.
 function report(before,state){
  const g=status(state)
  if(!g?.ready||status(before)?.ready||state!==s)return null
  s.wish.told=true;save()
  const el=document.createElement('div')
  el.className='goalNews'
  el.innerHTML='<span class="goalPic">'+drawn(g.id)+'</span><div><b>必要な材料がそろいました</b><button type="button">'+icon('hammer',17)+'作る場所を選ぶ</button></div>'
  el.querySelector('button').onclick=()=>{el.closest('dialog')?.close();place()}
  return el
 }
 return {perDay,spent,count,materials,parts,bill,valid,status,reserve,wishes,wants,active,set,clear,built,before,errand,label,halt,chip,plan,hint,mine,toggle,start,place,tap,check,report}
})()
if(typeof module!=='undefined')module.exports=BuildGoal
