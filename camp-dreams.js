'use strict'
// A wish points to one existing journal scene. Only the real action can
// write its first memory. Previewing, pinning and changing a wish are free.
const CampDreams=(()=>{
 const library=typeof DreamList!=='undefined'?DreamList:require('./dream-list.js')
 const catalog=typeof CampScenes!=='undefined'?CampScenes:require('./keepsake-list.js')
 const defs=new Map([...library.defs,...catalog.map(library.guide).filter(Boolean)].map(d=>[d.id,d]))
 const groups=['おすすめ',...library.groups,'朝から夜へ','野営地と旅','空模様','発見品']
 const choices=['morning','meal','rain','night','garden','twine','bath','sauna',...defs.keys()]
 const pictures=['cup','cook','rain','fire','leaf','hammock','goemon','sauna']
 const hours=[0,2,1,3,0,1,3,2]
 const row=id=>catalog.find(r=>r[0]===id)
 const current=state=>choices.includes(state.campDream)&&library.available(state.campDream,state.map)?state.campDream:''
 const done=(state,id)=>!!state.firstMoments?.[id]
 // Store only relative measurements and a palette, never the entire camp,
 // player names or editable furniture. Old journal entries have no sketch.
 function remember(state,id){
  if(!choices.includes(id)||!state.layout?.length||state.dreamCorners?.[id])return
  const layout=typeof Layout!=='undefined'?Layout:require('./layout.js')
  const game=typeof Game!=='undefined'?Game:require('./game.js')
  const kinds=['desk','chair','fire','goemon','hammock','sauna','coldBath','farm','tarp','roof','shelter','deck','wall','light','plant','cottage']
  const pieces=[]
  for(const p of state.layout){
   const k=game.furnitureRole(p)
   const type=k==='desk'||k==='chair'?k:p.type
   if(!kinds.includes(type)||!Number.isFinite(p.x)||!Number.isFinite(p.z)||!Number.isInteger(p.r)||p.type==='custom'&&!p.blocks?.length)continue
   const [w,d]=layout.dimensions(p)
   if(w>0&&d>0)pieces.push({type,x:p.x,z:p.z,r:p.r,w,d,color:p.paint==='black'?1:p.paint==='white'?2:0})
  }
  const focus={morning:'chair',meal:'desk',rain:'chair',night:'fire',bath:'goemon',twine:'hammock',garden:'farm',sauna:'sauna'}[id]
  const targets=defs.get(id)?.needs||[]
  const centre=pieces.find(p=>p.type===focus)||pieces.find(p=>targets.includes(p.type))||pieces[0]
  if(!centre)return
  const dist=p=>Math.hypot(p.x-centre.x,p.z-centre.z)
  state.dreamCorners??={}
  state.dreamCorners[id]=pieces.filter(p=>dist(p)<=4.5).sort((a,b)=>dist(a)-dist(b)).slice(0,24)
   .map(p=>[p.type,+((p.x-centre.x).toFixed(3)),+((p.z-centre.z).toFixed(3)),p.w,p.d,p.r,p.color])
 }
 const mark=(id,size)=>icon(row(id)?.[1]||'ai',size)
 const title=(id,map)=>TrailDiary.scene(id,map)[1]
 function select(state,id){
  if(id!==''&&(!choices.includes(id)||!library.available(id,state.map)))return false
  if(id)state.campDream=id
  else delete state.campDream
  return true
 }
 function idea(state){
  const id=current(state)
  if(!id)return ['ai','憧れを選ぶ','dreamBook']
  return [CampScore.earned(state,id)?'check':row(id)[1],title(id,state.map),'dreamBook']
 }
 function link(state){
  const id=current(state)
  return '<button class="layoutLink dreamLink" data-a="dreamBook">'+mark(id,20)+'<span>憧れのひととき</span><small>'+(id?title(id,state.map):progress(state))+'</small>'+icon('right',16)+'</button>'
 }
 function progress(state){return TrailDiary.count(state)+' / '+TrailDiary.listed(state).length}
 function plan(state,id){
  const steps=[],phase=state.turn%4,g=Game,wet=g.rainSound(state),weather=g.weather(state)
  const has=k=>state.layout?.some(p=>!p.joinery&&p.type===k)
  const add=(label,ok,menu='',pick='')=>steps.push({label,ok:!!ok,menu,pick})
  const build=(k,ok,label)=>add(label,ok,'makeMenu',k)
  const chair=()=>build('',g.equipped(state,'chair'),'椅子を置こう')
  const when=(label,ok)=>add(label,ok,'wait')
  const water=()=>add('飲み水1 L',state.water>=1,'waterMenu')
  let action='momentMenu',arg=row(id)[6],finish='',blocked=''
  const def=defs.get(id)
  if(def){
   const c=TrailDiary.context(state,def.op,arg)
   if(def.op==='device'){
    const placed=has(arg),held=state.salvage?.[arg]>0,wh=Appliances.use[arg][1]
    add(Salvage.names[arg]+' · '+(placed||held?'配置':'発見図鑑'),placed,held?'layout':'collection',arg)
    if(wh)add('手回し充電 · '+wh+' Wh',state.wattHours>=wh,placed?'charge':held?'layout':'collection',arg)
    if(arg==='RFcart'){add('香草1',state.food[1]>0,'getMenu');water()}
    if(arg==='RFtub')add('生活用水 3 L',state.raw+state.water>=3,'waterMenu')
   }
   for(const key of def.needs){
    const ok=library.check(key,c)
    const time=library.phases.indexOf(key),season=library.seasons.indexOf(key)
    if(time>=0){when(library.ruleNames[time],ok);continue}
    if(season>=0){when(g.countries[state.map].periods[season],ok);continue}
    switch(key){
     case 'early':when('朝7時まで',ok);break
     case 'midnight':when('深夜0〜3時',ok);break
     case 'daylight':when('朝から夕方',ok);break
     case 'shade':case 'lamp':case 'cottage':case 'windbreak':{
      const index={shade:3,lamp:5,cottage:6,windbreak:1}[key]
      if(!ok&&state.bare&&!state.built.includes(0))add('シェルターを建てる',false,'buildMenu',0)
      add(g.builds[index][0],ok,'buildMenu',index)
      break
     }
     case 'afterRain':when(state.map===2?'雪がやんだ直後':'雨がやんだ直後',ok);break
     case 'storm':when(state.map===2?'大雪':'嵐',ok);break
     case 'wind':when('強風',ok);break
     case 'cloud':when('くもり',ok);break
     case 'cold':when('5°C 以下',ok);break
     case 'chilly':when('10°C 以下',ok);break
     case 'warm':when('25°C 以上',ok);break
     case 'hot':when('27°C 以上',ok);break
     case 'river':add('川から100m以内',ok,'spots');break
     case 'pond':add('池から100m以内',ok,'spots');break
     case 'openSky':add('空の見える拠点へ',ok,'spots');break
     case 'cave':add('洞窟に拠点を作る',ok,'spots');break
     case 'ladder':
      if(!ok&&!state.site?.loft)add('大岩のある拠点へ',false,'spots')
      add('大岩のはしご',ok,state.site?.loft?'buildMenu':'spots','ladder');break
     case 'subspot':add('サブスポット',ok,'spots');break
     case 'lastNut':add('木の実を1個残す',ok,state.food[0]>1?'cookMenu':'getMenu');break
     case 'stress':when('満足度40以下',ok);break
     case 'catch':add('この時間帯に魚を釣る',ok,'getMenu');break
     case 'lounge':build('hammock',ok,'ハンモックを配置');break
     case 'radio':add('ラジオを配置',ok,state.salvage?.radio?'layout':'collection');break
     case 'charge':add('手回し充電 · 3 Wh',ok,has('radio')?'charge':'collection');break
     case 'work':build('sawBench',ok,'作業台');break
     case 'ember':
      if(!state.heat&&!state.embers)add('火を起こそう',false,'fireMenu')
      when('熾火になるまで待つ',ok);break
     case 'myChair':case 'myDesk':build('craft',ok,key==='myChair'?'椅子を設計する':'机を設計する');break
     case 'chair':chair();break
     case 'desk':build('',ok,'テーブルを置く');break
     case 'myFacing':case 'facing':add('椅子を食卓に向ける',ok,'layout');break
     case 'heat':add('火を起こそう',ok,'fireMenu');break
     case 'farm':add('畑を作る',ok,'farmMenu');break
     case 'busy':add('90分働く',ok,'materialsMenu');break
     case 'hike':add('遠出から3時間以内',ok,'getMenu');break
     case 'laundry':add('洗濯物を干す',ok,'waterMenu');break
     case 'shore':add('川か池から100m以内',ok,'spots');break
     case 'covered':add('タープの下に椅子を置く',ok,'layout');break
     case 'snow':when('雪の日',ok);break
     case 'freeze':when('氷点下',ok);break
     case 'rain':when(state.map===2?'雪の日':'雨の日',ok);break
     case 'clear':when('晴れ',ok);break
     case 'dry':when('雨や雪のない日',ok);break
     default:build(key,ok,Layout.catalog[key][0])
    }
   }
   if(def.op==='device')return {steps,action:'device',arg,finish:Appliances.name(arg),blocked:Appliances.reason(state,arg)}
   if(def.op==='spa')action='spaMenu'
   if(def.op==='moment'){
    if(arg===0){add('香草1',state.food[1]>0,'getMenu');water()}
    if(arg===1)water()
    if(arg===11&&id!=='trailSnack')add('木の実1',state.food[0]>0,'getMenu')
   }
  }
  switch(id){
   case 'morning':
    chair();build('',g.equipped(state,'desk'),'テーブルを置く')
    add('椅子を食卓に向ける',Memories.pairing(state,0),'layout')
    add('香草1',state.food[1]>0,'getMenu');water()
    when('朝',phase===0)
    break
   case 'rain':
    build('tarp',has('tarp')||has('roof'),'タープを張る');chair()
    add('タープの下に椅子を置く',Memories.pairing(state,5,true),'layout')
    when(state.map===2?'雪の日':'雨の日',state.map===2?weather.rain:wet)
    break
   case 'night':{
    if(state.site.cave)add('空の見える拠点へ',false,'spots')
    add('火床を作る',!state.bare||state.pit||has('fireStove'),'fireMenu')
    const view=Memories.fireView(state)
    build('',view.hasChair,'椅子を置こう')
    add('焚き火に椅子を向ける',view.facing,'layout')
    if(view.reason)add(view.reason,false,'layout')
    when('晴れた夜',phase===3&&weather.w===0)
    add('火を起こそう',state.heat||state.embers,'fireMenu')
    break
   }
   case 'garden':
    add('畑を作る',has('farm'),'farmMenu');chair()
    when('朝',phase===0)
    break
   case 'twine':
    build('hammock',has('hammock'),'ハンモックを作る')
    when('昼',phase===1);action='spaMenu';arg=5
    break
   case 'bath':
    build('goemon',has('goemon'),'五右衛門風呂を作る')
    when('晴れた夜',phase===3&&weather.w===0);action='spaMenu';arg=4
    break
   case 'sauna':
    build('sauna',has('sauna'),'サウナを作る')
    build('coldBath',has('coldBath'),'水風呂を作る')
    action='spaMenu';arg=3
    if(state.spa?.turn===state.turn){
     const mask=state.spa.mask
     if(!(mask&4)&&(mask&1))arg=mask&2?2:1
    }
    break
  }
  if(id==='meal'||def?.op==='savor'){
   const any=arg==='*'
   const ready=g.prepared(state).find(p=>p.slow&&(any?library.fits(id,g,state,p.id):p.id===arg))
   if(any&&id!=='meal'){
    // The goal can be met with more than one recipe. Highlight a suitable
    // one without changing a separate recipe goal or spending ingredients.
    const rank=d=>Number(!!d.err)*100+Number(d.err?.startsWith('料理 Lv.'))*50+d.missing.length
    arg=ready?.id??g.recipes.map((_,i)=>i).filter(i=>library.fits(id,g,state,i))
     .map(i=>[i,rank(g.savor(state,i))]).sort((a,b)=>a[1]-b[1])[0][0]
   }
   const label=id==='meal'?'とっておきの一皿を作る':g.recipes[arg][0]
   if(!ready&&def?.map!=null){
    // Give regional ingredients their own season and gathering shortcut.
    for(const [key,n] of Object.entries(g.recipes[arg][1])){
     const k=Number(key)
     if(k<7)continue
     const available=g.inSeason(state).includes(k),held=state.food[k]>=n
     const seasons=g.countries[state.map].periods.filter((_,i)=>g.inSeason(state,i).includes(k))
     add(g.foods[k]+(available||held?'':' · '+seasons.join(' / ')),held,available?'getMenu':'seasonGuide')
    }
   }
   add(label,ready,'slowMeal')
   return {steps,action:ready?'eatMenu':'slowMeal',arg:ready?.id??arg,finish:ready?'食事を楽しむ':label}
  }
  if(action==='spaMenu'){
   const p=g.spaPlan(state,arg)
   if(p.wood)add('薪 '+p.wood,state.wood>=p.wood,'materialsMenu')
   if(p.water)add('生活用水 '+p.water+' L',(state.raw||0)>=p.water,'waterMenu')
   if(p.hydration)add('水分補給',state.hydration>p.hydration,'waterMenu')
   finish=p.name;blocked=p.err
  }else{
   const job=Memories.jobs(state)[arg]
   finish=job.name
   blocked=job.err
  }
  return {steps,action,arg,finish,blocked}
 }
 function picture(id,map){
  const def=defs.get(id)
  if(map===2&&['rain','rainFarm','canvas'].includes(id))return icon('snow',42)
  if(def?.op==='savor'){
   const i=def.i==='*'?{fish:2,crop:30,soup:3,feast:6}[id]:def.i
   return '<span class="mealPhoto" style="--col:'+i%10+';--line:'+Math.floor(i/10)+'"></span>'
  }
  if(def){
   const piece=def.needs.find(k=>['goemon','sauna','coldBath','hammock','armchair','vineChair','light','plant','deck','roundTable','bench','tarp'].includes(k))
   if(piece)return BuildArt.thumbnail(piece)
   if(id==='mySeat')return BuildArt.thumbnail('campChair')
   if(id==='myTable')return BuildArt.thumbnail('table')
   return mark(id,40)
  }
  const k=pictures[choices.indexOf(id)]
  if(['goemon','hammock','sauna'].includes(k))return BuildArt.thumbnail(k)
  if(id==='meal')return '<span class="mealPhoto" style="--col:0;--line:0"></span>'
  return Memories.picture(row(id)[6],id==='rain',map)
 }
 const groupOf=id=>id==='waterwheel'?7:defs.get(id)?.group||0
 function gallery(state,group,shown){
  const id=current(state),recorded=group===-1
  const visible=choices.filter(k=>library.available(k,state.map)||done(state,k))
  if(done(state,'waterwheel'))visible.push('waterwheel')
  const present=visible.filter(k=>done(state,k))
  const tabs=groups.map((label,j)=>'<button data-a="dreamGroup" data-i="'+j+'" aria-pressed="'+(j===group)+'">'+(j===5?flag(state.map)+'<span>'+label+'</span>':label)+'</button>').join('')
  const keys=recorded?present.sort((a,b)=>state.firstMoments[b].turn-state.firstMoments[a].turn):visible.filter(k=>groupOf(k)===group)
  // Put finds the camper can use or place first. Keep completed memories chronological.
  const owned=k=>{
   const item=defs.get(k)?.i
   return state.layout?.some(p=>p.type===item)?2:state.salvage?.[item]>0?1:0
  }
  if(group===9)keys.sort((a,b)=>owned(b)-owned(a))
  const tiles=keys.map(k=>{
   const checked=done(state,k),map=state.firstMoments?.[k]?.map??state.map
   const def=defs.get(k),base=CampScore.reward(k)
   const item=def?.op==='device'&&owned(k)?def.i:''
   const art=item?'<span data-find="'+item+'">'+mark(k,36)+'</span>':k==='waterwheel'?mark(k,36):picture(k,map)
   return '<button data-a="'+(checked?'dreamView':'dreamPick')+'" data-dream="'+k+'" aria-pressed="'+(id===k)+'">'+
    '<i>'+art+'</i><b>'+title(k,map)+(base?'<small class="dreamYP">'+base+' YP</small>':'')+'</b>'+(checked?'<em aria-label="達成">'+icon('check',16)+'</em>':'')+'</button>'
  }).join('')
  const region=group===5?'<p class="dreamRegion">'+flag(state.map)+Game.countries[state.map].region+'</p>':''
  const back=shown&&shown!==id?'<button data-a="dreamBook">'+(id?'目標に戻る':'一覧に戻る')+'</button>':id?'<button data-a="dreamPick" data-dream="">選択を外す</button>':''
  const filter='<button class="dreamFilter" data-a="dreamGroup" data-i="'+(recorded?groupOf(id):-1)+'" aria-pressed="'+recorded+'">'+icon('check',16)+'<span>達成済み</span> '+progress(state)+'</button>'
  return '<div class="dreamMenu"><span class="dreamSwitch">'+back+'</span>'+filter+'</div><div class="dreamGroups">'+tabs+'</div>'+region+
   (tiles?'<section class="dreamTiles">'+tiles+'</section>':'<p class="dreamHint">初めて叶えたひとときが、ここに残ります。</p>')
 }
 function thumbnails(root){
  if(!world)return
  const items=[...root.querySelectorAll('.dreamTiles [data-find]')]
  function next(){
   const node=items.shift()
   if(!node?.isConnected)return
   const img=new Image()
   img.alt=Salvage.names[node.dataset.find]
   const src=world.thumbnail(node.dataset.find)
   if(src){img.src=src;node.replaceChildren(img)}
   if(items.length)requestAnimationFrame(next)
  }
  if(items.length)requestAnimationFrame(next)
 }
 function changeGroup(state,i){
  if(!Number.isInteger(i)||i!==-1&&!groups[i])return
  const page=document.querySelector('#modal .dreamGallery')
  if(page){
   page.innerHTML=gallery(state,i,page.dataset.shown)
   thumbnails(page)
   DreamPhotos.checkmarks(page,state)
   if(page.getBoundingClientRect().top<document.querySelector('#modal header').getBoundingClientRect().bottom)page.scrollIntoView({block:'start'})
  }
 }
 function memory(state,id){
  const c=state.firstMoments[id]
  const sketch=campSketch(state.dreamCorners?.[id],id)
  const recent=(state.diary||[]).filter(v=>v?.key===id&&(v.turn!==c.turn||v.at!==c.at||v.spot!==c.spot))
  const dish=d=>Number.isInteger(d.dish)&&Game.recipes[d.dish]?'<b>'+Game.recipes[d.dish][0]+'</b>':''
  const history=recent.length?'<details><summary>その後の記録　'+recent.length+'</summary>'+recent.map(d=>'<p>'+dish(d)+'<small>'+TrailDiary.date(d)+'</small></p>').join('')+'</details>':''
  return '<section class="dreamMemory">'+icon('check',18)+' 憧れが叶いました'+
   '<button class="dreamPhoto" data-a="dreamPhoto" data-dream="'+id+'" hidden><img alt=""><span>'+icon('camera',17)+'</span></button>'+
   (sketch?'<details class="dreamDrawing" open><summary>あの日の配置</summary>'+sketch+'</details>':'')+dish(c)+'<p>'+TrailDiary.scene(id,c.map)[2]+'</p><small>'+TrailDiary.date(c)+'</small>'+history+'</section>'
 }
 function book(state,group){
  const active=current(state),view=group?.record
  const id=view&&row(view)&&done(state,view)?view:active,met=id&&done(state,id)
  const paid=!!id&&CampScore.earned(state,id),canRepeat=met&&choices.includes(id)&&library.available(id,state.map)&&!paid
  const history=met&&(!canRepeat||!!view)
  const map=history?state.firstMoments[id].map:state.map
  const needs=defs.get(id)?.needs||[],time=library.phases.findIndex(k=>needs.includes(k))
  const art=Memories.panorama(time>=0?time:hours[choices.indexOf(id)]??2,id==='rain'||needs.includes('rain')||needs.includes('snow'),state.map===2)
  const base=CampScore.reward(id)
  const badge=base?'<span class="dreamBase"><span>基礎YP</span> '+base+'</span>':''
  const banner='<div class="dreamSky">'+art+badge+'<strong>'+(id?title(id,map):'どんな時間を過ごしたい？')+'</strong></div>'
  let main=''
  if(history){
   if(canRepeat)main='<button class="go joyReplay" data-a="dreamPick" data-dream="'+id+'">'+icon('rotate',17)+' <span>今日も目指す</span></button>'
   main+=memory(state,id)
  }
  else if(id){
   const {steps,action,arg,finish,blocked}=plan(state,id)
   const next=steps.findIndex(step=>!step.ok)
   main='<div class="dreamSteps">'+steps.map(({label,ok,menu},i)=>
    '<button data-a="dreamStep" data-i="'+i+'" class="'+(ok?'ready':i===next?'todo':'')+'" '+(ok||menu==='wait'?'disabled':'')+'>'+
    (ok?icon('check',16):menu==='wait'?icon('clock',16):'')+'<span>'+label+'</span>'+(ok||menu==='wait'?'':icon('next',15))+'</button>').join('')+'</div>'
   const target=next<0?-1:next,ready=next<0&&!blocked
   const caption=steps[next]?.menu==='wait'?'基地に戻って待つ':next>=0?steps[next].label:blocked||finish
   main+='<button class="go dreamGo" data-a="dreamStep" data-i="'+target+'" '+(next<0&&blocked?'disabled':'')+'>'+icon(ready?'play':'right',18)+caption+'</button>'
  }
  if(met&&!history)main+='<details class="joyMemory"><summary>初めての記録</summary>'+memory(state,id)+'</details>'
  const tab=Number.isInteger(group)&&groups[group]?group:group?.recorded?-1:groupOf(id)
  const design='<div class="dreamDesign"><button data-a="layout">'+icon('plan',21)+'配置を考える</button>'+
   '<button data-a="makeMenu" data-tab="furniture" data-pick="">'+icon('hammer',21)+'家具を作る</button>'+
   '<button data-a="dreamInspire">'+icon('camera',21)+'見本</button></div>'
  return '<div class="dreamBook"><section class="dreamDetail">'+banner+'<p class="dreamLead">'+(id?TrailDiary.scene(id,map)[3]:'自分だけの秘密基地で、憧れのひとときを。')+'</p>'+main+'</section>'+ScoreUI.link(state,paid,id)+design+
   '<div class="dreamGallery" data-shown="'+id+'">'+gallery(state,tab,id)+'</div><p class="dreamHint">期限はありません。体験した瞬間は記録に残ります。</p></div>'
 }
 function follow(i){
  const id=current(s)
  if(!id||CampScore.earned(s,id))return show('dreamBook')
  const {steps,action,arg,blocked}=plan(s,id)
  if(i===-1&&(blocked||steps.some(p=>!p.ok)))return show('dreamBook')
  const step=i===-1?{menu:action}:steps[i]
  if(!step||step.ok)return show('dreamBook')
  const {menu,pick}=step
  if(CampNav.busy()){
   if(menu==='makeMenu')return Planner.open({tab:3})
   if(menu!=='wait'&&!CampNav.allowed(menu))return CampNav.later()
  }
  closeMenu()
  if(menu==='wait')return
  if(menu==='spots')return Spots.open()
  if(menu==='collection')return collectionView(pick)
  if(menu==='device'||menu==='charge'){
   const type=menu==='device'?arg:pick||'radio'
   return world?Appliances.open(Layout.initial(s).findIndex(p=>p.type===type)):collectionView(type)
  }
  if(menu==='buildMenu'){
   show(menu)
   const selector=pick==='ladder'?'[data-a=ladder]':'[data-a=build][data-i="'+pick+'"]'
   const target=document.querySelector('#modal '+selector)?.closest('article')
   if(target){target.classList.add('dreamDish');target.scrollIntoView({block:'center'})}
   return
  }
  if(menu==='makeMenu'){
   const tab=['tarp','deck'].includes(pick)?'house':['light','plant'].includes(pick)?'decor':['sauna','coldBath','goemon','hammock'].includes(pick)?'rest':'furniture'
   return MakeMenu.open({tab,pick})
  }
  if(menu==='layout')return startEditor({item:pick})
  if(menu==='farmMenu')return FarmUI.open()
  if(menu==='momentMenu')return Memories.open(arg)
  if(menu==='spaMenu')return show('spaMenu',arg)
  if(menu==='slowMeal'||menu==='eatMenu'){
   show('cookMenu',menu==='slowMeal'?'slowMeal':'eat')
   const target=document.querySelector('#modal [data-a="'+(menu==='slowMeal'?'savor':'eat')+'"][data-i="'+arg+'"]')?.closest('article')
   if(target){target.classList.add('dreamDish');target.scrollIntoView({block:'center'})}
   return
  }
  show(menu)
 }
 return {choices,select,current,idea,plan,book,link,progress,follow,done,title,remember,changeGroup,thumbnails}
})()
if(typeof module!=='undefined')module.exports=CampDreams

