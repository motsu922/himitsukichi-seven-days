// Player-facing choices only. Planning, costs and the passage of time stay
// in the same game handlers used by campsite taps and the regular menus.
const CampDashboard=(()=>{
 const moods={good:'元気',tired:'お疲れ',critical:'要注意'}
 const headings={collect:'採集',live:'暮らし',build:'建築',social:'交流',more:'メニュー'}
 const concern={
  rest:['heart','体力'],sleep:['moon','体力'],eat:['food','満腹度'],drink:['drop','水分'],
  unwell:['heart','体力'],bruise:['heart','体力'],both:['heart','体力'],relax:['cup','満足度'],
  warm:['fire','寒さ'],cool:['sun','暑さ'],wash:['clean','清潔'],flies:['fly','コバエ']
 }
 function profile(state,thought){
  const {condition,need}=thought
  const feeling=condition==='good'&&need==='sleep'?'眠りたい':moods[condition]
  return '<div class="profile" data-mood="'+condition+'">'+
   '<button id="camperFace" data-a="camperOptions" aria-label="キャンパーの行動" title="キャンパーの行動">'+CampPortrait.art(state,52,thought)+'</button>'+
   '<button class="feeling" data-a="vitals">'+feeling+' '+icon('right',13)+'</button>'+
   '<button class="packShortcut" data-a="journal" title="記録・持ち物" aria-label="記録・持ち物">'+icon('pack',23)+'</button></div>'
 }
 function help(){
  return '<section class="campKeys">'+[
   ['heart','顔やメーターを押すと、今できる行動が出ます。'],
   ['search','虫眼鏡で、やりたいことを探せます。'],
   ['star','星印から、よく使う行動を5つまで登録できます。'],
   ['ai','「おまかせ」で翌朝までの予定を確認してから実行できます。'],
   ['play','「自律」をオンにすると、指示がない間も自分で行動します。']
  ].map(([pic,label])=>'<p>'+icon(pic,22)+label+'</p>').join('')+'</section>'
 }
 function refreshFace(){
  const face=document.getElementById('camperFace')
  if(face&&s)face.innerHTML=CampPortrait.art(s,52)
 }
 // A single contextual nudge, never an automatic order. A tutorial or a
 // pending itinerary occupies this same slot instead of competing with it.
 function suggestion(state,thought){
  const {need,condition,label}=thought
  const [symbol,key]=concern[need]||[]
  if(condition!=='critical'&&state.goal!=null&&Game.recipes[state.goal])return ['target',Game.recipes[state.goal][0],Game.dish(state,state.goal).err?'getMenu':'cookMenu']
  if(key&&condition!=='good')return [symbol,label.split(' ・ ')[0],'camperOptions',key]
  if(state.campDream&&CampDreams.current(state)&&condition==='good')return CampDreams.idea(state)
  if(need==='hobby'){
   const wish=label.split(' ・ ')[0]
   const short={'釣りのエサを探そう':'エサ探し','釣りに行こう':'釣り','虫を探しに行こう':'虫の観察','草花を観察しに行こう':'草花の観察','きのこを探しに行こう':'きのこの観察','獣道へ狩りに行こう':'狩り','宝石を探しに行こう':'宝石探し','砂金を探しに行こう':'砂金','板材を作りためておこう':'板材を作る'}
   return [thought.icon,short[wish]||wish,'camperOptions','self']
  }
  if(need==='dry')return ['shirt','服を乾かしたい','fireMenu']
  if(!state.water&&!state.raw&&!RainBucket.reason(state))return ['drop','バケツの水を使う','waterMenu','pour']
  if(Skills.raining(state))return ['book','雨天学習','tablet']
  if(need==='sleep'||state.turn%4===3)return ['moon','眠りたい','camperOptions','体力']
  if(need==='shelter'&&world)return ['tent','テント補強','makeMenu','house']
  if(Game.dirty(state)&&!Game.tidyReason(state))return ['clean','片付け・食器洗い','camperOptions','wash']
  if(!state.water){
   if(!state.raw&&!state.fetched)return ['drop','水をくむ','waterMenu','fetch']
   if(state.raw&&state.heat)return ['drop','煮沸する','waterMenu','boil']
   if(state.raw&&!state.heat){
    const reason=Game.hearth(state).reason
    if(reason==='自然石不足'||reason==='木材不足')return ['wood','木と石を集めよう','materialsMenu','mixed']
    if(!reason)return ['fire','火を起こそう','fireMenu','heat']
   }
  }
  if(!state.food.some(n=>n)&&!Game.portions(state))return ['food','食材を探す','getMenu']
  if(!Game.equipped(state,'chair')&&world)return ['chair','椅子を作る','makeMenu','furniture']
  return typeof CampDreams!=='undefined'?CampDreams.idea(state):['leaf','辺りを探検したい',world?'gatherMap':'getMenu']
 }
 function controls(state,thought){
  const [pic,label,menu,arg]=suggestion(state,thought)
  return '<div id="campControls">'+
   '<button id="nextIdea" class="glass" data-a="campIdea" data-menu="'+menu+'" data-arg="'+(arg||'')+'" data-mood="'+thought.condition+'">'+
   (pic==='target'?Pictos.dish(state.goal,23):icon(pic,23))+'<span><small>'+(menu==='dreamBook'?(pic==='check'?'憧れが叶いました':'野営の目標'):state.goal!=null&&pic==='target'?'料理の目標':thought.condition==='good'?'おすすめ':'いまの気持ち')+'</small><b>'+label+'</b></span>'+icon('right',15)+'</button>'+
   CampNav.assistance()+'</div>'
 }
 function follow(button){
  const {menu,arg}=button.dataset
  if(menu==='camperOptions')return Life.quick(button,arg,button.querySelector('b').textContent)
  if(menu==='tablet')return Tablet.open()
  if(menu==='gatherMap')return surveyMap(area,null,view,s.site,undefined,Field.seed,null,0)
  if(menu==='makeMenu')return MakeMenu.open({tab:arg,pick:arg==='furniture'?'campChair':''})
  reveal(menu,arg?'[data-a="'+arg+'"]':'')
 }
 function annotate(panel){
  const profileRow=panel.querySelector('.profile')
  // Keep the full name on the meter's accessible label and detail sheet.
  const mood=panel.querySelector('[data-need="満足度"] strong')
  if(mood)mood.innerHTML='<span>満足度</span><small>気分</small>'
  profileRow.querySelector('.feeling').before(HobbyUI.row(PlayerName.badge(s.playerName)))
 }
 const external={
  hobbyMenu:()=>HobbyUI.open(),shortcuts:()=>ShortcutsUI.open(),
  farmMenu:()=>FarmUI.open(),roads:()=>Roads.open(),fieldAlbum:()=>world?.fieldNotes.album(),
  tablet:()=>Tablet.open(),pets:()=>CampPets.open(),collection:()=>collectionView(),
  spots:()=>Spots.open(),momentMenu:()=>Memories.open(),planner:()=>Planner.open(),
  terrace:()=>Terrace.open(),visits:()=>Visits.open()
 }
 // Keep navigation history separate from the save. The breadcrumb restores
 // the last tray or the exact search query without repeating any action.
 let origin=null
 function reveal(menu,selector='',options={}){
  if(!s||s.end||Planner.running||document.body.classList.contains('watching'))return
  CampNav.close();Life.close()
  if(Object.hasOwn(external,menu)){external[menu]();return}
  if(Object.hasOwn(headings,menu)){
   const tray=CampNav.open(menu)
   const item=selector&&tray?.querySelector(selector)
   if(item){item.classList.add('foundChoice');item.scrollIntoView({block:'nearest'})}
   return
  }
  if(menu==='makeMenu')MakeMenu.open({tab:options.tab,pick:options.pick??''})
  else show(menu,options.tab)
  const dialog=document.getElementById('modal')
  if('query' in options){
   origin={query:options.query}
   installBack(dialog)
  }
  if(!selector)return
  const item=dialog.querySelector(selector)
  if(!item)return
  if(menu==='cookMenu')revealMeal(item)
  const details=item.closest('details')
  if(details)details.open=true
  const row=item.closest('article,.actionRow,.makeCard')||item
  row.classList.add('foundChoice')
  requestAnimationFrame(()=>{
   if(!dialog.open||!row.isConnected)return
   row.scrollIntoView({block:'center',behavior:'instant'})
   if(!item.disabled)item.focus({preventScroll:true})
  })
 }
 function installBack(dialog){
  const heading=dialog.querySelector(':scope>header')
  if(!heading||!origin||MakeMenu.draft||!s||s.end)return
  heading.querySelector('.backPath')?.remove()
  const back=document.createElement('button'),dest=origin
  back.type='button';back.className='backPath'
  const title=dest.group?headings[dest.group]:'行動を探す'
  back.innerHTML=icon('left',17)+'<span>'+title+'</span>'
  back.title=title
  back.onclick=()=>{
   closeMenu()
   if(dest.group){
    const tray=CampNav.open(dest.group,true)
    tray?.querySelector('[data-a="'+dest.action+'"]')?.focus()
   }
   else ActionFinder.open(dest.query)
  }
  heading.prepend(back)
 }
 function opened(dialog){
  if(!dialog.open)origin=null
  if(selected)origin=selected
  installBack(dialog)
 }
 let selected
 document.addEventListener('click',e=>{
  const tray=e.target.closest('#campShelf')
  if(!tray||!e.target.closest('[data-a]'))return
  selected={group:tray.dataset.tray,action:e.target.closest('[data-a]').dataset.a}
  // Other dialogs and scene orders consume this click without opening #modal.
  // Do not leave a stale return destination behind.
  setTimeout(()=>{selected=null},0)
 },true)
 return {profile,help,controls,follow,annotate,refreshFace,reveal,opened}
})()
YaeiLocale.rows({
 'エサ探し':['Find bait','找鱼饵','미끼 찾기','หาเหยื่อ','Procurar isco'],
 '板材を作る':['Cut planks','加工木板','판자 만들기','ทำแผ่นไม้','Fazer tábuas'],
 '顔やメーターを押すと、今できる行動が出ます。':['Tap the portrait or a need to see actions you can take.','点头像或状态条即可查看当前可做的事。','얼굴이나 상태 표시를 눌러 지금 가능한 행동을 확인하세요.','แตะใบหน้าหรือแถบสถานะเพื่อดูสิ่งที่ทำได้ตอนนี้','Toca no rosto ou num indicador para ver as ações disponíveis.'],
 '星印から、よく使う行動を5つまで登録できます。':['Tap the star to pin up to five actions.','点星标最多可固定五个常用操作。','별표를 눌러 자주 쓰는 행동을 5개까지 등록하세요.','แตะดาวเพื่อปักหมุดกิจกรรมได้สูงสุดห้าอย่าง','Toca na estrela para guardar até cinco ações.'],
 '虫眼鏡で、やりたいことを探せます。':['Use the magnifying glass to find an action.','用放大镜搜索想做的事。','돋보기로 원하는 행동을 찾으세요.','ใช้แว่นขยายเพื่อหากิจกรรมที่อยากทำ','Usa a lupa para procurar uma ação.'],
 '「おまかせ」で翌朝までの予定を確認してから実行できます。':['Auto plan lets you preview a plan until morning before starting.','自动计划可在执行前预览到明早的安排。','자동 계획에서 다음 날 아침까지의 일정을 확인한 뒤 시작하세요.','ดูแผนอัตโนมัติจนถึงเช้าวันถัดไปก่อนเริ่มได้','Revê o plano automático até de manhã antes de começar.'],
 '「自律」をオンにすると、指示がない間も自分で行動します。':['Turn on Auto to let your camper act when idle.','开启自主行动后，空闲时会自己行动。','자율 행동을 켜면 지시가 없어도 행동합니다.','เปิดโหมดอิสระเพื่อให้ตัวละครเลือกทำกิจกรรมเองเมื่อว่าง','Ativa a autonomia para o campista agir quando estiver livre.'],
 '左上の名前で改名できます。「生活レベル」を開き、「基地」を押すと、食卓や雨よけなどの内訳が分かります。':['Tap your name to edit it. Open Living standard and select Camp to see how dining, shelter and other features affect your score.','点左上方的名字改名。打开生活水平，点基地查看餐桌、遮雨等得分。','왼쪽 위 이름을 눌러 수정하세요. 생활 수준에서 기지를 눌러 점수 내역을 확인하세요.','แตะชื่อด้านซ้ายบนเพื่อแก้ไข ดูคะแนนแต่ละส่วนได้ที่ระดับความเป็นอยู่แล้วเลือกฐาน','Toca no nome para o mudar. Em Nível de vida, escolhe a base para ver os pontos por categoria.'],
 '人物や家具、地面もタップできます。「建築」から「作る」で家具を作り、「並べ替え」で動かせます。':['Tap your camper, furniture or the ground. Open Build to make or rearrange furniture.','也可以点人物、家具和地面。在建造菜单制作或移动家具。','인물, 가구, 땅도 누를 수 있어요. 건축에서 가구를 만들고 배치를 바꾸세요.','แตะคน เฟอร์นิเจอร์ หรือพื้น เลือกสร้างเพื่อทำและย้ายเฟอร์นิเจอร์','Podes tocar no campista, na mobília e no chão. Abre Construir para criar ou mover móveis.'],
 '気分':['Mood','心情','기분','อารมณ์','Ânimo'],
 '生活Lv':['Level','生活等级','생활 Lv','ระดับ','Nível'],
 '元気':['Well','精神好','좋음','สบายดี','Bem'],
 'お疲れ':['Tired','疲惫','피곤','เหนื่อย','Cansaço'],
 '要注意':['At risk','危险','위험','เสี่ยง','Em risco'],
 '探す':['Find','查找','찾기','ค้นหา','Buscar'],
 'キャンパーの行動':['Camper actions','露营者行动','캠퍼 행동','กิจกรรมของผู้ตั้งแคมป์','Ações do campista'],
 'おすすめ':['Next idea','下一步','다음 제안','แนะนำต่อไป','Sugestão'],
 'いまの気持ち':['Feeling','当前心情','지금 기분','ความรู้สึก','Como me sinto'],
 '行動を探す':['Find action','查找行动','행동 찾기','ค้นหากิจกรรม','Procurar ação'],
 '椅子を作る':['Make a chair','做椅子','의자 만들기','ทำเก้าอี้','Fazer uma cadeira'],
 '体調を見る':['Check needs','查看状态','상태 보기','ดูสถานะ','Ver estado'],
 '予定を確認':['View queue','查看计划','예약 보기','ดูคิว','Ver planos'],
 '体力':['Energy','体力','체력','พลัง','Energia'],
 '満腹度':['Fullness','饱腹度','포만감','ความอิ่ม','Saciedade'],
 '水分':['Hydration','水分','수분','น้ำ','Hidratação'],
 '暑さ':['Heat','炎热','더위','ร้อน','Calor'],
 '寒さ':['Cold','寒冷','추위','หนาว','Frio'],
 '清潔':['Hygiene','清洁','청결','สะอาด','Higiene'],
})
