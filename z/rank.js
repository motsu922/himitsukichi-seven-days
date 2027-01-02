// Only completed Web runs enter the automatic queue. Profile fields require Save.
const ZRank=(()=>{
 'use strict'
 const $=q=>document.querySelector(q)
 const columns=['ja','en','zh','ko','th','pt','es']
 const text={
  world:'ランキング|Rankings|排行榜|랭킹|อันดับ|Ranking|Clasificación',
  best:'自己ベスト|Personal best|个人最佳|개인 최고|สถิติส่วนตัว|Melhor pessoal|Récord personal',
  firstRun:'プレイ後に名前とXを追加できます。|Add your name and X after a run.|游戏结束后可添加昵称和 X。|게임 후 닉네임과 X를 추가할 수 있어요.|เพิ่มชื่อและ X หลังเล่นจบรอบ|Adicione nome e X após jogar.|Añade tu apodo y X tras jugar.',
  save:'表示を保存|Save profile|保存资料|프로필 저장|บันทึกโปรไฟล์|Salvar perfil|Guardar perfil',
  send:'自己ベストを登録|Post personal best|上传个人最佳|최고 기록 등록|ส่งสถิติที่ดีที่สุด|Publicar recorde|Publicar récord',
  x:'公開Xアカウント（任意）|Public X handle (optional)|公开 X 账号（选填）|공개 X 계정 (선택)|บัญชี X สาธารณะ (ไม่บังคับ)|Conta pública no X (opcional)|Cuenta pública de X (opcional)',
  invalidX:'Xは半角英数字と _ で15文字以内です。|Use up to 15 letters A–Z, digits or _ for X.|X 用户名仅限 15 位英文字母、数字或下划线。|X는 영문, 숫자, _로 최대 15자입니다.|ใช้ A–Z ตัวเลข หรือ _ ไม่เกิน 15 ตัวสำหรับ X|Use até 15 letras de A a Z, dígitos ou _ no X.|Usa hasta 15 letras A–Z, números o _ para X.',
  share:'共有|Share|分享|공유|แชร์|Compartilhar|Compartir',
  shareX:'Xで共有|Share on X|分享到 X|X에 공유|แชร์บน X|Compartilhar no X|Compartir en X',
  nickname:'公開ニックネーム（任意）|Public nickname (optional)|公开昵称（选填）|공개 닉네임 (선택)|ชื่อเล่นสาธารณะ (ไม่บังคับ)|Apelido público (opcional)|Apodo público (opcional)',
  random:'空欄ならランダムID|Leave blank for a random ID|留空使用随机 ID|비워 두면 임의 ID 사용|เว้นว่างเพื่อใช้รหัสสุ่ม|Em branco para usar ID aleatório|En blanco para usar un ID aleatorio',
  invalid:'16文字以内。文字か数字で始め、空白・中黒・ハイフン・下線も使えます。|Up to 16 characters. Start with a letter or number. Spaces, ・, - and _ are allowed.|最多16个字符。以文字或数字开头，可用空格、・、- 和 _。|16자 이내로 글자나 숫자로 시작하세요. 공백, ・, -, _ 도 가능합니다.|ไม่เกิน 16 ตัว เริ่มด้วยตัวอักษรหรือตัวเลข ใช้เว้นวรรค ・ - และ _ ได้|Até 16 caracteres. Comece com letra ou número. Espaços, ・, - e _ são aceitos.|Hasta 16 caracteres. Empieza con una letra o un número. Se admiten espacios, ・, - y _.',
  player:'プレイヤー|Player|玩家|플레이어|ผู้เล่น|Jogador|Jugador',
  detail:'毎回匿名で登録されます。保存した名前とXは選んだ記録だけに公開されます。|Each run starts anonymous. Saved names and X handles are public only on the selected run.|每次成绩默认匿名。昵称和 X 仅在所选记录上公开。|매번 익명으로 등록됩니다. 저장한 이름과 X는 선택한 기록에만 공개됩니다.|แต่ละรอบไม่ระบุชื่อ ชื่อและ X ที่บันทึกจะแสดงต่อสาธารณะเฉพาะรอบที่เลือก|Cada partida começa anônima. Nome e X ficam públicos só na partida selecionada.|Cada partida empieza anónima. Tu apodo y X se publican solo en la partida elegida.',
  leave:'名前を残す|Add name|留下昵称|이름 남기기|ใส่ชื่อ|Pôr nome|Añadir nombre',
  edit:'表示を変更|Edit name|修改昵称|이름 수정|แก้ไขชื่อ|Editar nome|Editar nombre',
  anon:'匿名のまま|Stay anonymous|保持匿名|익명 유지|ไม่ระบุชื่อ|Ficar anônimo|Seguir anónimo',
  clearProfile:'匿名に戻す|Make anonymous|恢复匿名|익명으로 변경|ลบชื่อและ X|Tornar anônimo|Volver al anonimato',
  which:'編集する記録|Edit a run|选择记录|기록 선택|เลือกรอบ|Escolha a partida|Elige la partida',
  remove:'掲載を停止|Stop posting|停止公开|등록 중지|หยุดเผยแพร่|Parar publicação|Dejar de publicar',
  confirm:'この部門の全記録を削除して停止|Delete my entries here & stop|删除本组全部记录并停止|이 부문 기록 모두 삭제 후 중지|ลบสถิติของฉันในหมวดนี้และหยุด|Apagar meus resultados aqui e parar|Borrar mis resultados aquí y parar',
  paused:'自動登録は停止中です。自己ベストを登録すると再開します。|Auto-posting is off. Post your best to resume.|已停止自动登记，上传个人最佳即可恢复。|자동 등록 중지됨. 최고 기록을 올리면 재개합니다.|หยุดลงอัตโนมัติแล้ว ส่งสถิติเพื่อเริ่มใหม่|Envio pausado. Publique seu recorde para retomar.|Envío en pausa. Publica tu récord para reanudar.',
  empty:'まだ記録がありません|No scores yet|暂无记录|아직 기록 없음|ยังไม่มีบันทึก|Ainda não há recordes|Sin registros',
  error:'接続できません。戦績は端末に保存されています。|Offline. Runs are saved on this device.|连接失败，战绩已保存在本机。|연결 실패. 기록은 기기에 저장됩니다.|ออฟไลน์ สถิติยังอยู่ในอุปกรณ์|Sem conexão. Partidas salvas no dispositivo.|Sin conexión. Partidas guardadas en el dispositivo.',
  retry:'再接続|Retry|重试|재시도|ลองอีกครั้ง|Tentar novamente|Reintentar',
  yours:'あなた|You|你|나|คุณ|Você|Tú',
  lamp:'ランタン|Lantern|提灯|랜턴|ตะเกียง|Lanterna|Farol',
  points:'WAVE突破で500点・撃破1体100点|500 per wave cleared · 100 per kill|每通过一波 500 分 · 每击杀 100 分|웨이브 돌파 500점 · 처치당 100점|ผ่านเวฟละ 500 คะแนน · กำจัดศัตรูตัวละ 100 คะแนน|500 por onda superada · 100 por abate|500 por oleada superada · 100 por baja',
  oldPoints:'生存 10/秒　撃破 100/体　夜明け 2,500|10/sec · 100/kill · 2,500/dawn|每秒 10 · 击杀 100 · 黎明 2,500|초당 10 · 처치 100 · 새벽 2,500|10/วินาที · 100/ตัว · 2,500/รุ่งเช้า|10/s · 100/baixa · 2.500/amanhecer|10/s · 100/baja · 2.500/amanecer',
  standing:'{total}件中 {rank}位|#{rank} of {total}|{total}条中第{rank}名|{total}건 중 {rank}위|อันดับ {rank} จาก {total}|{rank}º de {total}|{rank}.º de {total}',
  projected:'参考|Projected|预计|예상|ประมาณ|Estimativa|Estimación',
  fetching:'順位を集計中…|Ranking…|排名中…|집계 중…|กำลังจัดอันดับ…|Classificando…|Calculando…',
  unavailable:'順位を取得できません|Rank unavailable|暂无排名|순위 확인 불가|ไม่พบอันดับ|Sem classificação|Sin clasificación',
  done:'登録済み|Posted|已上传|등록됨|ส่งแล้ว|Publicado|Publicado',
  clear:'クリア日数|Nights|天数|생존일|คืน|Noites|Noches'
 }
 const tr=k=>text[k].split('|')[columns.indexOf(ZLang.code)]
 const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
 function save(k,v){try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch{}}
 function savedRun(k,waves){
  const data=read(k)
  const fields=waves?['score','kills','waves']:['score','seconds','kills','cleared']
  if(data&&fields.every(s=>Number.isSafeInteger(data[s])&&data[s]>=0)&&
     (!waves||data.score===500*data.waves+100*data.kills))return data
  return null
 }
 let game,attempt,lastFinished,lastRun=null,busy=false,refresh=false,confirm=false,mine=null,failed=false
 // Each key doubles as a retry token. Only the stats live here, never form data.
 function remember(scope,run){
  scope.runs.set(run.id,run)
  save(scope.prefix+run.id,run)
 }
 function channel(waves){
  const key=waves?'yaeiwithz.v1.solowave.best':'yaeiwithz.v2.best'
  const prefix=waves?'yaeiwithz.v1.solowave.run.':'yaeiwithz.v3.run.'
  const stopKey=key+'.stopped',net=createZScores({waves}),runs=new Map(),best=savedRun(key,waves)
  // Respect the existing privacy preference when upgrading, independently thereafter.
  const stopped=!!(read(stopKey)??(waves&&read('yaeiwithz.v2.best.stopped')))
  if(waves&&read(stopKey)===null)save(stopKey,stopped)
  const scope={waves,net,key,stopKey,prefix,runs,best,stopped}
  if(scope.stopped||net.offline)return scope
  try{
   for(const k of Object.keys(localStorage)){
    if(!k.startsWith(prefix))continue
    const r=savedRun(k,waves)
    if(r&&k===prefix+r.id&&/^[0-9a-f]{32}$/.test(r.id))runs.set(r.id,r)
   }
  }catch{}
  // The previous release published one best per browser. Keep it editable.
  const pendingKey=key+'.pending',old=!waves&&savedRun(pendingKey,false)
  if(!waves&&!runs.size&&(old||best&&net.id())){
   remember(scope,{...(old||best),id:net.id()||net.newId(),at:0,pending:!!old})
   save(pendingKey,null)
  }
  return scope
 }
 const wave=channel(true),legacy=channel(false)
 let active=wave
 const recent=(scope=active)=>Array.from(scope.runs.values()).sort((a,b)=>b.at-a.at)
 let selected=recent()[0]||null
 const n=x=>x.toLocaleString(ZLang.code),put=(el,v)=>{if(el.textContent!==v)el.textContent=v}
 const cup='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3h12v6q0 7-6 7T6 9ZM6 5H2q0 7 5 7M18 5h4q0 7-5 7M12 16v5m-5 0h10"/></svg>'
 const board=document.createElement('dialog')
 board.id='ranking'
 board.setAttribute('aria-labelledby','rankTitle')
 board.innerHTML=`<header><small>YAEI WITH Z　 /　 TOP 25</small><button aria-label="Close">×</button></header>
  <h2 id="rankTitle"></h2><p id="rankCalc"></p>
  <div id="personal"><span></span><strong></strong><select id="rankSeason" aria-label="WAVE / DAY" hidden><option>WAVE</option><option>DAY</option></select></div>
  <label id="rankChoice" hidden><span></span><select id="rankPick"></select></label>
  <div id="rankEditor" hidden>
   <div>
   <label for="rankName"><span></span><output id="rankCount"></output></label>
   <input id="rankName" type="text" dir="auto" maxlength="32" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" aria-describedby="rankHint rankDetail">
   <p id="rankHint" role="alert" hidden></p></div>
   <div><label for="rankX"></label>
   <input id="rankX" type="text" dir="ltr" placeholder="@username" maxlength="32" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" aria-describedby="rankXHint rankDetail">
   <p id="rankXHint" role="alert" hidden></p></div>
  </div>
  <div id="rankActions"><button id="postBest" class="primary"></button><button id="stayAnon"></button><button id="unpost"></button></div>
  <p id="rankDetail"></p><div id="posts" role="status"></div>`
 document.body.append(board)
 $('#ranking header button').onclick=()=>board.close()
 const post=$('#postBest'),remove=$('#unpost'),list=$('#posts'),season=$('#rankSeason')
 const name=$('#rankName'),x=$('#rankX'),picker=$('#rankPick'),anon=$('#stayAnon')
 const leave=document.createElement('button')
 leave.id='leaveName'
 let editing=false
 name.oninput=x.oninput=()=>{editing=true;confirm=false;actions()}
 // A normal link keeps the post user-initiated on mobile and desktop.
 // Include the canonical game URL, never a local save, nickname or handle.
 function external(url,css){
  const a=document.createElement('a')
  a.className=css;a.href=url;a.target='_blank';a.rel='noopener noreferrer'
  return a
 }
 function shareLink(){
  const a=external('https://x.com/intent/tweet','shareX')
  a.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M3 3h5.8l4.6 6.2L18.7 3H21l-6.5 7.6L22 21h-5.8l-5.1-6.9L5.2 21H3l7.1-8.3ZM6.3 4.7 17 19.3h1.7L8 4.7Z" fill-rule="evenodd"/></svg><span></span>'
  return a
 }
 function share(a,r){
  a.hidden=!r
  if(!r)return
  const stage='waves' in r?'WAVE '+r.waves:tr('clear')+' '+r.cleared
  const stats=(a===bestShare?tr('best')+' · ':'')+stage+' · '+n(r.score)+' PT'
  const text=stats+'\n'+ZLang.t('kills')+' '+r.kills+'\n#YAEIwithZ'
  a.search=new URLSearchParams({text,url:'https://yaei-wild-camp-922.web.app/z/'}).toString()
  a.lastChild.textContent=tr('share')
  a.title=tr('shareX');a.setAttribute('aria-label',tr('shareX')+' · '+stats)
 }
 const bestShare=shareLink()
 $('#personal').append(bestShare)
 const buttons=['.campLinks','#report'].map((sel,i)=>{
  const b=document.createElement('button')
  b.className='openRanks';b.innerHTML=cup+'<span></span>'+(i?'<strong></strong>':'')
  b.onclick=()=>{
   if(active!==wave){active=wave;select(recent()[0]||null);captions()}
   if(i&&wave.runs.has(attempt))select(wave.runs.get(attempt))
   board.showModal();board.scrollTop=0;load()
  }
  if(i){
   const row=document.createElement('div')
   row.className='resultLinks';row.append(b,shareLink());$(sel).after(row)
   row.prepend(leave);leave.onclick=b.onclick
  }else{
   $(sel).prepend(b)
  }
  return b
 })
 const lamp=document.createElement('button')
 lamp.id='lamp'
 lamp.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M9 6V4a3 3 0 0 1 6 0v2M5 8h14l-3-3H8ZM7 8l-1 10h12L17 8M5 18h14v4H5ZM12 11q-4 6 0 6t0-6Z"/></svg><span></span><kbd>L</kbd>'
 $('#lampDock').prepend(lamp)
 function toggle(){
  if(document.body.dataset.mode==='play'&&game)game.action('lantern')
 }
 lamp.dataset.act='lantern'
 addEventListener('keydown',e=>{if(e.code==='KeyL'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)toggle()})
 function captions(){
  for(const b of buttons){
   b.querySelector('span').textContent=tr('world')
   b.setAttribute('aria-label',tr('world'))
  }
  const {best}=active
  leave.hidden=wave.net.offline||wave.stopped
  leave.textContent=tr(lastRun?.named?'edit':'leave')
  $('#rankChoice span').textContent=tr('which')
  lamp.setAttribute('aria-label',tr('lamp'))
  $('#ranking header button').setAttribute('aria-label',ZLang.t('close'))
  $('#rankTitle').textContent=tr('world');$('#rankCalc').textContent=tr(active.waves?'points':'oldPoints')
  season.hidden=!legacy.best&&!legacy.runs.size;season.value=active.waves?'WAVE':'DAY'
  $('#rankEditor label span').textContent=tr('nickname')
  $('#rankEditor label[for=rankX]').textContent=tr('x')
  $('#rankXHint').textContent=tr('invalidX')
  share(bestShare,best)
  name.placeholder=tr('random')
  $('#rankHint').textContent=tr('invalid')
  $('#personal span').textContent=tr('best')
  $('#personal strong').textContent=best?n(best.score)+' PT':'—'
 }
 captions();addEventListener('zlanguagechange',captions)
 function select(record){
  selected=record
  mine=null;editing=false;confirm=false
  name.value=x.value=''
 }
 function choices(){
  const {net,runs}=active
  $('#rankChoice').hidden=!runs.size||net.offline
  picker.replaceChildren()
  for(const r of recent()){
   const id='Z-'+r.id.slice(0,6).toUpperCase()
   const when=r.at?new Date(r.at).toLocaleString(ZLang.code,{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):tr('best')
   picker.add(new Option(n(r.score)+' PT · '+when+' · '+id,r.id))
  }
  if(selected)picker.value=selected.id
 }
 function actions(){
  const {net,runs,stopped,best}=active
  const value=net.nickname(name.value),handle=net.handle(x.value)
  const invalid=value===null||handle===null,available=!!(best||selected)
  const named=!!(mine?.nickname||mine?.xHandle)
  const done=mine&&mine.nickname===value&&mine.xHandle===handle
  picker.disabled=season.disabled=busy
  anon.hidden=!mine||failed;anon.disabled=busy
  anon.textContent=tr(named?'clearProfile':'anon')
  $('#rankEditor').hidden=net.offline||!available
  name.disabled=x.disabled=busy
  name.setAttribute('aria-invalid',String(value===null))
  x.setAttribute('aria-invalid',String(handle===null))
  $('#rankCount').textContent=Array.from(value??name.value).length+' / 16'
  $('#rankHint').hidden=value!==null
  $('#rankXHint').hidden=handle!==null
  post.disabled=busy||net.offline||(!failed&&(invalid||!!done))
  post.textContent=busy?'…':failed?tr('retry'):done?tr('done'):tr(selected?'save':'send')
  post.hidden=net.offline||!failed&&!available
  remove.hidden=!runs.size;remove.disabled=busy;remove.textContent=tr(confirm?'confirm':'remove')
  $('#rankDetail').hidden=net.offline
  put($('#rankDetail'),tr(stopped?'paused':available?'detail':'firstRun'))
 }
 function render(rows){
  list.replaceChildren()
  if(!rows.length){list.textContent=tr('empty');return}
  const head=document.createElement('div')
  head.className='rankRow columns'
  for(const value of ['#',tr('player'),active.waves?'WAVE':tr('clear'),ZLang.t('kills'),'PT']){
   const span=document.createElement('span');span.textContent=value;head.append(span)
  }
  list.append(head)
  let rank=0
  function show(row,i){
   const line=document.createElement('div'),own=row.id===mine?.id
   line.className='rankRow'+(own?' mine':'')
   const call=row.nickname||'Z-'+row.id.slice(0,6).toUpperCase()
   for(const val of [i,call,row.waves??row.cleared,row.kills,n(row.score)]){
    const span=document.createElement('span');span.textContent=val;line.append(span)
   }
   line.children[1].dir='auto'
   if(own){
    const tag=document.createElement('small');tag.textContent=tr('yours');line.children[1].append(tag)
   }
   if(row.xHandle){
    const link=external('https://x.com/'+row.xHandle,'rankHandle')
    link.textContent='@'+row.xHandle;link.dir='ltr'
    line.children[1].append(link)
   }
   list.append(line)
  }
  rows.forEach((r,i)=>{if(!i||r.score!==rows[i-1].score)rank=i+1;show(r,rank)})
  if(mine&&!rows.some(r=>r.id===mine.id))show(mine,'25+')
 }
 // All other attempts count, even those made on this browser.
 async function compareRun(){
  const {net,runs,stopped}=wave
  const row=lastRun
  if(!row||row.loading||row.done||busy||net.offline)return
  row.loading=true
  const label=$('#lastPlace')
  try{
   const {rank,total,registered}=await net.position(row.score,()=>lastRun===row,row.id)
   if(lastRun!==row)return
   const text=tr('standing').replace('{total}',n(total)).replace('{rank}',n(rank))
   const published=registered&&!runs.get(row.id)?.pending
   label.textContent=(published?'':tr('projected')+' · ')+text
   label.dataset.state='rank'
   row.done=published||stopped
  }catch{
   if(lastRun===row){
    label.textContent=tr('unavailable')
    label.dataset.state='missing'
   }
  }finally{row.loading=false}
 }
 // Retry the same IDs on reconnect or reload. Only an explicit Save can
 // publish profile fields. A newer run can supersede an in-flight post.
 const waiting=()=>!active.stopped&&Array.from(active.runs.values()).some(r=>r.pending)
 function posted(scope,r){
  const {runs}=scope
  if(runs.get(r.id)!==r)return
  remember(scope,{...r,pending:false,...(scope.waves?{}:{clearDawn:false})})
  if(selected===r)selected=runs.get(r.id)
 }
 async function load(action){
  if(busy){refresh=true;return}
  const scope=active,{net,stopKey,prefix,runs,best}=scope
  busy=true;confirm=false;failed=false;list.textContent='…';actions()
  try{
   if(action==='remove'){
    await net.remove()
    scope.stopped=true;save(stopKey,true)
    for(const id of runs.keys())save(prefix+id,null)
    runs.clear()
    if(active===scope)select(null)
    if(scope===wave&&lastRun){lastRun.named=false;lastRun.done=false}
    captions()
   }else if(action==='post'){
    const target=selected||{...best,id:net.newId(),at:Date.now(),pending:true}
    const display=name.value,handle=x.value
    if(!selected){selected=target;remember(scope,target)}
    await net.publish(target,display,handle)
    scope.stopped=false;save(stopKey,false)
    if(selected===target)editing=false
    posted(scope,target);captions()
   }
   // Prioritize this result even if a much older upload is stuck.
   for(const r of recent(scope)){
    if(!r.pending||scope.stopped||runs.get(r.id)!==r)continue
    if(r.clearDawn)await net.publish(r,'','')
    else await net.publish(r)
    posted(scope,r)
   }
   if(board.open&&active===scope){
    const target=selected
    const data=await net.list(target?.id||'')
    if(active===scope&&target===selected){
     mine=data.mine||null
     if(scope===wave&&lastRun&&mine?.id===lastRun.id){
      lastRun.named=!!(mine.nickname||mine.xHandle)
      leave.textContent=tr(lastRun.named?'edit':'leave')
     }
     if(!editing){
      name.value=mine?.nickname||''
      x.value=mine?.xHandle?'@'+mine.xHandle:''
     }
     render(data.rows)
    }
   }
  }catch{
   failed=true;list.textContent=tr('error')
  }finally{
   busy=false
   if(board.open)choices()
   actions()
   if(refresh||!failed&&waiting()){refresh=false;load()}
   else compareRun()
  }
 }
 // Respect a stop or deletion made by another tab on this device.
 addEventListener('storage',e=>{
  const scope=[wave,legacy].find(c=>e.key===c.stopKey||e.key===c.key||e.key?.startsWith(c.prefix))
  if(!scope)return
  const {key,stopKey,prefix,runs,waves}=scope
  if(e.key===stopKey){
   scope.stopped=!!read(stopKey)
   if(scope.stopped){runs.clear();if(active===scope)select(null)}
   captions()
   if(board.open&&active===scope)load()
  }else if(e.key===key){
   scope.best=savedRun(key,waves);captions()
  }else if(!scope.stopped&&e.key?.startsWith(prefix)){
   const id=e.key.slice(prefix.length),r=savedRun(e.key,waves)
   if(r&&r.id===id&&/^[0-9a-f]{32}$/.test(id))runs.set(id,r)
   else runs.delete(id)
   if(active!==scope)return
   if(!selected||selected.id===id){
    select(runs.get(id)||recent()[0]||null)
    if(board.open)load()
   }else if(board.open)choices()
  }
 })
 addEventListener('online',()=>{if(waiting()||failed&&board.open)load();else compareRun()})
 if(waiting())load()
 board.onclose=()=>select(selected)
 picker.onchange=()=>{select(active.runs.get(picker.value));load()}
 season.onchange=()=>{
  active=season.value==='DAY'?legacy:wave
  select(recent()[0]||null);captions();load()
 }
 post.onclick=()=>load(failed?null:'post')
 anon.onclick=()=>{
  name.value=x.value=''
  if(mine?.nickname||mine?.xHandle)load('post')
  else board.close()
 }
 remove.onclick=()=>{if(confirm)load('remove');else{confirm=true;actions()}}
 function tick(g){
  const p=g.p
  put(lamp.querySelector('span'),Math.ceil(p.oil)+'s')
  if(lamp.getAttribute('aria-pressed')!==String(p.lantern))lamp.setAttribute('aria-pressed',String(p.lantern))
  lamp.classList.toggle('low',p.oil<12)
  lamp.classList.toggle('empty',!p.oil)
  const disabled=!p.oil||!!g.holding
  if(lamp.disabled!==disabled)lamp.disabled=disabled
 }
 function begin(g){
  attempt=wave.net.newId()
  lastRun=lastFinished=null
  game=g
  tick(g)
 }
 function finish(g){
  if(!g.waves||g.practice||g.squad||g===lastFinished)return
  active=wave
  const {net,key,best,stopped}=wave
  if(g!==game||!attempt)attempt=net.newId()
  lastFinished=g
  const {score,kills,cleared}=ZGame.score(g),result={score,kills,waves:cleared}
  if(!best||result.score>best.score){
   wave.best=result
   save(key,result)
  }
  captions()
  for(const b of buttons.slice(1)){
   b.lastChild.textContent=n(result.score)+' PT'
   share(b.nextElementSibling,result)
  }
  select(null)
  if(!net.offline&&!stopped){
   const record={...result,id:attempt,at:Date.now(),pending:true}
   remember(wave,record);select(record)
  }
  if(g.result==='lose'){
   lastRun={id:attempt,score:result.score,named:false}
   leave.textContent=tr('leave')
   $('#lastPoints').textContent=n(result.score)+' PT'
   $('#lastPlace').textContent=tr(net.offline?'unavailable':'fetching')
   $('#lastPlace').dataset.state=net.offline?'missing':'waiting'
  }
  if(waiting())load()
  else compareRun()
 }
 addEventListener('keydown',e=>{if(board.open)e.stopImmediatePropagation()},true)
 return {begin,tick,finish,reset(){lastRun=lastFinished=game=attempt=null;captions()}}
})()
