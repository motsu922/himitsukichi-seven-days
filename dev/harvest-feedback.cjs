// Exercise the live expedition clock and the decoded sound bank in a local browser.
'use strict'
const fs=require('node:fs'),path=require('node:path')
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,locale:'ja-JP',serviceWorkers:'block'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',route=>{
   const u=new URL(route.request().url())
   if(u.origin!=='https://yaei.invalid'||!/^\/(assets\/)?[\w.-]+$/.test(u.pathname))return route.abort()
   const file=path.join(__dirname,'..',u.pathname)
   return fs.existsSync(file)&&fs.statSync(file).isFile()?route.fulfill({path:file}):route.abort()
  })
  await page.addInitScript(()=>{
   for(const [key,value] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true'}))localStorage.setItem(key,value)
  })
  await page.goto('https://yaei.invalid/index.html')
  await page.waitForSelector('[data-a=go]')
  const materials=await page.evaluate(()=>{
   Field.configure(0)
   begin(false,Field.survey(0,211,0));s.eventSeed=1;Tempo.set(1)
   s.wood=21;s.stones=[1,2];s.stone=2;s.serial=3;hud()
   const results=[]
   for(const [job,index] of [['mixed',0],['wood',2]]){
    if(!perform(job,index))throw Error('Could not start '+job)
    const {stage,before}=Journey.current
    const expected=[s.wood-before.wood,s.stone-before.stone].filter(n=>n>0)
    const received=[],deck=document.querySelector('.watchDeck')
    // A later detour can change the inventory before the reserved pickup.
    s.wood+=2
    for(let t=0;t<stage.duration;t+=.24){
     stage.frame(t)
     const card=deck.querySelector('.harvestReceipt')
     if(!card)continue
     const r=card.getBoundingClientRect()
     if(r.left<0||r.right>innerWidth||r.bottom>deck.getBoundingClientRect().top||
       getComputedStyle(card).pointerEvents!=='none'||!card.querySelector('svg'))throw Error('Pickup obstructs controls')
     received.push(Number(card.textContent))
     card.remove()
     stage.frame(t)
     if(deck.querySelector('.harvestReceipt'))throw Error('Repeated a pickup on the same frame')
    }
    results.push({received,expected})
    Journey.current.advance(stage.duration)
   }
   return results
  })
  assert.equal(materials[0].expected.length,2)
  assert(materials[1].expected[0]>=9)
  for(const {received,expected} of materials)assert.deepEqual(received,expected)
  await page.locator('#soundToggle').click()
  assert(await page.evaluate(()=>CampAudio.ready))
  await page.waitForFunction(()=>forestContext.state==='running')
  const find=await page.evaluate(()=>{
   // A real first-trip TV discovery. Keep the game's inventory and random draws.
   const start=()=>{
    Field.configure(0);begin(false,Field.survey(0,380,1));s.eventSeed=1;hud()
    if(!perform('get',0)||s.lastFind!=='tv')throw Error('Expected TV on berry outing')
    return Journey.current
   }
   const postcard=CampPhotos
   let rig
   try{CampPhotos=env=>env;rig=world.postcard()}finally{CampPhotos=postcard}
   const calls=[],samples=[],cue=CampAudio.cue,proto=AudioBufferSourceNode.prototype,play=proto.start
   let active
   CampAudio.cue=(name,...args)=>{
    if(rig.geo.recoveredItem?.visible)calls.push(name)
    active=name
    try{return cue(name,...args)}finally{active=null}
   }
   proto.start=function(...args){
    if(active==='find')samples.push(args[1])
    return play.apply(this,args)
   }
   const {stage,before}=start(),haul=s.food.map((n,i)=>n-before.food[i]).filter(n=>n>0)
   const item=rig.geo.recoveredItem
   if(item.visible)throw Error('Find spoiled at departure')
   let receipt,high=-Infinity,low=Infinity
   for(let t=0;t<stage.duration;t+=.23){
    // Fast stepping must not fill the sound mixer with unfinished footfalls.
    CampAudio.quiet()
    stage.frame(t);stage.frame(t)
    const card=document.querySelector('.harvestReceipt')
    if(card)receipt=Array.from(card.querySelectorAll('b'),b=>Number(b.textContent))
    if(!item.visible)continue
    if(card||document.querySelector('#findReveal[open]'))throw Error('Pickup overlaps the discovery')
    high=Math.max(high,item.position.y);low=Math.min(low,item.position.y)
   }
   const playing=samples.length
   Tempo.set(0);CampAudio.cue('find');Tempo.set(1)
   setCampMuted(true);CampAudio.cue('find')
   Journey.current.advance(stage.duration)
   CampAudio.cue=cue;proto.start=play
   return {receipt,haul,calls,playing,samples:samples.length,lift:high-low,disposed:!rig.geo.recoveredItem}
  })
  assert.deepEqual(find.receipt,find.haul)
  assert.deepEqual(find.calls,['rustle','find'])
  assert(find.lift>.35&&find.disposed)
  assert.equal(find.playing,2)
  assert.equal(find.samples,find.playing,'Paused or muted cues played')
  await page.setViewportSize({width:844,height:390})
  await page.emulateMedia({reducedMotion:'reduce'})
  const close=page.locator('#findReveal[open] .revealClose')
  await close.waitFor()
  assert(await close.evaluate(el=>{
   const r=el.getBoundingClientRect()
   return r.bottom<=innerHeight-21&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  }),'Discovery cannot be closed without scrolling')
  await close.tap()
  assert.deepEqual(errors,[])
  console.log('Mixed haul, extra timber, food, discovery timing, sound, mute and landscape controls passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
