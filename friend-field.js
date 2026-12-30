// A field is shared by invitation. Only the active plot's public visit card
// and a coarse in-game pose cross the wire. Both simulations stay local.
const FriendField=(()=>{
 const latest='yaei.last-field.v1'
 const url=code=>'https://yaei-wild-camp-922.web.app/#field='+code
 const parse=value=>/^(?:(?:https?:\/\/[^#\s]+)?#field=)?([a-f0-9]{32})$/i.exec(value.trim())?.[1].toLowerCase()
 const seedOf=state=>state.site.seed||0
 const matches=(data,state)=>state?.site&&data.map===state.map&&data.seed===seedOf(state)
 const card=state=>VisitCode.encode({...state,seedOffer:null})
 const guestKey=data=>mainKey+'.field.'+data.map+'.'+data.seed
 const tr=text=>YaeiLocale.translate(text)
 const disconnected='接続が切れました。もう一度合流してください。'
 const expired='招待が終了したか、すでに別の人が参加しています。'
 let room,original,dialog
 function remember(code){
  try{if(code)localStorage.setItem(latest,code);else localStorage.removeItem(latest)}catch{}
 }
 function recent(){
  try{return parse(localStorage.getItem(latest)||'')}catch{}
 }
 async function decode(data){
  const camp=await VisitCode.decode(data.hash)
  if(!matches(data,camp)||camp.hostName||camp.seedOffer)throw Error('invalid field')
  return camp
 }
 // Switching saves is delayed until a site is confirmed. Neither the original
 // away clock nor a linked cloud save can receive a guest-field action.
 function enterGuest(info,camp,site){
  const name=s?.playerName??$('#playerName')?.value
  if(s&&!save())throw Error('storage')
  original={saved,area}
  CloudSave.stop();AwayClock.leave()
  key=guestKey(info);area=info.map;s=null;saved=camp
  begin(!!camp,site,!camp,false,camp?null:name)
 }
 function exit(title=false){
  stop()
  if(!original)return
  AwayClock.leave()
  key=mainKey;area=original.area;saved=original.saved;s=null;original=null
  // Another tab may have advanced the original save in the meantime.
  try{saved=readCamp(mainKey)}catch{}
  Field.configure(saved?.site?.seed||0)
  CampClock.reset()
  if(!title){
   if(saved&&!saved.end)begin(true,null,false,false,null)
   else{menu();world.reset()}
  }
 }
 function stop(){
  const r=room
  if(!r)return
  room=null
  delete document.body.dataset.friendField
  clearInterval(r.timer);r.unsubscribe?.()
  world.friend.sync([])
  if(!r.closed&&r.last?.live)r.link.send({...r.last,live:false}).catch(()=>{})
 }
 function position(){
  const p=!document.hidden&&!s.end&&world.friend.read()
  return p&&[p.x,p.z,p.yaw].every(Number.isFinite)?
   {x:Math.max(-510,Math.min(510,p.x)),z:Math.max(-510,Math.min(510,p.z)),yaw:p.yaw%(2*Math.PI),live:true}:
   {x:s.site.x,z:s.site.z,yaw:0,live:false}
 }
 // Stop moving the avatar when heartbeats cease. The last visit card remains
 // available for a quiet visit even when one camper has put the game away.
 const present=r=>!!(r.peer?.live&&navigator.onLine&&Math.abs(Date.now()-r.peer.at.toMillis())<75000)
 function draw(r,force=false){
  const live=present(r)
  if(!force&&live===r.live)return
  r.live=live
  if(r.closed)delete document.body.dataset.friendField
  else document.body.dataset.friendField=live?'together':'waiting'
  const p=r.peer,c=r.camp
  world.friend.sync(c?[{id:r.link.code,name:tr('友だち'),site:c.site,outfit:c.hostOutfit,
   x:live?p.x:null,z:live?p.z:null,yaw:live?p.yaw:null}]:[])
  if(live&&!r.seen){r.seen=true;if(!dialog)notice('友だちが合流しました')}
  update()
 }
 async function receive(r,peer){
  const version=++r.version
  try{
   if(peer&&!matches(peer,s))throw Error('wrong field')
   const camp=!peer?null:peer.hash===r.peer?.hash?r.camp:await decode(peer)
   if(room!==r||r.closed||r.version!==version)return
   r.peer=peer;r.camp=camp
   draw(r,true)
  }catch{if(room===r&&r.version===version)failure(r)}
 }
 function failure(r,error){
  if(room!==r||r.closed)return
  r.closed=true
  r.unsubscribe?.()
  clearInterval(r.timer)
  r.camp=r.peer=null
  r.message=error?.code==='permission-denied'?expired:disconnected
  if(r.message===expired&&recent()===r.link.code)remember(null)
  draw(r,true)
  notice(r.message)
 }
 async function tick(r,force=false){
  if(room!==r||r.closed)return
  draw(r)
  if(r.writing||!navigator.onLine||!matches(r,s))return
  const now=Date.now(),elapsed=now-r.sent,p=position(),old=r.last
  const moved=!old||Math.hypot(p.x-old.x,p.z-old.z)>.14||Math.cos(p.yaw-old.yaw)<Math.cos(.45)
  const changed=r.dirty&&now-r.encoded>=4500
  if(!force&&!changed&&p.live===old?.live&&(!p.live||elapsed<(moved&&r.live?1800:40000)))return
  r.writing=true
  try{
   if(r.dirty||!r.hash){
    r.dirty=false
    const hash=await card(s)
    if(room!==r||r.closed)return
    r.hash=hash;r.encoded=now
   }
   if(!force&&p.live===old?.live&&old?.hash===r.hash&&(!p.live||elapsed<(moved&&r.live?1800:40000)))return
   const data={map:s.map,seed:seedOf(s),hash:r.hash,...p}
   r.last=data;r.sent=now
   await r.link.send(data)
  }catch(e){failure(r,e)}
  finally{r.writing=false}
 }
 function start(link){
  const field=link.host?link.mine:link.peer
  const r=room={link,map:field.map,seed:field.seed,version:0,dirty:true,sent:0,encoded:0}
  r.unsubscribe=link.watch(peer=>receive(r,peer),e=>failure(r,e))
  r.timer=setInterval(()=>tick(r),300)
  tick(r,true)
 }
 function close(){
  if(!dialog)return
  dialog.close();dialog.remove();dialog=null
 }
 const el=id=>dialog?.querySelector('[data-field="'+id+'"]')
 function status(text){
  if(dialog)dialog.querySelector('output').textContent=text
  else notice(text)
 }
 function update(){
  if(!dialog||!room||!el('status'))return
  const r=room,site=r.camp?.site
  const text=!navigator.onLine?'オフライン':r.message||(r.live?'同じフィールドにいます':site?'友だちは留守です':'友だちを待っています')
  const line=el('status')
  if(line.dataset.source!==text){line.dataset.source=text;line.textContent=text}
  line.classList.toggle('here',r.live)
  el('distance').textContent=site&&s?.site?Math.round(Math.hypot(site.x-s.site.x,site.z-s.site.z))+' m':''
  el('visit').hidden=!site
  el('invite').hidden=r.closed||!r.link.host||!!site
  el('unlink').hidden=!!r.closed
 }
 function button(action,symbol,text,style=''){
  return '<button type="button" data-field="'+action+'" class="'+style+'">'+icon(symbol,19)+'<span>'+text+'</span></button>'
 }
 function fieldInput(value){
  return '<input data-field="code" translate="no" type="text" maxlength="192" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="招待リンクまたはコード" placeholder="招待リンクまたはコード" '+(value?'readonly':'')+'>'
 }
 function render(value=''){
  const panel=dialog.querySelector('section')
  if(room){
   const r=room
   panel.innerHTML='<div class="friendStatus">'+vista(s.map)+'<div><b>'+Game.countries[s.map].region+'</b><small data-field="status"></small></div><strong data-field="distance"></strong></div>'+
    '<div data-field="invite"><p>リンクを友だち1人に送ってください。</p><div class="friendCode">'+fieldInput(true)+button('copy','share','コピー')+'</div></div>'+
    button('visit','home','友だちの基地を訪ねる','go')+
    '<p>'+(original?'この基地は端末に別に保存されます。':'建築・採集・持ち物はそれぞれのものです。')+'</p>'+
    button('exit','home',original?'元の生活に戻る':'位置共有を休む')+
    button('unlink','x','ペアを解除','friendDanger')
   el('code').value=url(r.link.code)
   el('code').onclick=e=>e.target.select()
   update()
  }else{
   const code=parse(value),resume=recent()
   panel.innerHTML='<p class="friendIntro">'+icon('friends',27)+'2人だけのフィールド</p>'+
    '<p>同じ地形で暮らし、散歩中にすれ違えます。建築・採集・持ち物はそれぞれのものです。</p>'+
    (resume&&!code?button('resume','trail','前回のフィールドに合流','friendMain'):'')+
    (s?.site&&!s.end&&!code?button('host','pin','今のフィールドに招待',resume?'':'friendMain'):'')+
    '<div class="friendCode">'+fieldInput(false)+button('join','next','参加')+'</div>'+
    '<small>ゲーム内の位置・服装・現在の基地を共有します。参加側の基地は端末に別に保存されます。</small>'+
    (resume&&!code?button('forget','x','ペアを解除','friendDanger'):'')
   if(code)el('code').value=code
  }
  status('')
 }
 function open(value=''){
  if(!world?.friend||dialog||document.body.matches('.visiting,.watching,.editing,.fireside,.mapping,.fallen')||
     document.querySelector('dialog[open],#field,#craft')||Planner.running)return
  if(document.body.matches('.roaming')&&!room)return
  Life.close();CampNav.close()
  dialog=document.createElement('dialog')
  dialog.id='friendField';dialog.setAttribute('aria-labelledby','friendTitle')
  dialog.innerHTML='<header><b id="friendTitle">'+icon('friends',23)+'友だちと野営</b><button type="button" class="circle" data-field="close" aria-label="閉じる">'+icon('x',18)+'</button></header><section></section><output role="status"></output>'
  dialog.oncancel=e=>{e.preventDefault();close()}
  dialog.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'&&e.target===el('code'))run(room?'copy':'join')}
  dialog.onclick=e=>{const target=e.target.closest('button[data-field]');if(target)run(target.dataset.field)}
  document.body.append(dialog)
  render(value)
  dialog.showModal()
 }
 function back(){
  close()
  if(document.body.classList.contains('roaming'))$('#roam #back')?.click()
 }
 async function join(code,reconnectOnly,d){
  if(!code)return status('招待リンクを確認してください。')
  const session=await CampSocial.connect()
  if(dialog!==d)return
  const link=await TrailLink.join(session,code,reconnectOnly)
  if(dialog!==d)return
  const info=link.host?link.mine:link.peer
  const base=await decode(info)
  if(dialog!==d)return
  remember(code)
  if(link.host){
   if(!matches(info,s||saved)||(s||saved)?.end){render();return status('招待した基地から合流してください。')}
   if(!s)begin(true,null,false,false,null)
   start(link);render()
   return
  }
  const camp=readCamp(guestKey(info))
  if(camp&&!matches(info,camp))throw Error('invalid camp')
  const enter=site=>{
   try{
    enterGuest(info,site?null:camp,site)
    start(link)
    notice('友だちのフィールドに合流しました')
   }catch{exit();notice('保存できませんでした。ブラウザの空き容量をご確認ください。')}
  }
  close()
  if(camp&&!camp.end)enter()
  else surveyMap(info.map,enter,()=>{view();open()},null,info.seed,Field.seed,null,-1,base.site)
 }
 async function run(action){
  const d=dialog
  if(!d)return
  if(action==='close')return close()
  if(d.hasAttribute('aria-busy'))return
  if(action==='exit'){back();exit();return}
  if(action==='copy'){
   try{await navigator.clipboard.writeText(el('code').value);if(d===dialog)status('招待リンクをコピーしました')}
   catch{if(d===dialog){el('code').select();status('リンクを選択してコピーしてください。')}}
   return
  }
  if(action==='unlink'||action==='forget'){
   if(!confirm(tr('2人の共有を終了しますか？ 端末の基地は残ります。')))return
  }
  d.setAttribute('aria-busy','true')
  status('接続中…')
  try{
   if(action==='host'){
    const hash=await card(s),session=await CampSocial.connect()
    if(dialog!==d)return
    const link=await TrailLink.host(session,{map:s.map,seed:seedOf(s),hash,...position()})
    if(dialog!==d){await link.close();return}
    remember(link.code);start(link);render()
   }else if(action==='join'||action==='resume'){
    await join(action==='resume'?recent():parse(el('code').value),action==='resume',d)
   }else if(action==='visit'){
    const state=await decode(room.peer)
    if(dialog!==d||room.closed||!room.camp)return
    if(room.live)state.friendVisit={x:room.peer.x-state.site.x,z:room.peer.z-state.site.z}
    back();visitBase(state)
   }else if(action==='unlink'||action==='forget'){
    const link=room?.link||await TrailLink.join(await CampSocial.connect(),recent(),true)
    if(dialog!==d)return
    await link.close()
    if(recent()===link.code)remember(null)
    if(dialog!==d)return
    if(room)room.closed=true
    back();exit()
   }
  }catch(e){
   if(dialog!==d)return
   const denied=e.code==='permission-denied'
   if(denied&&(action==='resume'||action==='forget')){remember(null);render()}
   status(denied?expired:e.message==='invalid camp'?'記録を読み込めませんでした。':e.name==='Error'&&e.message.startsWith('基地')?e.message:disconnected)
  }finally{d.removeAttribute('aria-busy')}
 }
 function init(){
  function invitation(){
   if(!location.hash.startsWith('#field='))return
   const hash=location.hash
   try{history.replaceState(history.state,'',location.href.split('#')[0])}catch{}
   open(hash)
  }
  window.addEventListener('hashchange',invitation)
  window.addEventListener('yaeifriend',()=>{if(room)open()})
  window.addEventListener('yaeilanguage',()=>{if(room)draw(room,true)})
  for(const event of ['online','offline','pageshow','pagehide','visibilitychange']){
   const target=event==='visibilitychange'?document:window
   target.addEventListener(event,()=>{if(room){draw(room,true);tick(room,true)}})
  }
  invitation()
 }
 return {open,init,exit,changed(){if(room)room.dirty=true},site:()=>room?.camp?.site||null,get active(){return !!room||!!original}}
})()
