'use strict'
// Each viewport starts in a separate mobile context. Tap through the browser,
// then send touch pointer sequences for gestures absent from Playwright's WebKit API.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const mobile=!!process.env.YAEI_WEBKIT
const {chromium,webkit}=require(mobile?'playwright-core':'playwright')

async function gesture(p,kind,box){
 const steps={
  drag:[['down',71,-1,1],['move',71,-.75,1],['move',71,-.5,1],['up',71,-.5,1]],
  pinch:[['down',71,-1,1],['down',72,1,-1],['move',71,-1.5,1.5],['move',72,1.5,-1.5],['up',72,1.5,-1.5],['move',71,-1.6,1.5],['up',71,-1.6,1.5]],
  pan:[['down',71,0,-2],['move',71,.5,-1.5],['move',71,1,-1],['up',71,1,-1]]
 }[kind]
 const events=steps.map(([name,id,x,z])=>({name,id,x:box.x+box.w/2+x*box.m,y:box.y+box.h/2+z*box.m}))
 if(!mobile){
  // Chromium can dispatch native touch gestures. CDP touchEnd lifts every finger.
  const c=await p.context().newCDPSession(p),points=new Map()
  try{
   for(const {name,id,x,y} of events){
    if(name==='up'){await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});break}
    points.set(id,{id,x,y})
    await c.send('Input.dispatchTouchEvent',{type:name==='down'?'touchStart':'touchMove',touchPoints:[...points.values()]})
   }
  }finally{await c.detach()}
  return
 }
 await p.evaluate(events=>{
  const plot=document.querySelector('#plot')
  // Synthetic pointers aren't in WebKit's active pointer list. Route their
  // events to the same element that asks the browser for pointer capture.
  const proto=Element.prototype,capture=proto.setPointerCapture,release=proto.releasePointerCapture,targets=new Map()
  proto.setPointerCapture=function(id){if(id===71||id===72)targets.set(id,this);else capture.call(this,id)}
  proto.releasePointerCapture=function(id){if(id===71||id===72)targets.delete(id);else release.call(this,id)}
  function send({name,id,x:clientX,y:clientY}){
   const target=targets.get(id)||document.elementFromPoint(clientX,clientY)
   if(name==='down'&&!plot.contains(target))throw Error('Touch intercepted by '+target?.outerHTML.slice(0,90))
   target.dispatchEvent(new PointerEvent('pointer'+name,{pointerId:id,pointerType:'touch',isPrimary:id===71,
    clientX,clientY,button:name==='move'?-1:0,buttons:name==='up'?0:1,bubbles:true,cancelable:true,composed:true}))
  }
  try{events.forEach(send)}finally{proto.setPointerCapture=capture;proto.releasePointerCapture=release}
 },events)
}

