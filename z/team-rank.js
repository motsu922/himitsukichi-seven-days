// A co-op result has one match ID, independent of the solo queue and best.
// Only the host queues a score. Opted-in player names belong to the match,
// independent of the team name the host may choose to add later.
const ZTeamRank=(()=>{
 'use strict'
 const $=s=>document.querySelector(s)
 const languages=['ja','en','zh','ko','th','pt','es']
 const words={
  title:'co-opランキング|co-op rankings|co-op 排行|co-op 순위|อันดับ co-op|Ranking co-op|Clasificación co-op',
  humanTab:'プレイヤーのみ|Players only|纯玩家|플레이어만|ผู้เล่นล้วน|Só jogadores|Solo jugadores',
  cpuTab:'CPUあり|With CPU|含 CPU|CPU 포함|ร่วมกับ CPU|Com CPU|Con CPU',
  practiceArchive:'過去の練習記録|Past practice runs|过往练习记录|이전 연습 기록|ผลการฝึกเดิม|Treinos anteriores|Prácticas anteriores',
  archive:'過去の救助記録|Past rescues|过往救援记录|이전 구조 기록|ผลการช่วยเหลือเดิม|Resgates anteriores|Rescates anteriores',
  waveTeamDetail:'1 WAVE生存で500点、チームの撃破1体につき100点。試合ごとに、公開を選んだプレイヤーの名前を表示します。|Earn 500 points per wave survived and 100 per team kill. Each match shows the names of players who chose to share them.|每撑过一波得 500 分，全队每击杀一个敌人得 100 分。每局仅显示选择公开昵称的玩家。|웨이브 생존마다 500점, 팀이 적을 하나 처치할 때마다 100점입니다. 경기별로 이름 공개를 선택한 플레이어만 표시합니다.|ผ่านแต่ละเวฟรับ 500 คะแนน ทีมกำจัดศัตรูได้ตัวละ 100 คะแนน แต่ละเกมจะแสดงชื่อเฉพาะผู้เล่นที่เลือกเปิดเผยชื่อ|Cada onda superada vale 500 pontos e cada abate da equipe vale 100. Cada partida mostra os nomes de quem escolheu compartilhá-los.|Cada oleada superada vale 500 puntos y cada baja del equipo vale 100. Se muestran los nombres de quienes eligieron compartirlos en cada partida.',
  waveDetail:'以前の練習記録です。今後の記録は待機中も「CPUあり」に入ります。|Past practice runs. New runs appear under With CPU, including games played while waiting.|这是以前的练习记录。今后的成绩（包括等待时的对局）计入「含 CPU」。|이전 연습 기록입니다. 대기 중인 경기도 이제 ‘CPU 포함’에 기록됩니다.|นี่คือผลการฝึกเดิม เกมใหม่รวมถึงเกมที่เล่นระหว่างรอจะอยู่ในหมวดร่วมกับ CPU|Treinos anteriores. As novas partidas entram em Com CPU, inclusive as jogadas durante a espera.|Prácticas anteriores. Las nuevas partidas se incluyen en Con CPU, incluso al jugar durante la espera.',
  wavePick:'練習の記録|Training results|练习记录|연습 기록|ผลการฝึก|Resultados do treino|Resultados de práctica',
  cpuTitle:'CPU専用ランキング|CPU rankings|CPU 排行|CPU 순위|อันดับ CPU|Ranking com CPU|Clasificación con CPU',
  composition:'P＋CPU はプレイヤー数とCPU数です。|P+CPU shows players and CPU allies.|P+CPU 表示玩家人数和 CPU 数量。|P+CPU는 플레이어 수와 CPU 수입니다.|P+CPU คือจำนวนผู้เล่นและเพื่อนร่วมทีม CPU|P+CPU mostra o número de jogadores e aliados CPU.|P+CPU indica cuántos jugadores y aliados CPU hay.',
  team:'チーム|Team|队伍|팀|ทีม|Equipe|Equipo',
  players:'参加プレイヤー|Players|参与玩家|참가 플레이어|ผู้เล่น|Jogadores|Jugadores',
  size:'人数|Size|人数|인원|คน|Nº|N.º',
  time:'生存|Time|生存|시간|เวลา|Tempo|Tiempo',
  current:'今回|This run|本局|이번 판|รอบนี้|Esta partida|Esta partida',
  pick:'チームの記録|Team results|队伍记录|팀 기록|สถิติทีม|Resultados da equipe|Resultados del equipo',
  label:'公開チーム名（任意）|Public team name (optional)|公开队名（选填）|공개 팀 이름 (선택)|ชื่อทีมสาธารณะ (ไม่บังคับ)|Nome público da equipe (opcional)|Nombre público del equipo (opcional)',
  detail:'co-opは1戦につき1件、匿名で登録。ホストが保存したチーム名はその回だけ公開されます。|One anonymous entry per match. Only the host can publish a team name for that match.|每局合作默认匿名登记一次。只有房主能公开该局的队名。|경기마다 익명으로 한 건씩 등록됩니다. 호스트만 해당 경기의 팀 이름을 공개할 수 있습니다.|แต่ละเกมลงแบบไม่ระบุชื่อหนึ่งครั้ง เฉพาะเจ้าห้องเท่านั้นที่เผยแพร่ชื่อทีมของรอบนั้นได้|Cada partida tem um registro anônimo. Só o anfitrião pode publicar o nome da equipe nessa partida.|Una entrada anónima por partida. Solo el anfitrión puede publicar el nombre del equipo para esa partida.',
  save:'名前を保存|Save name|保存队名|이름 저장|บันทึกชื่อ|Salvar nome|Guardar nombre',
  anon:'チーム名を消す|Clear team name|清除队名|팀 이름 삭제|ลบชื่อทีม|Limpar nome da equipe|Borrar nombre del equipo',
  remove:'この記録を削除|Remove entry|删除此记录|기록 삭제|ลบสถิตินี้|Excluir registro|Eliminar registro',
  confirm:'削除を確定|Confirm removal|确认删除|삭제 확인|ยืนยันการลบ|Confirmar exclusão|Confirmar eliminación',
  refresh:'更新|Refresh|刷新|새로고침|รีเฟรช|Atualizar|Actualizar',
  problem:'接続できません。更新して再試行してください。|Could not connect. Refresh to retry.|连接失败，请刷新重试。|연결 실패. 새로고침해 주세요.|เชื่อมต่อไม่ได้ โปรดรีเฟรช|Falha na conexão. Atualize para tentar de novo.|Error de conexión. Actualiza para reintentar.',
  empty:'まだ記録がありません|No team results yet|暂无记录|아직 기록 없음|ยังไม่มีสถิติ|Sem registros|Sin registros',
  absent:'今回の記録はまだ表示されていません。|This run is not listed yet.|本局记录尚未显示。|이번 기록이 아직 표시되지 않습니다.|สถิติรอบนี้ยังไม่แสดง|Esta partida ainda não aparece.|Esta partida aún no aparece.'
 }
 const tr=k=>words[k]?.split('|')[languages.indexOf(ZLang.code)]||ZLang.t(k)
 const num=n=>n.toLocaleString(ZLang.code)
 const root='projects/yaei-wild-camp-922/databases/(default)/documents'
 const host='https://firestore.googleapis.com/v1/'+root
 const baseStats=['score','seconds','kills','cleared','size']
 // Pending uploads and saved names must stay on the original board even when switching tabs.
 function channel(kind,stats){
  return {scores:'/z'+kind+'Scores/',owners:'/z'+kind+'Owners/',prefix:'yaeiwithz.v1.'+kind.toLowerCase()+'.',
   stats,records:new Map(),sending:new Map(),seen:new Set(),last:null}
 }
 const legacyHuman=channel('Team',baseStats),legacyCpu=channel('Cpu',[...baseStats,'cpu'])
 const waveStats=['score','kills','waves']
 const human=channel('TeamWave',[...waveStats,'size']),cpu=channel('CpuWave',[...waveStats,'size','cpu'])
 const legacyPractice=channel('Wave',waveStats),channels=[human,cpu,legacyPractice,legacyHuman,legacyCpu]
 const rescue=c=>c===legacyHuman||c===legacyCpu
 const mixed=c=>c===cpu||c===legacyCpu
 function mode(r){
  if(!('waves' in r))return 'cpu' in r?legacyCpu:legacyHuman
  if('cpu' in r)return cpu
  return 'size' in r?human:legacyPractice
 }
 const composition=r=>mode(r)===legacyPractice?'WAVE '+num(r.waves):r.cpu?(r.size-r.cpu)+'P + CPU×'+r.cpu:r.size+'P'
 // Keep a score usable even if a cached or remote list is malformed. Never
 // infer players from a team name, a profile or names on a previous run.
 function roster(r,values){
  const scope=mode(r)
  if(scope!==human&&scope!==cpu||!Array.isArray(values)||!values.length||values.length>r.size-(r.cpu||0))return
  const names=Array.from(values)
  if(names.every(n=>typeof n==='string'&&n.length&&n.length<=32&&net.nickname(n)===n))return names
 }
 // Preserve rescue and practice uploads and owner actions on their original boards.
 function valid(r){
  if(!r||typeof r.id!=='string'||!/^[0-9a-f]{32}$/.test(r.id))return false
  const scope=mode(r)
  if(!scope.stats.every(k=>Number.isSafeInteger(r[k])&&r[k]>=0))return false
  if(scope!==legacyPractice&&(r.size<2||r.size>4))return false
  if(mixed(scope)&&(r.size!==4||r.cpu<1||r.cpu>3))return false
  if(!rescue(scope))return !('seconds' in r||'cleared' in r)&&
   r.kills<=480*(r.waves+1)&&r.score===500*r.waves+100*r.kills
  return r.seconds<=600&&r.cleared<=1&&(!r.cleared||!r.cpu&&r.seconds===180||r.seconds===600)&&
   r.kills<=Math.max(1,r.seconds)*4*r.size&&r.score===10*r.seconds+100*r.kills+2500*r.cleared
 }
 let active=human,result=human
 let net,board,pick,name,save,remove,list,notice,current,selected,saved='',confirm=false,busy=false,reopen=false
 async function call(path,data,token){
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),10000)
  try{
   const headers={}
   if(data)headers['Content-Type']='application/json'
   if(token)headers.Authorization='Bearer '+token
   const r=await fetch(host+path,{method:data?'POST':'GET',headers,body:data?JSON.stringify(data):undefined,
    signal:ctrl.signal,cache:'no-store',referrerPolicy:'no-referrer'})
   if(!data&&r.status===404)return null
   if(!r.ok)throw Error('Team request failed')
   return await r.json()
  }finally{clearTimeout(timer)}
 }
 function parse(doc,scope){
  if(!doc?.fields||typeof doc.name!=='string')return null
  const out={id:doc.name.split('/').pop()}
  if(doc.name!==root+scope.scores+out.id||mode(doc.fields)!==scope)return null
  for(const k of scope.stats)out[k]=Number(doc.fields[k]?.integerValue)
  const nick=doc.fields.nickname?.stringValue
  out.nickname=typeof nick==='string'?net.nickname(nick)||'':''
  const values=doc.fields.players?.arrayValue?.values
  if(Array.isArray(values)&&values.length<=4)out.players=roster(out,values.map(v=>v?.stringValue))
  return valid(out)?out:null
 }
 function remember(r){
  const {records,prefix}=mode(r)
  records.set(r.id,r)
  try{localStorage.setItem(prefix+r.id,JSON.stringify(r))}catch{}
 }
 async function post(r){
  const scope=mode(r),{scores,owners,stats}=scope
  const {token,uid}=await net.session()
  // A response lost after a successful commit must not overwrite a saved name.
  const existing=parse(await call(scores+r.id),scope)
  if(existing){
   const owner=await call(owners+r.id,null,token)
   if(owner?.fields?.uid?.stringValue!==uid||stats.some(k=>r[k]!==existing[k]))throw Error('Wrong match')
  }else{
   const fields={}
   for(const k of stats)fields[k]={integerValue:String(r[k])}
   const players=roster(r,r.players)
   if(players)fields.players={arrayValue:{values:players.map(stringValue=>({stringValue}))}}
   await call(':commit',{writes:[
    {update:{name:root+owners+r.id,fields:{uid:{stringValue:uid}}},currentDocument:{exists:false}},
    {update:{name:root+scores+r.id,fields},currentDocument:{exists:false},
     updateTransforms:[{fieldPath:'at',setToServerValue:'REQUEST_TIME'}]}
   ]},token)
  }
  // Only unsent entries need a local copy of teammates' names.
  delete r.players
  r.pending=false;remember(r)
 }
 function upload(r){
  if(!r?.pending)return
  const {sending}=mode(r)
  if(!sending.has(r.id))sending.set(r.id,post(r).finally(()=>sending.delete(r.id)))
  return sending.get(r.id)
 }
 function retry(){
  for(const scope of channels)for(const r of scope.records.values())if(r.pending)upload(r).catch(()=>{})
 }
 async function edit(id,erase){
  const {scores,owners,records,prefix}=active
  const nick=net.nickname(name.value)
  if(!records.has(id)||!erase&&nick===null)throw Error('Invalid edit')
  const {token}=await net.session()
  const writes=erase?[{delete:root+scores+id},{delete:root+owners+id}]:[{
   update:{name:root+scores+id,fields:nick?{nickname:{stringValue:nick}}:{}},
   currentDocument:{exists:true},updateMask:{fieldPaths:['nickname']}
  }]
  await call(':commit',{writes},token)
  if(erase){
   records.delete(id)
   try{localStorage.removeItem(prefix+id)}catch{}
   if(active.last?.id===id)active.last=null
   selected=null;choices()
  }
 }
 function labels(){
  $('#teamTitleOpen span').textContent=tr('title')
  $('#teamOpen').textContent=tr('title')+'  →'
  $('#teamClose').setAttribute('aria-label',tr('close'))
  for(const e of board.querySelectorAll('[data-team]'))e.textContent=tr(e.dataset.team)
  $('#teamHint').textContent=$('#rankHint').textContent
  const season=$('#teamSeason')
  season.replaceChildren(new Option('WAVE','waves'))
  if(legacyHuman.records.size||legacyCpu.records.size)season.add(new Option(tr('archive'),'legacy'))
  if(legacyPractice.records.size)season.add(new Option(tr('practiceArchive'),'practice'))
  season.value=rescue(active)?'legacy':active===legacyPractice?'practice':'waves'
  season.hidden=season.length<2
 }
 function choices(){
  const {records,last}=active
  const entries=[...records.values()].sort((a,b)=>b.time-a.time)
  if(last&&!records.has(last.id))entries.unshift(last)
  pick.replaceChildren()
  for(const r of entries){
   const label=(r.id===last?.id?tr('current')+' · ':'')+num(r.score)+' PT · '+composition(r)+' · '+code(r)
   pick.add(new Option(label,r.id))
  }
  $('#teamChoice').hidden=!entries.length
  pick.value=selected=entries.some(r=>r.id===selected)?selected:entries[0]?.id||''
 }
 const code=r=>'Z-'+r.id.slice(0,6).toUpperCase()
 function render(rows,mine){
  list.replaceChildren()
  if(!rows.length&&!mine){list.textContent=tr('empty');return}
  function line(role,values,players){
   const row=document.createElement('div');row.className='teamRow '+role
   for(const val of values){
    const span=document.createElement('span');span.textContent=val;row.append(span)
   }
   row.children[1].dir='auto'
   if(players){
    const names=document.createElement('div');names.className='teamPlayers'
    names.setAttribute('role','list');names.setAttribute('aria-label',tr('players'))
    for(const player of players){
     const tag=document.createElement('bdi')
     tag.setAttribute('role','listitem');tag.textContent=player;names.append(tag)
    }
    row.append(names)
   }
   list.append(row)
  }
  const archive=rescue(active)
  line('teamColumns',active===legacyPractice?['#',tr('team'),'WAVE',tr('kills'),'PT']:
   ['#',tr('team'),mixed(active)?'P+CPU':tr('size'),tr('kills'),archive?tr('time'):'WAVE','PT'])
  let place=0
  function show(r,rank){
   if(active===legacyPractice)return line(r.id===selected?'mine':'',[rank,r.nickname||code(r),num(r.waves),num(r.kills),num(r.score)])
   const progress=archive?Math.floor(r.seconds/60)+':'+String(r.seconds%60).padStart(2,'0'):num(r.waves)
   line(r.id===selected?'mine':'',[rank,r.nickname||code(r),r.cpu?(r.size-r.cpu)+'+'+r.cpu:r.size,num(r.kills),progress,num(r.score)],r.players)
  }
  rows.forEach((r,i)=>{if(!i||rows[i-1].score!==r.score)place=i+1;show(r,place)})
  if(mine&&!rows.includes(mine))show(mine,rows.length===25?'25+':'—')
 }
 function actions(){
  const {records,last}=active
  const nick=net.nickname(name.value)
  const allowed=current&&records.has(selected)&&!(last?.id===selected&&!last.isHost)
  $('#teamEditor').hidden=!allowed
  name.disabled=remove.disabled=pick.disabled=$('#teamRefresh').disabled=busy
  $('#teamSeason').disabled=$('#teamHumanTab').disabled=$('#teamCpuTab').disabled=busy
  name.setAttribute('aria-invalid',String(nick===null))
  $('#teamHint').hidden=nick!==null
  save.disabled=busy||!allowed||nick===null||nick===saved
  save.textContent=tr(saved&&nick===''?'anon':'save')
  remove.textContent=tr(confirm?'confirm':'remove')
 }
 async function load(action){
  if(busy)return
  const {scores,records}=active
  busy=true;confirm=false;notice.textContent='…';actions()
  try{
   if(action)await edit(selected,action==='remove')
   if(action==='remove'&&(
    active===legacyPractice&&!records.size||
    rescue(active)&&!legacyHuman.records.size&&!legacyCpu.records.size
   )){
    // Leave the archive as soon as its last owned record is gone.
    if(!reopen)reopen=active===legacyHuman?human:cpu
    return
   }
   current=null;saved=name.value=''
   await upload(records.get(selected))
   const data=await call(':runQuery',{structuredQuery:{from:[{collectionId:scores.slice(1,-1)}],
    orderBy:[{field:{fieldPath:'score'},direction:'DESCENDING'}],limit:25}})
   if(!Array.isArray(data)||data.some(r=>r.error))throw Error('Invalid team data')
   const rows=data.map(r=>parse(r.document,active)).filter(Boolean)
   if(selected)current=rows.find(r=>r.id===selected)||parse(await call(scores+selected),active)
   if(current)name.value=saved=current.nickname
   notice.textContent=selected&&!current?tr('absent'):''
   render(rows,current)
  }catch{
   notice.textContent=tr('problem')
   if(!action)list.replaceChildren()
  }finally{
   busy=false
   if(reopen&&board.open)latest(reopen)
   else actions()
  }
 }
 function latest(scope){
  active=scope
  const archive=rescue(scope),isCpu=mixed(scope),practice=scope===legacyPractice
  $('#teamCpuTab').setAttribute('aria-pressed',String(isCpu))
  $('#teamHumanTab').setAttribute('aria-pressed',String(!isCpu&&!practice))
  $('#teamTabs').hidden=practice
  $('#teamDetail').dataset.team=archive?'detail':practice?'waveDetail':'waveTeamDetail'
  $('#teamChoice span').dataset.team=practice?'wavePick':'pick'
  labels()
  $('#teamComposition').hidden=!isCpu
  board.classList.toggle('cpu',isCpu)
  board.classList.toggle('waves',!archive)
  board.classList.toggle('training',practice)
  list.replaceChildren()
  reopen=false;current=null;saved=name.value=''
  selected=active.last?.id;choices()
  load()
 }
 function open(scope){
  board.showModal();board.scrollTop=0
  // A slow save still belongs to its original match after closing the dialog.
  if(busy){reopen=scope;$('#teamEditor').hidden=true}
  else latest(scope)
 }
 function init(){
  if(board||window.ZAssets||location.protocol==='file:')return
  net=createZScores()
  if(net.offline)return
  try{
   for(const k of Object.keys(localStorage)){
    if(!channels.some(c=>k.startsWith(c.prefix)))continue
    try{
     const r=JSON.parse(localStorage.getItem(k))
     if(valid(r)&&k===mode(r).prefix+r.id)mode(r).records.set(r.id,r)
    }catch{}
   }
  }catch{}
  board=document.createElement('dialog')
  board.id='teamRanking';board.setAttribute('aria-labelledby','teamTitle')
  board.innerHTML=`<header><small>co-op　/　TOP 25</small><button data-team="refresh" id="teamRefresh"></button><button id="teamClose">×</button></header>
   <h2 id="teamTitle" data-team="title"></h2>
   <select id="teamSeason" aria-labelledby="teamTitle" hidden></select>
   <div id="teamTabs" role="group" aria-labelledby="teamTitle">
    <button id="teamHumanTab" data-team="humanTab"></button><button id="teamCpuTab" data-team="cpuTab"></button>
   </div>
   <p id="teamDetail" data-team="detail"></p>
   <label id="teamChoice" hidden><span data-team="pick"></span><select id="teamPick"></select></label>
   <section id="teamEditor" hidden>
    <label for="teamName" data-team="label"></label>
    <input id="teamName" maxlength="32" dir="auto" autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="none" aria-describedby="teamHint">
    <p id="teamHint" role="alert" hidden></p>
    <footer><button id="teamSave" class="primary"></button><button id="teamRemove"></button></footer>
   </section>
   <p id="teamStatus" role="status"></p><p id="teamComposition" data-team="composition" hidden></p><div id="teamList"></div>`
  document.body.append(board)
  // Open the same board from the title, without opening the lobby or
  // stacking the solo rankings underneath it. Keep the return focus here.
  const solo=$('#intro .campLinks .openRanks'),entry=document.createElement('button')
  entry.id='teamTitleOpen'
  entry.setAttribute('aria-haspopup','dialog')
  entry.setAttribute('aria-controls','teamRanking')
  entry.innerHTML='<span></span><small aria-hidden="true">TOP 25</small>'
  entry.prepend(solo.querySelector('svg').cloneNode(true))
  entry.onclick=()=>open(human)
  solo.after(entry)
  for(const [id,at] of [['teamOpen','#rankTitle'],['squadRanking','#squadHome']]){
   const button=document.createElement('button')
   button.id=id;button.onclick=()=>open(id==='teamOpen'?human:result)
   if(id==='teamOpen')$(at).after(button)
   else{button.hidden=true;$(at).before(button)}
  }
  pick=$('#teamPick');name=$('#teamName');save=$('#teamSave');remove=$('#teamRemove')
  list=$('#teamList');notice=$('#teamStatus')
  $('#teamClose').onclick=()=>board.close()
  $('#teamRefresh').onclick=()=>load()
  $('#teamSeason').onchange=e=>{
   if(busy)return
   if(e.target.value==='practice')return latest(legacyPractice)
   const useCpu=mixed(active)||active===legacyPractice
   if(e.target.value==='legacy')return latest(!legacyHuman.records.size||useCpu&&legacyCpu.records.size?legacyCpu:legacyHuman)
   latest(useCpu?cpu:human)
  }
  $('#teamHumanTab').onclick=()=>{if(!busy&&mixed(active))latest(rescue(active)?legacyHuman:human)}
  $('#teamCpuTab').onclick=()=>{if(!busy&&!mixed(active))latest(rescue(active)?legacyCpu:cpu)}
  pick.onchange=()=>{selected=pick.value;load()}
  name.oninput=()=>{confirm=false;actions()}
  save.onclick=()=>load('save')
  remove.onclick=()=>{if(confirm)load('remove');else{confirm=true;actions()}}
  labels();addEventListener('zlanguagechange',labels)
  retry();addEventListener('online',retry)
 }
 function record(scope,run,isHost){
  const {stats,records,seen}=scope
  const last=scope.last={id:run.id,isHost:isHost===true,time:Date.now()}
  for(const k of stats)last[k]=run[k]
  if(!last.isHost||seen.has(run.id)||records.has(run.id))return
  seen.add(run.id)
  const row={...last,pending:true,players:roster(last,run.players)}
  remember(row);upload(row).catch(()=>{})
 }
 function finish(run,isHost){
  if(!board||!valid(run)||![human,cpu].includes(mode(run)))return
  result=mode(run)
  record(result,run,isHost)
  const button=$('#squadRanking')
  button.textContent=composition(run)+' · '+num(run.score)+' PT · WAVE '+num(run.waves)+'　'+tr(run.cpu?'cpuTitle':'title')+' →'
  button.hidden=false
 }
 // Waiting runs have one local player and three CPUs. Record silently so the
 // incoming match can start immediately without changing the result dialog.
 function recordCpu(run){
  if(board&&valid(run)&&mode(run)===cpu&&run.cpu===3)record(cpu,run,true)
 }
 function openCpu(){if(board)open(cpu)}
 return {init,finish,recordCpu,openCpu}
})()
