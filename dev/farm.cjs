// Check seed gifts, the first garden plot bonus and crops in isolated profiles.
// Serve current sources in Playwright by default. Never open a share destination.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const url=process.argv[2]||'https://yaei.invalid/index.html'
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 const errors=[]
 async function camp(x,width,height){
  const ctx=await browser.newContext({viewport:{width,height},locale:'ja-JP',reducedMotion:'reduce',serviceWorkers:'block'})
  const page=await ctx.newPage()
  page.setDefaultTimeout(25000)
  if(!process.argv[2])await page.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin!=='https://yaei.invalid'||!/^\/(assets\/)?[\w.-]+$/.test(u.pathname))return r.abort()
   const file=path.join(__dirname,'..',u.pathname)
   return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.abort()
  })
  await page.addInitScript(()=>{
   localStorage.setItem('campAutonomy','false')
   localStorage.setItem('yaei.echoShare','0')
   localStorage.setItem('yaei.intro','done')
  })
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,220))})
  await page.goto(url)
  await page.evaluate(x=>{Tempo.set(0);begin(false,Field.survey(0,x,0))},x)
  return page
 }
 // The speed control resumes at 1x on reload. Keep both saves still between actions.
 async function reload(page){
  await page.reload()
  await page.locator('body.play #campDock').waitFor()
  await page.evaluate(()=>Tempo.set(0))
 }
 async function nextPeriod(page){
  // A rest lasts 45 minutes. Let the idle clock run up to that last rest,
  // then cross the boundary with an ordinary action so crops grow exactly once.
  assert(await page.evaluate(()=>{
   const op=s.turn%4===3?'sleep':'rest'
   const wait=CampClock.remaining(s)-Game.timing(s,op,0).minutes
   if(wait>0)CampClock.advance(s,wait)
   return perform(op,0)
  }),'rest or sleep to the next period')
  await require('./finish-watch.cjs')(page)
 }
 const seedCount=page=>page.evaluate(()=>s.seeds?.[2]||0)
 const seedTotal=page=>page.evaluate(()=>Object.values(s.seeds||{}).reduce((n,v)=>n+v,0))
 const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem(key)))
 const snap=(page,label)=>process.env.FARM_CAPTURES&&page.screenshot({path:path.join(process.env.FARM_CAPTURES,'farm-'+label+'.jpg'),quality:92})
 const field=page=>page.evaluate(()=>{
  const plots=(s.layout||[]).filter(p=>p.type==='farm')
  return {count:plots.length,crop:plots[0]?.crop,growth:plots[0]?.growth,wet:plots[0]?.wet,food:s.food[2],turn:s.turn}
 })
 async function farm(page,command,success=true){
  const ok=await page.evaluate(command=>perform('farm',command),command)
  assert.equal(ok,success,'farm '+command)
  if(ok)await require('./finish-watch.cjs')(page,true)
 }
 async function visit(page,link,expected){
  await require('./nav.cjs')(page,'journal')
  await page.locator('[data-a=journal]:visible').first().click()
  await page.locator('#modal [data-a=visits]').click()
  await page.locator('#visitCode').fill(link)
  await page.locator('#visits .visitPreview').waitFor()
  await page.locator('[data-visit=visit]').click()
  await page.locator('body.visiting #back').waitFor()
  const receive=page.locator('#acceptSeeds')
  await receive.waitFor()
  assert((await receive.innerText()).includes(expected))
  if(expected==='種いもをもらう'){
   assert(await receive.isEnabled())
   await snap(page,'gift')
   await receive.click()
   assert((await receive.innerText()).includes('受取済み'))
  }
  assert(await receive.isDisabled())
  await page.locator('#back').click()
  await page.locator('#roam').waitFor({state:'detached'})
  await page.locator('body.play:not(.visiting)').waitFor({state:'attached'})
 }
 async function farmMenu(page,action){
  await require('./nav.cjs')(page,'farmMenu')
  await page.locator('[data-a=farmMenu]:visible').first().click()
  const panel=page.locator('#farmMenu')
  await panel.waitFor()
  assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'farm menu overflows horizontally')
  const button=panel.locator('[data-farm="'+action+'"]')
  assert(await button.isEnabled(),'farm menu should allow '+action)
  assert(await button.evaluate(el=>{
   const art=el.querySelector('svg.campIcon')
   if(!art||art.dataset.icon==='help'||!art.getBoundingClientRect().width)return false
   const colors=[...art.querySelectorAll('*')].flatMap(n=>[getComputedStyle(n).stroke,getComputedStyle(n).fill])
   return new Set(colors.filter(c=>c!=='none')).size>=2
  }),'missing color illustration for '+action)
  await snap(page,action.split(':')[0])
  await page.keyboard.press('Escape')
  await panel.waitFor({state:'hidden'})
 }
 try{
  const owner=await camp(210,1280,800)
  const guest=await camp(109,390,844)
  assert.notEqual(owner.context(),guest.context())
  assert.equal(await seedCount(owner),0)
  assert.equal(await seedCount(guest),0)
  assert.equal(await seedTotal(guest),0)
  await owner.evaluate(()=>{s.food[2]=4;save();hud()})
  await farm(owner,'gift:2')
  assert.equal(await seedCount(owner),0,'preparing a gift must not generate seeds for the owner')
  const link=await owner.evaluate(()=>Visits.shareLink(s))
  assert.match(new URL(link).hash,/^#visit=[\w-]+$/)
  const original=await saved(owner)
  assert.equal(original.food[2],0,'gift must cost four potatoes')
  assert.equal((await saved(guest)).site.x,109)

  await visit(guest,link,'種いもをもらう')
  assert.equal(await seedCount(guest),1)
  const received=await saved(guest)
  assert.equal(received.site.x,109)
  assert.equal(received.seeds[2],1)
  assert.equal(received.food[2],0)
  assert.deepEqual(await saved(owner),original)
  await reload(guest)
  await visit(guest,link,'受取済み')
  assert.equal(await seedCount(guest),1,'same invitation redeemed twice')
  await visit(owner,link,'自分の贈り物')
  assert.equal(await seedCount(owner),0,'owner accepted their own gift')
  console.log('Isolated visitor received one seed, replay and sender blocked')

  // Start at a nearby river so fetching water doesn't spend a dry daylight slot.
  assert(await guest.evaluate(()=>s.turn===0&&!Skills.raining(s)))
  // Tilling needs the stone hoe and wood for the frame.
  assert(await guest.evaluate(()=>!!Farm.reason(s,'till')))
  await guest.evaluate(()=>{s.bag.push(Farm.hoe);s.wood=Math.max(s.wood,10);save()})
  await farmMenu(guest,'till')
  assert(await guest.evaluate(()=>perform('fetch',0)),'collect raw water at nearby river')
  await require('./finish-watch.cjs')(guest)
  assert.equal((await field(guest)).turn,0)
  await farm(guest,'till')
  assert.equal((await field(guest)).count,1)
  const firstPlot=await saved(guest)
  const bonus=firstPlot.blessing
  assert(Number.isInteger(bonus)&&await guest.evaluate(id=>Object.hasOwn(Farm.names,id),bonus),'expected a valid first seed')
  assert.equal(await seedTotal(guest),2)
  assert.equal(firstPlot.seeds[bonus],bonus===2?2:1)
  assert.equal(firstPlot.seeds[2],bonus===2?2:1)
  console.log('First till bonus',bonus)
  await farmMenu(guest,'sow:0:2')
  await farm(guest,'sow:0:2')
  assert.equal(await seedTotal(guest),1)
  assert.equal((await saved(guest)).seeds[bonus],1)
  const planted=await field(guest)
  assert.equal(planted.crop,2)
  assert.equal(planted.growth,0)
  await farm(guest,'harvest:0',false)
  await farmMenu(guest,'water:0')
  for(let i=1;i<=3;i++){
   const raw=await guest.evaluate(()=>s.raw)
   await farm(guest,'water:0')
   assert.equal(await guest.evaluate(()=>s.raw),raw-1,'watering should consume one litre')
   const before=await field(guest)
   assert(before.wet)
   await nextPeriod(guest)
   const after=await field(guest)
   assert.equal(after.turn,before.turn+1)
   assert.equal(after.growth,i)
   assert.equal(after.wet,false)
  }
  await farmMenu(guest,'harvest:0')
  await farm(guest,'harvest:0')
  const harvested=await field(guest)
  assert.equal(harvested.food,6)
  assert.equal(harvested.crop,0)
  assert.equal(harvested.growth,0)
  assert.equal((await saved(guest)).food[2],6)
  assert.equal(await seedTotal(guest),1)
  await farm(guest,'harvest:0',false)
  await farm(guest,'sow:0:'+(bonus===2?1:2),false)
  assert.equal((await field(guest)).food,6)
  await reload(guest)
  // Day one ends with the harvest. New plots need daylight.
  assert.equal((await field(guest)).turn,3)
  await nextPeriod(guest)
  await farm(guest,'till')
  assert.equal((await field(guest)).count,2)
  // Day two starts dry and turns rainy at noon.
  await nextPeriod(guest)
  const secondPlot=await saved(guest)
  assert.equal(secondPlot.blessing,bonus)
  assert.equal(secondPlot.seeds[bonus],1)
  assert.equal(await seedTotal(guest),1,'second plot must not grant another seed')
  // Day two's rain postpones planting without losing the first-plot seed.
  assert(await guest.evaluate(()=>Skills.raining(s)))
  await farm(guest,'sow:1:'+bonus,false)
  assert.deepEqual(await saved(guest),secondPlot)
  assert.equal(await seedTotal(guest),1)
  assert.equal(await seedCount(owner),0)
  assert.deepEqual(errors,[])
  console.log('Passed seed exchange, first plot bonus, watering, growth, harvest and second plot')
 }finally{await browser.close()}
})()
