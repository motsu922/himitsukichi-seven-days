'use strict'
const assert=require('node:assert/strict'),mobile=!!process.env.YAEI_WEBKIT
const {chromium,webkit}=require(mobile?'playwright-core':'playwright')
;(async()=>{
 const b=await (mobile?webkit.launch():chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']}))
 try{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'ja-JP',serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  p.setDefaultTimeout(24000)
  const tap=async q=>p.locator(q).first().tap()
  const shot=async name=>{await p.waitForTimeout(300);await p.screenshot({path:'dev/157-'+name+'.jpg',quality:92})}
  const close=async()=>tap('#modal header [data-a=close]')
  await p.addInitScript(()=>{for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.yp.guide.v1':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(k,v)})
  await p.goto(process.argv[2])
  await p.waitForSelector('#playerName')
  await p.evaluate(()=>{
   Tempo.set(0);Field.configure(0);area=0;begin(false,Field.survey(0,397,130));closeMenu()
   Object.assign(s,{turn:40,clockMinutes:120,eventSeed:2,water:5,raw:8,wood:40,full:80,stress:25,pit:[1,2],serial:3,built:[],layout:[{type:'campChair',x:0,z:0,r:0},{type:'table',x:0,z:1,r:0}],spotId:0,makeNews:true})
   s.food[1]=3;s.layout=Layout.initial(s);save();hud()
  })

  await p.evaluate(()=>{
   window.pops=0
   if(window.AudioBufferSourceNode){
    const proto=AudioBufferSourceNode.prototype,play=proto.start
    proto.start=function(...args){
     if(this.buffer&&Math.abs(this.buffer.duration-.18)<.0001)window.pops++
     return play.apply(this,args)
    }
   }
   window.earn=(op,key,rate)=>{
    const before=structuredClone(s),stage={}
    CampScore.record(s,s.turn,op,0,key?{key}:null,{rate})
    const original=JSON.stringify(s)
    ScoreUI.after(before,s,op,stage)
    ScoreUI.after(before,s,op,stage)
    if(original!==JSON.stringify(s))throw Error('animation changed ledger')
    return [document.querySelector('#joyPop')?.dataset.tier,document.querySelector('.ypBurst')?.childElementCount,document.querySelector('#joyPop b')?.textContent,CampScore.today(s).score,window.pops]
   }
  })
  await p.waitForTimeout(2200)
  const small=await p.evaluate(()=>earn('fetch',null,60))
  console.log('small',small)
  assert.equal(small[0],'0');assert.equal(small[4],0)
  assert.equal(small[2],'＋'+small[3]+' YP')
  await shot('small')
  const settle=async()=>p.waitForFunction(()=>!document.querySelector('.ypFlight,.ypBurst,#lifeBar.ypRolling'))
  await settle()
  await p.evaluate(()=>document.querySelector('#joyPop')?.remove())
  assert.equal(await p.evaluate(()=>earn('fetch',null,60)[0]),undefined)
  const audio=await p.evaluate(()=>!!window.AudioBufferSourceNode)
  assert(mobile||audio)
  if(audio){
   await tap('#soundToggle')
   await p.waitForFunction(()=>!muted&&forestContext?.state==='running')
  }
  const big=await p.evaluate(()=>earn('spa','sauna',100))
  console.log('big',big)
  assert.equal(big[0],'4');assert.equal(big[2],'＋80 YP')
  assert.equal(big[4],audio?3:0);assert(big[1]>small[1])
  assert.equal(await p.locator('#joyPop').getAttribute('data-dream'),'sauna')
  await shot('happy')
  assert(await p.locator('#joyPop').evaluate(e=>{const a=e.querySelector('span').getBoundingClientRect(),b=e.querySelector('b').getBoundingClientRect();return a.right<b.left&&Math.abs(a.top-b.top)<8&&e.offsetHeight<80}))
  await p.waitForFunction(()=>document.querySelector('.ypFlight')?.textContent==='＋80')
  await p.screenshot({path:'dev/156-flight.jpg',quality:90})
  await settle()
  assert.equal(await p.locator('#lifeBar strong').innerText(),String(big[3]))
  if(audio)await tap('#soundToggle')
  await p.emulateMedia({reducedMotion:'reduce'})
  assert.equal(await p.evaluate(()=>earn('wash',null,80)[4]),big[4])
  assert.equal(await p.locator('.ypBurst,.ypFlight').count(),0)
  assert.equal(await p.locator('#lifeBar strong').innerText(),String(await p.evaluate(()=>CampScore.today(s).score)))
  // Replay a fixed award at the four visible clock boundaries. Changing the
  // clock later must not recolour the already displayed notification.
  const paints=new Set()
  for(const [slot,period] of ['morning','day','evening','night'].entries()){
   await p.evaluate(n=>{
    s.turn=40+n;s.clockMinutes=0;delete s.joys;hud();CampClock.reset()
    earn('spa','sauna',100)
   },slot)
   const banner=p.locator('#joyPop')
   assert.equal(await banner.getAttribute('data-period'),period)
   const paint=await banner.evaluate(b=>getComputedStyle(b).backgroundImage)
   assert.equal(paint.includes('rgba(18, 35, 68,'),period==='night')
   assert.match(paint,/rgba\(\d+, \d+, \d+, 0\.[67]/)
   assert.equal(await banner.locator('b').evaluate(e=>getComputedStyle(e).opacity),'1')
   paints.add(paint)
   await shot(period)
   await p.evaluate(()=>earn('fetch',null,60))
   assert.equal(await banner.getAttribute('data-period'),period)
   assert.equal(await banner.getAttribute('data-dream'),null)
   assert.match(await banner.evaluate(e=>getComputedStyle(e).backgroundImage),/rgba\(\d+, \d+, \d+, 0\.[67]/)
  }
  assert.equal(paints.size,4)
  assert.deepEqual(errors,[])
  console.log('YP feedback, one burst, scaled audio, reduced motion, repeat, ledger OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
