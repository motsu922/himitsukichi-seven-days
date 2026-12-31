'use strict'
// node dev/identity-comfort.cjs [Firebase Hosting URL]  (Edge by default)
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const finishWatch=require('./finish-watch.cjs')
;(async()=>{
 const url=process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
  page.setDefaultTimeout(45000)
  await page.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  const el=selector=>page.locator(selector),tap=selector=>el(selector).tap()
  async function visible(selector){
   await el(selector).waitFor()
   assert(await el(selector).evaluate(node=>{
    const {left,top,right,bottom}=node.getBoundingClientRect()
    return left>=-1&&top>=-1&&right<=innerWidth+1&&bottom<=innerHeight+1&&
     node.contains(document.elementFromPoint((left+right)/2,(top+bottom)/2))
   }),selector+' must fit on screen and receive taps')
  }
  async function checkName(expected){
   await visible('#camperName')
   assert((await el('#camperName').innerText()).includes(expected||'キャンパー'))
   const names=await page.evaluate(()=>[s.playerName,JSON.parse(localStorage.getItem(key)).playerName])
   if(expected)assert.deepEqual(names,[expected,expected])
   else assert(names.every(n=>!n||n==='キャンパー'))
  }
  async function comfort(){
   await visible('#lifeBar')
   const value=await el('#lifeBar').getAttribute('data-score')
   assert(/^\d+$/.test(value),'Expected the full non-negative comfort score')
   const model=await page.evaluate(()=>Game.comfort(s))
   assert.equal(Number(value),model.score)
   await tap('#lifeBar')
   const details=el('#modal[open] #comfortDetails')
   await details.waitFor()
   assert.equal(await details.getAttribute('data-score'),value)
   // The base breakdown is now a disclosure. Assets have their own slices.
   await details.locator('.ringItem summary').first().tap()
   await details.locator('.ringItem[open] .ringRow').first().waitFor()
   const text=await details.innerText()
   assert.match(text,/生活レベル/)
   for(const factor of model.factors){
    const names=factor.display?factor.parts.map(part=>part[0]):[factor.label]
    for(const label of names)assert(text.includes(label),'Missing comfort factor '+label)
   }
   await tap('#modal header [data-a=close]')
   return Number(value)
  }
  async function resume(name){
   await page.reload()
   await checkName(name)
  }
  async function rename(value){
   await tap('#camperName')
   await el('#renamePlayer #newPlayerName').fill(value)
   await tap('#renamePlayer button[type=submit]')
   await el('#renamePlayer').waitFor({state:'hidden'})
   await checkName(value)
  }
  await page.goto(url)
  await page.waitForFunction(()=>typeof world!=='undefined'&&world&&document.fonts.status==='loaded')
  await visible('#playerName')
  const input=el('#playerName'),name='森のキャンパー青葉つばさ'
  assert.equal(name.length,12)
  assert(!(await input.evaluate(node=>node.required)))
  await input.fill(name+'吉')
  await tap('#wardrobe [data-save]')
  await page.uncheck('#publicStart')
  for(const i of [2,0]){
   const country='.biomes [data-a=place][data-i="'+i+'"]'
   await tap(country)
   assert.equal(await el(country).getAttribute('aria-pressed'),'true')
   assert.equal(await input.inputValue(),name)
  }
  await tap('[data-a=go]')
  await el('#fieldSeed').fill('0')
  await tap('#applySeed')
  await page.waitForFunction(()=>Field.seed===0)
  await tap('#easySite')
  await tap('#landHere')
  await finishWatch(page)
  await checkName(name)
  const before=await comfort()
  await resume(name)
  assert.equal(await comfort(),before)

  // Supply the planks and mark earlier lessons complete. Use the actual
  // editor to test that preview, cancel and save have distinct effects.
  await page.evaluate(()=>{
   Tempo.set(0)
   s.lumber=8
   Object.assign(s.guide,{logs:true,raw:true,water:true,fire:true})
   hud()
  })
  const start=await page.evaluate(()=>CampClock.minutes(s))
  for(const action of ['cancel','save']){
   await tap('#firstCamp .lesson')
   await tap('#modal [data-make=lesson]')
   assert.match(await el('#designer [data-edit=save] small').innerText(),/50分/)
   assert(await page.evaluate(()=>!Game.equipped(s,'chair')&&!Game.equipped(s,'desk')))
   await tap('#designer [data-edit='+action+']')
   if(action==='cancel'){
    await tap('#designer [data-edit=leave]')
    await page.locator('#modal [data-a=close]').first().click()
    assert.equal(await page.evaluate(()=>CampClock.minutes(s)),start)
    assert.equal(await comfort(),before)
   }else{
    assert.equal(await page.evaluate(()=>Journey.current?.action),'maintain')
    await finishWatch(page)
    assert.equal(await page.evaluate(()=>CampClock.minutes(s)),start+50)
   }
  }
  assert(await page.evaluate(()=>Game.equipped(s,'chair')&&Game.equipped(s,'desk')))
  const after=await comfort()
  const dining=await page.evaluate(()=>Game.comfort(s).factors.find(f=>f.label==='食卓'))
  assert.equal(dining.points,15,'A chair and a table facing each other earn all 15 base dining points')
  assert(after>=before+dining.points,'Total also includes any new fulfilment and assets')
  await rename('')
  await rename('夏の小川')
  await resume('夏の小川')
  assert.equal(await comfort(),after)
  assert.deepEqual(errors,[])
  console.log('Name, 12-character limit, fallback, rename, resume and furniture comfort verified',{before,after})
 }finally{await browser.close()}
})()
