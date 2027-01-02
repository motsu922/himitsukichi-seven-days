// Five stable destinations on the main screen, with one tray open at a time.
const CampNav=(()=>{
 const call=document.createElement('button')
 call.id='call';call.type='button';call.title='やまびこ'
 const tabs=[['collect','tree','採集'],['live','cup','暮らし'],['build','hammer','建築'],['social','friends','交流']]
 const find=()=>'<button class="campFind" data-a="actionFinder" aria-label="行動を探す" title="行動を探す" aria-haspopup="dialog">'+icon('search',21)+'<span>行動を探す</span><small>探す</small></button>'
 function dock(){
  const rain=Skills.raining(s)
  return '<nav id="campDock" aria-label="基地の操作">'+tabs.map(([k,ico,label])=>
   '<button data-group="'+k+'" aria-controls="campShelf" aria-expanded="false">'+icon(ico,22)+label+(k==='live'&&rain?'<i></i>':'')+'</button>'
  ).join('')+'<button data-a="planner" title="行動予約">'+icon('calendar',22)+'予約<b id="reserved">'+(s.queue?.length||'')+'</b></button></nav>'
 }
 const more=()=>'<button class="circle" data-group="more" title="メニュー" aria-label="メニュー" aria-expanded="false">'+CampIcons.icon('menu',23)+'</button>'
 // The day preview never changes the separate, persistent idle behaviour.
 function assistance(){
  return '<div id="campAssist"><button data-a="autopilot" title="朝までの予定を提案" aria-label="朝までおまかせ" aria-haspopup="dialog">'+icon('ai',19)+'おまかせ</button>'+
   '<button data-a="autonomy" role="switch" aria-label="自律行動" title="指示がないときに自分で行動する" aria-checked="'+Tempo.auto+'">自律<span aria-hidden="true">'+(Tempo.auto?'ON':'OFF')+'</span></button></div>'
 }
 window.addEventListener('tempochange',()=>{
  const button=document.querySelector('#campAssist [data-a=autonomy]')
  if(!button)return
  button.setAttribute('aria-checked',Tempo.auto)
  button.querySelector('span').textContent=Tempo.auto?'ON':'OFF'
 })
 // All ordinary destinations stay in place. Only commands which take
 // over the scene or replace the camp must wait for the current job.
 const busy=()=>!!Journey.current||Planner.running
 const orders=new Set('wood stone mixed bamboo drift sand worms get forage quick cook savor eat pack tidy fetch pour boil drink kindle heat outFire process gear build ladder rest sleep mow care spa wash rinse launder study bathe med moment cellar'.split(' '))
 const browse=new Set('close planner actionFinder scoreBook gearShop gearInspect ypGuide dreamBook dreamPick dreamGroup dreamView dreamPhoto dreamInspire dreamStep journal help vitals campIdea camperOptions autopilot autonomy collection photoMode quality reset zoomLock getMenu waterMenu fillTank materialsMenu cookMenu mealPage slow goal fireMenu buildMenu processMenu spaMenu momentMenu seasonGuide rationMenu cellarMenu chooseFruit tablet fishBook fieldAlbum shortcuts call collect live build social more batchCount goalKind goalCount makeMenu'.split(' '))
 const allowed=a=>!busy()||browse.has(a)||orders.has(a)
 function later(){
  notice('今の行動が終わると使えます')
 }
 function queue(a,i){
  const p=Life.projected()
  if(!p)return
  if(!Game.act(p,a,i)){
   notice(Planner.reason(p,a,i)||'先に予約内容を確認してください')
   return
  }
  closeMenu();Life.close();Planner.reserve([[a,i]])
  notice('予約に追加　'+Planner.label(a,i,s))
 }
 function options(group){
  const night=s.turn%4===3,rain=Skills.raining(s)
  switch(group){
   case 'collect':return [
    ['materialsMenu','wood','建築素材'],['getMenu','food','食材・釣り'],
    ['waterMenu','drop','水くみ・手洗い'],['farmMenu','herbBud','畑と種'],
    ...(world?[['gatherMap','pin','採集マップ'],[rain?'tablet':'explore',rain?'book':'mountain',rain?'雨天学習':'自由探索'],['fieldAlbum','camera','写真図鑑']]:[])
   ]
   case 'live':return [
    [night?'sleep':'rest','moon',night?'眠る':'休憩'],['cookMenu','cook','料理・食事'],
    ['fireMenu','fire','焚き火'],['momentMenu','cup','ひととき'],['hobbyMenu',HobbyUI.symbol(s),'趣味'],['tablet','book',rain?'雨天学習':'スキル'],
    ['pets','paw','ペット'],
    ...(Game.spaOptions(s).some(Boolean)?[['spaMenu','spa','湯浴み・休息']]:[]),
    ...(Game.dirty(s)?[['tidy','broom','片付け・食器洗い']]:[])
   ]
   case 'build':return [
    ...(world?[['makeMenu','hammer','作る','家具・建物・素材'],['layout','move','並べ替え','動かす・回す・片付ける']]:[['buildMenu','tent','テント補強'],['processMenu','axe','素材を加工']]),
    ...(CarePanel.count(s)?[['furnitureCare','hammer','家具の'+CarePanel.caption(s)]]:[]),
    ...(world&&s.site?[['terrace','steps','整地・階段']]:[]),
    ['roads','trail','道・手すり'],['collection','pack','発見品'],...(world?[['spots','pin','拠点管理']]:[])
   ]
   case 'social':return [
    ...(world&&s.site?[['friendField','friends','友だちと野営']]:[]),
    ['visits','friends','訪問・招待'],['shareCamp','share','シェア'],['call','shout','やまびこ'],
    ...(world?[['scenery','viewfinder','景色を見る'],['sunView','sun','日の出・夕日']]:[])
   ]
   case 'more':return [
    ['dreamBook','ai','憧れのひととき'],['scoreBook','moon','今日のYP'],
    ...(world?[['photoMode','camera','スクショ']]:[]),
    FriendField.active?['friendField','friends','友だちと野営']:['cloudSave','cloud','クラウド保存'],
    ['tutorial','book',FirstCamp.active(s)?'案内を閉じる':'チュートリアル'],
    ['journal','bag','記録・持ち物'],['help','help','遊び方'],
    ...(key===mainKey&&Support.visible()?[['support','heart','開発を応援']]:[]),
    ...(world?[['wardrobe','shirt','着替え'],['reset','rotate','視点リセット'],['quality','mountain',world.ultra?'画質 Ultra':'画質 標準']]:[]),
    ...(world?[['zoomLock',ZoomLock.fixed?'lock':'eye',ZoomLock.fixed?'倍率固定 ON':'倍率固定 OFF']]:[]),
    ['home','home','タイトルへ']
   ]
  }
 }
 function fit(tray,clock){
  const dock=document.getElementById('campDock')?.getBoundingClientRect()
  if(!dock?.width)return
  const tools=document.getElementById('tools')?.getBoundingClientRect()
  const area=tray.getBoundingClientRect()
  const overlaps=clock&&clock.right>area.left-4&&clock.left<area.right+4
  const low=overlaps&&clock.top>innerHeight/2
  const top=Math.ceil(Math.max(tools?.bottom||0,overlaps&&!low?clock.bottom:0))+8
  const bottom=Math.floor(low?Math.min(clock.top,dock.top):dock.top)-8
  tray.style.setProperty('--shelf-top',top+'px')
  tray.style.setProperty('--shelf-height',Math.max(84,bottom-top)+'px')
  ShortcutsUI.fit()
 }
 function close(restore=false){
  const previous=document.querySelector('[data-group][aria-expanded=true]')
  const tray=document.getElementById('campShelf')
  if(tray){tray.remove();ShortcutsUI.fit()}
  document.querySelectorAll('[data-group][aria-expanded=true]').forEach(el=>el.setAttribute('aria-expanded','false'))
  if(restore)previous?.focus({preventScroll:true})
 }
 function open(group,focus=false){
  const trigger=document.querySelector('[data-group="'+group+'"]')
  if(!trigger||!s)return
  if(trigger.getAttribute('aria-expanded')!=='true')toggle(trigger)
  const tray=document.getElementById('campShelf')
  if(focus)tray?.querySelector('button[data-a]')?.focus({preventScroll:true})
  return tray
 }
 const webOnly=()=>['https:','http:'].includes(location.protocol)&&
  !document.documentElement.hasAttribute('data-native-viewport')&&!window.webkit?.messageHandlers?.yaei
 function appStoreLink(){
  if(!webOnly())return null
  const a=document.createElement('a')
  a.className='campStoreLink'
  const region=/^ja(?:-JP)?$|-JP$/i.test(navigator.language)?'jp/':''
  a.href='https://apps.apple.com/'+region+'app/id6853832891'
  a.target='_blank'
  a.rel='noopener noreferrer'
  a.innerHTML='<img src="assets/app-icon-180.png" width="34" height="34" alt="">'+
   '<span><small>iPhone版</small><b translate="no">App Store</b></span>'+
   '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5H19V18" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  return a
 }
 function survivalLink(){
  const a=document.createElement('a')
  a.className='toYaeiZ'
  a.href=location.hostname==='motsu922.github.io'?'https://motsu922.github.io/YAEIwithZ/':'https://yaei-wild-camp-922.web.app/z/'
  a.target='_blank'
  a.rel='noopener noreferrer'
  a.innerHTML='<svg aria-hidden="true" viewBox="0 0 40 40"><path fill="currentColor" d="M3 8 37 2 34 10 31 11 15 28 35 24 32 32 2 38 4 31 23 12 5 16 9 13 2 14Z"/><path fill="#ff9d81" d="M6 9 27 5 16 9ZM8 31 20 17 7 34Z"/></svg>'+
   '<span><b translate="no">YAEI<em>with</em>Z</b><small>この基地を引き継いでゾンビに挑む</small></span>'+
   '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5H19V18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  return a
 }
 function infoLinks(){
  const footer=document.createElement('footer')
  footer.className='campInfoLinks'
  for(const [name,label] of [['support','サポート'],['privacy','プライバシー']]){
   const a=document.createElement('a')
   a.href='https://yaei-wild-camp-922.web.app/'+name+'.html?lang='+(YaeiLocale.language==='ja'?'ja':'en')
   a.target='_blank'
   a.rel='noopener noreferrer'
   a.textContent=label
   footer.append(a)
  }
  return footer
 }
 function toggle(b){
  const group=b.dataset.group,open=b.getAttribute('aria-expanded')==='true'
  close();Life.close()
  if(open)return
  const tray=document.createElement('section')
  tray.id='campShelf';tray.dataset.tray=group;tray.setAttribute('aria-label',b.textContent||b.title)
  const tab=tabs.find(t=>t[0]===group)
  const head=document.createElement('header')
  head.innerHTML=icon(tab?.[1]||'menu',20)+'<b>'+(tab?.[2]||'メニュー')+'</b><button type="button" aria-label="閉じる">'+icon('x',18)+'</button>'
  head.querySelector('button').onclick=()=>close(true)
  if(busy()){
   const hint=document.createElement('span')
   hint.className='afterWork'
   hint.innerHTML=icon('clock',15)+'<span>今の行動のあと</span>'
   head.lastElementChild.before(hint)
  }
  tray.append(head)
  if(group==='more'&&webOnly())tray.append(survivalLink())
  for(const [a,symbol,title,about] of options(group)){
   const el=a==='call'?call:document.createElement('button')
   if(a==='call')el.classList.remove('foundChoice')
   else el.dataset.a=a
   if(a==='zoomLock')el.setAttribute('aria-pressed',String(ZoomLock.fixed))
   if(about)el.className='door'
   if(a==='furnitureCare')el.className='lead'
   el.innerHTML=icon(symbol,26)+'<span>'+title+'</span>'+(about?'<small>'+about+'</small>':'')+(['rest','sleep','tidy'].includes(a)?actionEstimate(s,a,0):'')
   if(['rest','sleep','tidy'].includes(a))el.classList.add('directOrder')
   if(a==='tablet'&&Skills.raining(s)||a==='pets'&&CampPets.pending(s)||a==='waterMenu'&&Game.hygiene(s)<=20)el.classList.add('suggest')
   if(a==='tidy'){
    el.title=Game.tidyReason(s)||'飲み水1Lで食器を'+Game.dirty(s)+'点洗います'
    el.querySelector('span').insertAdjacentHTML('afterend',Pictos.amount('water','−1L',!s.water))
   }
   if(!allowed(a)){el.disabled=true;el.dataset.later='';el.title='今の行動が終わると使えます'}
   else if(busy()&&orders.has(a))el.dataset.reserve=''
   tray.append(el)
  }
  if(group==='more'){
   const store=appStoreLink()
   if(store)tray.append(store)
   tray.append(infoLinks())
  }
  b.setAttribute('aria-expanded','true')
  ;(group==='more'?document.getElementById('ui'):document.querySelector('.actions')).append(tray)
  FirstCamp.mark(tray)
  fit(tray,document.querySelector('.tempoButtons')?.getBoundingClientRect())
 }
 document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('#campShelf,[data-group],#soundToggle'))close()
 },true)
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-group]')
  if(b&&s){
   if(e.detail===0&&b.getAttribute('aria-expanded')!=='true')open(b.dataset.group,true)
   else toggle(b)
   return
  }
  if(e.target.closest('#campShelf')&&!e.target.closest('a'))close()
 })
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&document.getElementById('campShelf')){close(true);e.preventDefault()}
 })
 return {fit,busy,allowed,orders,queue,later,dock,more,find,assistance,call,open,close,infoLinks,appStoreLink}
})()
YaeiLocale.rows({
 'iPhone版':['iPhone app','iPhone 版','iPhone 앱','แอป iPhone','App para iPhone'],
 'この基地を引き継いでゾンビに挑む':['Survive the zombies in your own camp','带上这座营地，迎战丧尸','이 캠프에서 좀비를 상대로 살아남기','ใช้แคมป์นี้เอาตัวรอดจากซอมบี้','Sobrevive aos zombies no teu acampamento'],
 '今の行動が終わると使えます':['Available after this action','当前行动结束后可用','현재 행동을 마치면 사용할 수 있어요','ใช้ได้เมื่อทำกิจกรรมนี้เสร็จ','Disponível após esta ação'],
 'サポート':['Support','支持','고객 지원','ช่วยเหลือ','Apoio'],
 'プライバシー':['Privacy','隐私政策','개인정보 처리방침','ความเป็นส่วนตัว','Privacidade']
})
