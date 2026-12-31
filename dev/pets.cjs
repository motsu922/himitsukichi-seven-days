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
  const show=async()=>{
   if(await p.locator('#findReveal[open]').count())await tap('#findReveal [data-reveal=close]')
   await tap('[data-group=live]');await tap('[data-a=pets]')
  }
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
    if(document.querySelector('#petCard form input'))return true
    if(!button)throw Error('Lost challenge')
    if(button.disabled)return false
    const target=panel.querySelector('.petMeter i').getBoundingClientRect(),cursor=panel.querySelector('.petMeter b').getBoundingClientRect()
    const x=cursor.left+cursor.width/2
    // Aim for the narrow center on the first pass. Its window is 67ms,
    // so even a slow device with 64ms ticks can paint a winning frame.
    const inset=panel.querySelector('.won')?0:target.width/3
    if(x>target.left+inset&&x<target.right-inset)button.click()
    return false
   },null,{timeout:14000})
  }
  await p.evaluate(()=>{
   Field.configure(0);begin(false,Field.survey(0,-391,-244))
   for(const reverse of [true,false]){
    const r={center:.5,leg:1000,width:.12,reverse}
    for(const at of [500,1500,2500]){
     if(!PetRules.judge(r,at).perfect||!PetRules.judge(r,at+45).hit||PetRules.judge(r,at+45).perfect)throw Error('center band')
     for(const d of [-90,90]){
      const miss=PetRules.judge(r,at+d)
      if(miss.hit||miss.gap!==30||miss.early!==(d<0))throw Error('timing feedback')
     }
    }
   }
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
  assert.deepEqual(await p.evaluate(()=>{
   const meter=document.querySelector('.miss .petMeter'),rounds=document.querySelector('.petRounds')
   const ms=Math.round(14*parseFloat(meter.querySelector('em').style.width))
   return [rounds.querySelector('strong').textContent,rounds.querySelector('b').textContent===ms+' ms',
    rounds.textContent.endsWith('0 / 3'),['0%','100%'].includes(meter.querySelector('b').style.left),
    document.querySelectorAll('.petTrial button').length]
  }),['早すぎました',true,true,true,1])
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
  assert.equal(await p.evaluate(()=>s.petBook.rabbit.bond),2)
  assert(await p.locator('.petBonus').isVisible())
  await p.locator('#petCard form input').fill('つき')
  await photo('joined')
  await tap('#petCard [type=submit]')
  await require('./finish-watch.cjs')(p)
  await p.waitForFunction(()=>env.scene.getObjectByName('camp-pet')?.visible)
  await show()
  await photo('book')
  const before=await p.evaluate(()=>s.stress)
  await tap('[data-pet=play]')
  assert.equal(await p.evaluate(()=>s.stress),require('../game.js').settle(before,-4))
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
  assert.deepEqual(await p.evaluate(()=>[s.pet.type,s.pet.name,s.petBook.rabbit.bond]),['rabbit','つき',3])
  await travel(105)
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
  // A center hit followed by a timeout never grants a bond or another try.
  await p.setViewportSize({width:667,height:375})
  await p.evaluate(()=>{
   begin(false,Field.survey(0,-391,-244))
   PetRules.meet(s,'rabbit',1);CampPets.open('rabbit')
   document.querySelector('[data-pet=start]').click()
   Tempo.set(0)
  })
  const needle=p.locator('.petMeter b')
  await p.waitForFunction(()=>document.querySelector('[data-pet=hit]').disabled)
  const still=await needle.getAttribute('style')
  await p.waitForTimeout(140)
  assert.equal(await needle.getAttribute('style'),still)
  await p.evaluate(()=>Tempo.set(3))
  await p.waitForFunction(()=>{
   const band=document.querySelector('.petMeter i'),button=document.querySelector('[data-pet=hit]')
   if(button.disabled)return false
   const center=parseFloat(band.style.left)+parseFloat(band.style.width)/2
   if(Math.abs(parseFloat(document.querySelector('.petMeter b').style.left)-center)>=parseFloat(band.style.width)/6)return false
   button.click()
   return !!document.querySelector('.petTrial.perfect')
  })
  await p.locator('.petTrial.timeout').waitFor({timeout:30000})
  assert.match(await p.locator('.petRounds').textContent(),/時間切れ.*1 \/ 3/)
  assert.equal(await p.locator('.petMeter em').count(),0)
  assert(await p.evaluate(()=>!s.pet&&!s.petBook.rabbit.bond&&!s.petBook.rabbit.ready&&!PetRules.meet(s,'rabbit',1)))
  assert.deepEqual(errors,[])
  console.log('Wildlife, timing feedback, one try, center bonus, naming, play, 3D return, two species, pause and timeout passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
