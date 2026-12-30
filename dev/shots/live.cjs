const {chromium,fs,out,say,log,snap,start}=require('./lib.cjs'),crypto=require('crypto')
const h=b=>crypto.createHash('sha256').update(b).digest('hex').slice(0,10)
;(async()=>{
 const sites=['https://yaei-wild-camp-922.web.app/','https://motsu922.github.io/himitsukichi-seven-days/']
 for(const site of sites){
  let bad=[]
  const html=await (await fetch(site+'index.html',{cache:'no-store'})).text()
  const files=[...new Set([...html.matchAll(/(?:src|href)="([\w./-]+\.(?:js|css))(?:\?[^"]*)?"/g)].map(m=>m[1]))]
  for(const f of files){const r=await fetch(site+f),b=Buffer.from(await r.arrayBuffer());if(!r.ok||h(b)!==h(fs.readFileSync(f)))bad.push(f+' '+r.status)}
  say(site+' '+files.length+' files, different: '+JSON.stringify(bad)+' camp-80: '+html.includes('make.js?v=camp-80'))
 }
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist']})
 const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,locale:'ja-JP',timezoneId:'Asia/Tokyo'}),p=await c.newPage();p.setDefaultTimeout(60000)
 p.on('pageerror',e=>say('PAGEERROR '+e.message));p.on('console',m=>{if(m.type()==='error')say('CONSOLE '+m.text().slice(0,200))})
 await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
 await p.goto(sites[0]);await p.waitForTimeout(6000);await snap(p,'live-1title')
 say(JSON.stringify(await start(p,{wood:12,lumber:6})));await p.waitForTimeout(1500)
 const hit=q=>p.evaluate(q=>[...document.querySelectorAll(q)].find(e=>e.offsetParent).click(),q)
 await hit('#campDock [data-group=build]');await p.waitForTimeout(800);await snap(p,'live-2shelf');await hit('#campShelf [data-a=makeMenu]');await p.waitForTimeout(1200);await hit('[data-make=pick][data-kind=table]');await p.waitForTimeout(500);await snap(p,'live-3make')
 await hit('[data-make=go]');await p.waitForTimeout(1500);await snap(p,'live-4place')
 await b.close();fs.writeFileSync(out+'/log-live.txt',log.join('\n'))
})().catch(e=>{say('CRASH '+e.stack);fs.writeFileSync(out+'/log-live.txt',log.join('\n'));process.exit(1)})
