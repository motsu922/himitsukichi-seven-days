// Runs are saved on this device first. The only public identifier is a
// random Z callsign. No player name, outfit or camp is passed to this module.
const ZRank=(()=>{
 'use strict'
 const $=q=>document.querySelector(q)
 const columns=['ja','en','zh','ko','th','pt','es']
 const text={
  world:'世界ランキング|World ranking|全球排行|세계 순위|อันดับโลก|Ranking mundial|Clasificación mundial',
  best:'自己ベスト|Personal best|个人最佳|개인 최고|สถิติส่วนตัว|Melhor pessoal|Récord personal',
  send:'匿名でベストを送信|Post best anonymously|匿名上传最佳成绩|익명으로 최고 기록 등록|ส่งสถิติแบบไม่ระบุชื่อ|Enviar recorde anônimo|Enviar récord anónimo',
  detail:'公開するのはランダムなIDとスコア、撃破数、生存時間、クリア日数です。|Only a random ID, score, kills, survival time and nights cleared are shared.|仅公开随机编号、分数、击杀数、生存时间和通关天数。|임의 ID, 점수, 처치 수, 생존 시간과 완료한 일수만 공개됩니다.|เผยแพร่เฉพาะรหัสสุ่ม คะแนน ยอดกำจัด เวลารอดชีวิต และจำนวนวันที่ผ่าน|Só o ID aleatório, os pontos, as eliminações, o tempo e as noites vencidas ficam públicos.|Solo se comparten un ID aleatorio, puntos, bajas, tiempo y noches superadas.',
  remove:'記録を非公開にする|Remove public score|撤下我的成绩|공개 기록 삭제|ลบคะแนนสาธารณะ|Remover pontuação pública|Retirar puntuación pública',
  confirm:'公開記録を削除する|Confirm removal|确认移除|삭제 확인|ยืนยันการลบ|Confirmar remoção|Confirmar eliminación',
  empty:'まだ記録がありません|No scores yet|暂无记录|아직 기록 없음|ยังไม่มีบันทึก|Ainda não há recordes|Sin registros',
  error:'接続できません。自己ベストは端末に残ります。|Offline. Your best is still on this device.|连接失败，最佳成绩已保存在本机。|연결 실패. 최고 기록은 기기에 유지됩니다.|ออฟไลน์ สถิติยังอยู่ในอุปกรณ์|Sem conexão. Recorde salvo no dispositivo.|Sin conexión. Tu récord sigue en el dispositivo.',
  retry:'再接続|Retry|重试|재시도|ลองอีกครั้ง|Tentar novamente|Reintentar',
  yours:'あなた|You|你|나|คุณ|Você|Tú',
  lamp:'ランタン|Lantern|提灯|랜턴|ตะเกียง|Lanterna|Farol',
  points:'生存 10/秒　撃破 100/体　夜明け 2,500|10/sec · 100/kill · 2,500/dawn|每秒 10 · 击杀 100 · 黎明 2,500|초당 10 · 처치 100 · 새벽 2,500|10/วินาที · 100/ตัว · 2,500/รุ่งเช้า|10/s · 100/baixa · 2.500/amanhecer|10/s · 100/baja · 2.500/amanecer',
  done:'登録済み|Posted|已上传|등록됨|ส่งแล้ว|Publicado|Publicado',
  clear:'クリア日数|Nights|天数|생존일|คืน|Noites|Noches'
 }
 const tr=k=>text[k].split('|')[columns.indexOf(ZLang.code)]
 const key='yaeiwithz.v2.best',net=createZScores()
 let best=null,game,busy=false,confirm=false,mine=null,failed=false
 try{const data=JSON.parse(localStorage.getItem(key));if(data&&Number.isInteger(data.score)&&data.score>0)best=data}catch{}
 const n=x=>x.toLocaleString(ZLang.code),put=(el,v)=>{if(el.textContent!==v)el.textContent=v}
 const cup='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3h12v6q0 7-6 7T6 9ZM6 5H2q0 7 5 7M18 5h4q0 7-5 7M12 16v5m-5 0h10"/></svg>'
 const board=document.createElement('dialog')
 board.id='ranking'
 board.setAttribute('aria-labelledby','rankTitle')
 board.innerHTML='<header><small>YAEI WITH Z　 /　 TOP 25</small><button aria-label="Close">×</button></header><h2 id="rankTitle"></h2><p id="rankCalc"></p><div id="personal"><span></span><strong></strong></div><div id="rankActions"><button id="postBest" class="primary"></button><button id="unpost"></button></div><p id="rankDetail"></p><div id="posts" role="status"></div>'
 document.body.append(board)
 $('#ranking header button').onclick=()=>board.close()
 const post=$('#postBest'),remove=$('#unpost'),list=$('#posts')
 const buttons=['.startRow','#victory p','#report'].map(sel=>{
  const b=document.createElement('button')
  b.className='openRanks';b.innerHTML=cup+'<span></span><strong></strong>'
  b.onclick=()=>{board.showModal();board.scrollTop=0;if(!busy)load()}
  $(sel).after(b)
  return b
 })
 const run=document.createElement('div'),lamp=document.createElement('button')
 run.id='run';run.innerHTML='<span></span><strong></strong>';$('#objective').prepend(run)
 lamp.id='lamp'
 lamp.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M9 6V4a3 3 0 0 1 6 0v2M5 8h14l-3-3H8ZM7 8l-1 10h12L17 8M5 18h14v4H5ZM12 11q-4 6 0 6t0-6Z"/></svg><span></span><kbd>L</kbd>'
 $('#map').append(lamp)
 function toggle(){
  if(document.body.dataset.mode==='play'&&game)game.action('lantern')
 }
 lamp.onclick=toggle
 addEventListener('keydown',e=>{if(e.code==='KeyL'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)toggle()})
 function captions(){
  for(const b of buttons)b.querySelector('span').textContent=tr('world')
  lamp.setAttribute('aria-label',tr('lamp'))
  $('#ranking header button').setAttribute('aria-label',ZLang.t('close'))
  $('#rankTitle').textContent=tr('world');$('#rankCalc').textContent=tr('points')
  $('#rankDetail').textContent=tr('detail')
  $('#personal span').textContent=tr('best')
  $('#personal strong').textContent=best?n(best.score)+' PT':'—'
  buttons[0].lastChild.textContent=best?n(best.score):''
 }
 captions();addEventListener('zlanguagechange',captions)
 function actions(){
  post.disabled=busy||net.offline||!!(mine&&best&&mine.score>=best.score&&!failed)
  post.textContent=busy?'…':failed?tr('retry'):post.disabled?tr('done'):tr('send')
  post.hidden=net.offline||!failed&&!best
  remove.hidden=failed||!mine;remove.disabled=busy;remove.textContent=tr(confirm?'confirm':'remove')
  $('#rankDetail').hidden=!best||net.offline
 }
 function render(rows){
  list.replaceChildren()
  if(!rows.length){list.textContent=tr('empty');return}
  const head=document.createElement('div')
  head.className='rankRow columns'
  for(const value of ['#','ID',tr('clear'),ZLang.t('kills'),'PT']){
   const span=document.createElement('span');span.textContent=value;head.append(span)
  }
  list.append(head)
  let rank=0
  function show(row,i){
   const line=document.createElement('div'),own=row.id===mine?.id
   line.className='rankRow'+(own?' mine':'')
   const call='Z-'+row.id.slice(0,6).toUpperCase()
   for(const val of [i,own?tr('yours')+' · '+call:call,row.cleared,row.kills,n(row.score)]){
    const span=document.createElement('span');span.textContent=val;line.append(span)
   }
   list.append(line)
  }
  rows.forEach((r,i)=>{if(!i||r.score!==rows[i-1].score)rank=i+1;show(r,rank)})
  if(mine&&!rows.some(r=>r.id===mine.id))show(mine,'25+')
 }
 async function load(action){
  busy=true;confirm=false;failed=false;list.textContent='…';actions()
  try{
   if(action==='post')await net.publish(best)
   if(action==='remove')await net.remove()
   const data=await net.list()
   mine=data.mine
   render(data.rows)
  }catch{
   failed=true;list.textContent=tr('error')
  }finally{busy=false;actions()}
 }
 post.onclick=()=>load(failed?null:'post')
 remove.onclick=()=>{if(confirm)load('remove');else{confirm=true;actions()}}
 function tick(g){
  const score=ZGame.score(g).score,p=g.p
  if(run.dataset.score!==String(score)){
   put(run.lastChild,n(score)+' PT');run.dataset.score=String(score)
  }
  put(lamp.querySelector('span'),Math.ceil(p.oil)+'s')
  if(lamp.getAttribute('aria-pressed')!==String(p.lantern))lamp.setAttribute('aria-pressed',String(p.lantern))
  lamp.classList.toggle('low',p.oil<12||!p.lantern&&g.night>.4)
  lamp.disabled=!p.oil||!!g.crafting
 }
 function begin(g){
  game=g
  run.firstChild.textContent='DAY '+String(g.day).padStart(2,'0')+' / 50'
  tick(g)
 }
 function finish(g){
  const result=ZGame.score(g)
  if(result.score>(best?.score||0)){
   best=result
   try{localStorage.setItem(key,JSON.stringify(best))}catch{}
  }
  captions()
  for(const b of buttons.slice(1))b.lastChild.textContent=n(result.score)+' PT'
 }
 addEventListener('keydown',e=>{if(board.open)e.stopImmediatePropagation()},true)
 return {begin,tick,finish,reset(){game=null;captions()}}
})()
