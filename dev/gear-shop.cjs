'use strict'
const assert=require('node:assert/strict'),mobile=!!process.env.YAEI_WEBKIT
const {chromium,webkit}=require(mobile?'playwright-core':'playwright')
;(async()=>{
 const b=await (mobile?webkit.launch():chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']}))
 try{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'ja-JP',serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  p.setDefaultTimeout(24000)
  const tap=async q=>p.locator(q).first().tap()
  const shot=async name=>{if(!process.env.YAEI_CAPTURE)return;await p.waitForTimeout(300);await p.screenshot({path:'dev/160-'+name+'.jpg',quality:92})}
  const close=async()=>tap('#modal header [data-a=close]')
  await p.addInitScript(()=>{for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(k,v)})
  await p.goto(process.argv[2])
  await p.waitForSelector('#playerName')
  await p.evaluate(()=>{
   Tempo.set(0);Field.configure(0);area=0;begin(false,Field.survey(0,397,130));closeMenu()
   Object.assign(s,{turn:40,clockMinutes:120,eventSeed:2,water:5,raw:8,wood:40,full:80,stress:25,pit:[1,2],serial:3,built:[],layout:[{type:'campChair',x:0,z:0,r:0},{type:'table',x:0,z:1,r:0}],spotId:0,makeNews:true})
   s.food[1]=3;s.layout=Layout.initial(s);save();hud()
  })

  const inspect=k=>tap('[data-a=gearInspect][data-item='+k+']')
  const read=()=>p.evaluate(()=>[CampScore.balance(s),CampScore.today(s).score,s.joys.best,s.wallet?.gear||[]])
  await p.evaluate(()=>{
   s.joys={days:[{d:9,score:72.5,closed:true,previous:0,small:[],dreams:[]}],best:72.5,bestDay:9}
   s.wallet={yp:1822.5,gear:[]}
   CampScore.record(s,s.turn,'moment',0,{key:'morning'})
   save();hud()
  })
  assert.deepEqual(await read(),[1842.3,19.8,72.5,[]])
  await tap('#lifeBar')
  await tap('.joyBack')
  await shot('score')
  await tap('.kitLink')
  assert.equal(await p.locator('.kitCard svg.gearArt').count(),8)
  assert.equal(await p.locator('.kitReady').count(),4)
  await shot('catalogue')
  await inspect('down')
  assert.equal(await p.locator('[data-a=gearRedeem]').count(),0)
  assert.match(await p.locator('.kitBill').innerText(),/2957.7 YP/)
  await shot('missing')
  await tap('.kitButtons [data-a=gearShop]')
  await inspect('mug')
  await shot('preview')
  // Browsing during a job and a failed device write must never spend YP.
  await p.evaluate(()=>{
   const busy=CampNav.busy
   try{
    CampNav.busy=()=>true
    show('gearShop',{item:'mug'})
    if(document.querySelector('[data-a=gearRedeem]'))throw Error('busy redemption')
   }finally{CampNav.busy=busy}
   show('gearShop',{item:'mug'})
   const persist=save
   try{save=()=>false;GearShop.redeem('mug')}finally{save=persist}
   if(!document.querySelector('.kitDetail [role=alert]'))throw Error('missing write error')
   show('gearShop',{item:'mug'})
  })
  assert.deepEqual(await read(),[1842.3,19.8,72.5,[]])
  await tap('[data-a=gearRedeem]')
  await shot('success')
  assert.deepEqual(await read(),[1342.3,19.8,72.5,['mug']])
  assert.equal(await p.locator('[data-a=gearRedeem]').count(),0)
  await tap('.kitButtons [data-a=gearShop]')
  await shot('owned')
  await inspect('mug')
  assert.equal(await p.locator('[data-a=gearRedeem]').count(),0)
  await close()
  await p.reload()
  await p.waitForSelector('#lifeBar')
  await p.evaluate(()=>Tempo.set(0))
  assert.deepEqual(await read(),[1342.3,19.8,72.5,['mug']])
  await tap('[data-group=more]')
  await tap('#campShelf [data-a=journal]')
  await tap('.kitLink')
  await inspect('kettle')
  await tap('[data-a=gearRedeem]')
  assert.deepEqual(await read(),[442.3,19.8,72.5,['mug','kettle']])
  await tap('.kitButtons [data-a=gearShop]')
  await tap('.kitBalance')
  assert.equal(await p.locator('.kitLink b').innerText(),'442.3 YP')
  await p.setViewportSize({width:320,height:650})
  const issues=await p.evaluate(async()=>{
   const issues=[]
   for(const lang of ['ja','en','zh','th','ko','pt']){
    YaeiLocale.change(lang)
    for(const item of [undefined,'mug','poles']){
     show('gearShop',{item})
     await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
     const root=document.getElementById('modal')
     for(const el of [root,...root.querySelectorAll('.kitCard,.kitTag,.kitButtons button,.kitBalance,.kitHeading')]){
      if(el.scrollWidth>el.clientWidth+1)issues.push([lang,item,el.className,el.scrollWidth-el.clientWidth])
     }
     if(lang!=='ja'&&((lang==='zh'?/[ぁ-んァ-ヺ]/:/[ぁ-んァ-ヺ一-龥]/).test(root.querySelector('.kitShop').innerText)||lang==='zh'&&!root.querySelector('.kitShop').innerText.includes('可用YP')))issues.push([lang,item,'translation'])
    }
   }
   YaeiLocale.change('ja')
   show('gearShop')
   return issues
  })
  assert.deepEqual(issues,[])
  await shot('small')
  await p.setViewportSize({width:844,height:390})
  await inspect('down')
  await shot('wide')
  await close()
  await p.evaluate(()=>{begin(false,Field.survey(0,397,130));closeMenu()})
  assert.deepEqual(await p.evaluate(()=>[s.wallet.yp,s.wallet.gear,CampScore.today(s).score]),[442.3,['mug','kettle'],0])
  assert.deepEqual(errors,[])
  console.log('Gear exchange and YP history, balances, affordability, reload, journal, restart and six languages OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
