// Password sessions are separate from the anonymous social client.
const CloudSave=(()=>{
 let loading,auth,db,sdk,remote,dialog,working=false,linked=null,timer,writing,guestId,verified,friendLogin
 const error=code=>Object.assign(new Error(code),{code})
 const local=()=>s||saved
 function pack(state){
  const {sandbox,supportDelivery,publicCard,...game}=state
  const text=JSON.stringify(game)
  if(new TextEncoder().encode(text).length>750000)throw error('large')
  return text
 }
 function unpack(text){
  let data
  try{
   data=JSON.parse(text,(k,v)=>{
    if(['__proto__','constructor','prototype'].includes(k)||k.includes('<')||typeof v==='string'&&v.includes('<'))throw error('invalid')
    return v
   })
  }catch{throw error('invalid')}
  if(!data||!Number.isInteger(data.map)||!Game.maps[data.map]||!Number.isSafeInteger(data.turn)||data.turn<0||
   !['','lost'].includes(data.end)||!['hp','full','hydration','stress'].every(k=>Number.isFinite(data[k])&&data[k]>=0&&data[k]<=100)||
   !['log','bag','meals','food','built','stones'].every(k=>Array.isArray(data[k]))||typeof data.log[0]!=='string'||
   data.site&&(!Number.isFinite(data.site.x)||!Number.isFinite(data.site.z)||!Array.isArray(data.site.dist)))throw error('invalid')
  return Game.retireQuotas(data)
 }
 async function connect(){
  const base='https://www.gstatic.com/firebasejs/13.5.1/firebase-'
  const [app,account,store]=await Promise.all(['app','auth','firestore'].map(k=>import(base+k+'.js')))
  const client=app.getApps().find(a=>a.name==='YAEI')||app.initializeApp(firebaseWeb,'YAEI')
  sdk={...app,...account,...store}
  auth=account.initializeAuth(client,{persistence:account.browserSessionPersistence})
  auth.languageCode='ja'
  db=store.getFirestore(client)
  await auth.authStateReady()
 }
 async function session(){
  await (loading??=connect().catch(e=>{loading=null;throw e}))
  return {sdk,auth,db,uid:auth.currentUser?.uid}
 }
 const ref=uid=>sdk.doc(db,'players',uid)
 async function read(){
  const uid=auth.currentUser.uid
  const snap=await sdk.getDocFromServer(ref(uid))
  return {uid,revision:0,...snap.data()}
 }
 function stop(){clearTimeout(timer);linked=null}
 // Signed-in and guest sessions have different Firebase apps and UIDs.
 // Scope every page to the explicit caller, including after an interruption.
 // Drain the first page until empty, so retrying a partial cleanup is safe.
 async function eraseSocial({sdk,db,auth,uid}){
  function check(){
   if(!uid||auth?.currentUser?.uid!==uid)throw error('conflict')
  }
  const owned=kind=>sdk.query(sdk.collection(db,kind),sdk.where('uid','==',uid))
  async function drain(source,remove){
   const page=sdk.query(source,sdk.limit(10))
   for(;;){
    check()
    const {docs}=await sdk.getDocsFromServer(page)
    check()
    if(!docs.length)return
    await remove(docs)
   }
  }
  async function discard(docs){
   const batch=sdk.writeBatch(db)
   for(const d of docs)batch.delete(d.ref)
   await batch.commit()
  }
  check()
  const listing=sdk.doc(db,'campMembers',uid,'random','slot')
  const slot=(await sdk.getDocFromServer(listing)).data()
  if(slot){
   check()
   const batch=sdk.writeBatch(db)
   batch.delete(sdk.doc(db,'publicCamps',slot.id))
   batch.delete(listing)
   await batch.commit()
   try{
    if(JSON.parse(localStorage.getItem('yaei.publicCamp.v1'))?.id===slot.id)localStorage.removeItem('yaei.publicCamp.v1')
   }catch{}
  }
  await drain(owned('campOwners'),async docs=>{
   const batch=sdk.writeBatch(db)
   for(const d of docs){
    batch.delete(sdk.doc(db,'campInvites',d.id))
    batch.set(d.ref,{closed:true})
   }
   await batch.commit()
   for(const d of docs)try{localStorage.removeItem('camp.invitation.v1.#visit=F_'+d.id)}catch{}
  })
  await drain(owned('campBooks'),async docs=>{
   for(const d of docs){
    check()
    // Stop new arrivals before clearing the private subcollection.
    if(d.data().enabled)await sdk.updateDoc(d.ref,{enabled:false})
    await drain(sdk.collection(d.ref,'steps'),discard)
    await sdk.setDoc(d.ref,{closed:true})
   }
  })
  await drain(sdk.collection(db,'campMembers',uid,'sites'),discard)
  if(typeof TrailLink!=='undefined')await TrailLink.erase({sdk,db,auth,uid})
  check()
  try{
   for(let i=localStorage.length-1;i>=0;i--){
    const k=localStorage.key(i)
    if(k?.startsWith('camp.footprints.v1.base.'))try{
     if(JSON.parse(localStorage.getItem(k))?.uid===uid)localStorage.removeItem(k)
    }catch{}
   }
  }catch{}
 }
 async function write(state,base,remove=false){
  const {uid,revision}=base
  const doc=ref(uid),payload=remove?'':pack(state)
  await sdk.runTransaction(db,async tx=>{
   const latest=await tx.get(doc)
   if(auth.currentUser?.uid!==uid||(latest.data()?.revision??0)!==revision)throw error('conflict')
   if(remove)tx.delete(doc)
   else tx.set(doc,{schema:1,payload,revision:revision+1,updatedAt:sdk.serverTimestamp()})
  },{maxAttempts:3})
  return {uid,revision:revision+1,payload}
 }
 function changed(state){
  if(!linked||!state)return
  clearTimeout(timer)
  timer=setTimeout(sync,state.end?0:2400)
 }
 async function sync(){
  if(writing||!linked||!local())return
  const base=linked
  try{
   if(pack(local())===base.payload)return
   writing=write(local(),base)
   const result=await writing
   if(linked!==base)return
   linked=result
   if(pack(local())!==result.payload)changed(local())
  }catch(e){
   stop()
   notice(e.code==='conflict'?'別の端末で更新されました。クラウド保存を確認してください。':'自動保存を停止しました。端末の記録は残っています。')
  }finally{writing=null}
 }
 const message=code=>({
  'auth/email-already-in-use':'このメールアドレスは登録済みです。ログインしてください。',
  'auth/invalid-email':'メールアドレスを確認してください。',
  'auth/weak-password':'より長いパスワードを使ってください。',
  'auth/too-many-requests':'しばらく待ってからもう一度お試しください。',
  'auth/invalid-credential':'メールアドレスとパスワードを確認してください。',
  'auth/wrong-password':'メールアドレスとパスワードを確認してください。',
  'permission-denied':'保存先を確認できません。再ログインしてください。',
  large:'セーブが保存上限の750KBを超えています。',invalid:'読み込めないセーブです。端末の記録はそのままです。',
  conflict:'別の端末で更新されました。最新の保存内容を確認してください。',
  storage:'端末の空き容量を確認してください。復元を中止しました。'
 }[code]||'接続できませんでした。通信状況を確認して、もう一度お試しください。')
 const panel=()=>dialog.querySelector('.cloudBody')
 const status=text=>{dialog.querySelector('output').textContent=text}
 const button=(act,label,main=false)=>'<button type="button" data-cloud="'+act+'" class="'+(main?'cloudPrimary':'')+'">'+label+'</button>'
 function login(register=false){
  panel().innerHTML=(friendLogin?'<p>友だちのフィールドで使用したアカウントでログインしてください。</p>':'<p>機種を変えても、同じアカウントで基地を復元できます。</p>')+
   '<form><label>メールアドレス<input name="email" type="email" autocomplete="username" required></label>'+
   '<label>パスワード<input name="password" placeholder="8文字以上" type="password" autocomplete="'+(register?'new-password':'current-password')+'" required minlength="8" maxlength="256"></label>'+
   '<button class="cloudPrimary" type="submit" data-cloud="'+(register?'create':'login')+'">'+(register?'登録する':'ログイン')+'</button></form>'+
   (friendLogin?'':'<div class="cloudLinks">'+button(register?'goLogin':'register',register?'ログインへ':'新規登録')+button('reset','パスワード再設定')+'</div>'+
   '<small>登録・ログインには Firebase を使用します。セーブの送信は保存を選んだときに始まります。</small>'+
   (!register&&guestId?button('guestCheck','この端末のゲストを削除'):''))
  panel().querySelector('form').onsubmit=e=>{e.preventDefault();run(register?'create':'login')}
 }
 function summary(data){
  if(!data)return '記録なし'
  const day=data.loss?.day||1+Math.floor(data.turn/4)
  return Game.countries[data.map].name+' ・ '+day+'日目'+(data.end?' 終了':Game.periods[data.turn%4])
 }
 function account(){
  let backup=null
  if(remote?.payload)try{backup=unpack(remote.payload)}catch{}
  const timestamp=remote?.updatedAt?.toDate().toLocaleString('ja-JP',{dateStyle:'short',timeStyle:'short'})
  panel().innerHTML='<div class="cloudAccount"><b></b>'+button('logout','ログアウト')+'</div>'+
   '<div class="cloudSlots"><div>この端末<strong>'+summary(local())+'</strong></div>'+
   '<div>クラウド<strong>'+(backup?summary(backup):remote?.payload?'読み込み不可':'記録なし')+'</strong><small>'+(timestamp||'')+'</small></div></div>'+
   (local()?button('upload',icon('share',19)+'クラウドに保存',true):'')+
   (backup?button('restore',icon('cloud',19)+'この端末に復元'):'')+
   (!local()&&!backup?'<p>基地を作ったら、☰ からクラウドに保存できます。</p>':'')+
   (linked?button('stop','自動保存を停止'):'')+
   '<small>'+(linked?'自動保存中。':'保存・復元を選ぶと自動保存が始まります。')+'このページを閉じるか、新しい冒険を始めるまで有効です。写真と訪問履歴は端末に残ります。</small>'+
   '<div class="cloudLinks">'+button('refresh','更新')+(remote?.revision?button('remove','クラウドの記録を削除'):'')+'</div>'+
   button('accountCheck','アカウントを削除')
  panel().querySelector('b').textContent=auth.currentUser.email
 }
 function passwordCheck(){
  const user=auth.currentUser
  if(!user?.email||user.uid!==remote?.uid)return
  panel().innerHTML='<strong>アカウントを削除</strong>'+
   '<form><label>メールアドレス<input name="email" type="email" autocomplete="username" readonly></label>'+
   '<label>現在のパスワード<input name="password" type="password" autocomplete="current-password" required></label>'+
   '<button type="submit" class="cloudPrimary">本人確認に進む</button></form>'+button('refresh','キャンセル')
  const form=panel().querySelector('form')
  form.elements.email.value=user.email
  form.onsubmit=e=>{e.preventDefault();run('verify',user)}
  form.elements.password.focus()
 }
 function confirmDeletion(uid,guest){
  verified={uid,guest,at:Date.now()}
  panel().innerHTML='<strong>この操作は取り消せません。</strong>'+
   (guest?'':'<b translate="no"></b>')+
   '<p>'+(guest?'この端末のゲスト認証、短縮招待、受信した足あとを削除します。':
     'アカウント、クラウドセーブ、短縮招待、受信した足あとを削除します。')+'</p>'+
   '<small>「友だちと野営」から退出し、自分が招待したグループは終了します。</small>'+
   '<small>端末のセーブ、共有済みの通常リンク、訪問先に残した匿名の足あとは消えません。</small>'+
   button('refresh','キャンセル')+button('erase',guest?'ゲストとデータを完全に削除':'アカウントとデータを完全に削除')
  if(!guest)panel().querySelector('b').textContent=auth.currentUser.email
  panel().querySelector('[data-cloud=erase]').style.cssText='color:white;background:#963d2e'
  panel().querySelector('[data-cloud=refresh]').focus()
 }
 async function eraseAccount(ticket){
  const user=auth.currentUser
  if(!ticket||Date.now()-ticket.at>240000||!ticket.uid||
     (ticket.guest?!!user||guestId!==ticket.uid:user?.uid!==ticket.uid||user.isAnonymous))throw error('conflict')
  stop()
  Echoes.stop()
  if(writing)await writing
  if(ticket.guest){
   await CampSocial.eraseGuest(ticket.uid)
   guestId=null
  }else{
   // Delete the login last. If cleanup fails the owner can sign in again
   // and retry, even if some owned records have already been removed.
   await eraseSocial({sdk,db,auth,uid:ticket.uid})
   if(auth.currentUser?.uid!==ticket.uid)throw error('conflict')
   await sdk.deleteDoc(ref(ticket.uid))
   if(auth.currentUser?.uid!==ticket.uid)throw error('conflict')
   await sdk.deleteUser(user)
   remote=null
  }
 }
 function lock(busy){
  working=busy
  dialog.querySelectorAll('.cloudBody button,.cloudBody input').forEach(b=>b.disabled=busy)
 }
 async function run(action,expected){
  if(working)return
  const friend=friendLogin
  if(friend&&!['refresh','login','logout'].includes(action))return
  const ticket=verified
  verified=null
  const form=panel().querySelector('form'),email=form?.elements.email.value.trim(),password=form?.elements.password.value
  status('')
  if(action==='accountCheck'){passwordCheck();return}
  if(action==='guestCheck'&&guestId){confirmDeletion(guestId,true);return}
  if(action==='register'||action==='goLogin'){login(action==='register');return}
  if(action==='reset'&&!form.elements.email.reportValidity())return
  if(action==='remove'&&!confirm(YaeiLocale.translate('クラウドのセーブを削除しますか？ 端末の記録は残ります。')))return
  if(action==='upload'&&remote.revision&&!confirm(YaeiLocale.translate('クラウドの記録をこの端末のセーブで上書きしますか？')))return
  if(action==='restore'&&local()&&!confirm(YaeiLocale.translate('この端末の記録をクラウドのセーブで上書きしますか？')))return
  lock(true);status(action==='erase'?'削除中です。この画面を閉じないでください。':'接続中…')
  try{
   await session()
   if(action==='verify'){
    if(!expected?.email||auth.currentUser?.uid!==expected.uid||email!==expected.email)throw error('conflict')
    form.reset()
    const credential=sdk.EmailAuthProvider.credential(expected.email,password)
    await sdk.reauthenticateWithCredential(expected,credential)
    if(!dialog.open||auth.currentUser?.uid!==expected.uid)return
    confirmDeletion(expected.uid,false);status('');return
   }
   if(action==='erase'){
    await eraseAccount(ticket)
    const done=ticket.guest?'ゲストとデータを削除しました。':'アカウントとデータを削除しました。'
    panel().innerHTML=button('close','閉じる')
    status(done)
    if(!dialog.open)notice(done)
    return
   }
   if(action==='logout'){stop();remote=null;await sdk.signOut(auth)}
   if(action==='reset'){
    await sdk.sendPasswordResetEmail(auth,email);status('登録済みの場合は再設定メールが届きます。');return
   }
   if(action==='login'||action==='create'){
    await (action==='login'?sdk.signInWithEmailAndPassword:sdk.createUserWithEmailAndPassword)(auth,email,password)
    form.reset()
   }
   // Rejoining a field never fetches a save or starts automatic backup.
   // A dismissed login must not resume a field when its request finishes.
   if(friend){
    if(!dialog.open||friend!==friendLogin)return
    const user=auth.currentUser
    status('')
    if(!user){login();return}
    if(user.uid!==friend.uid||user.isAnonymous){
     panel().innerHTML='<p>別のアカウントでログインしています。</p><div class="cloudAccount"><b translate="no"></b>'+button('logout','ログアウト')+'</div>'
     panel().querySelector('b').textContent=user.email||''
     return
    }
    dialog.close()
    friend.done()
    return
   }
   if(!auth.currentUser){
    guestId=(await CampSocial.existingGuest())?.uid
    login();status('');return
   }
   if(writing)await writing
   if(action==='restore'){
    const data=await read()
    if(data.uid!==remote.uid||data.revision!==remote.revision)throw error('conflict')
    const game=unpack(data.payload)
    try{localStorage.setItem(key,data.payload)}catch{throw error('storage')}
    stop();dialog.close();saved=game;s=null;area=game.map
    if(game.end)menu()
    else{linked=data;begin(true,null,false,true)}
    notice('クラウドから復元しました');return
   }
   if(action==='upload'){
    const result=await write(local(),remote)
    linked=result
   }
   if(action==='stop')stop()
   if(action==='remove'){stop();await write(null,remote,true)}
   remote=await read()
   if(linked&&linked.revision!==remote.revision)stop()
   account()
   status(({upload:'クラウドに保存しました',remove:'クラウドの記録を削除しました',stop:'自動保存を停止しました'})[action]||'')
  }catch(e){
   if(e.code==='conflict')stop()
   if(action==='verify'&&auth.currentUser===expected){passwordCheck();status(message(e.code));return}
   if(action==='erase'){
    const text='削除を完了できませんでした。一部の記録は削除済みの場合があります。接続を確認し、もう一度削除してください。'
    panel().innerHTML=button('refresh','再読み込み')
    status(text)
    if(!dialog.open)notice(text)
    return
   }
   if(!form||auth?.currentUser)panel().innerHTML=button('refresh','再読み込み')+(auth?.currentUser?button('logout','ログアウト'):'')
   status(message(e.code))
  }finally{lock(false)}
 }
 function open(options){
  const friend=options?.uid&&typeof options.done==='function'?options:null
  if(working||!friend&&(Planner.running||s?.end))return
  friendLogin=friend
  CampNav.close();Life.close()
  if(!dialog){
   dialog=document.createElement('dialog');dialog.id='cloudPanel'
   dialog.innerHTML='<header><b></b>'+button('close',icon('x',18))+'</header><div class="cloudBody"></div><output aria-live="polite"></output>'
   dialog.append(CampNav.infoLinks())
   dialog.querySelector('[data-cloud=close]').setAttribute('aria-label','閉じる')
   dialog.onclick=e=>{
    const b=e.target.closest('button[data-cloud]')
    if(!b||b.type==='submit')return
    if(b.dataset.cloud==='close'){dialog.close();return}
    run(b.dataset.cloud)
   }
   dialog.onclose=()=>{if(!dialog.open){verified=null;friendLogin=null;panel().querySelector('form')?.reset()}}
   document.body.append(dialog)
  }
  const title=friend?'友だちと野営':'クラウド保存'
  dialog.setAttribute('aria-label',title)
  dialog.querySelector('header b').innerHTML=icon(friend?'friends':'cloud',24)+title
  panel().replaceChildren()
  dialog.showModal()
  run('refresh')
 }
 return {open,changed,stop,session,eraseSocial}
})()

