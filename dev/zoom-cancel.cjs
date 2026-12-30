'use strict'
// Synthetic touch sequences on the real camera. No physical capture in a headless page.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const mobile=!!process.env.YAEI_WEBKIT
const {chromium,webkit}=require(mobile?'playwright-core':'playwright')
;(async()=>{
 const b=await (mobile?webkit.launch():chromium.launch({
  ...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),args:['--enable-unsafe-swiftshader']
 }))
 try{
  const p=await b.newPage({locale:'ja-JP',viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'})
  const errors=[]
  p.setDefaultTimeout(30000)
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
  await p.evaluate(()=>{
   Tempo.set(0);Field.configure(0);area=0;begin(false,Field.survey(0,210,0));world.reset()
  })
  const results=await p.evaluate(()=>{
   const c=Array.from(document.querySelectorAll('canvas')).find(c=>c.onpointercancel)
   const dist=()=>world.cameraState().dist
   const release=(type,id)=>{
    const point={pointerId:id,clientX:165,clientY:161,pointerType:'touch'}
    c.onpointerdown({...point,type:'pointerdown'})
    c['on'+type]({...point,type})
   }
   const initial=dist(),capture=c.setPointerCapture
   c.setPointerCapture=()=>{}
   c.dispatchEvent(new WheelEvent('wheel',{deltaY:-54,cancelable:true}))
   const zoom=dist()
   release('pointercancel',87);release('pointerup',88)
   const afterCancel=dist()
   release('lostpointercapture',89);release('pointerup',90)
   const afterLoss=dist()
   // Browsers send another lost-capture event after a clean release.
   c.onlostpointercapture({pointerId:90,type:'lostpointercapture'})
   release('pointerup',91)
   const afterDouble=dist()
   c.setPointerCapture=capture
   return {initial,zoom,afterCancel,afterLoss,afterDouble}
  })
  const {initial,zoom,afterCancel,afterLoss,afterDouble}=results
  assert.notEqual(zoom,initial);assert.equal(afterCancel,zoom);assert.equal(afterLoss,zoom)
  assert.equal(afterDouble,initial)
  assert.deepEqual(errors,[])
  console.log('Camera touch interruptions and double tap OK',results)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
