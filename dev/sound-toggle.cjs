'use strict'
// Tap the actual popover, including when the browser makes everything
// outside a modal inert. No sound is recorded or sent to an external site.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const finish=require('./finish-watch.cjs')
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const phone={width:390,height:844},page=await browser.newPage({viewport:phone,hasTouch:true}),errors=[]
  page.setDefaultTimeout(16000)
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,180))})
  await page.addInitScript(()=>{
   localStorage.setItem('campAutonomy','false')
   if(localStorage.getItem('yaei.muted')===null)localStorage.setItem('yaei.muted','true') // start from a muted game
   localStorage.setItem('campTempo','2')
   localStorage.setItem('yaei.intro','done')
  })
  await page.goto(process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const sound=page.locator('#tempoRoot #soundToggle[data-a=sound]')
  const tap=sel=>page.locator(sel).tap()
  const ready=()=>page.evaluate(()=>document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))))
  const snap=async name=>{await ready();await page.screenshot({path:'dev/sound-'+name+'.jpg',quality:90})}
  await sound.waitFor()
  await ready()
  assert.equal(await page.locator('[data-a=sound]').count(),1)
  assert.equal(await sound.getAttribute('aria-pressed'),'false')
  assert.deepEqual(await page.evaluate(()=>[muted,Tempo.rate,Tempo.auto]),[true,2,false])
  await page.evaluate(()=>{
   window.speedChanges=0
   window.addEventListener('tempochange',()=>speedChanges++)
  })
  const geometry=async place=>{
   await ready()
   const issues=await page.evaluate(()=>{
    const root=document.querySelector('#tempoRoot'),problems=[]
    const action='button,a[href],input,select,textarea,[role=button]'
    const controls=[...root.querySelectorAll('#soundToggle,#tempoToggle')]
    if(controls.length!==2)problems.push('Missing independent buttons')
    for(const el of controls){
     const rect=el.getBoundingClientRect(),name=el.id
     if(rect.width<30||rect.height<30||rect.left<0||rect.top<0||rect.right>innerWidth+1||rect.bottom>innerHeight+1)
      problems.push([name,rect.toJSON()])
     for(const u of [.18,.5,.82])for(const v of [.26,.5,.74]){
      const stack=document.elementsFromPoint(rect.left+u*rect.width,rect.top+v*rect.height)
      if(!el.contains(stack[0]))problems.push([name,'covered by',stack[0]?.outerHTML.slice(0,100)])
      // A button hidden beneath an inert dialog backdrop is not a collision.
      const hit=stack.find(item=>!root.contains(item))
      const other=hit?.closest(action)
      if(other&&!other.disabled&&(!root.closest('dialog')||other.closest('dialog')===root.closest('dialog')))
       problems.push([name,'obstructs',other.outerHTML.slice(0,120)])
     }
    }
    return problems
   })
   assert.deepEqual(issues,[],place+' '+JSON.stringify(issues))
  }
  const toggle=async(place,method='tap')=>{
   await geometry(place)
   const before=await page.evaluate(()=>{
    const active=Journey.current
    window.audioCheck={active,modal:document.querySelector('#tempoRoot').closest('dialog'),editor:document.querySelector('#designer')}
    return [muted,Tempo.rate,Tempo.auto,speedChanges,active?.paused]
   })
   if(method==='tap')await sound.tap()
   else await sound.press(method)
   await ready()
   const after=await page.evaluate(()=>{
    const {active,modal,editor}=audioCheck
    if(active!==Journey.current)throw Error('Sound replaced the active task')
    if(modal&&!modal.open)throw Error('Sound closed the dialog')
    if(editor&&!editor.isConnected)throw Error('Sound closed the layout editor')
    return [muted,Tempo.rate,Tempo.auto,speedChanges,active?.paused]
   })
   before[0]=!before[0]
   assert.deepEqual(after,before,place+' changed playback or failed to toggle')
   assert.equal(await sound.getAttribute('aria-pressed'),String(!after[0]),place)
   assert(await sound.getAttribute('aria-label'))
  }
  await page.evaluate(()=>{
   window.taps=[]
   const real=AudioContext.prototype.createOscillator
   AudioContext.prototype.createOscillator=function(){
    const osc=real.call(this),start=osc.start.bind(osc),stop=osc.stop.bind(osc)
    let from
    osc.start=t=>{from=t;start(t)}
    osc.stop=t=>{if(osc.type==='triangle')taps.push(Math.round((t-from)*1000));stop(t)}
    return osc
   }
  })
  const clicks=()=>page.evaluate(()=>taps.filter(d=>d===35).length)
  await tap('.biomes [data-i="1"]')
  assert.equal(await clicks(),0)
  await snap('title')
  await toggle('title')
  await page.waitForFunction(()=>CampAudio.ready&&forestContext?.state==='running')
  assert.equal(await clicks(),1)
  await tap('.biomes [data-i="0"]')
  assert.equal(await clicks(),2)
  await toggle('title keyboard','Enter')
  assert.equal(await clicks(),2)
  await page.waitForFunction(()=>forestContext.state==='suspended')
  await tap('[data-a=go]')
  await page.locator('#fieldSeed').fill('0')
  await tap('#applySeed')
  await page.waitForFunction(()=>Field.seed===0)
  await toggle('site selection')
  await tap('#easySite')
  await tap('#landHere')
  await page.locator('#watchBar').waitFor()
  await toggle('pitching tent')
  await finish(page)
  await page.evaluate(()=>{s.lumber=16;s.eventSeed=1;save();hud()})
  for(const [width,height] of [[390,844],[320,568],[844,390],[1180,740]]){
   await page.setViewportSize({width,height})
   await toggle('camp '+width)
   await tap('#tempoToggle')
   await page.locator('#tempoPanel').waitFor()
   assert(await page.locator('#tempoPanel').evaluate(el=>{
    const r=el.getBoundingClientRect()
    return r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1
   }),'speed panel clipped at '+width)
   await toggle('speed panel '+width)
   if(await page.locator('#tempoPanel').isVisible())await tap('[data-tempo-close]')
  }
  await page.setViewportSize(phone)
  await tap('#campDock [data-group=collect]')
  await tap('#campShelf [data-a=materialsMenu]')
  await page.locator('#modal[open] #soundToggle').waitFor()
  await snap('dialog')
  await toggle('open material dialog')
  await toggle('open dialog keyboard','Space')
  await tap('#modal [data-a=close]')
  await tap('#campDock [data-group=build]')
  await tap('#campShelf [data-a=layout]')
  await tap('#designer [data-edit=group2]')
  await tap('#buildItems [data-kind=table]')
  const r=await page.locator('#plot').boundingBox()
  await page.touchscreen.tap(r.x+r.width*.81,r.y+r.height*.81)
  const undo=page.locator('#designer [data-edit=undo]')
  assert(await undo.isEnabled())
  await snap('editor')
  await toggle('unsaved layout')
  await tap('#designer [data-edit=upgrade]')
  await page.locator('#modal[open] #soundToggle').waitFor()
  await toggle('upgrade over layout')
  await tap('#modal [data-a=close]')
  assert(await undo.isEnabled(),'lost the unsaved table')
  await tap('#designer [data-edit=cancel]')
  assert(await page.evaluate(()=>s.lumber===16&&!s.layout?.some(p=>p.type==='table')))
  assert(await page.evaluate(()=>perform('fetch',0)))
  await page.waitForFunction(()=>Journey.current?.action==='fetch'&&document.getElementById('phase')?.textContent.includes('m'))
  const progress=()=>page.evaluate(()=>Journey.current.progress)
  const before=await progress()
  await toggle('walking')
  await toggle('walking keyboard','Space')
  assert(await progress()>before)
  await tap('#pauseWatch')
  const held=await progress()
  await toggle('paused journey')
  await snap('walking')
  assert.equal(await progress(),held)
  await tap('#pauseWatch')
  await finish(page)
  assert(await page.evaluate(()=>!Journey.current&&s.raw>0))
  await tap('#tempoToggle')
  await tap('[data-tempo-rate="0"]')
  await tap('[data-tempo-close]')
  await toggle('globally paused')
  assert(await page.evaluate(()=>Tempo.paused))
  assert.deepEqual(errors,[])
  console.log('Sound ON/OFF passed: title, map, tent, four screen sizes, speed, modal, draft, walking, pause, keyboard')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