if(typeof YaeiLocale!=='undefined')YaeiLocale.rows({
 '友だちのフィールドで使用したアカウントでログインしてください。':[
  'Sign in with the account you used on the shared field.',
  '请使用上次在好友地图中使用的账号登录。','친구와 함께한 필드에서 사용한 계정으로 로그인하세요.',
  'เข้าสู่ระบบด้วยบัญชีที่เคยใช้ในพื้นที่ร่วมกับเพื่อน','Inicia sessão com a conta que usaste no mapa partilhado.'],
 '別のアカウントでログインしています。':[
  'You’re signed in to a different account.',
  '当前登录的是另一个账号。','다른 계정으로 로그인한 상태예요.',
  'คุณเข้าสู่ระบบด้วยบัญชีอื่น','Tens sessão iniciada com outra conta.'],
 'アカウントを削除':['Delete account','删除账号','계정 삭제','ลบบัญชี','Eliminar conta'],
 'この端末のゲストを削除':['Delete guest on this device','删除本设备的访客账号','이 기기의 게스트 계정 삭제','ลบผู้เยี่ยมชมในอุปกรณ์นี้','Eliminar o convidado deste dispositivo'],
 '現在のパスワード':['Current password','当前密码','현재 비밀번호','รหัสผ่านปัจจุบัน','Palavra-passe atual'],
 '本人確認に進む':['Verify identity','验证身份','본인 확인','ยืนยันตัวตน','Confirmar identidade'],
 'この操作は取り消せません。':['This cannot be undone.','此操作无法撤销。','되돌릴 수 없는 작업입니다.','การดำเนินการนี้ไม่สามารถยกเลิกได้','Esta ação é irreversível.'],
 'この端末のゲスト認証、短縮招待、受信した足あとを削除します。':[
  'This deletes the guest account on this device, its short invites and its guest books.',
  '将删除本设备的访客账号及其邀请短链接和收到的来访记录。','이 기기의 게스트 계정과 해당 계정의 단축 초대 링크 및 받은 방문 기록을 삭제합니다.',
  'บัญชีผู้เยี่ยมชมในอุปกรณ์นี้ ลิงก์เชิญแบบสั้น และสมุดเยี่ยมของบัญชีจะถูกลบ',
  'Serão eliminados a conta de convidado deste dispositivo, os seus convites curtos e os seus registos de visitas.'],
 'アカウント、クラウドセーブ、短縮招待、受信した足あとを削除します。':[
  'This deletes your account, cloud save, short invites and guest books.',
  '将删除你的账号、云存档、邀请短链接和收到的来访记录。','계정, 클라우드 저장 데이터, 단축 초대 링크 및 받은 방문 기록을 삭제합니다.',
  'บัญชี ข้อมูลที่บันทึกบนคลาวด์ ลิงก์เชิญแบบสั้น และสมุดเยี่ยมของคุณจะถูกลบ',
  'Serão eliminados a conta, o jogo guardado na nuvem, os convites curtos e os registos de visitas recebidas.'],
 '端末のセーブ、共有済みの通常リンク、訪問先に残した匿名の足あとは消えません。':[
  'Your local save, shared full links and anonymous entries you left at other camps will remain.',
  '本地存档、已分享的普通链接和你在其他营地留下的匿名足迹将保留。','기기 내 저장 데이터와 이미 공유한 일반 링크, 다른 캠프에 남긴 익명 방문 기록은 유지됩니다.',
  'ข้อมูลที่บันทึกในอุปกรณ์ ลิงก์ปกติที่แชร์ไปแล้ว และร่องรอยนิรนามที่คุณทิ้งไว้ในแคมป์อื่นจะยังคงอยู่',
  'O jogo guardado no dispositivo, os links completos já partilhados e as visitas anónimas que deixou noutros acampamentos serão mantidos.'],
 'ゲストとデータを完全に削除':['Permanently delete guest and data','永久删除访客账号和数据','게스트 계정과 데이터 영구 삭제','ลบผู้เยี่ยมชมและข้อมูลอย่างถาวร','Eliminar definitivamente o convidado e os dados'],
 'アカウントとデータを完全に削除':['Permanently delete account and data','永久删除账号和数据','계정과 데이터 영구 삭제','ลบบัญชีและข้อมูลอย่างถาวร','Eliminar definitivamente a conta e os dados'],
 '削除中です。この画面を閉じないでください。':['Deleting. Please keep this screen open.','正在删除，请不要关闭此页面。','삭제 중입니다. 이 화면을 닫지 마세요.','กำลังลบ โปรดอย่าปิดหน้าจอนี้','A eliminar. Mantenha este ecrã aberto.'],
 'ゲストとデータを削除しました。':['Guest account and data deleted.','访客账号和数据已删除。','게스트 계정과 데이터를 삭제했습니다.','ลบบัญชีผู้เยี่ยมชมและข้อมูลแล้ว','Conta de convidado e dados eliminados.'],
 'アカウントとデータを削除しました。':['Account and data deleted.','账号和数据已删除。','계정과 데이터를 삭제했습니다.','ลบบัญชีและข้อมูลแล้ว','Conta e dados eliminados.'],
 '削除を完了できませんでした。一部の記録は削除済みの場合があります。接続を確認し、もう一度削除してください。':[
  'Deletion could not finish. Some records may already be gone. Check your connection and retry deletion.',
  '未能完成删除。部分记录可能已删除。请检查网络后重试删除。','삭제를 완료하지 못했습니다. 일부 기록은 이미 삭제되었을 수 있습니다. 연결을 확인한 후 다시 삭제해 주세요.',
  'ลบไม่สำเร็จ ข้อมูลบางส่วนอาจถูกลบไปแล้ว โปรดตรวจสอบการเชื่อมต่อแล้วลองลบอีกครั้ง',
  'Não foi possível concluir a eliminação. Alguns registos podem já ter sido eliminados. Verifique a ligação e volte a tentar eliminar.']
})
