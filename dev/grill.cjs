const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1024,height:728}}),errors=[]
  p.on('pageerror',e=>{console.log(e);errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  p.setDefaultTimeout(38000)
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const snap=async name=>p.screenshot({path:'dev/'+name+'.jpg',quality:89})
  const click=async sel=>{
   const a=sel.match(/^\[data-a=([A-Za-z]+)\]/)?.[1]
   if(a)await require('./nav.cjs')(p,a)
   await p.locator(sel).first().click()
  }
  await p.evaluate(()=>{
   begin(false,Field.survey(0,202,-76))
   s.wood=13;s.stones=[1,2];s.stone=2;s.serial=3
   for(const id of [3,4,5,22,25,26])s.food[id]=1
   s.fresh={4:[6],5:[5]};s.stress=53;s.full=18
   if(!perform('heat',0))throw Error('Campfire should light')
  })
  await require('./finish-watch.cjs')(p)
  const open=async()=>{
   await click('[data-a=cookMenu]')
   await click('[data-a=barbecue]')
   for(const id of [4,5,25])await click('[data-ingredient="'+id+'"]')
   await click('[data-start]')
  }
  const before=await p.evaluate(()=>JSON.stringify(s))
  await open()
  await p.waitForSelector('body.grilling',{state:'attached'})
  await p.keyboard.press('Escape')
  assert.equal(await p.evaluate(()=>JSON.stringify(s)),before)
  await open()
  await p.waitForSelector('body.grilling',{state:'attached'})
  await snap('barbecue')
  await p.waitForFunction(()=>parseFloat(document.querySelector('.grillGauge i').style.left)>51)
  await click('[data-grill=turn]')
  await p.setViewportSize({width:390,height:844})
  await snap('barbecue-mobile')
  await p.waitForSelector('[data-grill=eat]:enabled')
  await click('[data-grill=eat]')
  await p.waitForSelector('.bbqBar.served')
  assert(await p.isDisabled('[data-grill=exit]'))
  await p.keyboard.press('Escape')
  await snap('grilled')
  const leave=async(rate,ms)=>p.evaluate(async({rate,ms})=>{
   Tempo.set(rate)
   const now=Date.now
   try{
    window.dispatchEvent(new PageTransitionEvent('pagehide'))
    Date.now=()=>now()+ms
    window.dispatchEvent(new PageTransitionEvent('pageshow'))
   }finally{Date.now=now}
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  },{rate,ms})
  await leave(0,1800000)
  assert(await p.isDisabled('[data-grill=exit]'),'Paused time should not count toward dinner')
  await leave(3,900000)
  assert(await p.isDisabled('[data-grill=exit]'),'The speed setting must not multiply time away')
  assert.match(await p.locator('.grillNote').textContent(),/2 \/ 3/,'Fifteen minutes should advance half of the meal')
  await leave(3,900000)
  assert(await p.isEnabled('[data-grill=exit]'),'Thirty minutes should finish one meal')
  await click('[data-grill=exit]')
  const status=await p.evaluate(()=>[s.food[4],s.food[5],s.food[25],s.fresh[4].length,s.turn,s.ate,s.meals.at(-1),s.scraps,s.stress,s.log[0]])
  console.log(status)
  assert.deepEqual(status.slice(0,8),[0,0,0,0,0,true,'bbq:4,5,25',1])
  assert(status[8]<53)
  await click('[data-a=cookMenu]')
  assert.match(await p.locator('#modal').innerText(),/串焼き/)
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
