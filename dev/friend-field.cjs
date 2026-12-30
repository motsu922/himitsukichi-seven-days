// Prepare with node dev/ios.cjs for the pinned local Firebase modules.
// firebase emulators:exec --only firestore --project demo-yaei "node dev/friend-field.cjs"
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs')
const target=/^(?:localhost|127\.0\.0\.1):(\d+)$/.exec(process.env.FIRESTORE_EMULATOR_HOST||'')
assert(target,'An isolated local Firestore emulator is required')
const base='http://127.0.0.1:'+target[1]+'/',root=path.resolve('ios/YAEI/Game')
const pick=id=>'[data-field='+id+']'
const shot=async(p,id)=>{if(process.env.YAEI_CAPTURE)await p.screenshot({path:'dev/field-'+id+'.png'})}
;(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL,headless:true,args:['--enable-unsafe-swiftshader']})
 const errors=[]
 async function observe(p){
  await p.evaluate(()=>{
   const sync=world.friend.sync
   window.updates=[]
   world.friend.sync=xs=>{updates.push(xs[0]||null);sync(xs)}
   const visit=world.visit
   world.visit=(state,leave)=>{window.guestCard=state;visit(state,leave)}
  })
 }
 async function client(name,hash='',prior){
  const uid=name+Date.now()
  const p=await b.newPage({viewport:{width:390,height:844},locale:'ja-JP',serviceWorkers:'block'})
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
  p.on('console',msg=>{if(msg.type()==='error')console.log(msg.text().slice(0,170))})
  p.setDefaultTimeout(55000)
  await p.route('**/*',route=>{
   const url=new URL(route.request().url())
   if(url.href.startsWith(base+'google.firestore.')||url.href.startsWith(base+'v1/projects/demo-yaei/'))return route.continue()
   if(!url.href.startsWith(base)||!/^\/(?:assets\/)?[\w.\-]*$/.test(url.pathname))return route.abort()
   const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname))
   if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.abort()
   if(url.pathname==='/camp-social.js'){
    // Install the isolated auth provider before launchCamp on every reload.
    const setup=`
;{
 let pending
 CampSocial.connect=async()=>{
  if(!navigator.onLine)throw Error('offline')
  return pending??=(async({uid,port})=>{
   const sdk={...await import('./firebase-app.js'),...await import('./firebase-firestore.js')}
   const app=sdk.initializeApp({projectId:'demo-yaei',apiKey:'emulator-only'})
   const db=sdk.initializeFirestore(app,{experimentalForceLongPolling:true})
   sdk.connectFirestoreEmulator(db,'127.0.0.1',port,{mockUserToken:{sub:uid,firebase:{sign_in_provider:'anonymous',identities:{}}}})
   return {sdk,db,uid}
  })(${JSON.stringify({uid,port:+target[1]})})
 }
}`
    return route.fulfill({contentType:'text/javascript',body:fs.readFileSync(file,'utf8')+setup})
   }
   return route.fulfill({path:file})
  })
  await p.addInitScript(()=>{
   localStorage.setItem('campAutonomy','false')
   localStorage.setItem('yaei.intro','done')
   localStorage.setItem('yaei.muted','true')
  })
  if(prior)await p.addInitScript(([key,text])=>localStorage.setItem(key,text),prior)
  await p.goto(base+hash)
  await observe(p)
  return p
 }
 async function open(p){
  await p.locator('[data-group=social]').click()
  await p.locator('#campShelf [data-a=friendField]').click()
  await p.locator('#friendField[open]').waitFor()
 }
 const ready=p=>p.waitForSelector('#friendField:not([aria-busy])')
 try{
  const a=await client('host'),g=await client('visitor')
  await a.evaluate(()=>{
   area=0;Field.configure(324916);begin(false,Field.survey(0,210,0))
   const tree=Resources.nearby(s).find(p=>p.fringe&&p.k==='wood')
   if(!tree||!Game.takeTimber(s,tree.key))throw Error('Expected a cut edge tree')
   Object.assign(s,{playerName:'Private',wood:283,layout:[{type:'table',x:2,z:2,r:0}]})
   save();hud()
  })
  await g.evaluate(()=>{
   area=2;Field.configure(817);begin(false,FirstCamp.suggest(2))
   Object.assign(s,{playerName:'Original',wood:51,stone:2,stones:[8,14],serial:15,sand:7,
    bamboo:6,vine:5,lumber:4,plantRope:3,weave:2,staves:1,
    salvage:{tv:2},collection:{tv:6,radio:3,sprayBlack:1,sprayWhite:1},
    layout:[{type:'tv',x:3,z:2,r:0},{type:'table',x:4,z:4,r:0}],
    spots:[null,{site:Field.survey(2,295,-241),layout:[{type:'radio',x:3,z:2,r:0}]}],
    worms:7,seeds:{19:4},skills:{5:600},bestFish:100})
   s.food[0]=9;s.bag.push(9);save();hud()
  })
  const prior=await g.evaluate(()=>[mainKey,localStorage.getItem(mainKey)])
  const carry='#field #carrySupplies'
  await a.reload()
  await observe(a)
  const treeKey=await a.evaluate(()=>Object.keys(s.picked).find(k=>/_(?:5[89]|6[0-3])$/.test(k)))
  assert(treeKey)
  await open(a);await shot(a,'start')
  await a.evaluate(()=>s.layout.push({...s.layout[0]}))
  await a.click(pick('host'));await ready(a)
  assert.match(await a.innerText('#friendField output'),/配置データ/)
  assert(!await a.evaluate(()=>FriendField.active))
  await a.evaluate(()=>{s.layout.pop();Object.defineProperty(navigator,'onLine',{configurable:true,value:false})})
  await a.click(pick('host'));await ready(a)
  assert.match(await a.innerText('#friendField output'),/オフライン/)
  await a.evaluate(()=>{delete navigator.onLine})
  await a.click(pick('host'));await ready(a)
  const address=await a.inputValue(pick('code'))
  assert.match(address,/#field=G_[a-f0-9]{32}$/)
  await shot(a,'invite')
  console.log('Invitation ready')
  await g.evaluate(hash=>location.hash=hash,new URL(address).hash)
  await g.click(pick('join'))
  await g.waitForSelector('#landHere:enabled')
  assert(await g.isChecked(carry))
  assert.equal(await g.locator('#fieldSeed').count(),0)
  await shot(g,'map')
  await g.click('#mapBack')
  assert.deepEqual(await g.evaluate(()=>[s.map,s.wood,Field.seed,key===mainKey]),[2,51,817,true])
  assert(!await g.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith(mainKey+'.field.'))))
  await g.click(pick('join'))
  assert(await g.isChecked(carry))
  await g.click('#landHere:enabled')
  await g.waitForFunction(()=>s.map===0&&!!FriendField.site())
  await g.evaluate(()=>Journey.current?.advance(10000))
  await a.waitForFunction(()=>world.friend.site()&&updates.at(-1)?.x!=null)
  const check=await g.evaluate(()=>[s.map,Field.seed,s.wood,key!==mainKey,JSON.parse(localStorage.getItem(mainKey)).wood,
   Spots.distance(s,FriendField.site()),!!world.friend.site()])
  assert.deepEqual(check.slice(0,5),[0,324916,51,true,51]);assert(check[5]>=24&&check[5]<=40&&check[6])
  assert.deepEqual(await g.evaluate(()=>[s.stones,s.stone,s.serial>14,s.sand,s.bamboo,s.vine,s.lumber,s.plantRope,s.weave,s.staves]),
   [[8,14],2,true,7,6,5,4,3,2,1])
  // Placed finds return to inventory once. Prior journal counts are not extra items.
  assert.deepEqual(await g.evaluate(()=>[s.salvage.tv,s.salvage.radio,s.collection.tv,s.collection.radio,
   s.collection.sprayBlack,s.collection.sprayWhite,!!s.salvage.sprayBlack,!!s.salvage.sprayWhite]),[3,1,6,3,1,1,false,false])
  assert(await g.evaluate(()=>!s.spots&&!s.layout?.some(p=>['tv','radio','table'].includes(p.type))&&
   !s.worms&&!s.food[0]&&!s.seeds[19]&&!s.skills?.[5]&&!s.bestFish&&!s.bag.includes(9)))
  await shot(a,'joined')
  await a.click(pick('close'))
  console.log('Terrain, slot isolation, cancellation and both listeners OK')
  await g.evaluate(()=>world.explore())
  await g.waitForSelector('#roam')
  await g.click('#compass');await g.click('[data-destination=friend0]')
  const p0=await g.evaluate(()=>world.friend.read())
  await g.keyboard.down('KeyW')
  await g.waitForFunction(p=>{const v=world.friend.read();return Math.hypot(v.x-p.x,v.z-p.z)>1},p0)
  await g.keyboard.up('KeyW')
  const dest=await g.evaluate(()=>world.friend.read())
  await a.waitForFunction(p=>{const v=updates.at(-1);return v&&Math.hypot(v.x-p.x,v.z-p.z)<1},dest)
  await g.click('#back')
  await a.waitForSelector('.fieldFriendPin[data-mark=friends]',{state:'attached'})
  console.log('Real walk, compass, position and 3D presence OK')
  await g.evaluate(()=>{s.wood=42;s.sand=1;s.salvage.tv--;save()})
  await open(g);await g.click(pick('visit'))
  await g.waitForSelector('body.visiting #roam')
  assert.deepEqual(await g.evaluate(()=>[guestCard.hostName,guestCard.layout[0].type,s.wood,guestCard.wood]),[undefined,'table',42,0])
  assert(await g.evaluate(()=>guestCard.friendVisit))
  assert(await g.evaluate(k=>guestCard.picked[k]>guestCard.turn,treeKey))
  console.log('Reopened logged camp: invite, offline retry and visitor tree state OK')
  await a.waitForFunction(()=>{const p=updates.at(-1);return p?.x!=null&&Math.hypot(p.x-s.site.x,p.z-s.site.z)<12})
  await a.waitForTimeout(1800)
  await shot(a,'visitor')
  await shot(g,'live')
  console.log('Visitor arrived in the host’s 3D camp')
  assert(await g.locator('#use').isHidden());await g.click('#back')
  await open(a);await a.click(pick('visit'))
  await a.waitForSelector('body.visiting #roam');await a.click('#back')
  assert.equal(await a.evaluate(()=>s.wood),283)
  await open(g);await g.click(pick('exit'))
  await a.waitForFunction(()=>updates.at(-1)?.x===null)
  assert.deepEqual(await g.evaluate(()=>[s.map,s.wood,Field.seed,key===mainKey,FriendField.active]),[2,51,817,true,false])
  assert.deepEqual(await g.evaluate(()=>[s.sand,s.stones,s.salvage.tv,s.layout[0].type,s.spots[1].layout[0].type,s.food[0]]),
   [7,[8,14],2,'tv','radio',9])
  await g.reload()
  assert.deepEqual(await g.evaluate(()=>[s.map,s.wood,FriendField.active]),[2,51,false])
  await open(a);await a.click(pick('visit'))
  await a.waitForSelector('body.visiting #roam')
  assert(await a.evaluate(()=>!guestCard.friendVisit))
  await a.click('#back')
  await open(g);await g.click(pick('resume'))
  await g.waitForFunction(()=>s.map===0&&!!FriendField.site())
  assert.deepEqual(await g.evaluate(()=>[s.wood,s.sand,s.salvage.tv,s.salvage.radio]),[42,1,2,1])
  console.log('Two-way read-only visits, leave and rejoin OK')
  const waitPeers=(p,n)=>p.waitForFunction(n=>FriendField.sites().length===n&&world.friend.sites().length===n,n)
  // No need to paste the link, choose a plot or start a second simulation.
  await g.addInitScript(()=>{
   if(sessionStorage.getItem('testOffline')){
    Object.defineProperty(navigator,'onLine',{configurable:true,value:false})
   }
  })
  await g.evaluate(()=>sessionStorage.setItem('testOffline','yes'))
  await g.reload()
  assert.deepEqual(await g.evaluate(()=>[s.map,s.wood,key!==mainKey,FriendField.active,FriendField.sites().length,JSON.parse(localStorage.getItem(mainKey)).wood]),[0,42,true,true,0,51])
  await g.evaluate(()=>{
   s.wood++;save()
   sessionStorage.removeItem('testOffline')
   delete navigator.onLine;window.dispatchEvent(new Event('online'))
  })
  await waitPeers(g,1)
  assert.equal(await g.evaluate(()=>s.wood),43)
  await a.reload()
  await observe(a)
  await waitPeers(a,1)
  assert.deepEqual(await a.evaluate(()=>[key===mainKey,s.wood,Field.seed]),[true,283,324916])
  console.log('Automatic home field, offline guest progress, network restoration and host restart OK')
  const add=async(name,source)=>{
   const p=await client(name,new URL(address).hash,source)
   if(source)assert(await p.evaluate(()=>!s&&saved?.wood===51))
   await p.click(pick('join'))
   await p.waitForSelector('#landHere:enabled')
   if(source){
    assert(await p.isChecked(carry))
    await p.uncheck(carry)
   }else assert.equal(await p.locator(carry).count(),0)
   await p.click('#landHere:enabled')
   await p.waitForFunction(()=>!!s&&!!FriendField.site())
   await p.evaluate(()=>Journey.current?.advance(10000))
   assert(await p.evaluate(()=>!s.wood&&!s.stones.length&&!s.sand&&!s.lumber&&!s.salvage.tv&&!s.salvage.radio&&!s.collection.sprayBlack))
   if(source)assert.equal(await p.evaluate(()=>readCamp(mainKey).wood),51)
   return p
  }
  const c=await add('third'),d=await add('fourth',prior)
  for(const p of [a,g,c,d])await p.waitForFunction(()=>FriendField.sites().length===3&&world.friend.sites().length===3)
  console.log('Four concurrent camps OK')
  await open(a)
  assert.equal(await a.locator('[data-field=visit]:visible').count(),3)
  await shot(a,'four')
  await a.click('[data-seat="3"]')
  await a.waitForSelector('body.visiting #roam')
  assert.deepEqual(await a.evaluate(()=>[guestCard.site.x,guestCard.site.z]),await d.evaluate(()=>[s.site.x,s.site.z]))
  await a.click('#back')
  await open(c)
  c.once('dialog',d=>d.accept())
  await c.click(pick('unlink'))
  await c.waitForSelector('#friendField',{state:'detached'})
  await c.waitForSelector('#playerName')
  await c.close()
  for(const p of [a,g,d])await p.waitForFunction(()=>FriendField.sites().length===2)
  console.log('Selected visit and individual guest departure OK')
  await open(a)
  a.once('dialog',d=>d.accept())
  await a.click(pick('unlink'))
  await a.waitForSelector('#friendField',{state:'detached'})
  console.log('Host closed the group')
  await g.waitForFunction(()=>!FriendField.site())
  assert.deepEqual(await g.evaluate(()=>[s.wood,!!FriendField.homeOf()]),[43,false])
  await open(g);await g.click(pick('exit'))
  await g.close()
  await d.waitForFunction(()=>!FriendField.site());await d.close()
  await open(a);await a.click(pick('host'));await ready(a)
  const cold=await client('cold',new URL(await a.inputValue(pick('code'))).hash)
  assert(await cold.evaluate(()=>!s&&!saved&&!location.hash))
  await cold.click(pick('join'))
  await cold.click('#landHere:enabled')
  await cold.waitForFunction(()=>!!s&&!!FriendField.site())
  await cold.evaluate(()=>Journey.current?.advance(10000))
  await cold.reload()
  await waitPeers(cold,1)
  assert(await cold.evaluate(()=>!localStorage.getItem(mainKey)&&key!==mainKey))
  await open(cold)
  cold.once('dialog',d=>d.accept())
  await cold.click(pick('unlink'))
  await cold.waitForSelector('#friendField',{state:'detached'})
  await cold.waitForSelector('#playerName')
  assert(await cold.evaluate(()=>!s&&!saved&&!localStorage.getItem(mainKey)&&!FriendField.active))
  assert.deepEqual(errors,[])
  console.log('Cold link, guest revocation and original camps preserved.')
 }catch(e){
  for(const ctx of b.contexts())for(const p of ctx.pages())console.error(await p.evaluate(()=>[document.body.className,document.querySelector('#friendField output')?.textContent,document.querySelector('#toast')?.textContent,document.hidden,world.friend.read(),world.friend.site(),window.updates?.map(u=>u?.x).slice(-7)]).catch(()=>null))
  throw e
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
