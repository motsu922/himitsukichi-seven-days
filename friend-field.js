// A field is shared by invitation. Only the active plot's public visit card
// and a coarse in-game pose cross the wire. Each simulation stays local.
const FriendField=(()=>{
 const latest='yaei.last-field.v1',home='yaei.home-field.v1'
 const url=code=>'https://yaei-wild-camp-922.web.app/#field='+code
 const parse=value=>/^(?:(?:https?:\/\/[^#\s]+)?#field=)?((?:G_)?[a-f0-9]{32})$/i.exec(value.trim())?.[1].toLowerCase().replace(/^g_/,'G_')
 const group=code=>code?.startsWith('G_')
 const colors=['#176a82','#ad4d20','#6f4ea2','#337643']
 const infoOf=link=>link.host?link.mine:link.peers?.['0']||link.peer
 const me=link=>link.id??(link.host?'0':'1')
 const identify=(id,site)=>({x:site.x,z:site.z,...(site.radius>7?{radius:site.radius}:{}),id,color:colors[id],name:tr('友だち')+' '+(+id+1)})
 const members=r=>Object.values(r?.members||{})
 const sites=()=>members(room).map(m=>identify(m.id,m.camp.site))
 const endLabel=link=>group(link.code)?link.host?'全員の共有を終了':'グループを抜ける':'ペアを解除'
 const seedOf=state=>state.site.seed||0
 const matches=(data,state)=>state?.site&&data.map===state.map&&data.seed===seedOf(state)
 const card=state=>VisitCode.encode({...state,seedOffer:null})
 const guestKey=data=>mainKey+'.field.'+data.map+'.'+data.seed+(group(data.code)?'.'+data.code+'.'+data.uid:'')
 const tr=text=>YaeiLocale.translate(text)
 const disconnected='接続が切れました。もう一度合流してください。'
 const expired='招待が終了したか、すでに別の人が参加しています。'
 function problem(e,action){
  // Only show the game's own messages. Firebase exceptions may include IDs.
  if(VisitCode.isLinkError(e))return e.message
  if(e.code==='full')return '満員です。空きができたら参加できます。'
  if(e.message==='invalid camp')return '記録を読み込めませんでした。'
  if(e.message==='invalid field')return '招待した基地の情報を読み込めません。'
  if(!navigator.onLine||e.message==='オフラインです')return 'オフラインです。通信が戻ってからお試しください。'
  if(e.code==='auth/too-many-requests'||e.code==='resource-exhausted')return 'しばらく待ってからもう一度お試しください。'
  if(e.code==='permission-denied'&&action!=='host')return expired
  if(e.code==='auth/network-request-failed'||e.code==='unavailable'||e.code==='deadline-exceeded')return '接続できませんでした。通信状況を確認して、もう一度お試しください。'
  if(e.code?.startsWith('auth/')||e.message==='session changed')return '認証できませんでした。ゲームを開き直してください。'
  if(action==='host')return '招待を作成できませんでした。通信状況を確認して再度お試しください。'
  return disconnected
 }
 let room,original,dialog
 function remember(code){
  try{if(code)localStorage.setItem(latest,code);else localStorage.removeItem(latest)}catch{}
 }
 function recent(){
  try{return parse(localStorage.getItem(latest)||'')}catch{}
 }
 // A remembered invitation alone is never consent to resume broadcasting.
 // Only a group explicitly joined on this device becomes the starting camp.
 function homeOf(){
  try{
   const p=JSON.parse(localStorage.getItem(home))
   if(p&&typeof p.code==='string'&&group(p.code)&&parse(p.code)===p.code&&
      ['0','1','2','3'].includes(p.id)&&p.host===(p.id==='0')&&typeof p.uid==='string'&&p.uid&&
      Number.isInteger(p.map)&&Game.maps[p.map]&&Number.isSafeInteger(p.seed)&&p.seed>=0)return p
  }catch{}
 }
 function pin(p){
  try{if(p)localStorage.setItem(home,JSON.stringify(p));else localStorage.removeItem(home)}catch{}
 }
 function unpin(r){
  if(r?.pin&&homeOf()?.code===r.link.code)pin()
 }
 // Select the right slot *before* running any away jobs or delivering gifts.
 // The network never delays loading the local game or claims a new seat.
 function restore(){
  const p=homeOf()
  if(!p||!world?.friend)return false
  const slot=p.host?mainKey:guestKey(p)
  let camp
  try{camp=p.host?saved:readCamp(slot)}catch{return false}
  if(!matches(p,camp)||camp.end||p.eventSeed!==camp.eventSeed){pin();return false}
  if(!p.host){
   original={saved,area}
   key=slot;area=camp.map;saved=camp
  }
  room={link:p,pin:p,pending:true,map:p.map,seed:p.seed,members:{},version:{}}
  return true
 }
 async function reconnect(r){
  if(room!==r||!r.pending||r.connecting||r.closed||!navigator.onLine||document.hidden)return
  clearTimeout(r.retry);r.connecting=true;r.message='接続中…';update()
  const p=r.pin
  try{
   const session=await CampSocial.connect(false)
   if(room!==r)return
   if(session?.uid!==p.uid){
    r.needsLogin=p.email
    r.message='前回と同じアカウントで合流してください。'
    notice(r.message)
    return
   }
   const link=await TrailLink.join(session,p.code,true)
   if(room!==r)return
   const info=infoOf(link)
   if(link.id!==p.id||!info||!matches(info,s)||!matches(p,s))throw Object.assign(Error('field changed'),{code:'permission-denied'})
   start(link,session)
   if(dialog)render()
  }catch(e){
   if(room!==r)return
   if(e.code==='permission-denied'){failure(r,e);return}
   r.message='再接続を待っています'
   r.delay=Math.min(60000,(r.delay||1500)*2)
   r.retry=setTimeout(()=>reconnect(r),r.delay)
  }finally{r.connecting=false;if(room===r)update()}
 }
 async function decode(data){
  const camp=await VisitCode.decode(data.hash)
  if(!matches(data,camp)||camp.hostName||camp.seedOffer)throw Error('invalid field')
  return camp
 }
 // Only loose materials and discoveries cross between the two local saves.
 // A stone's ID determines its shape. Older saves may have only the count.
 function pack(source){
  if(!source)return
  const qty=n=>Number.isFinite(n)&&n>0?n:0
  const count=n=>Number.isSafeInteger(n)&&n>0?n:0
  const rocks=Array.isArray(source.stones)?source.stones:
   Array.from({length:Math.min(count(source.stone),999999)},(_,i)=>i+1)
  const stones=[...new Set(rocks.filter(id=>count(id)))]
  const wood=qty(source.wood)+qty(source.scrap)/4
  const materials={wood,stone:stones.length}
  for(const k of ['sand','soil','bamboo','vine','lumber','plantRope','weave','cloth','staves','iron'])materials[k]=qty(source[k])

  // The journal spans multiple lives. Only held and actually placed finds
  // become usable inventory. Paint sprays unlock through the journal alone.
  const salvage={},collection={}
  for(const type of Object.keys(Salvage.catalog)){
   const n=count(source.salvage?.[type])
   if(n)salvage[type]=n
  }
  for(const {plot} of Spots.all(source)){
   if(!Array.isArray(plot?.layout))continue
   for(const item of plot.layout){
    if(Object.hasOwn(Salvage.catalog,item?.type))salvage[item.type]=(salvage[item.type]||0)+1
   }
  }
  for(const type of Salvage.types){
   const n=Math.max(count(source.collection?.[type]),salvage[type]||0)
   if(n)collection[type]=n
  }
  if(!Object.keys(collection).length&&!Object.values(materials).some(Boolean))return
  const serial=stones.reduce((n,id)=>Math.max(n,id+1),count(source.serial)||1)
  return {...materials,stones,serial,damp:wood?Math.min(100,qty(source.damp)):0,salvage,collection}
 }
 function carrySource(session,code){
  // A cold invitation skips begin(), so the regular camp can still be in saved.
  if(s||saved)return s||saved
  const p=homeOf()
  if(p&&!p.host&&p.uid===session.uid&&p.code!==code)return readCamp(guestKey(p))
 }
 // Switching saves is delayed until a site is confirmed. Neither the original
 // away clock nor a linked cloud save can receive a guest-field action.
 function enterGuest(info,camp,site,supplies){
  const name=s?.playerName??$('#playerName')?.value
  if(s&&!save())throw Error('storage')
  original={saved,area}
  CloudSave.stop();AwayClock.leave()
  key=guestKey(info);area=info.map;s=null;saved=camp
  if(begin(!!camp,site,!camp,false,camp?null:name,supplies)===false)throw Error('storage')
 }
 function exit(title=false){
  unpin(room)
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
  clearInterval(r.timer);clearTimeout(r.retry);r.unsubscribe?.()
  world.friend.sync([])
  if(!r.closed&&!r.pending&&r.last?.live)r.link.send({...r.last,live:false}).catch(()=>{})
 }
 function position(){
  const p=!document.hidden&&!s.end&&world.friend.read()
  return p&&[p.x,p.z,p.yaw].every(Number.isFinite)?
   {x:Math.max(-510,Math.min(510,p.x)),z:Math.max(-510,Math.min(510,p.z)),yaw:p.yaw%(2*Math.PI),live:true}:
   {x:s.site.x,z:s.site.z,yaw:0,live:false}
 }
 // Stop moving the avatar when heartbeats cease. The last visit card remains
 // available for a quiet visit even when one camper has put the game away.
 const present=m=>!!(m.peer.live&&navigator.onLine&&Math.abs(Date.now()-m.peer.at.toMillis())<75000)
 function draw(r,force=false){
  const peers=members(r)
  if(!force&&peers.every(m=>present(m)===m.live))return
  for(const m of peers)m.live=present(m)
  r.live=peers.some(m=>m.live)
  if(r.closed)delete document.body.dataset.friendField
  else document.body.dataset.friendField=r.live?'together':'waiting'
  world.friend.sync(peers.map(({id,peer:p,camp,live})=>({
   ...identify(id,camp.site),site:camp.site,outfit:camp.hostOutfit,
   x:live?p.x:null,z:live?p.z:null,yaw:live?p.yaw:null
  })))
  update()
 }
 async function receive(r,id,peer){
  // Version each seat separately. A late gzip decode cannot restore a
  // departed camper or discard a faster update from a different seat.
  const version=r.version[id]=(r.version[id]||0)+1,old=r.members[id]
  let camp
  try{
   if(peer&&matches(peer,s))camp=peer.hash===old?.peer.hash?old.camp:await decode(peer)
  }catch{} // Ignore malformed cards without interrupting other members.
  if(room!==r||r.closed||r.pending||r.closing||r.version[id]!==version)return
  if(camp){
   r.members[id]={id,peer,camp}
   if(present(r.members[id])&&!old?.live&&!dialog)notice('友だちが合流しました')
  }else delete r.members[id]
  draw(r,true)
 }
 function failure(r,error){
  if(room!==r||r.closed||r.closing)return
  r.unsubscribe?.()
  clearInterval(r.timer);clearTimeout(r.retry)
  r.members={}
  if(r.pin&&error?.code!=='permission-denied'){
   r.pending=true;r.message='再接続を待っています';draw(r,true)
   r.retry=setTimeout(()=>reconnect(r),3000)
   return
  }
  r.closed=true;unpin(r)
  r.message=error?.code==='permission-denied'?expired:disconnected
  if(r.message===expired&&recent()===r.link.code)remember(null)
  draw(r,true)
  notice(r.message)
 }
 async function tick(r,force=false){
  if(room!==r||r.closed||r.pending||r.closing)return
  draw(r)
  if(r.writing||!navigator.onLine||!matches(r,s))return
  const now=Date.now(),elapsed=now-r.sent,p=position(),old=r.last
  const moved=!old||Math.hypot(p.x-old.x,p.z-old.z)>.14||Math.cos(p.yaw-old.yaw)<Math.cos(.45)
  // A damaged or oversized local card is not a lost connection. Keep
  // watching the other campers and try the next save without rejoining.
  if(r.cardError&&!r.dirty)return
  const changed=r.dirty&&now-r.encoded>=4500
  if(!force&&!changed&&p.live===old?.live&&(!p.live||elapsed<(moved&&r.live?1800:40000)))return
  r.writing=true
  try{
   if(r.dirty||!r.hash){
    r.dirty=false
    const hash=await card(s)
    if(room!==r||r.closed||r.closing||r.pending)return
    r.hash=hash;r.encoded=now
    if(r.cardError){r.cardError=null;update()}
   }
   if(!force&&p.live===old?.live&&old?.hash===r.hash&&(!p.live||elapsed<(moved&&r.live?1800:40000)))return
   const data={map:s.map,seed:seedOf(s),hash:r.hash,...p}
   r.last=data;r.sent=now
   await r.link.send(data)
  }catch(e){
   if(room!==r||r.closed||r.closing)return
   if(VisitCode.isLinkError(e)){
    if(!r.cardError&&!dialog)notice(e.message)
    r.cardError=e.message
    update()
   }else failure(r,e)
  }finally{r.writing=false}
 }
 function start(link,session){
  const field=infoOf(link)
  const r=room={link,map:field.map,seed:field.seed,members:{},version:{},dirty:true,sent:0,encoded:0}
  if(group(link.code)){
   r.pin={code:link.code,id:link.id,host:link.host,map:r.map,seed:r.seed,uid:session.uid,
    email:session.auth?.currentUser?.isAnonymous===false,eventSeed:s.eventSeed}
   pin(r.pin)
  }
  const receivePeer=(id,peer)=>receive(r,id,peer)
  r.unsubscribe=link.watch(group(link.code)?receivePeer:p=>receivePeer(link.host?'1':'0',p),e=>failure(r,e))
  draw(r,true)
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
  const r=room,peers=members(r),cap=group(r.link.code)?4:2
  const text=!navigator.onLine?'オフライン':r.message||r.cardError||(r.live?'同じフィールドにいます':peers.length?'友だちは留守です':'友だちを待っています')
  const line=el('status')
  if(line.dataset.source!==text){line.dataset.source=text;line.textContent=text}
  line.classList.toggle('here',!!r.live)
  el('count').textContent=(1+peers.length)+' / '+cap
  el('invite').hidden=!!r.pending||r.closed||!r.link.host||peers.length+1>=cap
  el('unlink').hidden=!!(r.closed||r.pending)
  el('login').hidden=!r.needsLogin||r.closed
  el('retry').hidden=!r.pending||r.closed||!!r.needsLogin||!!r.connecting||!navigator.onLine
  el('home').hidden=!r.pin||!!r.closed
  // Do not replace a focused control as people move.
  for(const row of el('list').querySelectorAll('button')){
   const id=row.dataset.seat,m=r.members[id]
   row.hidden=!m
   if(!m)continue
   row.querySelector('strong').textContent=identify(id,m.camp.site).name
   row.querySelector('small').textContent=(m.live?'● ':'○ ')+Spots.distance(s,m.camp.site)+' m'
   row.classList.toggle('here',m.live)
   row.setAttribute('title',tr(m.live?'同じフィールドにいます':'友だちは留守です'))
  }
 }
 function directory(link){
  return '<div class="friendList" data-field="list">'+colors.map((color,i)=>{
   if(i>=(group(link.code)?4:2)||i===+me(link))return ''
   return '<button type="button" data-field="visit" data-seat="'+i+'" style="--seat:'+color+'" hidden><i>'+icon('tent',19)+'</i><div><strong></strong><small></small></div><span>訪問</span>'+icon('next',15)+'</button>'
  }).join('')+'</div>'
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
   panel.innerHTML='<div class="friendStatus">'+vista(s.map)+'<div><b>'+Game.countries[s.map].region+'</b><small data-field="status"></small></div><strong data-field="count"></strong></div>'+
    '<div class="mySeat"><i style="background:'+colors[me(r.link)]+'">'+(+me(r.link)+1)+'</i>自分</div>'+directory(r.link)+
    '<div data-field="invite"><p>'+(group(r.link.code)?'同じリンクで友だちを3人まで招待できます。':'リンクを友だち1人に送ってください。')+'</p><div class="friendCode">'+fieldInput(true)+button('copy','share','コピー')+'</div></div>'+
    '<p>'+(original?'この基地は端末に別に保存されます。':'建築・採集・持ち物はそれぞれのものです。')+'</p>'+
    '<small data-field="home">次回もこの基地から自動で合流します。</small>'+
    button('login','friends','ログイン','friendMain')+button('retry','trail','再接続','friendMain')+
    button('exit','home',original?'元の生活に戻る':'位置共有を休む')+
    button('unlink','x',endLabel(r.link),'friendDanger')
   el('code').value=url(r.link.code)
   el('code').onclick=e=>e.target.select()
   update()
  }else{
   const code=parse(value),resume=recent()
   panel.innerHTML='<p class="friendIntro">'+icon('friends',27)+(code&&!group(code)?'2人だけのフィールド':'最大4人のフィールド')+'</p>'+
    '<p>同じ地形で暮らし、散歩中にすれ違えます。建築・採集・持ち物はそれぞれのものです。</p>'+
    (resume&&!code?button('resume','trail','前回のフィールドに合流','friendMain'):'')+
    (s?.site&&!s.end&&!code?button('host','pin','今のフィールドに招待',resume?'':'friendMain'):'')+
    '<div class="friendCode">'+fieldInput(false)+button('join','next','参加')+'</div>'+
    '<small>ゲーム内の位置・服装・現在の基地を共有します。参加側の基地は端末に別に保存されます。</small>'+
    (code&&!group(code)?'':'<small>参加後は次回起動時も自動で合流します。</small>')+
    (resume&&!code?button('forget','x',group(resume)?'前回の共有設定を解除':'ペアを解除','friendDanger'):'')
   if(code)el('code').value=code
  }
  status('')
 }
 function open(value='',focus){
  if(!world?.friend||dialog||document.body.matches('.visiting,.watching,.editing,.fireside,.mapping,.fallen')||
     document.querySelector('dialog[open],#field,#craft')||Planner.running)return
  if(document.body.matches('.roaming')&&!room)return
  Life.close();CampNav.close()
  dialog=document.createElement('dialog')
  dialog.id='friendField';dialog.setAttribute('aria-labelledby','friendTitle')
  dialog.innerHTML='<header><b id="friendTitle">'+icon('friends',23)+'友だちと野営</b><button type="button" class="circle" data-field="close" aria-label="閉じる">'+icon('x',18)+'</button></header><section></section><output role="status"></output>'
  dialog.oncancel=e=>{e.preventDefault();close()}
  dialog.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'&&e.target===el('code'))run(room?'copy':'join')}
  dialog.onclick=e=>{const target=e.target.closest('button[data-field]');if(target)run(target.dataset.field,target.dataset.seat)}
  document.body.append(dialog)
  render(value)
  dialog.showModal()
  if(focus!=null)Array.from(el('list')?.children||[]).find(row=>row.dataset.seat===focus)?.focus()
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
  const release=async()=>{
   if(group(code)&&!link.host&&!link.mine)await link.close().catch(()=>{})
  }
  if(dialog!==d)return release()
  const info=infoOf(link)
  const readSites=async raw=>{
   const list=await Promise.all(Object.entries(raw).map(async([id,data])=>{
    if(!data||data.seed!==info.seed||data.map!==info.map)return
    try{return identify(id,(await decode(data)).site)}catch{}
   }))
   const valid=list.filter(Boolean)
   if(!valid.some(p=>p.id==='0'))throw Error('invalid field')
   return valid
  }
  if(!info){await release();throw Error('invalid field')}
  if(dialog!==d)return release()
  if(link.host){
   await decode(info)
   if(dialog!==d)return
   remember(code)
   if(!matches(info,s||saved)||(s||saved)?.end){render();return status('招待した基地から合流してください。')}
   if(!s)begin(true,null,false,false,null)
   start(link,session);render()
   return
  }
  const destination={...info,code,uid:session.uid}
  let plots,camp,supplies
  try{
   plots=await readSites(link.peers||{'0':link.peer})
   camp=readCamp(guestKey(destination))
   if(camp&&!matches(info,camp))throw Error('invalid camp')
   if(!camp)supplies=pack(carrySource(session,code))
  }catch(e){await release();throw e}
  if(dialog!==d)return release()
  const enter=site=>{
   try{
    // A second tab may have already settled this plot during site selection.
    // Existing guests always keep their own stock, including anything spent.
    const existing=site?readCamp(guestKey(destination)):camp
    if(existing&&!matches(info,existing))throw Error('invalid camp')
    const resume=existing&&!existing.end?existing:null
    enterGuest(destination,resume,site,!existing&&enter.carry?.enabled?supplies:null)
    remember(code)
    start(link,session)
    notice('友だちのフィールドに合流しました')
   }catch(e){
    exit();release()
    notice(e.message==='invalid camp'?'記録を読み込めませんでした。':'保存できませんでした。ブラウザの空き容量をご確認ください。')
   }
  }
  if(supplies)enter.carry={enabled:true}
  if(link.refresh)enter.validate=async site=>{
   const updated=await readSites(await link.refresh())
   return {sites:updated,error:updated.some(p=>Math.hypot(site.x-p.x,site.z-p.z)<30)?'友だちの基地から30m以上離してください':''}
  }
  close()
  if(camp&&!camp.end)enter()
  else surveyMap(info.map,enter,()=>{
   view()
   if(group(code)&&!link.mine){
    // No guest camp was created. Free the provisional seat.
    release().then(()=>{if(!s||!room)open(url(code))})
   }else{remember(code);open()}
  },null,info.seed,Field.seed,null,-1,plots,+me(link))
 }
 async function run(action,id){
  const d=dialog
  if(!d)return
  if(action==='close')return close()
  if(d.hasAttribute('aria-busy'))return
  if(action==='exit'){back();exit();return}
  if(action==='retry')return reconnect(room)
  if(action==='login'){
   const r=room
   close()
   CloudSave.open({uid:r.pin.uid,done:()=>{r.needsLogin=false;reconnect(r)}})
   return
  }
  if(action==='copy'){
   try{await navigator.clipboard.writeText(el('code').value);if(d===dialog)status('招待リンクをコピーしました')}
   catch{if(d===dialog){el('code').select();status('リンクを選択してコピーしてください。')}}
   return
  }
  d.setAttribute('aria-busy','true')
  status('接続中…')
  try{
   if(action==='host'){
    const hash=await card(s),session=await CampSocial.connect()
    if(dialog!==d)return
    const link=await TrailLink.createGroup(session,{map:s.map,seed:seedOf(s),hash,...position()})
    if(dialog!==d){await link.close();return}
    remember(link.code);start(link,session);render()
   }else if(action==='join'||action==='resume'){
    await join(action==='resume'?recent():parse(el('code').value),action==='resume',d)
   }else if(action==='visit'){
    const member=room.members[id]
    if(!member)return
    const state=await decode(member.peer)
    if(dialog!==d||room.closed||room.members[id]?.peer.hash!==member.peer.hash)return
    if(member.live)state.friendVisit={x:member.peer.x-state.site.x,z:member.peer.z-state.site.z}
    back();visitBase(state)
   }else if(action==='unlink'||action==='forget'){
    const link=room?.link||await TrailLink.join(await CampSocial.connect(),recent(),true)
    if(dialog!==d)return
    const question=group(link.code)?link.host?'全員の共有を終了しますか？ 端末の基地は残ります。':'グループを抜けますか？ ほかの人は引き続き遊べます。':'2人の共有を終了しますか？ 端末の基地は残ります。'
    if(!confirm(tr(question))){status('');return}
    const leaving=room
    if(leaving)leaving.closing=true
    try{await link.close()}finally{if(leaving)leaving.closing=false}
    if(recent()===link.code)remember(null)
    if(leaving&&room===leaving){room.closed=true;back();exit()}
    else if(dialog===d)close()
   }
  }catch(e){
   if(dialog!==d)return
   const denied=e.code==='permission-denied'
   if(denied&&(action==='resume'||action==='forget')){remember(null);render()}
   status(problem(e,action))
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
  window.addEventListener('yaeifriend',e=>{if(room)open('',e.detail)})
  window.addEventListener('yaeilanguage',()=>{if(room)draw(room,true)})
  for(const event of ['online','offline','pageshow','pagehide','visibilitychange']){
   const target=event==='visibilitychange'?document:window
   target.addEventListener(event,()=>{if(room){draw(room,true);if(room.pending)reconnect(room);else tick(room,true)}})
  }
  if(room?.pending){draw(room,true);reconnect(room)}
  invitation()
 }
 return {open,init,exit,restore,homeOf,changed(){if(room)room.dirty=true},sites,site:()=>sites()[0]||null,get active(){return !!room||!!original}}
})()
