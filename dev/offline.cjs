'use strict'
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'..'),project='/himitsukichi-seven-days/'
const mime={html:'text/html',css:'text/css',js:'text/javascript',webmanifest:'application/manifest+json',
 jpg:'image/jpeg',webp:'image/webp',png:'image/png',ttf:'font/ttf',wav:'audio/wav'}
let revision=1,disconnected=false
// Emulate both Firebase Hosting and a GitHub Pages project on localhost.
const server=http.createServer((req,res)=>{
 if(disconnected){req.socket.destroy();return}
 const pathname=new URL(req.url,'http://localhost').pathname
 const name=pathname.slice(pathname.startsWith(project)?project.length:1)||'index.html'
 if(name==='__/auth/handler'||name==='api/profile'){res.end('online only');return}
 const file=path.join(root,name)
 if(!/^(?:assets\/)?[\w.-]+\.(?:css|js|html|webmanifest|jpg|png|webp|ttf|wav)$/.test(name)||!fs.existsSync(file)){
  res.writeHead(404);res.end();return
 }
 let data=fs.readFileSync(file)
 if(name==='index.html'&&revision===2){
  const text=data.toString().replace(/src="ui\.js(?:\?[^"]*)?"/,'src="ui.js?v=test-update"')
  data=Buffer.from(text.replace('</head>','<meta name="updated" content="yes"></head>'))
 }
 res.writeHead(200,{'Content-Type':mime[name.split('.').at(-1)],'Content-Length':data.length,'Cache-Control':'max-age=86400'})
 res.end(data)
})

async function check(browser,url,local){
 const context=await browser.newContext({serviceWorkers:'allow'}),errors=[]
 const p=await context.newPage(),base=new URL('./',url).href
 try{
  p.setDefaultTimeout(65000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   if(localStorage.getItem('campAutonomy')===null)localStorage.setItem('campAutonomy','false')
   localStorage.setItem('yaei.intro','done')
  })
  await p.goto(url)
  await p.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated')
  assert.equal(await p.evaluate(async()=>(await navigator.serviceWorker.ready).scope),base)
  const first=await p.evaluate(async()=>{
   const manifest=await (await fetch(document.querySelector('link[rel=manifest]').href)).json()
   return [manifest.display,new URL(manifest.start_url,location.href).href]
  })
  assert.deepEqual(first,['standalone',base])
  if(local)revision=2
  await p.reload()
  if(local){
   assert.equal(await p.locator('meta[name=updated]').count(),1,'Online reload should show the latest version')
   await p.evaluate(async()=>{
    const deadline=Date.now()+45000
    while(Date.now()<deadline){
     const page=await caches.match(new URL('index.html',location.href))
     if((await page?.text())?.includes('ui.js?v=test-update'))return
     await new Promise(done=>setTimeout(done,100))
    }
    throw Error('Updated offline copy was not ready')
   })
   await p.evaluate(async()=>{
    for(const url of ['__/auth/handler','api/profile','game.js?token=private','assets/app-icon-192.png?token=private'])await fetch(url)
   })
  }
  const stored=await p.evaluate(async()=>{
   const urls=[]
   for(const k of await caches.keys())for(const req of await (await caches.open(k)).keys())urls.push(req.url)
   return urls
  })
  assert(stored.every(u=>u.startsWith(base)&&!/(?:__\/auth|api\/|token=)/.test(u)))
  for(const name of ['manifest.webmanifest','assets/app-icon-180.png','assets/app-icon-192.png','assets/app-icon-512.png','assets/three.min.js','assets/rain.wav']){
   assert(stored.includes(base+name),'Missing offline '+name)
  }
  disconnected=true
  await context.setOffline(true)
  const response=await p.goto(base+'?build=offline-test')
  assert(response.ok()&&response.fromServiceWorker())
  const off=await p.evaluate(async()=>{
   const audio=await fetch('assets/rain.wav',{headers:{Range:'bytes=0-11'}})
   const chunk=new Uint8Array(await audio.arrayBuffer())
   Field.configure(0);begin(false,Field.survey(0,210,0))
   const loaded=world.thumbnail('stool').startsWith('data:image/')&&!!document.querySelector('body.play [data-group=collect]')
   return [loaded,audio.status,chunk.length,String.fromCharCode(...chunk.slice(0,4)),document.querySelectorAll('meta[name=updated]').length]
  })
  assert.deepEqual(off,[true,206,12,'RIFF',local?1:0])
  if(local){
   // Bypass the browser's ordinary HTTP cache to test only the worker.
   const result=await p.evaluate(()=>Promise.all([
    fetch('api/profile',{cache:'no-store'}),fetch('__/auth/handler',{cache:'no-store'}),
    fetch('game.js?token=private',{cache:'no-store'}),
    fetch(document.querySelector('script[src*="game.js?"]').src,{cache:'no-store',headers:{Authorization:'test'}})
   ].map(req=>req.then(()=>false,()=>true))))
   assert(result.every(Boolean),'Private or authenticated request reused a cached response')
  }
  // Leave the active camp and return through the cached app, still offline.
  // Keep the save and pagehide in one task so the live AI cannot drink first.
  await p.evaluate(()=>{
   if(!Tempo.auto)Tempo.toggleAuto()
   s.hydration=30;s.water=4;save()
   window.dispatchEvent(new PageTransitionEvent('pagehide'))
  })
  await p.addInitScript(()=>{
   localStorage.setItem('campAutonomy','true')
   const now=Date.now.bind(Date)
   Date.now=()=>now()+1806000
  })
  const cached=await p.reload()
  assert(cached.ok()&&cached.fromServiceWorker(),'Offline return must use the service worker')
  await p.locator('#ui [data-a=resume]').click()
  await p.locator('dialog[open]').first().waitFor({state:'visible'})
  const returned=await p.evaluate(()=>({hydration:s.hydration,water:s.water,offline:!navigator.onLine}))
  assert(returned.offline&&returned.hydration>30,'The camper should rehydrate while offline')
  assert.equal(returned.water,3,'Exactly one drink should be consumed during the absence')
  assert.deepEqual(errors,[])
  console.log('Offline 3D start, network-first update, audio and autonomous return OK',base,stored.length,'static files')
 }finally{disconnected=false;revision=1;await context.close()}
}
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  if(process.argv[2])await check(browser,process.argv[2],false)
  else{
   await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
   const origin='http://127.0.0.1:'+server.address().port
   for(const suffix of ['/',project])await check(browser,origin+suffix,true)
  }
 }finally{server.close();await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
