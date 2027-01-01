// Only completed Web runs enter the automatic queue. Profile fields require Save.
const ZRank=(()=>{
 'use strict'
 const $=q=>document.querySelector(q)
 const columns=['ja','en','zh','ko','th','pt','es']
 const text={
  world:'世界ランキング|World ranking|全球排行|세계 순위|อันดับโลก|Ranking mundial|Clasificación mundial',
  best:'自己ベスト|Personal best|个人最佳|개인 최고|สถิติส่วนตัว|Melhor pessoal|Récord personal',
  firstRun:'プレイ後に名前とXを追加できます。|Add your name and X after a run.|游戏结束后可添加昵称和 X。|게임 후 닉네임과 X를 추가할 수 있어요.|เพิ่มชื่อและ X หลังเล่นจบรอบ|Adicione nome e X após jogar.|Añade tu apodo y X tras jugar.',
  auto:'自動登録|Auto-post|自动登记|자동 등록|ลงอัตโนมัติ|Automático|Automático',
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
  detail:'ランダムIDと戦績を自動登録。保存した名前とXは公開されます。空欄で削除できます。|Your random ID and best run are posted automatically. Saved names and X handles are public. Clear to remove.|自动登记随机 ID 和战绩。保存的昵称和 X 将公开，留空可删除。|임의 ID와 기록이 자동 등록됩니다. 저장한 이름과 X는 공개되며 비우면 삭제됩니다.|ลงรหัสสุ่มและสถิติอัตโนมัติ ชื่อและ X ที่บันทึกจะเป็นสาธารณะ เว้นว่างเพื่อลบ|ID aleatório e recorde são publicados automaticamente. Nome e X salvos são públicos. Apague para remover.|ID aleatorio y récord se publican automáticamente. Tu apodo y X son públicos al guardar. Borra para quitarlos.',
  remove:'掲載を停止|Stop posting|停止公开|등록 중지|หยุดเผยแพร่|Parar publicação|Dejar de publicar',
  confirm:'削除して自動登録を停止|Remove & stop auto-posting|删除并停止自动登记|삭제 및 자동 등록 중지|ลบและหยุดลงอัตโนมัติ|Excluir e parar envio automático|Eliminar y detener envío automático',
  paused:'自動登録は停止中です。自己ベストを登録すると再開します。|Auto-posting is off. Post your best to resume.|已停止自动登记，上传个人最佳即可恢复。|자동 등록 중지됨. 최고 기록을 올리면 재개합니다.|หยุดลงอัตโนมัติแล้ว ส่งสถิติเพื่อเริ่มใหม่|Envio pausado. Publique seu recorde para retomar.|Envío en pausa. Publica tu récord para reanudar.',
  empty:'まだ記録がありません|No scores yet|暂无记录|아직 기록 없음|ยังไม่มีบันทึก|Ainda não há recordes|Sin registros',
  error:'接続できません。自己ベストは端末に残ります。|Offline. Your best is still on this device.|连接失败，最佳成绩已保存在本机。|연결 실패. 최고 기록은 기기에 유지됩니다.|ออฟไลน์ สถิติยังอยู่ในอุปกรณ์|Sem conexão. Recorde salvo no dispositivo.|Sin conexión. Tu récord sigue en el dispositivo.',
  retry:'再接続|Retry|重试|재시도|ลองอีกครั้ง|Tentar novamente|Reintentar',
  yours:'あなた|You|你|나|คุณ|Você|Tú',
  lamp:'ランタン|Lantern|提灯|랜턴|ตะเกียง|Lanterna|Farol',
  points:'生存 10/秒　撃破 100/体　夜明け 2,500|10/sec · 100/kill · 2,500/dawn|每秒 10 · 击杀 100 · 黎明 2,500|초당 10 · 처치 100 · 새벽 2,500|10/วินาที · 100/ตัว · 2,500/รุ่งเช้า|10/s · 100/baixa · 2.500/amanhecer|10/s · 100/baja · 2.500/amanecer',
  standing:'{total}人中 {rank}位|#{rank} of {total}|{total}人中第{rank}名|{total}명 중 {rank}위|อันดับ {rank} จาก {total}|{rank}º de {total}|{rank}.º de {total}',
  projected:'参考|Projected|预计|예상|ประมาณ|Estimativa|Estimación',
  fetching:'順位を集計中…|Ranking…|排名中…|집계 중…|กำลังจัดอันดับ…|Classificando…|Calculando…',
  unavailable:'順位を取得できません|Rank unavailable|暂无排名|순위 확인 불가|ไม่พบอันดับ|Sem classificação|Sin clasificación',
  done:'登録済み|Posted|已上传|등록됨|ส่งแล้ว|Publicado|Publicado',
  clear:'クリア日数|Nights|天数|생존일|คืน|Noites|Noches'
 }
 const tr=k=>text[k].split('|')[columns.indexOf(ZLang.code)]
 const key='yaeiwithz.v2.best',net=createZScores()
 const pendingKey=key+'.pending',stopKey=key+'.stopped'
 const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
 function save(k,v){try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch{}}
 function savedRun(k){
  const data=read(k)
  if(data?.score>0&&['score','seconds','kills','cleared'].every(s=>Number.isInteger(data[s])&&data[s]>=0))return data
  return null
 }
 let game,busy=false,confirm=false,mine=null,failed=false,posted=0
 let best=savedRun(key),stopped=!!read(stopKey),pending=stopped||net.offline?null:savedRun(pendingKey)
 const n=x=>x.toLocaleString(ZLang.code),put=(el,v)=>{if(el.textContent!==v)el.textContent=v}
 const cup='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3h12v6q0 7-6 7T6 9ZM6 5H2q0 7 5 7M18 5h4q0 7-5 7M12 16v5m-5 0h10"/></svg>'
 const board=document.createElement('dialog')
 board.id='ranking'
 board.setAttribute('aria-labelledby','rankTitle')
 board.innerHTML=`<header><small>YAEI WITH Z　 /　 TOP 25</small><button aria-label="Close">×</button></header>
  <h2 id="rankTitle"></h2><p id="rankCalc"></p>
  <div id="personal"><span></span><strong></strong></div>
  <div id="rankEditor" hidden>
   <div>
   <label for="rankName"><span></span><output id="rankCount"></output></label>
   <input id="rankName" type="text" dir="auto" maxlength="32" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" aria-describedby="rankHint rankDetail">
   <p id="rankHint" role="alert" hidden></p></div>
   <div><label for="rankX"></label>
   <input id="rankX" type="text" dir="ltr" placeholder="@username" maxlength="32" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" aria-describedby="rankXHint rankDetail">
   <p id="rankXHint" role="alert" hidden></p></div>
  </div>
  <div id="rankActions"><button id="postBest" class="primary"></button><button id="unpost"></button></div>
  <p id="rankDetail"></p><div id="posts" role="status"></div>`
 document.body.append(board)
 $('#ranking header button').onclick=()=>board.close()
 const post=$('#postBest'),remove=$('#unpost'),list=$('#posts')
 const name=$('#rankName'),x=$('#rankX')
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
 function share(a,r,day){
  a.hidden=!r
  if(!r)return
  const stats=(day?'DAY '+day:tr('best'))+' · '+n(r.score)+' PT'
  const text=stats+'\n'+tr('clear')+' '+r.cleared+'  /  '+ZLang.t('kills')+' '+r.kills+'\n#YAEIwithZ'
  a.search=new URLSearchParams({text,url:'https://yaei-wild-camp-922.web.app/z/'}).toString()
  a.lastChild.textContent=tr('share')
  a.title=tr('shareX');a.setAttribute('aria-label',tr('shareX')+' · '+stats)
 }
 const bestShare=shareLink(),auto=document.createElement('small')
 $('#personal').append(bestShare)
 const buttons=['.campLinks','#victory p','#report'].map((sel,i)=>{
  const b=document.createElement('button')
  b.className='openRanks';b.innerHTML=cup+'<span></span><strong></strong>'
  b.onclick=()=>{board.showModal();board.scrollTop=0;if(!busy)load()}
  if(i){
   const row=document.createElement('div')
   row.className='resultLinks';row.append(b,shareLink());$(sel).after(row)
  }else{
   b.querySelector('span').after(auto);$(sel).prepend(b)
  }
  return b
 })
 const run=document.createElement('div'),lamp=document.createElement('button')
 run.id='run';run.innerHTML='<span></span><strong></strong>';$('#objective').prepend(run)
 lamp.id='lamp'
 lamp.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M9 6V4a3 3 0 0 1 6 0v2M5 8h14l-3-3H8ZM7 8l-1 10h12L17 8M5 18h14v4H5ZM12 11q-4 6 0 6t0-6Z"/></svg><span></span><kbd>L</kbd>'
 $('#lampDock').prepend(lamp)
 function toggle(){
  if(document.body.dataset.mode==='play'&&game)game.action('lantern')
 }
 lamp.dataset.act='lantern'
 addEventListener('keydown',e=>{if(e.code==='KeyL'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)toggle()})
 function captions(){
  for(const b of buttons)b.querySelector('span').textContent=tr('world')
  lamp.setAttribute('aria-label',tr('lamp'))
  $('#ranking header button').setAttribute('aria-label',ZLang.t('close'))
  $('#rankTitle').textContent=tr('world');$('#rankCalc').textContent=tr('points')
  $('#rankEditor label span').textContent=tr('nickname')
  $('#rankEditor label[for=rankX]').textContent=tr('x')
  $('#rankXHint').textContent=tr('invalidX')
  auto.hidden=net.offline||stopped;auto.textContent=tr('auto')
  share(bestShare,best)
  name.placeholder=tr('random')
  $('#rankHint').textContent=tr('invalid')
  $('#personal span').textContent=tr('best')
  $('#personal strong').textContent=best?n(best.score)+' PT':'—'
  buttons[0].lastChild.textContent=best?n(best.score):''
 }
 captions();addEventListener('zlanguagechange',captions)
 function actions(){
  const value=net.nickname(name.value),handle=net.handle(x.value)
  const invalid=value===null||handle===null,available=!!(best||mine)
  const update=mine&&mine.score>=(best?.score||0)
  const done=update&&mine.nickname===value&&mine.xHandle===handle
  $('#rankEditor').hidden=net.offline||!available
  name.disabled=x.disabled=busy
  name.setAttribute('aria-invalid',String(value===null))
  x.setAttribute('aria-invalid',String(handle===null))
  $('#rankCount').textContent=Array.from(value??name.value).length+' / 16'
  $('#rankHint').hidden=value!==null
  $('#rankXHint').hidden=handle!==null
  post.disabled=busy||net.offline||(!failed&&(invalid||!!done))
  post.textContent=busy?'…':failed?tr('retry'):done?tr('done'):tr(update?'save':'send')
  post.hidden=net.offline||!failed&&!available
  remove.hidden=failed||!mine;remove.disabled=busy;remove.textContent=tr(confirm?'confirm':'remove')
  $('#rankDetail').hidden=net.offline
  put($('#rankDetail'),tr(stopped?'paused':available?'detail':'firstRun'))
 }
 function render(rows){
  list.replaceChildren()
  if(!rows.length){list.textContent=tr('empty');return}
  const head=document.createElement('div')
  head.className='rankRow columns'
  for(const value of ['#',tr('player'),tr('clear'),ZLang.t('kills'),'PT']){
   const span=document.createElement('span');span.textContent=value;head.append(span)
  }
  list.append(head)
  let rank=0
  function show(row,i){
   const line=document.createElement('div'),own=row.id===mine?.id
   line.className='rankRow'+(own?' mine':'')
   const call=row.nickname||'Z-'+row.id.slice(0,6).toUpperCase()
   for(const val of [i,call,row.cleared,row.kills,n(row.score)]){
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
 // Compare the finished run against the other players' personal bests.
 // Wait for auto-posting to settle so a first-time player counts once.
 let lastRun=null
 async function compareRun(){
  const row=lastRun
  if(!row||row.loading||row.done||busy||net.offline)return
  row.loading=true
  const label=$('#lastPlace')
  try{
   const {rank,total,registered}=await net.position(row.score,()=>lastRun===row)
   if(lastRun!==row)return
   const text=tr('standing').replace('{total}',n(total)).replace('{rank}',n(rank))
   label.textContent=(registered?'':tr('projected')+' · ')+text
   label.dataset.state='rank'
   row.done=true
  }catch{
   if(lastRun===row){
    label.textContent=tr('unavailable')
    label.dataset.state='missing'
   }
  }finally{row.loading=false}
 }
 // Keep just the highest unsent run, separate from pre-existing local-only
 // bests. Never read the form when posting in the background.
 function queue(result){
  pending=result
  save(pendingKey,pending)
 }
 async function load(action){
  if(busy)return
  busy=true;confirm=false;failed=false;list.textContent='…';actions()
  try{
   if(action==='remove'){
    await net.remove()
    stopped=true;save(stopKey,true);queue(null);posted=0;mine=null
    name.value=x.value='';editing=false;captions()
   }else if(action==='post'){
    const result=best||mine
    await net.publish(result,name.value,x.value)
    stopped=false;save(stopKey,null);posted=Math.max(posted,result.score)
    editing=false;captions()
   }
   while(pending&&!stopped){
    const result=pending
    await net.publish(result)
    posted=Math.max(posted,result.score)
    if(pending===result)queue(null)
   }
   if(board.open){
    const data=await net.list()
    mine=data.mine
    posted=mine?.score||0
    if(!editing){
     name.value=mine?.nickname||''
     x.value=mine?.xHandle?'@'+mine.xHandle:''
    }
    render(data.rows)
   }
  }catch{
   failed=true;list.textContent=tr('error')
  }finally{
   busy=false;actions()
   if(pending&&!failed&&!stopped)load()
   else compareRun()
  }
 }
 addEventListener('online',()=>{if(pending&&!busy)load();else compareRun()})
 if(pending)load()
 post.onclick=()=>load(failed?null:'post')
 remove.onclick=()=>{if(confirm)load('remove');else{confirm=true;actions()}}
 function tick(g){
  const score=ZGame.score(g).score,p=g.p
  if(run.dataset.score!==String(score)){
   put(run.lastChild,n(score)+' PT');run.dataset.score=String(score)
  }
  put(lamp.querySelector('span'),Math.ceil(p.oil)+'s')
  if(lamp.getAttribute('aria-pressed')!==String(p.lantern))lamp.setAttribute('aria-pressed',String(p.lantern))
  lamp.classList.toggle('low',p.oil<12)
  lamp.classList.toggle('empty',!p.oil)
  const disabled=!p.oil||!!g.holding
  if(lamp.disabled!==disabled)lamp.disabled=disabled
 }
 function begin(g){
  lastRun=null
  game=g
  run.firstChild.textContent='DAY '+String(g.day).padStart(2,'0')+' / 50'
  tick(g)
 }
 function finish(g){
  const result=ZGame.score(g)
  if(result.score>(best?.score||0)){
   best=result
   save(key,best)
  }
  captions()
  for(const b of buttons.slice(1)){
   b.lastChild.textContent=n(result.score)+' PT'
   share(b.nextElementSibling,result,g.day)
  }
  if(!net.offline&&!stopped&&result.score>Math.max(posted,pending?.score||0))queue(result)
  if(g.result==='lose'){
   lastRun={score:result.score}
   $('#lastPoints').textContent=n(result.score)+' PT'
   $('#lastPlace').textContent=tr(net.offline?'unavailable':'fetching')
   $('#lastPlace').dataset.state=net.offline?'missing':'waiting'
  }
  if(pending)load()
  else compareRun()
 }
 addEventListener('keydown',e=>{if(board.open)e.stopImmediatePropagation()},true)
 return {begin,tick,finish,reset(){lastRun=null;game=null;captions()}}
})()