// A little ink-and-wash drawing of the corner as it was on that day.
function campSketch(data,id){
 if(!Array.isArray(data))return ''
 const items=data.slice(0,24).filter(a=>Array.isArray(a)&&a.length===7&&a.slice(1).every(v=>Number.isFinite(v)&&Math.abs(v)<=30)&&a[3]>0&&a[4]>0)
 if(!items.length)return ''
 const ext=[0,0,0,0],dark=id==='night'||id==='bath'
 let art=''
 function project(x,y,z){
  const a=.89*x-.56*z,b=.31*x+.49*z-y
  ext[0]=Math.min(ext[0],a);ext[1]=Math.min(ext[1],b);ext[2]=Math.max(ext[2],a);ext[3]=Math.max(ext[3],b)
  return a.toFixed(3)+','+b.toFixed(3)
 }
 function face(points,c){
  art+='<polygon points="'+points.map(p=>project(...p)).join(' ')+'" fill="'+c+'"/>'
 }
 const oak=['#ffc77b','#bb7744','#955330'],pine=['#91be97','#508767','#3e6650'],snow=['#fffbec','#e6dfc7','#bfbca8'],coal=['#627171','#364846','#1e2c31']
 function box(x,y,z,w,h,d,palette){
  const row=t=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+i*w/2,t,z+j*d/2])
  const a=row(y),b=row(y+h)
  face([a[3],a[2],b[2],b[3]],palette[1]);face([a[2],a[1],b[1],b[2]],palette[2]);face(b,palette[0])
 }
 const rank=([k,x,z])=>k==='deck'?-20:k==='roof'||k==='tarp'?20:x*.55+z*.9
 for(const [k,x,z,w,d,r,color] of items.sort((a,b)=>rank(a)-rank(b))){
  const paint=color===1?coal:color===2?snow:null
  if(k==='desk'||k==='chair'){
   const h=k==='desk'?.72:.38,c=paint||(k==='desk'?oak:pine)
   for(const i of [-1,1])for(const j of [-1,1])box(x+i*w*.38,0,z+j*d*.37,.085,h,.085,oak)
   box(x,h,z,w,.1,d,c)
   if(k==='chair'){
    const [dx,dz]=Layout.rotate(0,-1,r)
    box(x+dx*w*.43,h+.1,z+dz*d*.43,dx?.1:w,.48,dz?.1:d,c)
   }else{
    box(x,h+.1,z,.16,.16,.16,snow)
    box(x,h+.26,z,.12,.007,.12,oak)
   }
  }else if(k==='tarp'||k==='roof'||k==='shelter'||k==='cottage'||k==='sauna'){
   const h=k==='shelter'?.04:1.75
   if(k==='sauna'||k==='cottage'){
    box(x,0,z,w,h,d,paint||oak)
    box(x,0,z+d/2,w*.35,h*.82,.08,pine)
   }else if(k!=='shelter')for(const i of [-1,1])for(const j of [-1,1])box(x+i*w/2,0,z+j*d/2,.065,h,.065,coal)
   const peak=h+(k==='shelter'?1.45:.47)
   face([[x-w/2,h,z+d/2],[x,peak,z+d/2],[x+w/2,h,z+d/2]],k==='shelter'?'#594729':'#c69059')
   for(const sign of [-1,1])face([[x,peak,z-d/2],[x,peak,z+d/2],[x+sign*w/2,h,z+d/2],[x+sign*w/2,h,z-d/2]],sign<0?'#ffc365':'#de8245')
  }else if(k==='hammock'){
   const point=(a,b)=>[x+a*w,b,z-a*d]
   for(const a of [-.45,.45])box(x+a*w,0,z-a*d,.12,1.36,.12,oak)
   face([point(-.45,1.27),point(0,.61),point(.45,1.27),point(.2,.5),point(0,.36),point(-.2,.5)],'#ee8950')
  }else if(k==='fire'){
   box(x,0,z,w*.72,.14,d*.72,coal)
   for(const i of [-1,1,0])face([[x-.27,.17,z],[x+.27,.17,z],[x+i*.28,.94-Math.abs(i)*.35,z]],i?'#f47038':'#ffd75c')
  }else if(k==='goemon'||k==='coldBath'){
   box(x,0,z,w,.72,d,paint||oak)
   box(x,.72,z,w*.82,.04,d*.82,['#a1dae0','#65b0b5','#4b939c'])
  }else if(k==='farm'){
   box(x,0,z,w,.15,d,oak)
   for(const i of [-1,0,1])box(x+w*.3*i,.15,z,w*.18,.19,d*.83,pine)
  }else if(k==='light'||k==='plant'){
   box(x,0,z,.1,.7,.1,oak);box(x,.7,z,.35,.45,.35,k==='light'?snow:pine)
  }else if(k==='deck'||k==='wall')box(x,0,z,w,k==='wall'?.68:.04,d,paint||oak)
 }
 if(!art)return ''
 const [x,y,u,v]=ext
 return '<div class="dreamSketch'+(dark?' dusk':'')+'"><svg viewBox="'+[x-.38,y-.26,u-x+.76,v-y+.54].join(' ')+'" stroke="#5538227a" stroke-width=".018" stroke-linejoin="round" role="img" aria-label="あの日の基地">'+art+'</svg></div>'
}
