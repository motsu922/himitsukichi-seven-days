'use strict'
// Touch a thing in the camp and what it can be used for appears beside it as
// pictures (user's ask, Dec 31): a table or a fire offers the dishes to cook,
// a tank the washing and drinking, a bed the rest. Choosing one is the order.
// life.js owns the taps, the card and the reservations; this file knows what
// each thing offers and draws the choices.
const TouchMenu=(()=>{
 const copy=p=>structuredClone({...p,sandbox:undefined})
 const link=(a,icon,name,extra={})=>({link:a,icon,name,...extra})
 const job=(...list)=>list.map(j=>({jobs:[Array.isArray(j)?j:[j,0]]}))
 const night=p=>p.turn%4===3
 const spaOf={sauna:[0,3],coldBath:[1,3],goemon:[4],hammock:[5]}
 // The quiet moments that can be enjoyed right now at this kind of thing.
 const moments=(p,ids,n=3)=>{
  const all=Memories.jobs(p)
  return job(...ids.filter(i=>all[i]&&!all[i].err).slice(0,n).map(i=>['moment',i]))
 }
 const water=p=>[0,1].filter(i=>Number.isFinite(Game.waterDist(p,i))).map(i=>['fetch',i]).sort((a,b)=>Number(Game.needsBoat(p,...a))-Number(Game.needsBoat(p,...b))||Game.waterDist(p,a[1])-Game.waterDist(p,b[1]))
 const pail=p=>typeof RainBucket!=='undefined'&&RainBucket.amount(p)?['pour']:[]
 const boil=p=>p.raw&&p.water<Game.tankCapacity&&!p.heat?['heat','boil']:['boil']
 const packs=()=>({page:'pack',icon:'pack',name:'携行食'})
 const rest=p=>night(p)?'sleep':'rest'
 const things={
  heater:p=>({state:[Pictos.amount('wood',p.wood)],
   jobs:[...job(...(p.heat?[]:['heat']),'boil','kindle',...(p.heat||p.embers?['outFire']:[])),...moments(p,[2,9],1)],
   links:[...(p.heat||p.embers?[link('barbecue','rod','串焼き',{food:5}),link('fireside','eye','眺める')]:[])],dishes:d=>d.hot}),
  grill:(p,piece,index)=>({state:[Pictos.amount('food',p.full)],jobs:job('heat'),links:[{run:()=>GrillUI.open(index),icon:'fire',food:5,name:'串焼き'}],dishes:d=>d.hot}),
  desk:p=>({state:[Pictos.amount('food',p.full)],dishes:()=>true,first:true,
   jobs:[...job('drink','tidy'),...moments(p,[0],1),...(Skills.canStudy(p,6)?job(['study',6]):[])],links:[packs(),link('cookMenu','cook','全レシピ',{tab:'cook'})]}),
  kitchen:p=>({state:[Pictos.amount('food',p.full)],dishes:()=>true,first:true,jobs:job(...boil(p),'tidy'),links:[packs(),link('cookMenu','cook','全レシピ',{tab:'cook'})]}),
  shelf:p=>({state:[Pictos.amount('pack',Game.portions(p))],packs:true,jobs:[],links:[link('journal','bag','持ち物'),link('collection','pack','発見品')]}),
  tank:p=>({state:[Pictos.amount('raw',(p.raw||0)+'L'),Pictos.amount('water',p.water+'L')],jobs:job('drink','wash','tidy','launder','rinse',...boil(p),...pail(p),...water(p)),links:[]}),
  // The rain pail: what it holds now, and the two ways to use it.
  bucket:p=>({state:[Pictos.amount('raw',RainBucket.amount(p)+' / '+RainBucket.daily+'L',false,RainBucket.snowy(p)&&RainBucket.amount(p)?'雪':'雨水')],jobs:job('pour',...boil(p)),links:[link('waterMenu','drop','水くみ・手洗い')]}),
  wash:p=>({state:[Pictos.amount('water',p.water+'L')],jobs:job('tidy','wash','launder','rinse',...water(p))}),
  rack:p=>({state:[Pictos.amount('rain',p.wet+'%',false,'濡れ')],jobs:job('launder','heat',rest(p))}),
  logs:p=>({state:[Pictos.amount('wood',p.wood)],jobs:job('heat','kindle',['process',3],['process',4],['wood',0],['mixed',0]),links:[link('makeMenu','hammer','作る')]}),
  work:p=>({state:[Pictos.amount('lumber',p.lumber||0)],jobs:[...job(...Game.processes.map((_,i)=>['process',i])),...(Skills.canStudy(p,4)?job(['study',4]):[])],links:[link('makeMenu','hammer','作る')]}),
  bed:p=>({state:[Pictos.amount('heart',p.hp)],jobs:[...job(rest(p),...(p.meds?['med']:[])),...moments(p,[6,7])]}),
  shelter:p=>({state:[Pictos.amount('heart',p.hp)],jobs:[...job(rest(p),'mow',...(p.meds?['med']:[])),...moments(p,[5,6])],links:[link('makeMenu','hammer','強化',{tab:'house'}),link('wardrobe','shirt','着替え')]}),
  chair:p=>({state:[Pictos.amount('heart',p.hp)],jobs:[...job(rest(p),'drink'),...moments(p,[0,1,2,4,5,10,8,11],4)],links:[link('momentMenu','cup','ひととき')]}),
  spa:(p,piece)=>({state:[Pictos.amount('wood',p.wood),Pictos.amount('raw',(p.raw||0)+'L')],
   jobs:[...job(...spaOf[piece.type].filter(i=>Game.spaOptions(p)[i]).map(i=>['spa',i])),...(piece.type==='hammock'?[...moments(p,[3]),...job(rest(p))]:job(...water(p).slice(0,1),['wood',0]))],links:[link('spaMenu','spa','湯浴み')]}),
  light:p=>({jobs:[...job(rest(p)),...moments(p,[2,5,10])],links:[p.bag.includes(10)?link('torch','torch',p.torchOn?'松明を消す':'松明を点ける',{i:0}):null]}),
  plant:p=>({jobs:[...moments(p,[13,6,5,10]),...job(rest(p))],links:[link('fieldAlbum','camera','写真図鑑')]}),
  floor:p=>({jobs:[...job(rest(p)),...moments(p,[7,5,6])],links:[link('makeMenu','hammer','家具を作る')]}),
  cover:p=>({jobs:[...job(rest(p)),...moments(p,[5,8])],links:[]})
 }
 const kinds={fire:'heater',fireStove:'heater',ironLantern:'light',stove:'kitchen',logs:'logs',stump:'chair',bed:'bed',shelter:'shelter',cottage:'shelter',tank:'tank',bucket:'bucket',deck:'floor',wall:'cover',roof:'cover',tarp:'cover',light:'light',plant:'plant',clothesLine:'rack',sauna:'spa',coldBath:'spa',goemon:'spa',hammock:'spa'}
 const kindOf=piece=>{
  const kind=kinds[piece.type]||Game.furnitureRole(piece)
  return things[kind]?kind:'cover'
 }
 // ---- One choice. entry.jobs is the order it stands for.
 const art=jobs=>ShortcutsUI.jobArt(jobs)+(jobs.length>1?'<i class="needsFire">'+icon('fire',15)+'</i>':'')
 const nameOf=(jobs,p)=>ShortcutsUI.jobName(jobs,p)
 const sum=list=>(list||[]).reduce((n,x)=>n+x,0)
 // What changes for the better, and what it takes.
 function marks(p,q){
  const out=[],gain=(k,n,sign='＋')=>n>0&&out.push('<span class="gain">'+icon(k,13)+sign+n+'</span>')
  gain('food',q.full-p.full);gain('drop',q.hydration-p.hydration);gain('clean',Game.hygiene(q)-Game.hygiene(p));gain('heart',q.hp-p.hp);gain(CampIcons.mood(100-q.stress),p.stress-q.stress)
  const goods=[],pays=[]
  for(const k of ['wood','stone','lumber','bamboo','sand','plantRope','weave','cloth','staves','water','raw']){
   const n=Math.round(((q[k]||0)-(p[k]||0))*4)/4
   if(n)(n>0?goods:pays).push('<span class="'+(n>0?'gain':'pay')+'">'+Pictos.art(k,14)+(n>0?'＋':'−')+Math.abs(n)+'</span>')
  }
  const worms=(q.worms||0)-(p.worms||0),food=sum(q.food)-sum(p.food)
  if(worms>0)goods.push('<span class="gain">'+Pictos.art('worm',14)+'＋'+worms+'</span>')
  if(food>0&&q.full<=p.full)goods.push('<span class="gain">'+Pictos.art('foodStock',14)+'＋'+food+'</span>')
  return {good:[...goods,...out].slice(0,2).join(''),pay:pays.slice(0,2).join('')}
 }
 function outcome(p,jobs,target){
  const q=copy(p);let minutes=0
  for(const [a,i] of jobs){
   minutes+=Game.timing(q,a,i).minutes||0
   if(!Game.actAt(q,a,i,target))return {bad:[a,i],why:ShortcutsUI.whyNot(q,a,i),minutes}
  }
  return {q,minutes}
 }
 function tile(entry,p,{act,mode='',plain=false,target}={}){
  const b=document.createElement('button')
  b.type='button';b.className='lifeChoice touchTile'
  if(!entry.jobs){
   b.classList.add('isLink')
   if(entry.link){b.dataset.a=entry.link;if(entry.i!=null)b.dataset.i=entry.i;if(entry.tab)b.dataset.tab=entry.tab}
   b.innerHTML='<span class="tileArt">'+(entry.food!=null?Pictos.art(Pictos.foods[entry.food],30):icon(entry.icon,28))+'</span><b>'+entry.name+'</b>'
   b.onclick=()=>act(entry)
   return b
  }
  const [a,i]=entry.jobs.at(-1),name=nameOf(entry.jobs,p),{q,why,minutes}=outcome(p,entry.jobs,target)
  const impact=Game.estimate(p,a,i,false,target),wrap=document.createElement('div')
  wrap.innerHTML=actionImpact(impact)
  b.dataset.job=a;b.dataset.index=i
  if(a==='cook'||a==='eat'||a==='savor')b.classList.add('dishTile')
  if(entry.jobs.length>1)b.dataset.first=entry.jobs[0][0]
  const how=q&&marks(p,q)
  b.innerHTML='<span class="tileArt">'+art(entry.jobs)+'</span><b>'+(entry.meal?Game.eatingName(p,i):name)+'</b>'+
   (q?'<small class="tileMarks">'+how.good+'</small><small class="tileTime"><span>'+icon('clock',12)+Game.durationText(minutes)+'</span>'+how.pay+(impact.injuryRisk>=3?'<i>ケガ '+impact.injuryRisk+'%</i>':'')+'</small>':'<small class="tileWhy">'+why+'</small>')
  b.title=name+(q?'　'+(wrap.firstElementChild?.title||''):' ・ '+why)
  b.setAttribute('aria-label',b.title+(mode&&q?'　'+mode:''))
  const pin=Shortcuts.keyOf([a,i])
  if(pin){b.dataset.pin=pin;b.classList.toggle('pinned',Shortcuts.has(s,pin))}
  if(q)b.onclick=()=>act(entry)
  else b.disabled=true
  return b
 }
 // Usable choices first, then a few that show what is still missing.
 function sorted(entries,p,blocked=3){
  const seen=new Set(),good=[],bad=[]
  for(const e of entries.filter(Boolean)){
   const key=JSON.stringify(e.jobs||[e.link,e.name]);if(seen.has(key))continue
   seen.add(key)
   if(!e.jobs||!outcome(p,e.jobs).bad)good.push(e);else bad.push(e)
  }
  const at=good.findIndex(e=>!e.jobs),n=at<0?good.length:at
  return [...good.slice(0,n),...bad.slice(0,blocked),...good.slice(n)]
 }
 const packJobs=p=>Game.rations.map((_,i)=>i).filter(i=>!Game.ration(p,i).err).map(i=>({jobs:[['pack',i]]}))
 // The sections of the card for one thing: dishes, then its other uses.
 function sections(p,piece,index,busy){
  if(piece.joinery){
   const info=Layout.projectInfo(p,piece),i=p.layout.findIndex(q=>q.type===piece.type&&q.x===piece.x&&q.z===piece.z)
   const desc=info.done+'/'+info.days+'日 ・ '+(info.available?info.stage+' '+Game.durationText(info.minutes):'今日は作業済み ・ 続きは明日')
   const list=[]
   if(!busy){
    if(info.available&&i>=0)list.push({name:'続きを組む',icon:'hammer',run:()=>resumeFurniture(i)})
    list.push({name:'動かす',icon:'move',run:()=>startEditor({index})})
   }
   return {kind:'project',state:'',parts:[{html:'<p class="pieceEffect">'+desc+'</p>'},{kind:'jobs',list}]}
  }
  const kind=kindOf(piece),t=things[kind](p,piece,index),usable=list=>(list||[]).filter(e=>e&&!(busy&&(e.link||e.run)))
  const main={kind:'jobs',list:sorted([...t.jobs,...usable(t.links)],p)}
  if(index>=0&&p.layout?.[index]?.type===piece.type&&WoodCare.needsCare(p.layout[index]))main.list.unshift({jobs:[['care',index+1]]})
  const out={kind,state:(t.state||[]).join(''),parts:[]}
  if(!busy&&p.weaving?.done&&index===Workshop.clothPlace(Layout.initial(p)))main.list.unshift({run:()=>MakeMenu.open({tab:'stuff'}),name:'布を編む',icon:'hammer'})
  const effect=Game.furnitureText(piece),key=MakeMenu.seriesOf(piece.type)
  if(effect){
   const set=key&&Game.furnitureSet(p,key)
   out.parts.push({html:'<p class="pieceEffect">'+effect+(set?'<br>'+set.name+' '+set.count+'/3　'+(set.value?set.label+'＋'+set.value:'ほかの種類を2m以内に'):'')+'</p>'})
  }
  if(!busy){
   if((piece.wear||0)>=30&&!(index>=0&&WoodCare.needsCare(piece)))main.list.push(link('furnitureCare','hammer','手入れ'))
   if(index>=0&&!['fire','stove','logs','stump','tank','bed','shelter'].includes(piece.type)||index>=0&&world)main.list.push({run:()=>startEditor({index}),icon:'move',name:'動かす'})
  }
  if(t.packs){const list=packJobs(p);if(list.length)out.parts.push({kind:'jobs',title:['pack','携行食を作る'],list})}
  if(t.dishes){
   const meals=Game.mealChoices(p).filter(i=>!Game.eating(p,i).err)
   if(meals.length)out.parts.push({kind:'dishes',title:['food','食べる'],list:meals.map(i=>({meal:true,jobs:[['eat',i]]}))})
   const list=Shortcuts.dishes(p,t.dishes).slice(0,12)
   const part=list.length?{kind:'dishes',title:['cook','作る料理'],list}:
    {kind:'jobs',title:['cook','作れる料理がない。食材を集めよう'],list:sorted(job(['get',0],['get',1],p.worms>0?['get',2]:['worms',0],['get',3]),p,1)}
   if(t.first)out.parts.push(part,main);else out.parts.push(main,part)
  }else out.parts.push(main)
  // On a rainy day an open fire is out of use. Say so, with the way out.
  if(['heater','grill','kitchen','desk'].includes(kind)&&FireRoof.need(p)==='now'){
   const part={kind:'help',html:FireRoof.help(p,busy),list:[]}
   if(kind==='heater'||kind==='grill')out.parts.unshift(part);else out.parts.push(part)
  }
  return out
 }
 function pages(p,page){
  if(page==='pack'){
   const list=packJobs(p)
   return [{kind:'jobs',title:['pack',list.length?'携行食を作る':'携行食の食材が足りない'],list}]
  }
  return []
 }
 return {sections,pages,tile,outcome,kindOf}
})()
YaeiLocale.rows({
 '作る料理':['Dishes to cook','可做的菜','만들 요리','อาหารที่ทำได้','Pratos para fazer'],
 '食事は次の時間帯に':['Next meal in the next part of the day','下个时段再吃饭','식사는 다음 시간대에','มื้อถัดไปในช่วงเวลาหน้า','Próxima refeição no período seguinte'],
 '作れる料理がない。食材を集めよう':['Nothing to cook. Gather some food','没有能做的菜，去采集食材吧','만들 요리가 없다. 재료를 모으자','ยังไม่มีอะไรทำได้ ไปหาวัตถุดิบกัน','Nada para cozinhar. Recolha ingredientes'],
 '携行食を作る':['Make trail food','制作便携食物','휴대식 만들기','ทำเสบียงพกพา','Fazer comida de viagem'],
 '携行食の食材が足りない':['Not enough food for trail meals','便携食物的食材不足','휴대식 재료 부족','วัตถุดิบเสบียงไม่พอ','Faltam ingredientes para a viagem'],
 '全レシピ':['All recipes','全部食谱','모든 레시피','สูตรทั้งหมด','Todas as receitas'],
 '持ち物':['Belongings','物品','소지품','ของที่มี','Pertences'],
 '串焼き':['Skewers','烤串','꼬치구이','ปิ้งไม้','Espetadas'],
 '眺める':['Watch','观赏','바라보기','ชม','Contemplar'],
 '強化':['Strengthen','加固','강화','เสริม','Reforçar'],
 '松明を点ける':['Light the torch','点亮火把','횃불 켜기','จุดคบเพลิง','Acender a tocha'],
 '松明を消す':['Put out the torch','熄灭火把','횃불 끄기','ดับคบเพลิง','Apagar a tocha'],
 '家具を作る':['Make furniture','制作家具','가구 만들기','ทำเฟอร์นิเจอร์','Fazer móveis'],
 '手入れ':['Repair','保养','손질','ดูแลรักษา','Reparar'],
 '動かす':['Move','移动','옮기기','ย้าย','Mover'],
 'もどる':['Back','返回','돌아가기','กลับ','Voltar'],
 '湯浴み':['Bath menu','沐浴','목욕','อาบน้ำร้อน','Banhos'],
 '今の行動のあと':['After this job','当前行动之后','지금 행동 다음','หลังงานนี้','Depois desta tarefa'],
 'は、今の行動が終わってから使えます':[' can be used once this job is done','：当前行动结束后可用','은(는) 지금 행동이 끝나면 쓸 수 있습니다',' ใช้ได้เมื่องานนี้เสร็จ',' fica disponível depois desta tarefa'],
 'ショートカットに登録':['Pin a shortcut','添加到快捷按钮','바로 가기에 등록','ปักปุ่มลัด','Fixar atalho'],
 'ショートカットに入れる行動を選ぶ':['Choose what to pin','选择要添加的行动','등록할 행동 고르기','เลือกสิ่งที่จะปัก','Escolha o que fixar'],
 '物に触れて出る候補も、星を押すと入れられます。':['Touch a thing in the camp and press the star to pin its choices too.','触摸营地里的物品，按星形也能添加。','물건을 만지고 별을 누르면 그 행동도 넣을 수 있습니다.','แตะของในค่ายแล้วกดดาวเพื่อปักได้ด้วย','Toque num objeto e prima a estrela para fixar também.']
})
