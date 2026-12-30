'use strict'
const assert=require('node:assert/strict'),{chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true}),errors=[]
  p.setDefaultTimeout(14000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))})
  await p.addInitScript(()=>{
   localStorage.setItem('yaei.language','ja');localStorage.setItem('yaei.intro','done');localStorage.setItem('campAutonomy','false')
  })
  await p.goto(process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const photo=tag=>p.screenshot({path:'dev/pet-'+tag+'.jpg',quality:93})
  const tap=selector=>p.locator(selector).first().tap()
  const show=async()=>{await tap('[data-group=live]');await tap('[data-a=pets]')}
  const travel=async seed=>{
   await p.evaluate(seed=>{
    const old=Expedition
    Expedition=(w,...args)=>{window.env=w;return old(w,...args)}
    s.eventSeed=seed;s.lastIncident=-10;s.stress=40;save()
    if(!perform('wood',0))throw Error('outing')
    Expedition=old
    const job=Journey.current,stage=job.stage
    let time=0
    for(;time<stage.duration;time+=.1){stage.frame(time);if(stage.sighting)break}
    if(time>=stage.duration)throw Error('No wildlife '+s.incident)
    job.advance(time+1.9)
    document.getElementById('pauseWatch').click()
    stage.dirty=true
   },seed)
   await p.locator('#petMeet').waitFor()
  }
  const challenge=async()=>{
   await tap('[data-pet=start]')
   // Respond only to the marker the player actually sees. Do not change
   // the clock, the target or the result of the challenge.
   await p.waitForFunction(()=>{
    const panel=document.querySelector('.petTrial'),button=panel?.querySelector('[data-pet=hit]')
    if(document.querySelector('#petCard input'))return true
    if(!button)throw Error('Lost challenge')
    if(button.disabled)return false
    const target=panel.querySelector('.petMeter i').getBoundingClientRect(),cursor=panel.querySelector('.petMeter b').getBoundingClientRect()
    const x=cursor.left+cursor.width/2
    if(x>target.left&&x<target.right)button.click()
    return false
   },null,{timeout:14000})
  }
  await p.evaluate(()=>{
   Field.configure(0);begin(false,Field.survey(0,-391,-244))
  })
  await show()
  assert.equal(await p.locator('.petUnknown').count(),2)
  await tap('[data-pet-close]')
  await travel(0)
  await photo('found')
  await tap('#petMeet')
  await photo('start')
  await p.evaluate(()=>{document.querySelector('[data-pet=start]').click();document.querySelector('[data-pet=hit]').click()})
  await p.locator('[data-pet=leave]').waitFor()
  assert(await p.evaluate(()=>!s.pet&&!s.petBook.rabbit.ready))
  await tap('[data-pet=leave]')
  await p.reload()
  await p.locator('#watchBar').waitFor()
  assert(await p.evaluate(()=>!s.petBook.rabbit.ready&&!s.pet&&Journey.current.paused))
  await require('./finish-watch.cjs')(p)
  await show()
  assert.equal(await p.locator('[data-pet=try]').count(),0)
  await tap('[data-pet-close]')
  await travel(0)
  await tap('#petMeet')
  await challenge()
  assert(await p.evaluate(()=>s.pet.type==='rabbit'&&s.petBook.rabbit.friend))
  await p.locator('#petCard input').fill('つき')
  await photo('joined')
  await tap('#petCard [type=submit]')
  await require('./finish-watch.cjs')(p)
  await p.waitForFunction(()=>env.scene.getObjectByName('camp-pet')?.visible)
  await show()
  await photo('book')
  const before=await p.evaluate(()=>s.stress)
  await tap('[data-pet=play]')
  assert.equal(await p.evaluate(()=>s.stress),before-4)
  await show()
  assert(await p.locator('[data-pet=play]').isDisabled())
  await tap('[data-pet=rest]')
  assert(await p.evaluate(()=>!s.pet))
  await tap('[data-pet=call]')
  await p.waitForFunction(()=>env.scene.getObjectByName('camp-pet')?.visible)
  await p.setViewportSize({width:1080,height:776})
  await p.waitForTimeout(1900);await photo('camp')
  await p.reload()
  await p.locator('#campDock').waitFor()
  assert.deepEqual(await p.evaluate(()=>[s.pet.type,s.pet.name,s.petBook.rabbit.bond]),['rabbit','つき',2])
  await travel(80)
  await require('./finish-watch.cjs')(p)
  await show()
  await photo('friends')
  await tap('[data-kind=deer] [data-pet=try]')
  await challenge()
  await tap('#petCard [type=submit]')
  assert(await p.evaluate(()=>s.pet.type==='deer'&&s.petBook.rabbit.name==='つき'))
  await show()
  await tap('[data-kind=rabbit] [data-pet=call]')
  assert(await p.evaluate(()=>s.pet.type==='rabbit'&&s.pet.name==='つき'))
  assert.deepEqual(errors,[])
  console.log('Real wildlife, miss, no retry on reload, 3 hits, naming, play, 3D return, two species and switching passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
