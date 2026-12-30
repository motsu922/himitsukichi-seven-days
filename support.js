// Support the developer: one 500-yen purchase sends one find as thanks.
// Payment happens on a Stripe Payment Link. Stripe returns the player to
// ?support=<token>&session_id=<Checkout Session ID>. Only the SHA-256 of the
// token is in this public file, so the return address cannot be guessed from
// the source. There is no server check: a payer could pass the address on.
// The iOS app must sell through Apple's in-app purchase instead, so the web
// link and the thank-you code stay hidden there (App Review Guideline 3.1.1).
const Support=(()=>{
 const config={
  // Paste the Stripe Payment Link (https://buy.stripe.com/...) here.
  paymentLink:'https://buy.stripe.com/8x29AU3wqesugHB7i56sw00',
  // Public page with the 特定商取引法に基づく表記. Set ready once it is filled in.
  legalPage:'tokushoho.html',legalReady:true,
  price:500
 }
 const tokenHash='7719d2d0177f4fd0795801d430f80e34e11436d58453e2b397d05f4ef4a4ef9b'
 const storage='yaei-support-1'
 const sessionPattern=/^cs_(?:live|test)_[A-Za-z0-9]{10,240}$/
 const count=n=>Number.isSafeInteger(n)&&n>0?n:0
 const app=()=>typeof location!=='undefined'&&location.protocol==='yaei-local:'
 const ready=()=>/^https:\/\/(?:buy\.stripe\.com|checkout\.stripe\.com)\/[\w/-]+$/.test(config.paymentLink)

 function ledger(){
  let data
  try{data=JSON.parse(localStorage.getItem(storage))}catch{}
  const used=Array.isArray(data?.used)?data.used.filter(id=>typeof id==='string'&&id.length<=260):[]
  return {pending:count(data?.pending),total:count(data?.total),used}
 }
 function keep(data){
  try{localStorage.setItem(storage,JSON.stringify({...data,used:data.used.slice(-200)}));return true}catch{return false}
 }
 async function digest(text){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
 }
 // One credit per Checkout Session (or App Store transaction) in this browser.
 function credit(id){
  const data=ledger()
  if(data.used.includes(id))return 'used'
  data.used.push(id);data.pending++;data.total++
  return keep(data)?'ok':'storage'
 }
 async function redeem(token,session){
  if(typeof token!=='string'||typeof session!=='string'||!sessionPattern.test(session))return 'invalid'
  if(await digest(token)!==tokenHash)return 'invalid'
  return credit(session)
 }
 // The thank-you code lets a payer move the credit to another browser, such
 // as a home-screen web app that keeps its own storage.
 const code=(token,session)=>'YAEI-'+token+'-'+session
 function parse(text){
  const m=/^YAEI-([A-Za-z0-9]{16,64})-(cs_(?:live|test)_[A-Za-z0-9]{10,240})$/.exec(String(text).trim())
  return m?{token:m[1],session:m[2]}:null
 }

 // Hand out pending thanks. The caller saves, then calls settle().
 function deliver(player,random=Math.random){
  const n=ledger().pending
  if(!player||player.end||!n)return []
  const found=[]
  for(let i=0;i<n;i++){
   const choices=Salvage.available(player)
   const kind=choices[Math.floor(random()*choices.length)]
   Salvage.receive(player,kind)
   found.push(kind)
   player.log?.unshift('応援のお礼に'+Salvage.names[kind]+'が届きました')
  }
  if(player.log)player.log.length=Math.min(60,player.log.length)
  return found
 }
 function settle(n){
  const data=ledger()
  data.pending=Math.max(0,data.pending-count(n))
  keep(data)
 }
 // A future StoreKit bridge calls this after Apple confirms a purchase.
 function fromApp(transaction){
  if(!app()||typeof transaction!=='string'||!/^\d{1,40}$/.test(transaction))return 'invalid'
  return credit('ios:'+transaction)
 }
 // The iPhone app sells the same thanks through Apple's in-app purchase. The
 // native side keeps each purchase unfinished until the thanks is saved here,
 // so a crash or an Ask to Buy approval is picked up the next time.
 const store=()=>app()?globalThis.YaeiStore:null
 let appPrice=''
 async function claim(id){
  const result=fromApp(String(id))
  if(result==='ok'||result==='used')await store()?.finish(id).catch(()=>{})
  return result
 }
 async function reconcile(){
  let ids=[]
  try{ids=await store()?.unfinished()||[]}catch{return}
  let credited=0
  for(const id of Array.isArray(ids)?ids:[])if(await claim(id)==='ok')credited++
  if(credited)hooks.credited?.({})
 }

 // Button labels outside the dialog follow the chosen language.
 globalThis.YaeiLocale?.rows?.({
  '開発を応援する':['Support the developer','支持开发者','개발 응원하기','สนับสนุนผู้พัฒนา','Apoiar o programador'],
  '開発を応援':['Support the developer','支持开发者','개발 응원','สนับสนุนผู้พัฒนา','Apoiar o programador']
 })
 // ---- Interface ----
 let dialog,hooks={}
 const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])
 function frame(){
  // The payment and legal wording stays in Japanese in every language: the
  // word-by-word translator would garble prices and terms.
  dialog??=document.body.appendChild(Object.assign(document.createElement('dialog'),{id:'supportDialog',translate:false}))
  dialog.setAttribute('lang','ja')
  dialog.onclick=e=>{if(e.target===dialog||e.target.closest('[data-support=close]'))dialog.close()}
  return dialog
 }
 function picture(kind){
  try{const src=hooks.thumbnail?.(kind);return src?'<img alt="" src="'+src+'">':''}catch{return ''}
 }
 function open(){
  if(store())return openApp()
  const d=frame(),{total}=ledger(),live=ready()
  d.innerHTML='<header><b>開発を応援する</b><button class="circle" data-support="close" aria-label="閉じる">×</button></header>'+
   '<p>YAEIは個人で開発しています。応援してくれた方には、お礼に<b>発見品を1つ</b>お届けします。</p>'+
   '<div class="supportOffer"><strong>'+config.price+'<small>円</small></strong><span>1回の応援で<br>発見品1つ</span></div>'+
   '<p class="supportNote">まだ見つけていない品から1つを選んでお届けします。どの品も同じ確率です。全82種を見つけている場合は、全82種から選びます。</p>'+
   (total?'<p class="supportCount">これまでの応援　'+total+'回　ありがとうございます！</p>':'')+
   '<button class="supportPay" data-support="pay"'+(live?'':' disabled')+'>'+(live?config.price+'円で応援する':'準備中です')+'</button>'+
   '<p class="supportNote">お支払いはStripeの決済画面で行います。支払いが終わると自動でこの画面に戻り、お礼が届きます。いま遊んでいるブラウザで開いてください。</p>'+
   '<details><summary>お礼コードを持っている</summary><p class="supportNote">別のブラウザで支払った場合は、支払い後に表示されたお礼コードを貼り付けてください。</p>'+
   '<div class="supportCode"><input id="supportCode" autocomplete="off" spellcheck="false" placeholder="YAEI-…"><button data-support="code">受け取る</button></div></details>'+
   (config.legalReady?'<p class="supportLegal"><a href="'+esc(config.legalPage)+'" target="_blank" rel="noopener">特定商取引法に基づく表記</a></p>':'')
  d.querySelector('[data-support=pay]').onclick=()=>{
   if(!ready())return
   hooks.leave?.()
   location.href=config.paymentLink
  }
  d.querySelector('[data-support=code]').onclick=async()=>{
   const parts=parse(d.querySelector('#supportCode').value)
   const result=parts?await redeem(parts.token,parts.session):'invalid'
   if(result==='ok'){d.close();hooks.credited?.()}
   else hooks.notice?.(result==='used'?'このお礼コードはこのブラウザで受け取り済みです':result==='storage'?'保存できませんでした。空き容量をご確認ください':'お礼コードを確認できませんでした')
  }
  if(!d.open)d.showModal()
 }
 function openApp(){
  const d=frame(),{total}=ledger(),price=appPrice
  d.innerHTML='<header><b>開発を応援する</b><button class="circle" data-support="close" aria-label="閉じる">×</button></header>'+
   '<p>YAEIは個人で開発しています。応援してくれた方には、お礼に<b>発見品を1つ</b>お届けします。</p>'+
   '<div class="supportOffer"><strong>'+(price?esc(price):config.price+'<small>円</small>')+'</strong><span>1回の応援で<br>発見品1つ</span></div>'+
   '<p class="supportNote">まだ見つけていない品から1つを選んでお届けします。どの品も同じ確率です。全82種を見つけている場合は、全82種から選びます。</p>'+
   (total?'<p class="supportCount">これまでの応援　'+total+'回　ありがとうございます！</p>':'')+
   '<button class="supportPay" data-support="pay"'+(price?'':' disabled')+'>'+(price?esc(price)+'で応援する':'準備中です')+'</button>'+
   '<p class="supportNote">お支払いはApp Storeで行います。支払いが終わると、このアプリにお礼が届きます。</p>'
  const pay=d.querySelector('[data-support=pay]')
  pay.onclick=async()=>{
   if(!appPrice||pay.disabled)return
   pay.disabled=true
   try{
    const reply=await store().buy()
    if(reply?.id){
     const result=await claim(reply.id)
     if(result==='ok'){d.close();hooks.credited?.({})}
     else if(result==='used')hooks.notice?.('この応援のお礼は受け取り済みです')
     else hooks.notice?.('お礼を保存できませんでした。空き容量をご確認ください')
    }else if(reply?.pending)hooks.notice?.('承認されると、次にアプリを開いたときにお礼が届きます')
   }catch{hooks.notice?.('購入できませんでした。時間をおいてお試しください')}
   finally{if(pay.isConnected)pay.disabled=false}
  }
  if(!d.open)d.showModal()
  if(!appPrice)store().info().then(info=>{
   if(typeof info?.price!=='string'||!info.price||info.price.length>20)return
   appPrice=info.price
   if(d.open&&d.contains(pay))openApp()
  }).catch(()=>{})
 }
 function thank(found,{token,session}={}){
  const d=frame()
  const items=found.map(k=>'<li>'+picture(k)+'<b>'+esc(Salvage.names[k])+'</b></li>').join('')
  d.innerHTML='<header><b>応援ありがとうございます！</b><button class="circle" data-support="close" aria-label="閉じる">×</button></header>'+
   (found.length?'<p>お礼の発見品が届きました。</p><ul class="supportFinds">'+items+'</ul><p class="supportNote">「建築 → レイアウト編集」の発見品から配置できます。</p>'
    :'<p>お礼の発見品は、次にキャンプを始めたときに届きます。</p>')+
   (token&&session?'<details><summary>ホーム画面のYAEIなど、別の画面で遊んでいる場合</summary><p class="supportNote">このお礼コードを、遊んでいる画面の「開発を応援する」→「お礼コードを持っている」に貼り付けてください。</p><div class="supportCode"><input readonly value="'+esc(code(token,session))+'"><button data-support="copy">コピー</button></div></details>':'')+
   '<button class="supportPay" data-support="close">閉じる</button>'
  const copy=d.querySelector('[data-support=copy]')
  if(copy)copy.onclick=()=>{
   const field=d.querySelector('.supportCode input')
   navigator.clipboard?.writeText(field.value).then(()=>hooks.notice?.('お礼コードをコピーしました'),()=>{field.select()})
  }
  if(!d.open)d.showModal()
 }
 // Read Stripe's return address once, then remove it from the address bar.
 async function init(options={}){
  hooks=options
  if(typeof location==='undefined')return
  if(store()){reconcile();return}
  const query=new URLSearchParams(location.search)
  if(!query.has('support'))return
  const token=query.get('support'),session=query.get('session_id')
  query.delete('support');query.delete('session_id')
  const rest=query.toString()
  history.replaceState(null,'',location.pathname+(rest?'?'+rest:'')+location.hash)
  if(app())return
  const result=await redeem(token,session)
  if(result==='ok')hooks.credited?.({token,session})
  else if(result==='used')hooks.notice?.('この応援のお礼は受け取り済みです')
  else if(result==='storage')hooks.notice?.('お礼を保存できませんでした。空き容量をご確認ください')
  else hooks.notice?.('応援の確認ができませんでした。開発者にお問い合わせください')
 }
 return {config,init,open,thank,deliver,settle,redeem,parse,code,fromApp,ledger,visible:()=>!app()||!!store()}
})()
if(typeof module!=='undefined')module.exports=Support
