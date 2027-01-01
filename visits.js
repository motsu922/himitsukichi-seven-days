// Long invitations work offline. Random visits use separate public cards.
// All forms enter through VisitCode's snapshot validation.
const Visits=(()=>{
 const base='https://yaei-wild-camp-922.web.app/'
 const shareIcon=()=>CampIcons.icon('share',19)
 const copyIcon=()=>CampIcons.icon('copy',19)
 const paw=()=>CampIcons.icon('paw',21)
 const relay='足あとはFirebaseに保存され、基地の持ち主だけが読めます。'
 const isShort=hash=>/^#visit=F_[0-9a-f]{32}$/.test(hash)
 const issuedKey='camp.invitation.v1.',recent=new Map()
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
    if(sent)notice((pass.name||Guestbook.name(pass.id))+' の足あとを送りました。')
   }).catch(()=>notice('足あとを送れませんでした。見学は続けられます。'))
  }
 }
 function feedback(text,error=false){
  const msg=dialog?.querySelector('.visitMessage')
  if(msg){msg.textContent=text;msg.classList.toggle('visitError',error)}
 }
 // Keep blocks on this device. Never put a room key, player name or
 // invitation into a support URL. A footprint alias is local to a book.
 const blockKey=scope=>'yaei.blocked.v1.'+scope
 function blocked(scope){
  try{
   const saved=JSON.parse(localStorage.getItem(blockKey(scope)))
   if(Array.isArray(saved))return new Set(saved)
  }catch{}
  return new Set()
 }
 function safety(scope,id,reference,onBlock){
  const wrap=document.createElement('div'),report=document.createElement('a'),block=document.createElement('button')
  wrap.className='visitSafety'
  report.textContent='通報'
  report.href=base+'support.html?lang='+(document.documentElement.lang==='ja'?'ja':'en')+'&report='+encodeURIComponent(reference)+'#report'
  report.rel='noopener noreferrer'
  report.target='_blank'
  block.type='button'
  block.textContent='ブロック'
  block.onclick=()=>{
   const ids=blocked(scope)
   ids.add(id)
   try{localStorage.setItem(blockKey(scope),JSON.stringify([...ids]))}
   catch{feedback('この端末に保存できません。',true);return}
   onBlock()
   feedback('この端末でブロックしました。')
   const undo=document.createElement('button')
   undo.type='button';undo.textContent='元に戻す'
   undo.onclick=()=>{
    const current=blocked(scope);current.delete(id)
    try{localStorage.setItem(blockKey(scope),JSON.stringify([...current]))}
    catch{feedback('この端末に保存できません。',true);return}
    feedback('ブロックを解除しました。')
    if(scope!=='camps')footprints(false)
   }
   dialog.querySelector('.visitMessage').append(' ',undo)
  }
  wrap.append(report,block)
  return wrap
 }
 // Draw the whole plot and nearby freely placed pieces, without
 // switching World or loading any external resource.
 function card(state){
  const item=document.createElement('div')
  item.className='visitPreview'
  const plan=Layout.initial(state),n=state.pieces?.length||0
  item.innerHTML='<canvas width="220" height="220" role="img" aria-label="基地の平面図"></canvas><div><b>'+icon(['tree','wave','mountain','tree'][state.map],19)+Game.maps[state.map][0]+'</b><p></p><div class="visitTags"><span>'+icon('plan',16)+'配置 '+plan.length+'</span><span>'+icon('hammer',16)+'建材 '+n+'</span></div></div>'
  item.querySelector('p').textContent=[state.site?.title,Game.dateLabel(state),Game.periods[state.turn%4]].filter(Boolean).join(' ・ ')
  if(state.hostName){
   const name=document.createElement('bdi')
   name.className='visitHost'
   const host=document.createElement('span')
   host.translate=false;host.textContent=state.hostName
   name.append(host,' の基地')
   item.querySelector('b').after(name)
  }
  const ctx=item.querySelector('canvas').getContext('2d')
  ctx.fillStyle=['#94b97d','#e8c783','#d0e1e6','#568051'][state.map];ctx.fillRect(0,0,220,220)
  const r=Layout.extent(state.site||null),size=2*r,scale=200/size
  ctx.canvas.setAttribute('aria-label','基地の平面図（'+Math.round(size*10)/10+' m 四方）')
  ctx.translate(110,110);ctx.scale(scale,scale)
  ctx.beginPath();ctx.rect(-r,-r,size,size);ctx.clip()
  if(state.site?.loft){
   ctx.fillStyle='#85867b';ctx.beginPath();ctx.roundRect(-5,-5,3.25,3.25,.32);ctx.fill()
  }
  ctx.strokeStyle='#fffbea70';ctx.lineWidth=1/scale
  for(let i=Math.ceil(-r);i<=r;i++){
   ctx.beginPath();ctx.moveTo(-r,i);ctx.lineTo(r,i);ctx.moveTo(i,-r);ctx.lineTo(i,r);ctx.stroke()
  }
  const colors={deck:'#d4a16c',shelter:'#276c52',cottage:'#296463',roof:'#e88940',tarp:'#c17f32',wall:'#55412e',fire:'#da572d',tank:'#2b7287',bed:'#426169',plant:'#498145',custom:'#805c3a',sauna:'#c77735',coldBath:'#3d9fbc',goemon:'#b95a31',hammock:'#53814f',bucket:'#4aa6c6',fireStove:'#da572d',ironTable:'#6d7b84',ironGriddle:'#4d585f',woodStove:'#59656d',ironLantern:'#e2b34b',vineChair:'#527453',vineShelf:'#598456',vineBed:'#707950'}
  for(const p of plan)if(Layout.spa[p.type]?.unique){
   const tag=document.createElement('span')
   tag.innerHTML=icon(p.type==='hammock'?'moon':p.type==='coldBath'?'wave':p.type==='bucket'?'drop':'fire',15)+Layout.label(p)
   item.querySelector('.visitTags').append(tag)
  }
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
  if(/^(?:https?|yaei):\/\//i.test(value)){
   let hash
   try{hash=new URL(value).hash}catch{}
   if(!hash?.startsWith('#visit='))throw Error('招待リンクを確認してください。')
   return hash
  }
  return '#visit='+value.replace(/^#?visit=/,'')
 }
 // Only refresh snapshots that this device published for this exact save.
 // Never bind a new game just because it happens to use the same map seed.
 const listingKey='yaei.publicCamp.v1'
 const siteKey=host=>[host.map,host.site?.seed||0,host.site?.x,host.site?.z].join('_')
 let refreshTimer,refreshing=false,publication=null
 function binding(){
  try{return JSON.parse(localStorage.getItem(listingKey))}catch{return null}
 }
 function remember(info){
  try{if(info)localStorage.setItem(listingKey,JSON.stringify(info));else localStorage.removeItem(listingKey)}catch{}
 }
 function changed(host){
  if(refreshTimer||refreshing||!host?.publicCard||host.end)return
  const ticket=host.publicCard
  refreshTimer=setTimeout(async()=>{
   refreshTimer=null
   const item=binding(),latest=s||saved
   if(!item||item.ticket!==ticket||latest?.publicCard!==ticket||latest.end||key!==mainKey||siteKey(latest)!==item.site)return
   refreshing=true
   try{
    const hash=await VisitCode.encode({...latest,seedOffer:null,playerName:item.name},{includeName:!!item.name})
    if(hash!==item.hash&&binding()?.ticket===ticket&&await CampSocial.refreshCamp(item.id,item.hash,hash)){
     if(binding()?.ticket===ticket)remember({...item,hash})
    }
   }catch{/* Offline saves keep their last published snapshot. */}
   finally{refreshing=false}
  },30000)
 }
 async function publishCamp(session,host,includeName,receive){
  const name=includeName?PlayerName.shared(host.playerName):''
  const hash=await VisitCode.encode({...host,seedOffer:null},{includeName})
  const room=receive?(await Guestbook.enable(host,true)).room:null
  const id=await CampSocial.shareCamp(session,hash,room)
  if(key===mainKey&&id){
   const ticket=crypto.getRandomValues(new Uint32Array(4)).join('-')
   remember({ticket,id,hash,name,site:siteKey(host)})
   const latest=s||saved
   if(latest&&siteKey(latest)===siteKey(host)){
    latest.publicCard=ticket
    save(latest,false)
   }
  }
  return id
 }
 function startSharing(host){
  publication=CampSocial.connect().then(session=>publishCamp(session,host,false,true))
   .catch(()=>notice('基地を公開できませんでした。「訪問」から再試行できます。'))
   .finally(()=>{publication=null})
 }
 function randomPanel(entry,showCamp){
  const group=document.createElement('div')
  group.className='randomVisits'
  group.innerHTML='<button data-visit="random">'+icon('globe',22)+'ランダム訪問'+icon('next',18)+'</button>'+
   '<details><summary>自分の基地の公開設定</summary><p>今の基地とアバターを誰でも見学できます。公開は1件までです。</p><div class="shareSettings"></div><div class="visitActions"></div><p role="status"></p></details>'
  entry.prepend(group)
  const roll=group.querySelector('button'),details=group.querySelector('details'),actions=group.querySelector('.visitActions'),status=group.querySelector('[role=status]')
  const failed='通信を確認して、もう一度お試しください。'
  roll.onclick=async()=>{
   const version=++epoch
   clearTimeout(timer);roll.disabled=true
   feedback('公開中の基地を探しています…')
   try{
    const result=await CampSocial.randomCamp(VisitCode.decode,blocked('camps'))
    if(version!==epoch||!group.isConnected)return
    if(!result){feedback('ほかに公開中の基地がありません。');return}
    showCamp(result)
   }catch{if(version===epoch)feedback(failed,true)}
   finally{roll.disabled=false}
  }
  let pending=false
  details.ontoggle=async()=>{
   if(!details.open||pending)return
   const host=source
   const choices=group.querySelector('.shareSettings')
   const display=PlayerName.shared(host?.playerName)
   choices.replaceChildren()
   if(host&&!host.end){
    choices.innerHTML=(display?'<label><input type="checkbox" data-visit="publicName">名前を公開する <bdi translate="no"></bdi></label>':'')+
     '<label><input type="checkbox" data-visit="publicBook">足あとを受け取る</label>'
    if(display)choices.querySelector('bdi').textContent=display
    choices.querySelector('[data-visit=publicBook]').checked=Guestbook.book(host).enabled
   }
   pending=true
   actions.replaceChildren();status.textContent='確認中…'
   try{
    if(publication)await publication
    const session=await CampSocial.connect()
    let listing=await CampSocial.listing(session)
    const current=binding()
    if(listing&&current?.id===listing&&current.ticket===host?.publicCard&&display===current.name&&display&&!host.end)
     choices.querySelector('[data-visit=publicName]').checked=true
    const render=()=>{
     actions.replaceChildren()
     status.textContent=listing?'公開中':'非公開'
     function action(title,share){
      const b=document.createElement('button')
      b.dataset.visit=share?'publish':'withdraw';b.textContent=title
      b.onclick=async()=>{
       if(pending)return
       pending=true
       for(const button of actions.children)button.disabled=true
       status.textContent='保存中…'
       try{
        const includeName=!!choices.querySelector('[data-visit=publicName]')?.checked
        const receive=choices.querySelector('[data-visit=publicBook]')?.checked
        listing=share?await publishCamp(session,host,includeName,receive):await CampSocial.shareCamp(session,null)
        if(!share)remember(null)
        render()
       }catch(e){
        status.textContent=VisitCode.isLinkError(e)?e.message:failed
        for(const button of actions.children)button.disabled=false
       }finally{pending=false}
      }
      actions.append(b)
     }
     if(host&&!host.end)action(listing?'今の基地に更新':'今の基地を公開',true)
     else if(!listing)status.textContent='基地を決めたら公開できます。'
     if(listing)action('公開をやめる',false)
    }
    render()
   }catch{status.textContent=failed}
   finally{pending=false}
  }
 }
 function destination(initial){
  const pane=find('pane')
  pane.innerHTML='<div data-visit="entry"><label for="visitCode">招待リンクまたはコード</label><textarea id="visitCode" rows="2" maxlength="8300" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ここに貼り付け"></textarea></div><div data-visit="preview"></div><p class="visitMessage" role="status"></p><button data-visit="visit" class="go" disabled>'+icon('pin',20)+'訪問する</button><button data-visit="replace" hidden>別の招待リンクを使う</button>'
  const input=pane.querySelector('textarea'),preview=find('preview'),go=find('visit')
  const entry=find('entry'),replace=find('replace')
  const retry=document.createElement('button')
  retry.className='visitOption';retry.textContent='もう一度読み込む'
  retry.onclick=()=>read(0)
  go.before(retry)
  function read(delay,random){
   const version=++epoch
   clearTimeout(timer)
   go.disabled=true;go.onclick=null;preview.replaceChildren()
   entry.hidden=false;replace.hidden=retry.hidden=true
   if(!random&&!input.value.trim()){feedback('見学中も自分の基地と記録はそのままです。');return}
   if(!random&&world&&/#field=(?:G_)?[0-9a-f]{32}$/i.test(input.value.trim())){
    feedback('友だちと野営');entry.querySelector('.fieldShortcut')?.focus();return
   }
   feedback('招待を確認しています…')
   timer=setTimeout(async()=>{
    try{
     const code=random?'':hashOf(input.value)
     let attached=code
     if(isShort(code)){
      try{attached=await CampSocial.resolve(code)}
      catch{
       if(epoch===version){
        retry.hidden=false
        feedback('短い招待を開けません。通信状態を確認するか、招待した人にリンクを確認してください。',true)
       }
       return
      }
      if(epoch!==version)return
     }
     const {hash,room}=random||Guestbook.split(attached)
     const guest=random?.guest||await VisitCode.decode(hash)
     if(epoch!==version)return
     preview.append(card(guest))
     if(/^[0-9a-f]{32}$/.test(random?.cardId)){
      preview.append(safety('camps',random.cardId,'camp-'+random.cardId,()=>{input.value='';read(0)}))
     }
     entry.hidden=true;replace.hidden=false
     replace.textContent=random?'訪問先を選び直す':'別の招待リンクを使う'
     const pass=Guestbook.ticket(room)
     const display=PlayerName.shared(source?.playerName)
     if(pass){
      const info=document.createElement('div')
      info.className='visitPass'
      info.innerHTML=pass.sent?'<b>'+paw()+'今日の足あとは送信済みです</b>':
       '<label><input type="checkbox" data-visit="leave" autocomplete="off" aria-describedby="footprintNotice">'+paw()+'匿名の足あとを残す</label>'+
       '<p id="footprintNotice">訪問時に「'+Guestbook.name(pass.id)+'」を送信。日時も記録されます。'+relay+'</p>'
      if(!pass.sent&&random){
       info.innerHTML='<label>'+paw()+'足あと<select data-visit="signature"><option value="">残さない</option>'+
        (display?'<option value="named" translate="no"></option>':'')+'<option value="alias">匿名</option></select></label><p>'+relay+'</p>'
       if(display)info.querySelector('[value=named]').textContent=display
      }
      preview.append(info)
     }
     const crops=Farm.beds(guest).some(p=>p.crop>=19&&p.crop<=26)
     feedback('招待時の基地を見学します。'+(crops?'お土産は畑の野菜の種を1種類。':'')+'帰り道で発見品を拾う確率は10％です。')
     go.disabled=false
     go.onclick=()=>{
      const signature=find('signature')?.value
      if(pass&&signature==='named')pass.name=display
      enter(guest,pass,!!signature||find('leave')?.checked)
     }
    }catch(e){
     if(epoch===version)feedback(e.message||'この招待は読み込めません。',true)
    }
   },delay)
  }
  if(world){
   const field=document.createElement('button')
   field.type='button';field.className='fieldShortcut'
   field.innerHTML=icon('friends',19)+'友だちと野営'+icon('next',17)
   field.onclick=()=>{close();FriendField.open(input.value)}
   entry.prepend(field)
   randomPanel(entry,result=>read(0,result))
  }
  input.value=initial
  input.oninput=()=>read(220)
  input.onfocus=()=>input.select()
  replace.onclick=()=>{input.value='';read(0);input.focus()}
  read(0)
 }
 // Keep only the opaque reference and timestamp, never the camp or game data.
 // One key per link lets open tabs update the list independently.
 function issued(){
  const items=new Map(recent)
  try{
   for(let i=0;i<localStorage.length;i++){
    const key=localStorage.key(i)
    if(!key?.startsWith(issuedKey))continue
    const hash=key.slice(issuedKey.length),time=Number(localStorage.getItem(key))
    if(isShort(hash)&&time>0&&time<=Date.now())items.set(hash,time)
   }
  }catch{}
  return [...items].sort((a,b)=>b[1]-a[1])
 }
 function shortLinks(panel,url,select,named=false){
  if(!url.startsWith(base+'#visit=')||typeof CampSocial==='undefined')return
  const group=document.createElement('div')
  group.className='visitCloud'
  group.innerHTML='<button data-visit="publish"></button><small></small><p role="status"></p><details><summary></summary><small>発行済みのリンクは当時の名前設定を引き継ぎます。停止には発行時のアカウントが必要です。ゲストは同じ端末・ブラウザで操作してください。</small><div></div></details>'
  panel.append(group)
  const publish=group.querySelector('button'),status=group.querySelector('p'),help=group.querySelector('small')
  const history=group.querySelector('details'),list=history.querySelector('div')
  let active='',created='',busy=false
  function feedback(message,error=false){
   status.textContent=message;status.classList.toggle('visitError',error)
  }
  function render(){
   publish.innerHTML=icon(active?'check':'cloud',19)+(active?'短いリンクを使用中 ・ 通常に戻す':created?'短いリンクに切り替える':'Firebaseで短くする')
   publish.setAttribute('aria-pressed',!!active)
   help.textContent=active?'下の発行履歴から無効にできます。':(named?'見学用の基地と名前を保存します。':'見学用の基地だけを保存します。')+'セーブ本体は送りません。'
   const values=issued()
   history.hidden=!values.length
   history.querySelector('summary').textContent='この端末で発行したリンク（'+values.length+'）'
   list.replaceChildren()
   for(const [hash,time] of values){
    const row=document.createElement('div'),copy=document.createElement('button'),stop=document.createElement('button')
    const label=new Date(time).toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})+' ・ '+hash.slice(-6)
    copy.innerHTML=copyIcon()+label;copy.title=copy.ariaLabel=label+' の短いリンクをコピー'
    row.classList.toggle('active',hash===active)
    stop.dataset.visit='revoke';stop.textContent='無効にする'
    copy.onclick=async()=>{
     try{await navigator.clipboard.writeText(base+hash);feedback('短いリンクをコピーしました。')}
     catch{
      let input=row.querySelector('input')
      if(!input){
       input=document.createElement('input');input.readOnly=true;input.value=base+hash
       input.setAttribute('aria-label','コピー用の短いリンク')
       row.append(input)
      }
      input.focus();input.select()
      feedback('選択したリンクをコピーしてください。')
     }
    }
    stop.onclick=async()=>{
     if(busy||!confirm(label+'\n'+YaeiLocale.translate('短いリンクを無効にしますか？\n共有済みの通常リンクは引き続き使えます。')))return
     busy=publish.disabled=stop.disabled=true
     feedback('リンクを停止中…')
     try{
      await CampSocial.revoke(hash)
      recent.delete(hash)
      try{localStorage.removeItem(issuedKey+hash)}catch{}
      if(!group.isConnected)return
      if(created===hash)created=''
      if(active===hash){active='';select(url)}
      render()
      feedback('短いリンクを無効にしました。')
     }catch{feedback('停止できませんでした。発行時と同じログイン状態で再度お試しください。',true)}
     finally{busy=publish.disabled=stop.disabled=false}
    }
    row.append(copy,stop);list.append(row)
   }
  }
  publish.onclick=async()=>{
   if(busy)return
   if(active){active='';select(url);render();feedback('発行済みの短いリンクは引き続き使えます。');return}
   if(created&&issued().some(([hash])=>hash===created)){active=created;select(base+active);render();feedback('');return}
   busy=publish.disabled=true
   feedback('Firebaseに招待を保存中…')
   try{
    const hash=await CampSocial.publish(url.slice(base.length))
    if(!isShort(hash))throw Error()
    const time=Date.now()
    try{localStorage.setItem(issuedKey+hash,String(time))}
    catch{recent.set(hash,time)}
    if(!group.isConnected)return
    created=active=hash;select(base+hash);render()
    feedback(recent.has(hash)?'再読み込みするとこの端末の発行履歴が消えます。':'')
   }catch{feedback('短縮できませんでした。通常リンクを使うか、通信状態を確認して再度お試しください。',true)}
   finally{busy=publish.disabled=false}
  }
  render()
  return group
 }
 async function shareLink(state,options){
  return base+Guestbook.attach(state,await VisitCode.encode(state,options))
 }
 // Each dialog starts with a name-free URL. A new option never rewrites
 // earlier invitations or publishes a Firebase link on its own.
 function linkOptions(panel,state,anonymous,select,before){
  let cloud=shortLinks(panel,anonymous,select)
  const name=typeof PlayerName!=='undefined'&&PlayerName.shared(state.playerName)
  if(!name)return
  const label=document.createElement('label')
  label.className='visitName'
  label.innerHTML='<input type="checkbox" data-visit="includeName" autocomplete="off"><span>招待リンクに「<bdi translate="no"></bdi>」を載せる<small>リンクを知る人に表示されます。発行済みのリンクは変わりません。</small></span>'
  label.querySelector('bdi').textContent=name
  before.before(label)
  const check=label.querySelector('input'),hint=label.querySelector('small'),disclosure=hint.textContent
  const controls=panel.querySelectorAll('.postBar,.visitActions,#inviteLink,textarea')
  let named
  check.onchange=async()=>{
   check.disabled=true
   for(const el of controls)el.inert=true
   cloud?.remove()
   let url=anonymous
   hint.textContent=disclosure
   if(check.checked){
    try{
     named??=await shareLink({...state,playerName:name},{includeName:true})
     url=named
    }catch{
     check.checked=false
     hint.textContent='名前を追加できませんでした。名前なしのリンクです。'
    }
   }
   if(!label.isConnected)return
   select(url)
   cloud=shortLinks(panel,url,select,check.checked)
   check.disabled=false
   for(const el of controls)el.inert=false
  }
 }
 async function invite(){
  const pane=find('pane'),version=++epoch
  if(!source){
   pane.innerHTML='<p class="visitEmpty">'+icon('tent',30)+'基地を決めたら招待できます。</p>'
   return
  }
  pane.innerHTML='<p class="visitMessage" role="status">招待リンクを作っています…</p>'
  try{
   let url=await shareLink(source)
   if(epoch!==version)return
   pane.innerHTML='<p>今の基地とアバターの姿を共有します。訪問者はアバターと会話やBBQを楽しめます。後の変更は反映されません。</p><label for="inviteLink">招待リンク</label><input id="inviteLink" readonly spellcheck="false"><div class="visitActions"><button data-visit="copy">'+copyIcon()+'コピー</button>'+(navigator.share?'<button data-visit="share">'+shareIcon()+'共有</button>':'')+'</div><p class="visitMessage" role="status"></p>'
   pane.prepend(card(source))
   if(source.seedOffer){const gift=document.createElement('p');gift.textContent='おすそわけ ・ '+Farm.names[source.seedOffer.id]+'を同封中';pane.prepend(gift)}
   const input=pane.querySelector('input')
   input.value=url
   input.onfocus=()=>input.select()
   const option=document.createElement('button')
   option.className='visitOption'
   option.innerHTML=paw()+(url.includes('&book=')?'足あと付きの招待リンクです':'足あと付きの招待リンクにする')+icon('next',16)
   option.onclick=()=>find('book').click()
   const heading=pane.querySelector('label[for=inviteLink]')
   linkOptions(pane,source,url,next=>{
    url=input.value=next
    heading.textContent=isShort(hashOf(next))?'Firebaseの短い招待リンク':'招待リンク'
    feedback('')
   },heading)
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
 async function footprints(sync=true){
  const pane=find('pane'),host=source,version=++epoch
  if(!host){pane.innerHTML='<p class="visitEmpty">'+paw()+'基地を決めると足あとを受け取れます。</p>';return}
  if(sync){
   pane.innerHTML='<p class="visitMessage" role="status">この基地の足あとを確認中…</p>'
   try{await Guestbook.sync(host)}catch{}
   if(epoch!==version)return
  }
  const data=Guestbook.book(host)
  pane.innerHTML='<div class="visitBook"><div><b>'+paw()+'この基地の足あと</b><span></span></div>'+
   '<p>訪問者が選んだ名前と訪問日を最新50件まで表示します。</p>'+
   '<p>'+relay+'</p></div>'+
   (data.enabled?'<div class="visitActions"><button data-visit="refresh">'+icon('friends',18)+'更新</button><button data-visit="disable">受信を停止</button></div>':
    '<button data-visit="enable" class="go">'+paw()+'足あとを受け取る</button>')+
   '<p class="visitMessage" role="status"></p><ol class="visitList" aria-label="受信した足あと"></ol>'
  function list(entries){
   const scope='book.'+data.room,hidden=blocked(scope),all=entries
   entries=entries.filter(e=>!hidden.has(e.id))
   pane.querySelector('.visitBook span').textContent=entries.length+' 件'
   pane.querySelector('.visitList').innerHTML=entries.map(({id,time})=>{
    const date=Guestbook.day(time)
    return '<li><i class="print'+(id%4)+'">'+paw()+'</i><b>'+Guestbook.name(id)+'</b><time datetime="'+date+'">'+date.replaceAll('-','/')+'</time></li>'
   }).join('')
   pane.querySelectorAll('.visitList b').forEach((node,i)=>{
    if(entries[i].name){node.translate=false;node.dir='auto';node.textContent=entries[i].name}
    const {id,time}=entries[i]
    const menu=document.createElement('details')
    menu.innerHTML='<summary aria-label="通報・ブロック">•••</summary>'
    menu.append(safety(scope,id,'guest-'+id+'-'+time,()=>list(all)))
    node.parentElement.append(menu)
   })
  }
  list(data.entries)
  async function change(on){
   const buttons=pane.querySelectorAll('button')
   for(const b of buttons)b.disabled=true
   feedback('受信設定を保存中…')
   try{
    await Guestbook.enable(host,on)
    if(epoch===version)footprints(false)
   }catch{
    if(epoch!==version)return
    for(const b of buttons)b.disabled=false
    feedback('受信設定を保存できませんでした。通信状態を確認して、もう一度お試しください。',true)
   }
  }
  if(!data.enabled){
   find('enable').onclick=()=>change(true)
   if(data.room)feedback('受信停止中です。保存した履歴は残ります。')
   return
  }
  const refresh=find('refresh')
  const disable=find('disable')
  disable.onclick=()=>change(false)
  refresh.onclick=async()=>{
   refresh.disabled=disable.disabled=true
   feedback('新しい足あとを確認中…')
   try{
    const result=await Guestbook.receive(host)
    if(epoch!==version)return
    list(result.entries)
    feedback(result.entries.length?'訪問日（日本時間）・同じ名前は1日1件':'「招待」から足あと付きリンクを送りましょう。')
   }catch{
    if(epoch===version)feedback('受信できませんでした。時間をおいて更新してください。',true)
   }finally{refresh.disabled=disable.disabled=false}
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
   '<nav>'+(active?'':'<button data-visit="go">'+icon('pin',18)+'訪問</button>')+'<button data-visit="invite">'+shareIcon()+'招待</button><button data-visit="book">'+paw()+'足あと</button></nav>'+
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
 return {init,shortLinks,shareLink,linkOptions,open:active=>show(active),close:()=>close(),clearHash,enter,startSharing,changed}
})()
if(typeof YaeiLocale!=='undefined')YaeiLocale.rows({
 'ブロック':['Block','屏蔽','차단','บล็อก','Bloquear'],
 '通報':['Report','举报','신고','รายงาน','Denunciar'],
 '通報・ブロック':['Report or block','举报或屏蔽','신고 또는 차단','รายงานหรือบล็อก','Denunciar ou bloquear'],
 'この端末でブロックしました。':['Blocked on this device.','已在此设备上屏蔽。','이 기기에서 차단했습니다.','บล็อกบนอุปกรณ์นี้แล้ว','Bloqueado neste dispositivo.'],
 'ブロックを解除しました。':['Unblocked.','已取消屏蔽。','차단을 해제했습니다.','เลิกบล็อกแล้ว','Desbloqueado.'],
 '元に戻す':['Undo','撤销','실행 취소','เลิกทำ','Desfazer'],
 '基地をランダム訪問に公開':['Allow random visits','公开基地供随机访问','무작위 방문 허용','เปิดให้สุ่มเยี่ยมค่าย','Permitir visitas aleatórias'],
 '足あとを受信・名前は非公開':['Guestbook on · Name hidden','接收足迹 · 隐藏名字','발자국 받기 · 이름 비공개','รับรอยเท้า · ซ่อนชื่อ','Receber visitas · Nome oculto'],
 'ランダム訪問':['Random visit','随机访问','무작위 방문','สุ่มเยี่ยมค่าย','Visita aleatória'],
 '自分の基地の公開設定':['My camp visibility','我的基地公开设置','내 캠프 공개 설정','การเผยแพร่ค่ายของฉัน','Visibilidade do meu acampamento'],
 '今の基地とアバターを誰でも見学できます。公開は1件までです。':['Anyone can see your camp and avatar. You can list one camp at a time.','所有人都能看到基地和角色。限公开一处基地。','누구나 캠프와 아바타를 볼 수 있습니다. 한 곳만 공개할 수 있습니다.','ทุกคนเห็นค่ายและอวตารของคุณได้ เปิดได้ครั้งละหนึ่งค่าย','Qualquer pessoa pode ver o acampamento e o avatar. Só podes publicar um acampamento de cada vez.'],
 '名前を公開する':['Show my name','显示名字','이름 공개','แสดงชื่อของฉัน','Mostrar o meu nome'],
 '今の基地を公開':['Publish camp','公开当前基地','현재 캠프 공개','เผยแพร่ค่ายนี้','Publicar acampamento'],
 '今の基地に更新':['Update camp','更新基地','캠프 갱신','อัปเดตค่าย','Atualizar acampamento'],
 '公開をやめる':['Make private','停止公开','비공개로 전환','หยุดเผยแพร่','Tornar privado'],
 '公開中':['Public','已公开','공개 중','สาธารณะ','Público'],
 '非公開':['Private','未公开','비공개','ส่วนตัว','Privado'],
 '残さない':['No footprint','不留下足迹','남기지 않기','ไม่ทิ้งรอยเท้า','Sem pegada'],
 '匿名':['Anonymous','匿名','익명','ไม่ระบุชื่อ','Anónimo'],
 '訪問先を選び直す':['Choose another camp','重选基地','다른 캠프 선택','เลือกค่ายอื่น','Escolher outro acampamento'],
 '公開中の基地を探しています…':['Finding a camp…','正在寻找公开基地…','공개 캠프를 찾는 중…','กำลังค้นหาค่าย…','A procurar um acampamento…'],
 'ほかに公開中の基地がありません。':['No other public camps yet.','暂无其他公开基地。','아직 다른 공개 캠프가 없습니다.','ยังไม่มีค่ายอื่นเปิดให้เยี่ยม','Ainda não há outros acampamentos públicos.'],
 '基地を決めたら公開できます。':['Choose a site to publish your camp.','选址后即可公开。','장소를 정한 후 공개할 수 있습니다.','เลือกที่ตั้งก่อนเผยแพร่ค่าย','Escolhe um local para publicar o acampamento.'],
 '訪問者が選んだ名前と訪問日を最新50件まで表示します。':['The last 50 visits with chosen names and dates.','显示最近50条访客名字和日期。','선택한 이름과 방문일을 최근 50건까지 표시합니다.','แสดงชื่อและวันที่เยี่ยมล่าสุด 50 รายการ','As últimas 50 visitas com os nomes escolhidos e as datas.'],
 '通信を確認して、もう一度お試しください。':['Check your connection and try again.','请检查网络连接并重试。','연결을 확인하고 다시 시도하세요.','ตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง','Verifica a ligação e tenta novamente.'],
 '基地を公開できませんでした。「訪問」から再試行できます。':['Camp not published. Try again in Visits.','公开失败。请在访问页面重试。','공개 실패. 방문에서 다시 시도하세요.','เผยแพร่ไม่สำเร็จ ลองใหม่ที่เมนูเยี่ยมค่าย','Falha ao publicar. Tenta novamente em Visitas.']
})
