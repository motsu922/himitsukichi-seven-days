'use strict'
// A wish points to one existing journal scene. Only the real action can
// write its first memory. Previewing, pinning and changing a wish are free.
const CampDreams=(()=>{
 const library=typeof DreamList!=='undefined'?DreamList:require('./dream-list.js')
 const defs=new Map(library.defs.map(d=>[d.id,d]))
 const groups=['おすすめ',...library.groups]
 const choices=['morning','meal','rain','night','garden','twine','bath','sauna',...defs.keys()]
 const pictures=['cup','cook','rain','fire','leaf','hammock','goemon','sauna']
 const hours=[0,2,1,3,0,1,3,2]
 const row=id=>TrailDiary.catalog.find(r=>r[0]===id)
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
  return [done(state,id)?'check':row(id)[1],title(id,state.map),'dreamBook']
 }
 function link(state){
  const id=current(state)
  return '<button class="layoutLink dreamLink" data-a="dreamBook">'+mark(id,20)+'<span>憧れのひととき</span>'+(id?'<small>'+title(id,state.map)+'</small>':'')+icon('right',16)+'</button>'
 }
 function plan(state,id){
  const steps=[],phase=state.turn%4,g=Game,wet=g.rainSound(state),weather=g.weather(state)
  const has=k=>state.layout?.some(p=>p.type===k)
  const add=(label,ok,menu='',pick='')=>steps.push({label,ok:!!ok,menu,pick})
  const build=(k,ok,label)=>add(label,ok,'makeMenu',k)
  const chair=()=>build('',g.equipped(state,'chair'),'椅子を置こう')
  const when=(label,ok)=>add(label,ok,'wait')
  const water=()=>add('飲み水1 L',state.water>=1,'waterMenu')
  let action='momentMenu',arg=row(id)[6],finish='',blocked=''
  const def=defs.get(id)
  if(def){
   const c=TrailDiary.context(state,def.op,arg)
   for(const key of def.needs){
    const ok=library.check(key,c)
    const time=library.phases.indexOf(key),season=library.seasons.indexOf(key)
    if(time>=0){when(library.ruleNames[time],ok);continue}
    if(season>=0){when(g.countries[state.map].periods[season],ok);continue}
    switch(key){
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
   if(def.op==='spa')action='spaMenu'
   if(def.op==='moment'){
    if(arg===0){add('香草1',state.food[1]>0,'getMenu');water()}
    if(arg===1)water()
    if(arg===11)add('木の実1',state.food[0]>0,'getMenu')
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
   case 'night':
    if(state.site.cave)add('空の見える拠点へ',false,'spots')
    add('火床を作る',!state.bare||state.pit||has('fireStove'),'fireMenu')
    chair()
    add('焚き火に椅子を向ける',Memories.pairing(state,2,true),'layout')
    when('晴れた夜',phase===3&&weather.w===0)
    add('火を起こそう',state.heat||state.embers,'fireMenu')
    break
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
   const ready=g.prepared(state).find(p=>p.slow&&(id==='meal'||p.id===arg))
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
  if(def?.op==='savor')return '<span class="mealPhoto" style="--col:'+def.i%10+';--line:'+Math.floor(def.i/10)+'"></span>'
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
 function gallery(state,group){
  const id=current(state)
  const tabs=groups.map((label,j)=>'<button data-a="dreamGroup" data-i="'+j+'" aria-pressed="'+(j===group)+'">'+(j===5?flag(state.map)+'<span>'+label+'</span>':label)+'</button>').join('')
  const tiles=choices.filter(k=>library.available(k,state.map)&&(defs.get(k)?.group||0)===group).map(k=>{
   const checked=done(state,k)
   return '<button data-a="dreamPick" data-dream="'+k+'" aria-pressed="'+(id===k)+'">'+
    '<i>'+picture(k,state.map)+'</i><b>'+title(k,state.map)+'</b>'+(checked?'<em aria-label="達成">'+icon('check',16)+'</em>':'')+'</button>'
  }).join('')
  const region=group===5?'<p class="dreamRegion">'+flag(state.map)+Game.countries[state.map].region+'</p>':''
  return '<div class="dreamGroups">'+tabs+'</div>'+region+'<section class="dreamTiles">'+tiles+'</section>'
 }
 function changeGroup(state,i){
  if(!Number.isInteger(i)||!groups[i])return
  const page=document.querySelector('#modal .dreamGallery')
  if(page)page.innerHTML=gallery(state,i)
 }
 function book(state,group){
  const id=current(state),met=id&&done(state,id)
  const needs=defs.get(id)?.needs||[],time=library.phases.findIndex(k=>needs.includes(k))
  const art=Memories.panorama(time>=0?time:hours[choices.indexOf(id)]??2,id==='rain'||needs.includes('rain')||needs.includes('snow'),state.map===2)
  const banner='<div class="dreamSky">'+art+'<strong>'+(id?title(id,state.map):'どんな時間を過ごしたい？')+'</strong></div>'
  let main=''
  if(met){
   const c=state.firstMoments[id]
   main='<section class="dreamMemory">'+icon('check',18)+' 憧れが叶いました'+campSketch(state.dreamCorners?.[id],id)+'<p>'+TrailDiary.scene(id,c.map)[2]+'</p><small>'+TrailDiary.date(c)+'</small></section>'
  }else if(id){
   const {steps,action,arg,finish,blocked}=plan(state,id)
   const next=steps.findIndex(step=>!step.ok)
   main='<div class="dreamSteps">'+steps.map(({label,ok,menu},i)=>
    '<button data-a="dreamStep" data-i="'+i+'" class="'+(ok?'ready':i===next?'todo':'')+'" '+(ok||menu==='wait'?'disabled':'')+'>'+
    (ok?icon('check',16):menu==='wait'?icon('clock',16):'')+'<span>'+label+'</span>'+(ok||menu==='wait'?'':icon('next',15))+'</button>').join('')+'</div>'
   const target=next<0?-1:next,ready=next<0&&!blocked
   const caption=steps[next]?.menu==='wait'?'基地に戻って待つ':next>=0?steps[next].label:blocked||finish
   main+='<button class="go dreamGo" data-a="dreamStep" data-i="'+target+'" '+(next<0&&blocked?'disabled':'')+'>'+icon(ready?'play':'right',18)+caption+'</button>'
  }
  const tab=Number.isInteger(group)&&groups[group]?group:defs.get(id)?.group||0
  const design='<div class="dreamDesign"><button data-a="layout">'+icon('plan',21)+'配置を考える</button>'+
   '<button data-a="makeMenu" data-tab="furniture" data-pick="">'+icon('hammer',21)+'家具を作る</button>'+
   '<button data-a="dreamInspire">'+icon('camera',21)+'見本</button></div>'
  return '<div class="dreamBook">'+banner+'<p class="dreamLead">'+(id?TrailDiary.scene(id,state.map)[3]:'自分だけの秘密基地で、憧れのひとときを。')+'</p>'+main+design+
   (id?'<div class="dreamSwitch"><b>'+(met?'次の憧れ':'ほかの憧れ')+'</b><button data-a="dreamPick" data-dream="">選択を外す</button></div>':'')+
   '<div class="dreamGallery">'+gallery(state,tab)+'</div><p class="dreamHint">期限はありません。体験した瞬間は記録に残ります。</p>'+
   '<button class="layoutLink" data-a="album">'+icon('book',18)+' とっておきの瞬間　'+TrailDiary.count(state)+' / '+TrailDiary.listed(state).length+icon('right',16)+'</button></div>'
 }
 function follow(i){
  const id=current(s)
  if(!id||done(s,id))return show('dreamBook')
  const {steps,action,arg,blocked}=plan(s,id)
  if(i===-1&&(blocked||steps.some(p=>!p.ok)))return show('dreamBook')
  const step=i===-1?{menu:action}:steps[i]
  if(!step||step.ok)return show('dreamBook')
  const {menu,pick}=step
  closeMenu()
  if(menu==='wait')return
  if(menu==='spots')return Spots.open()
  if(menu==='makeMenu'){
   const tab=['tarp','deck'].includes(pick)?'house':['light','plant'].includes(pick)?'decor':['sauna','coldBath','goemon','hammock'].includes(pick)?'rest':'furniture'
   return MakeMenu.open({tab,pick})
  }
  if(menu==='layout')return startEditor()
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
 return {choices,select,current,idea,plan,book,link,follow,done,title,remember,changeGroup}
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
