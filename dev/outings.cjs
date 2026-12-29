const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1100,height:696}}),errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  p.setDefaultTimeout(27000)
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const snap=async name=>p.screenshot({path:'dev/'+name+'.jpg',quality:89})
  const click=async selector=>{
   const a=selector.match(/^\[data-a=([A-Za-z]+)\]/)?.[1]
   if(a)await require('./nav.cjs')(p,a)
   await p.locator(selector).first().click()
  }
  await p.evaluate(()=>{
   const original=Expedition
   Expedition=(w,terrain,...args)=>{
    window.env=w;window.outside=terrain;window.stage=original(w,terrain,...args)
    const frame=stage.frame
    stage.frame=t=>frame(window.clockTime??t)
    return stage
   }
   begin(false,Field.survey(0,-391,-244))
   s.hydration=5;hud()
  })
  await p.waitForSelector('#thought[data-need=drink][data-condition=critical]')
  await snap('desire')
  await click('#thought')
  await p.waitForSelector('#modal .vitalLine')
  await click('#modal [data-a=close]')
  await p.setViewportSize({width:390,height:844})
  await p.evaluate(()=>{s.hydration=85;s.full=6;hud()})
  await p.waitForSelector('#thought[data-need=eat][data-condition=critical]')
  await snap('desire-mobile')
  await click('[data-a=materialsMenu]')
  const near=p.locator('#modal [data-a=wood][data-i="0"]')
  assert.match(await near.getAttribute('aria-label'),/近くの木.*[0-9]m/)
  assert.equal(await near.isDisabled(),false)
  assert.equal(await p.locator('#modal [data-a=wood][data-i="1"]').isDisabled(),true)
  await snap('local')
  await click('#modal [data-a=close]')
  await p.setViewportSize({width:1100,height:696})
  for(const [event,seed,time] of [['deer',80,4.6],['rabbit',0,4.7],['camper',11,4.7],['fall',34,3.6],['trip',49,2.94],['',1,8]]){
   const test=await p.evaluate(({seed,time})=>{
    begin(false,Field.survey(0,-391,-244))
    s.eventSeed=seed;s.stress=26;hud()
    window.clockTime=time
    const site=Game.materials(s,'wood',0).wood
    s.queue=[['wood',0],['wood',0]]
    perform('wood',0,true)
    return [s.incident,stage.duration,site.key,s.picked[site.key],s.wood,s.bag.includes(9)]
   },{seed,time})
   assert.equal(test[0],event)
   assert(test[1]<34)
   assert.deepEqual(test.slice(3),[9,6,false])
   await click('#pauseWatch')
   await p.waitForFunction(()=>!!document.querySelector('#phase')?.textContent)
   if(event){
    await p.waitForFunction(e=>document.querySelector('#phase').textContent===Game.incidentNames[e],event)
    if(['deer','rabbit','camper'].includes(event))assert(await p.evaluate(e=>env.scene.getObjectByName('encounter-'+e)?.visible,event))
   }
   await snap(event||'chop-near')
   await click('#skipWatch')
   await p.waitForSelector('#watchBar',{state:'detached'})
   assert(await p.evaluate(key=>!Resources.nearby(s).some(n=>n.key===key)&&Game.materials(s,'wood',0).wood.key!==key&&!env.scene.children.some(o=>o.name.startsWith('encounter-')),test[2]))
   if(event==='fall'){
    await p.waitForSelector('#thought[data-need=bruise]')
    await p.evaluate(()=>{watchOn=false;perform('rest',0);watchOn=true})
    assert.equal(await p.evaluate(()=>s.bruisedUntil),0)
   }
   console.log(event||'wood',test.slice(1,4))
  }
  await p.reload()
  await click('[data-a=resume]')
  assert(await p.evaluate(()=>s.wood===6&&s.queue.length===1&&Object.keys(s.picked).length===1))
  await click('[data-a=sound]')
  assert(await p.evaluate(()=>{
   nextMurmur=1;let count=0
   const voice=Mumble.speak
   Mumble.speak=g=>{count++;return voice(g)}
   murmur();murmur()
   return count===1&&nextMurmur>performance.now()+45000
  }))
  await click('[data-a=sound]')
  assert.deepEqual(errors,[])
  console.log('Nearby resources, visits on the trail, fall and recovery, speech, needs and resume passed')
 }finally{await browser.close()}
})()
