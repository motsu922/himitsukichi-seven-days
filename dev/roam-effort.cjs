'use strict'
// Isolated profile, live movement and HUD. Cross one walking threshold in
// the clearing, without holding a movement key down for a full 100 m.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const mobile=!!process.env.YAEI_WEBKIT
const {chromium,webkit}=require(mobile?'playwright-core':'playwright')
;(async()=>{
 const b=await (mobile?webkit.launch():chromium.launch({
  ...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),args:['--enable-unsafe-swiftshader']
 }))
 try{
  const p=await b.newPage({locale:'ja-JP',viewport:{width:390,height:844},isMobile:mobile,hasTouch:true,serviceWorkers:'block'})
  const errors=[]
  p.setDefaultTimeout(18000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  await p.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin!=='https://yaei.invalid'||!/^\/(assets\/)?[\w.-]+$/.test(u.pathname))return r.abort()
   const file=path.join(__dirname,'..',u.pathname)
   return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.abort()
  })
  await p.addInitScript(()=>{
   for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true'}))localStorage.setItem(k,v)
  })
  await p.goto('https://yaei.invalid/index.html')
  await p.waitForSelector('[data-a=go]')
  const next=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  const read=()=>p.evaluate(()=>[s.hp,s.walkRemainder,s.end])
  const saved=()=>p.evaluate(()=>{const data=JSON.parse(localStorage.getItem(key));return [data.hp,data.walkRemainder,data.end]})
  await p.evaluate(()=>{
   Field.configure(41306);area=0;begin(false,Field.survey(0,210,0))
   Object.assign(s,{hp:70,walkRemainder:99.9,eventSeed:1})
   hud();save();Tempo.set(0)
   const original=CampPhotos
   try{CampPhotos=w=>w;window.rig=world.postcard()}finally{CampPhotos=original}
   world.explore()
  })
  await p.waitForSelector('#roam')
  await p.keyboard.down('a');await next()
  assert.deepEqual(await read(),[70,99.9,''],'Pause')
  await p.keyboard.up('a')
  await p.evaluate(()=>{Tempo.set(1);document.querySelector('#pov').click()})
  await next()
  assert.deepEqual(await read(),[70,99.9,''],'Changing camera')
  await p.keyboard.down('a')
  await p.waitForFunction(()=>s.hp===69)
  await p.keyboard.up('a')
  await next()
  const balance=await read()
  assert(balance[1]>=0&&balance[1]<10,'Only actual walk distance counted')
  assert.equal(await p.locator('#walkHP').innerText(),'69')
  assert(await p.locator('#walkHP').isVisible())
  assert(await p.locator('#ui .status').isHidden(),'Roaming uses the compact heart, not a second panel over the controls')
  for(const selector of ['#wildCamera','#guide','#back']){
   assert(await p.locator(selector).evaluate(el=>{
    const r=el.getBoundingClientRect()
    return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
   }),selector+' remains tappable')
  }
  const hp=p.locator('#ui .status .miniBars .bar').first()
  assert.equal((await hp.locator('b').textContent()).trim(),'69')
  assert.equal(await hp.locator('i').evaluate(el=>el.style.width),'69%')
  assert.match(await p.locator('#ui .foldLine').textContent(),/\b69\b/)
  assert.equal((await saved())[0],69)
  if(process.env.YAEI_CAPTURE)await p.screenshot({path:'dev/roam-effort.jpg',quality:91})
  await p.evaluate(()=>{
   document.querySelector('#guide').click()
   document.querySelector('#return').click()
   document.querySelector('#guideClose').click()
  })
  await next()
  assert.deepEqual(await read(),balance,'Return shortcut')
  await p.keyboard.press('Escape')
  assert.deepEqual(await saved(),balance,'Fraction saved on exit')
  await p.evaluate(()=>{
   const base=window.host=structuredClone(s)
   base.hp=60;base.walkRemainder=99.99
   document.body.className='play visiting'
   world.visit(base,()=>{document.body.className='play';hud()})
  })
  await next()
  const origin=await p.evaluate(()=>rig.actor.root.position.x)
  assert.equal(await p.locator('#walkHP').count(),0)
  await p.keyboard.down('a')
  await p.waitForFunction(x=>Math.abs(rig.actor.root.position.x-x)>.15,origin)
  await p.keyboard.up('a')
  await p.keyboard.press('Escape')
  assert.deepEqual(await read(),balance,'Visiting a camp')
  assert.deepEqual(await p.evaluate(()=>[host.hp,host.walkRemainder]),[60,99.99])
  await p.evaluate(()=>{s.hp=2;s.walkRemainder=99.95;hud();world.explore()})
  await p.waitForSelector('#roam')
  await p.keyboard.down('Shift')
  await p.keyboard.down('a')
  await p.waitForSelector('#roam',{state:'detached'})
  await p.keyboard.up('a')
  await p.keyboard.up('Shift')
  const tired=await read()
  assert.equal(tired[0],1)
  assert.equal(tired[2],'')
  assert.deepEqual(await saved(),tired)
  await p.evaluate(()=>world.explore())
  await p.waitForSelector('#roam',{state:'detached'})
  assert.deepEqual(await read(),tired)
  assert.deepEqual(errors,[])
  console.log('Free exploration: movement, pause, HUD, save, teleport, visit and low-health return passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
