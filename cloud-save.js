// Password sessions are separate from the anonymous social client.
const CloudSave=(()=>{
 let loading,auth,db,sdk,remote,dialog,working=false,linked=null,timer,writing
 const error=code=>Object.assign(new Error(code),{code})
 const local=()=>s||saved
 function pack(state){
  const {sandbox,...game}=state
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
  return data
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
  panel().innerHTML='<p>機種を変えても、同じアカウントで基地を復元できます。</p>'+
   '<form><label>メールアドレス<input name="email" type="email" autocomplete="username" required></label>'+
   '<label>パスワード<input name="password" placeholder="8文字以上" type="password" autocomplete="'+(register?'new-password':'current-password')+'" required minlength="8" maxlength="256"></label>'+
   '<button class="cloudPrimary" type="submit" data-cloud="'+(register?'create':'login')+'">'+(register?'登録する':'ログイン')+'</button></form>'+
   '<div class="cloudLinks">'+button(register?'goLogin':'register',register?'ログインへ':'新規登録')+button('reset','パスワード再設定')+'</div>'+
   '<small>登録・ログインには Firebase を使用します。セーブの送信は保存を選んだときに始まります。</small>'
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
   '<div class="cloudLinks">'+button('refresh','更新')+(remote?.revision?button('remove','クラウドの記録を削除'):'')+'</div>'
  panel().querySelector('b').textContent=auth.currentUser.email
 }
 function lock(busy){
  working=busy
  dialog.querySelectorAll('.cloudBody button,.cloudBody input').forEach(b=>b.disabled=busy)
 }
 async function run(action){
  if(working)return
  const form=panel().querySelector('form'),email=form?.elements.email.value.trim(),password=form?.elements.password.value
  status('')
  if(action==='register'||action==='goLogin'){login(action==='register');return}
  if(action==='reset'&&!form.elements.email.reportValidity())return
  if(action==='remove'&&!confirm(YaeiLocale.translate('クラウドのセーブを削除しますか？ 端末の記録は残ります。')))return
  if(action==='upload'&&remote.revision&&!confirm(YaeiLocale.translate('クラウドの記録をこの端末のセーブで上書きしますか？')))return
  if(action==='restore'&&local()&&!confirm(YaeiLocale.translate('この端末の記録をクラウドのセーブで上書きしますか？')))return
  lock(true);status('接続中…')
  try{
   await session()
   if(action==='logout'){stop();remote=null;await sdk.signOut(auth)}
   if(action==='reset'){
    await sdk.sendPasswordResetEmail(auth,email);status('登録済みの場合は再設定メールが届きます。');return
   }
   if(action==='login'||action==='create'){
    await (action==='login'?sdk.signInWithEmailAndPassword:sdk.createUserWithEmailAndPassword)(auth,email,password)
    form.reset()
   }
   if(!auth.currentUser){login();status('');return}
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
   if(!form||auth?.currentUser)panel().innerHTML=button('refresh','再読み込み')+(auth?.currentUser?button('logout','ログアウト'):'')
   status(message(e.code))
  }finally{lock(false)}
 }
 function open(){
  if(working||Planner.running||s?.end)return
  CampNav.close();Life.close()
  if(!dialog){
   dialog=document.createElement('dialog');dialog.id='cloudPanel'
   dialog.setAttribute('aria-label','クラウド保存')
   dialog.innerHTML='<header><b>'+icon('cloud',24)+'クラウド保存</b>'+button('close',icon('x',18))+'</header><div class="cloudBody"></div><output aria-live="polite"></output>'
   dialog.querySelector('[data-cloud=close]').setAttribute('aria-label','閉じる')
   dialog.onclick=e=>{
    const b=e.target.closest('button[data-cloud]')
    if(!b||b.type==='submit')return
    if(b.dataset.cloud==='close'){dialog.close();return}
    run(b.dataset.cloud)
   }
   dialog.onclose=()=>{panel().querySelector('form')?.reset()}
   document.body.append(dialog)
  }
  panel().replaceChildren()
  dialog.showModal()
  run('refresh')
 }
 return {open,changed,stop,session}
})()
