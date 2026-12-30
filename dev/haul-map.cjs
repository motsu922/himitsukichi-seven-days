// Run with Playwright WebKit. Set YAEI_CAPTURE for a small screenshot set.
'use strict'
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const {webkit}=require('playwright-core')
const root=path.resolve(__dirname,process.argv.includes('--app')?'../ios/YAEI/Game':'..')
;(async()=>{
 const browser=await webkit.launch()
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'ja-JP',serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  await p.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin!=='https://yaei.invalid'||!/^\/(assets\/)?[\w.-]+$/.test(u.pathname))return r.abort()
   const file=path.join(root,u.pathname)
   return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.abort()
  })
  await p.addInitScript(()=>{
   for(const [key,val] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true'}))localStorage.setItem(key,val)
  })
  await p.goto('https://yaei.invalid/index.html')
  await p.waitForSelector('[data-a=go]')
  const tap=selector=>p.locator(selector).tap()
  const launch=async()=>{
   await tap('[data-group=collect]')
   await tap('#campShelf [data-a=gatherMap]')
   await p.waitForSelector('[data-load="1"]')
  }
  await p.evaluate(()=>{
   Field.configure(8154)
   area=0;begin(false,Field.closestSpots(0,Field.survey(0,212,114)))
   s.eventSeed=1
   s.traffic={wood:2}
   Tempo.set(0)
  })
  await launch()
  assert(await p.locator('[data-load="3"]').isDisabled())
  await tap('[data-choice="1"]')
  assert(await p.locator('#goGround').isDisabled())
  await tap('[data-choice="0"]')
  assert.match(await p.locator('.haul').innerText(),/獣道/)
  await tap('[data-load="2"]')
  assert.match(await p.locator('#groundEstimate').innerText(),/ケガ/)
  const check=async(width,height,safe,lang)=>{
   await p.setViewportSize({width,height})
   await p.evaluate(({safe,lang})=>{
    YaeiLocale.change(lang)
    ;['top','right','bottom','left'].forEach((edge,i)=>document.documentElement.style.setProperty('--safe-'+edge,safe[i]+'px'))
    window.dispatchEvent(new Event('yaeiviewport'))
    return new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
   },{safe,lang})
   const data=await p.evaluate(()=>{
    const panel=document.querySelector('#gatherPanel')
    const go=document.querySelector('#goGround').getBoundingClientRect()
    return {overflow:panel.scrollWidth-panel.clientWidth,vertical:panel.scrollHeight-panel.clientHeight,cut:Math.round(go.bottom-panel.getBoundingClientRect().bottom),locale:document.documentElement.lang}
   })
   console.log(width,height,lang,data)
   if(process.env.YAEI_CAPTURE)await p.screenshot({path:path.join(__dirname,'haul-'+width+lang+'.png'),scale:'css'})
   if(data.overflow>1||data.cut>1)errors.push([width,height,lang,data])
  }
  for(const lang of ['ja','en','pt','zh','th','ko']){
   await check(390,844,[47,0,34,0],lang)
   await check(844,390,[0,47,21,47],lang)
  }
  await check(667,375,[0,0,0,0],'ja')
  await check(375,667,[0,0,0,0],'ja')
  await check(1280,810,[0,0,0,0],'ja')
  await tap('#setGround')
  await p.evaluate(()=>{s.plantRope=1})
  await launch()
  assert.equal(await p.locator('[data-load="1"]').getAttribute('aria-pressed'),'true')
  await tap('[data-load="3"]')
  assert.match(await p.locator('#goGround').innerText(),/−1/)
  await check(874,402,[0,62,20,62],'ja')
  await check(402,874,[62,0,34,0],'ja')
  assert.equal(await p.evaluate(()=>s.plantRope),1)
  await tap('#setGround')
  assert.equal(await p.evaluate(()=>s.plantRope),1)
  await launch()
  await tap('[data-load="3"]')
  const before=await p.evaluate(()=>[s.wood,Game.harvest(s,'wood',3).wood,Game.timing(s,'wood',3).minutes,CampClock.minutes(s)])
  await tap('#goGround')
  await p.waitForSelector('#watchBar')
  await p.evaluate(()=>Tempo.set(1))
  await p.waitForFunction(()=>document.querySelector('#phase')?.textContent.includes('獣道'),null,{timeout:8000})
  assert.deepEqual(await p.evaluate(()=>[s.wood,s.plantRope,CampClock.minutes(s),Journey.current.i]),[before[0]+before[1],0,before[2]+before[3],3])
  await p.reload()
  await p.waitForSelector('#watchBar')
  assert.deepEqual(await p.evaluate(()=>[s.wood,s.plantRope]),[before[0]+before[1],0])
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
