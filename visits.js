// An invitation is a read-only snapshot in a URL fragment. It is decoded
// locally; only an explicit click can copy it or invoke the native share UI.
const Visits=(()=>{
 const base='https://motsu922.github.io/himitsukichi-seven-days/'
 const shareIcon='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11v9h16v-9M12 15V3m-5 5 5-5 5 5"/></svg>'
 const copyIcon='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M9 9h12v12H9ZM5 15H3V3h12v2"/></svg>'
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
 function enter(state){
  if(!world){feedback('訪問には3D表示が必要です。');return}
  close(true)
  visitBase(state)
 }
 function feedback(text,error=false){
  const msg=dialog?.querySelector('.visitMessage')
  if(msg){msg.textContent=text;msg.classList.toggle('visitError',error)}
 }
 // Draw the actual 10 m plot and nearby freely placed pieces, without
 // switching World or loading any external resource.
 function card(state){
  const item=document.createElement('div')
  item.className='visitPreview'
  const plan=Layout.initial(state),n=state.pieces?.length||0
  item.innerHTML='<canvas width="220" height="220" role="img" aria-label="基地の平面図"></canvas><div><b>'+icon(['tree','wave','mountain'][state.map],19)+Game.maps[state.map][0]+'</b><p></p><div class="visitTags"><span>'+icon('plan',16)+'配置 '+plan.length+'</span><span>'+icon('hammer',16)+'建材 '+n+'</span></div></div>'
  item.querySelector('p').textContent=[state.site?.title,(Math.floor(state.turn/4)+1)+'日目',Game.periods[state.turn%4]].filter(Boolean).join(' ・ ')
  const ctx=item.querySelector('canvas').getContext('2d')
  ctx.fillStyle=['#94b97d','#e8c783','#d0e1e6'][state.map];ctx.fillRect(0,0,220,220)
  ctx.translate(110,110);ctx.scale(20,20)
  if(state.site?.loft){
   ctx.fillStyle='#85867b';ctx.beginPath();ctx.ellipse(-3.35,-3.35,1.8,1.65,-.45,0,Math.PI*2);ctx.fill()
  }
  ctx.strokeStyle='#fffbea70';ctx.lineWidth=.054
  for(let i=-5;i<=5;i++){
   ctx.beginPath();ctx.moveTo(-5,i);ctx.lineTo(5,i);ctx.moveTo(i,-5);ctx.lineTo(i,5);ctx.stroke()
  }
  const colors={deck:'#d4a16c',shelter:'#276c52',roof:'#e88940',wall:'#55412e',fire:'#da572d',tank:'#2b7287',bed:'#426169',plant:'#498145',custom:'#805c3a'}
  for(const p of plan.map(piece=>Layout.absolute(plan,piece)).sort((a,b)=>(a.type==='deck'?-1:0)-(b.type==='deck'?-1:0))){
   const [w,d]=Layout.dimensions(p)
   ctx.fillStyle=colors[p.type]||'#905c31';ctx.fillRect(p.x-w/2,p.z-d/2,w,d)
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
     const guest=await VisitCode.decode(hashOf(input.value))
     if(epoch!==version)return
     preview.append(card(guest))
     entry.hidden=true;replace.hidden=false
     feedback('招待された時点の基地を見学します。')
     go.disabled=false
     go.onclick=()=>enter(guest)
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
   const url=base+hash
   pane.innerHTML='<p>今の地形と建物を共有します。リンクを知っている人が見学でき、後の変更は反映されません。</p><label for="inviteLink">招待リンク</label><input id="inviteLink" readonly spellcheck="false"><div class="visitActions"><button data-visit="copy">'+copyIcon+'コピー</button>'+(navigator.share?'<button data-visit="share">'+shareIcon+'共有</button>':'')+'</div><p class="visitMessage" role="status"></p>'
   pane.prepend(card(source))
   if(source.seedOffer){const gift=document.createElement('p');gift.textContent='おすそわけ ・ '+Farm.names[source.seedOffer.id]+'を同封中';pane.prepend(gift)}
   const input=pane.querySelector('input')
   input.value=url
   input.onfocus=()=>input.select()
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
    try{await navigator.share({title:'秘密基地への招待',url})}
    catch(e){if(epoch===version&&e.name!=='AbortError')feedback('この端末では共有できません。コピーをお使いください。',true)}
   }
  }catch(e){if(epoch===version)feedback(e.message||'招待リンクを作れませんでした。',true)}
 }
 function show(active,hash=''){
  if(dialog)close(true)
  source=active||s||saved
  if($('#modal').open&&!s?.end)closeMenu()
  dialog=document.createElement('dialog')
  dialog.id='visits';dialog.setAttribute('aria-labelledby','visitHeading')
  dialog.innerHTML='<header><b id="visitHeading">'+icon('home',23)+(active?'基地に招待':'基地を訪問')+'</b><button data-visit="close" class="circle" aria-label="閉じる">'+icon('x',20)+'</button></header>'+
   (active?'':'<nav><button data-visit="go">'+icon('pin',18)+'遊びに行く</button><button data-visit="invite">'+shareIcon+'招待</button></nav>')+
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
  if(active){invite();return}
  let value=hash
  function tab(go){
   if(find(go?'go':'invite').getAttribute('aria-pressed')==='true')return
   clearTimeout(timer)
   const input=dialog.querySelector('#visitCode')
   if(input)value=input.value
   find('go').setAttribute('aria-pressed',go)
   find('invite').setAttribute('aria-pressed',!go)
   if(go)destination(value);else invite()
  }
  find('go').onclick=()=>tab(true)
  find('invite').onclick=()=>tab(false)
  tab(true)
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
 return {init,shareLink:async state=>base+await VisitCode.encode(state),open:active=>show(active),close:()=>close(),clearHash,enter}
})()
