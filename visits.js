// An invitation is a read-only snapshot in a URL fragment. It is decoded
// locally; only an explicit click can copy it or invoke the native share UI.
const Visits=(()=>{
 const base='https://yaei-wild-camp-922.web.app/'
 const shareIcon='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11v9h16v-9M12 15V3m-5 5 5-5 5 5"/></svg>'
 const copyIcon='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M9 9h12v12H9ZM5 15H3V3h12v2"/></svg>'
 const paw='<svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><ellipse cx="4.4" cy="10.8" rx="2.2" ry="3.1" transform="rotate(-22 4.4 10.8)"/><ellipse cx="9.1" cy="6" rx="2.3" ry="3.2"/><ellipse cx="15.2" cy="6" rx="2.3" ry="3.2"/><ellipse cx="19.8" cy="11" rx="2.2" ry="3.1" transform="rotate(23 19.8 11)"/><path d="M5 18c0-2 4-7 7-7s7 5 7 7c0 5-5 2-7 2s-7 3-7-2Z"/></svg>'
 const relay='公開中継 ntfy.sh にIPアドレス等が伝わります。第三者も足あとを読み書きできます。'
 let dialog,source,epoch=0,timer,initialized=false
 const find=id=>dialog.querySelector('[data-visit="'+id+'"]')
 const clearHash=()=>{
  if(!location.hash.startsWith('#visit='))return
  try{history.replaceState(history.state,'',location.href.split('#')[0])}
  catch{location.hash=''}
 }
 function close(entering=false){
  clearTimeout(timer);epoch++
  if(dialog){dialog.close();dialog.remove();dialog=null}
  source=null
  if(!entering)clearHash()
 }
 function enter(state,pass,checked){
  if(!world){feedback('訪問には3D表示が必要です。');return}
  if(document.body.classList.contains('visiting'))return
  close(true)
  visitBase(state)
  if(checked===true&&pass&&document.querySelector('body.visiting #roam')){
   Guestbook.leave(pass,true).then(sent=>{
    if(sent)notice(Guestbook.name(pass.id)+' の足あとを送りました。')
   }).catch(()=>notice('足あとを送れませんでした。見学は続けられます。'))
  }
 }
 function feedback(text,error=false){
  const msg=dialog?.querySelector('.visitMessage')
  if(msg){msg.textContent=text;msg.classList.toggle('visitError',error)}
 }
 // Draw the whole plot and nearby freely placed pieces, without
 // switching World or loading any external resource.
 function card(state){
  const item=document.createElement('div')
  item.className='visitPreview'
  const plan=Layout.initial(state),n=state.pieces?.length||0
  item.innerHTML='<canvas width="220" height="220" role="img" aria-label="基地の平面図"></canvas><div><b>'+icon(['tree','wave','mountain','tree'][state.map],19)+Game.maps[state.map][0]+'</b><p></p><div class="visitTags"><span>'+icon('plan',16)+'配置 '+plan.length+'</span><span>'+icon('hammer',16)+'建材 '+n+'</span></div></div>'
  item.querySelector('p').textContent=[state.site?.title,(Math.floor(state.turn/4)+1)+'日目',Game.periods[state.turn%4]].filter(Boolean).join(' ・ ')
  const ctx=item.querySelector('canvas').getContext('2d')
  ctx.fillStyle=['#94b97d','#e8c783','#d0e1e6','#568051'][state.map];ctx.fillRect(0,0,220,220)
  const r=Layout.radius,scale=200/Layout.size
  ctx.canvas.setAttribute('aria-label','基地の平面図（'+Layout.size+' m 四方）')
  ctx.translate(110,110);ctx.scale(scale,scale)
  ctx.beginPath();ctx.rect(-r,-r,Layout.size,Layout.size);ctx.clip()
  if(state.site?.loft){
   ctx.fillStyle='#85867b';ctx.beginPath();ctx.roundRect(-5,-5,3.25,3.25,.32);ctx.fill()
  }
  ctx.strokeStyle='#fffbea70';ctx.lineWidth=1/scale
  for(let i=-r;i<=r;i++){
   ctx.beginPath();ctx.moveTo(-r,i);ctx.lineTo(r,i);ctx.moveTo(i,-r);ctx.lineTo(i,r);ctx.stroke()
  }
  const colors={deck:'#d4a16c',shelter:'#276c52',cottage:'#296463',roof:'#e88940',tarp:'#c17f32',wall:'#55412e',fire:'#da572d',tank:'#2b7287',bed:'#426169',plant:'#498145',custom:'#805c3a'}
  for(const p of plan.map(piece=>Layout.absolute(plan,piece)).sort((a,b)=>(a.type==='deck'?-1:0)-(b.type==='deck'?-1:0))){
   const [w,d]=Layout.dimensions(p)
   ctx.fillStyle=p.paint==='black'?'#292b2c':p.paint==='white'?'#fffdf4':colors[p.type]||'#905c31';ctx.fillRect(p.x-w/2,p.z-d/2,w,d)
   ctx.strokeStyle='#fff7ce';ctx.lineWidth=.08;ctx.strokeRect(p.x-w/2,p.z-d/2,w,d)
  }
  for(const p of state.pieces||[]){
   ctx.fillStyle=p.k==='stone'?'#666764':'#805131'
   ctx.fillRect(p.x-.22,p.z-.22,.44,.44)
  }
  return item
 }
 function hashOf(text){
  const value=text.trim()
  if(/^https?:\/\//i.test(value)){
   let hash
   try{hash=new URL(value).hash}catch{}
   if(!hash?.startsWith('#visit='))throw Error('招待リンクを確認してください。')
   return hash
  }
  return '#visit='+value.replace(/^#?visit=/,'')
 }
 function destination(initial){
  const pane=find('pane')
  pane.innerHTML='<div data-visit="entry"><label for="visitCode">招待リンクまたはコード</label><textarea id="visitCode" rows="2" maxlength="8300" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ここに貼り付け"></textarea></div><div data-visit="preview"></div><p class="visitMessage" role="status"></p><button data-visit="visit" class="go" disabled>'+icon('pin',20)+'訪問する</button><button data-visit="replace" hidden>別の招待リンクを使う</button>'
  const input=pane.querySelector('textarea'),preview=find('preview'),go=find('visit')
  const entry=find('entry'),replace=find('replace')
  function read(delay){
   const version=++epoch
   clearTimeout(timer)
   go.disabled=true;go.onclick=null;preview.replaceChildren()
   entry.hidden=false;replace.hidden=true
   if(!input.value.trim()){feedback('見学中も自分の基地と記録はそのままです。');return}
   feedback('招待を確認しています…')
   timer=setTimeout(async()=>{
    try{
     const {hash,room}=Guestbook.split(hashOf(input.value))
     const guest=await VisitCode.decode(hash)
     if(epoch!==version)return
     preview.append(card(guest))
     entry.hidden=true;replace.hidden=false
     const pass=Guestbook.ticket(room)
     if(pass){
      const info=document.createElement('div')
      info.className='visitPass'
      info.innerHTML=pass.sent?'<b>'+paw+'今日の足あとは送信済みです</b>':
       '<label><input type="checkbox" data-visit="leave" autocomplete="off" aria-describedby="footprintNotice">'+paw+'匿名の足あとを残す</label>'+
       '<p id="footprintNotice">訪問時に「'+Guestbook.name(pass.id)+'」を送信。日時も記録されます。'+relay+'</p>'
      preview.append(info)
     }
     feedback('招待された時点の基地を見学します。')
     go.disabled=false
     go.onclick=()=>enter(guest,pass,find('leave')?.checked)
    }catch(e){
     if(epoch===version)feedback(e.message||'この招待は読み込めません。',true)
    }
   },delay)
  }
  input.value=initial
  input.oninput=()=>read(220)
  input.onfocus=()=>input.select()
  replace.onclick=()=>{input.value='';read(0);input.focus()}
  read(0)
 }
 async function invite(){
  const pane=find('pane'),version=++epoch
  if(!source){
   pane.innerHTML='<p class="visitEmpty">'+icon('tent',30)+'基地を決めたら招待できます。</p>'
   return
  }
  pane.innerHTML='<p class="visitMessage" role="status">招待リンクを作っています…</p>'
  try{
   const hash=await VisitCode.encode(source)
   if(epoch!==version)return
   const url=base+Guestbook.attach(source,hash)
   pane.innerHTML='<p>今の地形と建物を共有します。リンクを知っている人が見学でき、後の変更は反映されません。</p><label for="inviteLink">招待リンク</label><input id="inviteLink" readonly spellcheck="false"><div class="visitActions"><button data-visit="copy">'+copyIcon+'コピー</button>'+(navigator.share?'<button data-visit="share">'+shareIcon+'共有</button>':'')+'</div><p class="visitMessage" role="status"></p>'
   pane.prepend(card(source))
   if(source.seedOffer){const gift=document.createElement('p');gift.textContent='おすそわけ ・ '+Farm.names[source.seedOffer.id]+'を同封中';pane.prepend(gift)}
   const input=pane.querySelector('input')
   input.value=url
   input.onfocus=()=>input.select()
   const option=document.createElement('button')
   option.className='visitOption'
   option.innerHTML=paw+(Guestbook.book(source).enabled?'足あと付きの招待リンクです':'足あと付きの招待リンクにする')+icon('next',16)
   option.onclick=()=>find('book').click()
   pane.append(option)
   find('copy').onclick=async()=>{
    try{
     await navigator.clipboard.writeText(url)
     if(epoch===version)feedback('招待リンクをコピーしました。')
    }catch{
     if(epoch!==version)return
     input.focus();input.select()
     feedback('選択したリンクを手動でコピーしてください。')
    }
   }
   if(find('share'))find('share').onclick=async()=>{
    try{await navigator.share({title:document.title,text:'私の基地に遊びに来てください！ #YAEI',url})}
    catch(e){if(epoch===version&&e.name!=='AbortError')feedback('この端末では共有できません。コピーをお使いください。',true)}
   }
  }catch(e){if(epoch===version)feedback(e.message||'招待リンクを作れませんでした。',true)}
 }
 function footprints(){
  const pane=find('pane'),host=source,version=++epoch
  if(!host){pane.innerHTML='<p class="visitEmpty">'+paw+'基地を決めると足あとを受け取れます。</p>';return}
  const data=Guestbook.book(host)
  pane.innerHTML='<div class="visitBook"><div><b>'+paw+'この基地の足あと</b><span></span></div>'+
   '<p>有効化後の招待リンクで、希望者の匿名の名前と訪問日を受け取れます。</p>'+
   '<p>このタブを開くと受信し、この端末に最新50件を保存。中継の一時保管が切れると届きません。</p>'+
   '<p>'+relay+'</p></div>'+
   (data.enabled?'<div class="visitActions"><button data-visit="refresh">'+icon('friends',18)+'更新</button><button data-visit="disable">受信を停止</button></div>':
    '<button data-visit="enable" class="go">'+paw+'足あとを受け取る</button>')+
   '<p class="visitMessage" role="status"></p><ol class="visitList" aria-label="受信した足あと"></ol>'
  function list(entries){
   pane.querySelector('.visitBook span').textContent=entries.length+' 件'
   pane.querySelector('.visitList').innerHTML=entries.map(({id,time})=>{
    const date=Guestbook.day(time)
    return '<li><i class="print'+(id%4)+'">'+paw+'</i><b>'+Guestbook.name(id)+'</b><time datetime="'+date+'">'+date.replaceAll('-','/')+'</time></li>'
   }).join('')
  }
  list(data.entries)
  function change(on){
   try{Guestbook.enable(host,on);footprints()}
   catch(e){feedback(e.message,true)}
  }
  if(!data.enabled){
   find('enable').onclick=()=>change(true)
   if(data.room)feedback('受信停止中です。保存した履歴は残ります。')
   return
  }
  const refresh=find('refresh')
  find('disable').onclick=()=>change(false)
  refresh.onclick=async()=>{
   refresh.disabled=true
   feedback('新しい足あとを確認中…')
   try{
    const result=await Guestbook.receive(host)
    if(epoch!==version)return
    list(result.entries)
    feedback(result.entries.length?'訪問日（日本時間）・同じ名前は1日1件':'「招待」から足あと付きリンクを送りましょう。')
   }catch{
    if(epoch===version)feedback('受信できませんでした。時間をおいて更新してください。',true)
   }finally{refresh.disabled=false}
  }
  refresh.click()
 }
 function show(active,hash=''){
  if(dialog)close(true)
  source=active||s||saved
  if($('#modal').open&&!s?.end)closeMenu()
  dialog=document.createElement('dialog')
  dialog.id='visits';dialog.setAttribute('aria-labelledby','visitHeading')
  dialog.innerHTML='<header><b id="visitHeading">'+icon('home',23)+(active?'基地に招待':'基地を訪問')+'</b><button data-visit="close" class="circle" aria-label="閉じる">'+icon('x',20)+'</button></header>'+
   '<nav>'+(active?'':'<button data-visit="go">'+icon('pin',18)+'訪問</button>')+'<button data-visit="invite">'+shareIcon+'招待</button><button data-visit="book">'+paw+'足あと</button></nav>'+
   '<section data-visit="pane"></section>'
  document.body.append(dialog)
  dialog.onkeydown=e=>e.stopPropagation()
  dialog.oncancel=e=>{e.preventDefault();close()}
  dialog.onclick=e=>{
   if(e.target!==dialog)return
   const r=dialog.getBoundingClientRect()
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
  }
  find('close').onclick=()=>close()
  dialog.showModal()
  let value=hash
  const tabs=dialog.querySelectorAll('nav button')
  function tab(name){
   if(find(name).getAttribute('aria-pressed')==='true')return
   clearTimeout(timer)
   const input=dialog.querySelector('#visitCode')
   if(input)value=input.value
   tabs.forEach(button=>button.setAttribute('aria-pressed',button.dataset.visit===name))
   if(name==='go')destination(value)
   else if(name==='book')footprints()
   else invite()
  }
  tabs.forEach(button=>button.onclick=()=>tab(button.dataset.visit))
  tab(active?'invite':'go')
 }
 function fromHash(){
  if(!location.hash.startsWith('#visit='))return
  if(document.body.matches('.watching,.roaming,.visiting,.editing,.autoPlay,.fireside')||document.querySelector('#field,#craft,dialog[open]:not(#visits)')){
   notice('基地に戻ってから招待リンクを開いてください。')
   return
  }
  show(null,location.hash)
 }
 function init(){
  if(initialized)return
  initialized=true
  window.addEventListener('hashchange',fromHash)
  fromHash()
 }
 return {init,shareLink:async state=>base+Guestbook.attach(state,await VisitCode.encode(state)),open:active=>show(active),close:()=>close(),clearHash,enter}
})()
