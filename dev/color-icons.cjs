// Exercise actual menu SVGs in an empty browser profile. Set YAEI_CAPTURE=1
// to save the phone views and the shared artwork sheet for inspection.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {chromium,webkit}=require('playwright-core')
const webkitMode=!!process.env.YAEI_WEBKIT
const capture=process.env.YAEI_CAPTURE
const root=path.resolve(__dirname,'..')
;(async()=>{
 const browser=await (webkitMode?webkit.launch():chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']}))
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},locale:'ja-JP',isMobile:true,hasTouch:true,serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',msg=>{if(msg.type()==='error'&&/attribute d|attribute points|<path>|SVG path|Failed to execute/.test(msg.text()))errors.push(msg.text())})
  await p.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin!=='https://yaei.invalid'||!/^\/(assets\/)?[\w.-]+$/.test(u.pathname))return r.abort()
   const file=path.join(root,u.pathname)
   return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.abort()
  })
  await p.addInitScript(()=>{
   for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(k,v)
   let n=8516
   Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
  })
  const shot=async name=>{
   if(capture)await p.screenshot({path:path.join(__dirname,'icons-'+name+'.jpg'),quality:95})
  }
  await p.goto('https://yaei.invalid/index.html')
  await p.waitForSelector('[data-a=go]')
  await p.evaluate(()=>document.fonts.ready)
  await shot('title')
  await p.evaluate(()=>{
   Tempo.set(0);Field.configure(324916);area=0;begin(false,Field.survey(0,192,10))
   s.turn=1;s.clockMinutes=30;world.set(area,s);hud()
  })
  await p.waitForSelector('#campDock [data-group=live]')
  await shot('camp')
  await p.locator('#campDock [data-group=live]').tap()
  await shot('live')
  const results=await p.evaluate(()=>{
   const bad=[],seen=new Set()
   function check(root){
    for(const svg of root.querySelectorAll('svg.campIcon')){
     const key=svg.getAttribute('data-icon')||'custom'
     const colors=new Set(svg.outerHTML.match(/#[\da-f]{3,8}\b/ig))
     if(colors.size<2||/undefined|currentColor|NaN/.test(svg.outerHTML))bad.push(key)
     seen.add(key)
    }
   }
   check(document)
   for(const type of ['vitals','getMenu','materialsMenu','waterMenu','fireMenu','pipeMenu','rationMenu','makeMenu','processMenu','cellarMenu','cookMenu']){
    show(type);check(document.querySelector('#modal'))
    const fallback=document.querySelector('#modal svg[data-icon=help]')
    if(fallback&&!fallback.closest('[data-a=help]'))bad.push(type+' '+fallback.parentElement.outerHTML.slice(0,140))
    closeMenu()
   }
   return {bad,keys:seen.size}
  })
  console.log(results)
  assert.deepEqual(results.bad,[])
  assert(results.keys>30)
  await p.evaluate(()=>show('materialsMenu'))
  await shot('materials')
  await p.evaluate(()=>{closeMenu();show('cookMenu')})
  await shot('cook')
  await p.evaluate(()=>closeMenu())
  const remaining=await p.evaluate(()=>['en','zh','ko','th','pt','ja'].map(lang=>{
   YaeiLocale.change(lang)
   return YaeiLocale.translate('残り12日')
  }))
  assert.deepEqual(remaining,['12 days left','还剩12天','12일 남음','อีก 12 วัน','Restam 12 dias','残り12日'])
  const atlas=await p.evaluate(()=>{
   const keys=[...new Set([...CampIcons.keys,...Pictos.foods,'wood','fish','stone','bamboo','plantRope','weave','staves','spiceKit'])]
   const el=document.createElement('div')
   el.id='iconSheet'
   el.style.cssText='position:fixed;inset:0 auto auto 0;display:grid;grid-template-columns:repeat(12,60px);background:#fff9ec;padding:15px;z-index:999999'
   el.innerHTML=keys.map(k=>'<div style="height:56px;display:grid;place-items:center">'+CampIcons.icon(k,40)+'</div>').join('')
   document.body.appendChild(el)
   return {count:keys.length,bad:keys.filter((key,i)=>{
    const svg=el.children[i].firstElementChild
    return svg.dataset.icon!==key||svg.getAttribute('aria-hidden')!=='true'||new Set(svg.outerHTML.match(/#[\da-f]{3,8}\b/ig)).size<2
   })}
  })
  if(capture){
   await p.addStyleTag({content:'body > :not(#iconSheet){visibility:hidden!important}'})
   await p.setViewportSize({width:800,height:1000})
   await p.locator('#iconSheet').screenshot({path:path.join(__dirname,'icons-sheet.png')})
  }
  console.log(atlas)
  assert.deepEqual(atlas.bad,[])
  await p.goto('https://yaei.invalid/finds.html')
  await p.waitForSelector('#findGuide a svg.campIcon')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