async function run(b,width,height){
 const p=await b.newPage({locale:'ja-JP',viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 p.setDefaultTimeout(30000)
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
 await p.evaluate(()=>{
  Field.configure(0);begin(false,Field.survey(0,210,0));Tempo.set(0)
  s.lumber=700;s.wood=400;s.stone=500
  s.layout=Layout.initial(s)
  Object.assign(s.layout.find(o=>o.type==='shelter'),{x:-3.5,z:-4.5})
  // Existing furniture can be off the coarse grid. Moving sideways must preserve z.
  s.layout.push({type:'table',x:-1,z:-.5,r:0},{type:'stool',x:-1,z:1.15,r:0},{type:'armchair',x:1.5,z:1,r:0})
  // Observe the actual plan sent to the renderer, including when deselected.
  const draw=world.editView
  world.editView=function(parts,...rest){
   window.draft=parts.map(({type,x,z,r})=>({type,x,z,r}))
   return draw.call(this,parts,...rest)
  }
  hud();startEditor()
 })
 const next=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
 const button=id=>p.locator('#designer [data-edit="'+id+'"]')
 const tap=async id=>{await button(id).tap({timeout:5000});await next()}
 const inspect=async()=>p.evaluate(()=>{
  const box=document.querySelector('#plot').getBoundingClientRect(),stage=document.querySelector('.buildStage').getBoundingClientRect()
  const visible=Math.min(stage.width,stage.height,box.width)
  return {x:box.x,y:box.y,w:box.width,h:box.height,diameter:visible*Layout.size/box.width,
   m:box.width/Layout.size,selected:!!document.querySelector('#buildMarks .footprint'),plan:window.draft}
 })
 const steady=(a,b)=>{
  for(const k of ['x','y','w','h'])assert.ok(Math.abs(a[k]-b[k])<=.5,'plot '+k+' changed '+a[k]+' → '+b[k])
 }
 const stool=async x=>{
  const {selected,plan}=await inspect()
  assert.ok(selected,'No selection marker')
  assert.deepEqual(plan.find(o=>o.type==='stool'),{type:'stool',x,z:1.15,r:0})
 }
 const pick=async box=>{
  await p.touchscreen.tap(box.x+box.w/2-box.m,box.y+box.h/2+box.m)
  await next()
  await stool(-1)
  steady(box,await inspect())
 }
 await next()
 const shelf=await p.evaluate(()=>{
  const box=e=>e.getBoundingClientRect()
  const tray=box(document.querySelector('.buildShelf')),finish=box(document.querySelector('.buildFinish'))
  const piles=box(document.querySelector('#pileToggles'))
  const cards=[...document.querySelectorAll('#buildItems button')]
  return {
   fits:finish.right<=innerWidth&&finish.bottom<=innerHeight&&tray.right-finish.right<16&&tray.bottom-finish.bottom<16,
   together:piles.right<=finish.left&&piles.bottom>finish.top&&piles.top<finish.bottom,
   sizes:cards.map(b=>[Math.round(box(b).width),Math.round(box(b).height)]),
   clipped:cards.filter(b=>b.scrollHeight>b.clientHeight+2||b.scrollWidth>b.clientWidth+2).map(b=>b.textContent)
  }
 })
 assert.ok(shelf.fits&&shelf.together,JSON.stringify(shelf))
 assert.ok(shelf.sizes.length&&shelf.sizes.every(([w,h])=>w>=84&&h>=(width>height?76:90)),JSON.stringify(shelf.sizes))
 assert.deepEqual(shelf.clipped,[])
 const start=await inspect()
 console.log(width+'×'+height,'initial span',start.diameter.toFixed(2)+' m')
 assert.ok(start.m>=60&&start.diameter<=8,'Expected at least 30 CSS pixels per 50 cm mobile grid square')
 assert.ok(!start.selected)
 await pick(start)
 await p.keyboard.press('ArrowRight');await next();await stool(-.5)
 await tap('undo');await stool(-1)
 for(const step of [.5,.25,.05]){
  if(step!==.5)await tap('snap')
  assert.equal((await button('snap').innerText()).replace(/\s/g,''),step*100+'cm')
  await tap('right');await stool(-1+step)
  await tap('undo');await stool(-1)
 }
 await tap('select')
 const cleared=await inspect()
 assert.ok(!cleared.selected)
 steady(start,cleared)
 await tap('fit')
 const fit=await inspect()
 assert.equal(await button('fit').innerText(),'100%')
 assert.ok(fit.diameter>=13.9&&fit.w<start.w,'Fit should show the entire plot')
 await tap('in')
 const zoom=await inspect()
 assert.ok(zoom.w>fit.w,'Zoom in should enlarge the plot')
 await pick(zoom)
 await gesture(p,'drag',zoom);await next();await stool(-.5)
 await tap('undo');await stool(-1)
 const before=await inspect()
 await gesture(p,'pinch',before);await next()
 const after=await inspect()
 assert.ok(after.w>before.w,'Pinch should enlarge the plot')
 assert.deepEqual(after.plan,start.plan,'Pinching over selected furniture moved an object')
 await gesture(p,'pan',after);await next()
 const pan=await inspect()
 assert.ok(Math.hypot(pan.x-after.x,pan.y-after.y)>10,'Touch drag in empty space should pan the plot')
 assert.deepEqual(pan.plan,start.plan,'Panning moved furniture')
 assert.deepEqual(errors,[])
 console.log('Tap, nudge, undo, clear, fit, zoom, drag, pinch and pan OK. Plot widths',...[start,fit,zoom,after].map(v=>Math.round(v.w)))
 await p.close()
}
;(async()=>{
 const b=await (mobile?webkit.launch():chromium.launch({
  ...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),args:['--enable-unsafe-swiftshader']
 }))
 try{
  for(const [w,h] of [[390,844],[375,667],[844,390],[320,568],[568,320]])await run(b,w,h)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
