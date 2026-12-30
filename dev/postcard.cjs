const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1366,height:850}}),errors=[]
  p.setDefaultTimeout(35000)
  p.on('pageerror',e=>errors.push(e.message))
  // Exercise the file and invite payload without contacting a share target.
  await p.context().route(/^https?:\/\/(?:www\.)?(?:x|twitter)\.com\//,r=>r.abort())
  await p.addInitScript(()=>{
   Object.defineProperties(navigator,{
    canShare:{value:data=>data.files[0].type==='image/jpeg',configurable:true},
    share:{value:async data=>{window.payload=data;throw Error('mock share unavailable')}},
    clipboard:{value:{writeText:async()=>{throw Error('mock clipboard unavailable')}}}
   })
  })
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await p.evaluate(()=>{
   begin(false,Field.survey(0,210,0))
   Object.assign(s,{turn:8,built:[0,1,2,3,4,5],pit:[1,2],wood:12,heat:true,playerName:'雪原の空⛺'})
   s.layout=Layout.initial(s)
   hud()
  })
  const open=async()=>{
   await require('./nav.cjs')(p,'shareCamp')
   await p.click('[data-a=shareCamp]:visible')
   await p.waitForFunction(()=>document.querySelector('#campShare [role=status]')?.textContent!=='招待を準備中…')
   assert(await p.isVisible('#campShare [data-post=save]'),await p.textContent('#campShare'))
  }
  const close=async()=>{
   await p.click('#campShare .circle')
   await p.waitForSelector('#campShare',{state:'detached'})
  }
  await open()
  const toggle=p.locator('#campShare [data-visit=includeName]')
  const hostName=()=>p.evaluate(async()=>{
   const link=new URL(document.querySelector('#campShare [data-post=x]').href).searchParams.get('url')
   return (await VisitCode.decode(new URL(link).hash)).hostName
  })
  assert(!await toggle.isChecked())
  assert.equal(await hostName(),undefined)
  await p.screenshot({path:'dev/postcard-desktop.jpg',quality:90})
  await p.click('[data-post=native]')
  const payload=await p.evaluate(async()=>{
   const {files:[file],text}=window.payload,bmp=await createImageBitmap(file)
   const ctx=document.querySelector('#campShare canvas').getContext('2d')
   const pixels=x=>new Set(new Uint32Array(ctx.getImageData(x,126,560,590).data.buffer)).size
   return [bmp.width,bmp.height,file.type,text.includes('#visit='),pixels(120)>800,pixels(1420)>800]
  })
  assert.deepEqual(payload,[2140,1160,'image/jpeg',true,true,true])
  assert.match(await p.getAttribute('[data-post=x]','href'),/^https:\/\/twitter\.com\/intent\/tweet\?/)
  const save=p.waitForEvent('download')
  await p.click('[data-post=save]')
  const photo=await save
  assert.equal(photo.suggestedFilename(),'YAEI-day3.jpg')
  await photo.saveAs('dev/postcard-photo.jpg')
  await p.click('[data-post=copy]')
  await p.waitForSelector('#campShare textarea')
  assert.match(await p.inputValue('#campShare textarea'),/#visit=/)
  await toggle.check()
  await p.waitForFunction(()=>!document.querySelector('#campShare [data-visit=includeName]').disabled)
  assert.equal(await hostName(),'雪原の空⛺')
  await p.click('[data-post=native]')
  assert.equal(await p.evaluate(async()=>(await VisitCode.decode(new URL(payload.text.split('\n').at(-1)).hash)).hostName),'雪原の空⛺')
  await p.click('[data-post=copy]')
  await p.waitForSelector('#campShare textarea')
  await toggle.uncheck()
  assert.equal(await hostName(),undefined)
  assert.equal(await p.inputValue('#campShare textarea'),'')
  await toggle.check()
  await close()
  await p.setViewportSize({width:390,height:844})
  await p.evaluate(()=>Object.defineProperty(navigator,'canShare',{value:undefined})&&true)
  await open()
  assert(!await toggle.isChecked())
  assert.equal(await hostName(),undefined)
  await p.screenshot({path:'dev/postcard-mobile.jpg',quality:90})
  assert(await p.locator('#campShare').evaluate(el=>el.scrollWidth<=el.clientWidth))
  assert(!await p.isVisible('[data-post=native]'))
  await close()
  await p.evaluate(()=>{Visits.shareLink=async()=>'https://example.invalid/#visit='+'a'.repeat(3100)})
  await open()
  assert(!await p.isVisible('[data-post=x]'))
  assert(!await p.isDisabled('[data-post=copy]'))
  await close()
  await p.evaluate(()=>{Visits.shareLink=async()=>{throw Error('mock encoding failure')}})
  await open()
  assert(await p.isDisabled('[data-post=copy]'))
  await close()
  assert.deepEqual(errors,[])
  console.log('Postcard JPEG, invite, desktop/mobile sharing and failure paths passed')
 }finally{await browser.close()}
})()
