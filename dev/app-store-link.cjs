'use strict'
// Use an isolated browser. Intercept the outgoing store link before leaving the game.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const web=process.argv[2]||'https://camp.test/'
const local=new URL(web).hostname==='camp.test'
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,locale:'ja-JP',serviceWorkers:'block'})
  await ctx.route('**/*',route=>{
   const u=new URL(route.request().url())
   if(u.hostname==='apps.apple.com')return route.fulfill({contentType:'text/html',body:'<title>Store test</title>'})
   if(u.origin!==new URL(web).origin)return route.abort()
   if(!local)return route.continue()
   const file=u.pathname==='/'?'index.html':u.pathname.slice(1)
   if(!/^(?:assets\/)?[\w.-]+$/.test(file)||!fs.existsSync(file))return route.abort()
   return route.fulfill({path:path.resolve(file)})
  })
  const p=await ctx.newPage()
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   for(const [k,v] of Object.entries({campQuality:'low',campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(k,v)
  })
  const link=p.locator('a.campStoreLink'),store='https://apps.apple.com/jp/app/id6853832891'
  const sizes=[[320,568],[390,844],[568,320],[667,375],[720,1024],[844,390],[1280,800]]
  async function check(where){
   await p.locator(where+' a.campStoreLink').waitFor()
   assert.equal(await link.count(),1)
   assert.equal(await link.getAttribute('href'),store)
   assert.equal(await link.getAttribute('rel'),'noopener noreferrer')
   for(const [width,height] of sizes){
    await p.setViewportSize({width,height})
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    for(const lang of ['en','zh','ko','th','pt','ja']){
     const problem=await p.evaluate(lang=>{
      YaeiLocale.change(lang)
      const a=document.querySelector('a.campStoreLink'),box=a.getBoundingClientRect()
      const labels=['iPhone版',...YaeiLocale.terms('iPhone版')]
      if(a.querySelector('small').textContent!==labels[['ja','en','zh','ko','th','pt'].indexOf(lang)])return a.textContent
      if(box.height<44||box.left<0||box.right>innerWidth||a.scrollWidth>a.clientWidth+2)return 'clipped'
      for(const other of a.parentElement.querySelectorAll('button')){
       const b=other.getBoundingClientRect()
       if(box.left<b.right-1&&box.top<b.bottom-1&&box.right>b.left+1&&box.bottom>b.top+1)return 'overlap '+other.outerHTML.slice(0,60)
      }
      return ''
     },lang)
     assert.equal(problem,'',where+' '+width+' '+lang+' '+problem)
    }
   }
   await p.setViewportSize({width:390,height:844})
   const [tab]=await Promise.all([p.waitForEvent('popup'),link.tap()])
   await tab.waitForURL(store)
   await tab.close()
   assert.equal(p.url(),web)
   console.log(where,'6 languages,',sizes.length,'sizes, new tab OK')
  }
  await p.goto(web,{timeout:95000})
  await check('#wardrobe')
  await p.locator('#wardrobe [data-peek]').tap()
  assert(!await link.isVisible())
  await p.evaluate(()=>{
   Field.configure(0);area=0;begin(false,Field.survey(0,397,130),false,false,'Test');closeMenu()
   save();hud()
  })
  await p.reload({timeout:95000})
  await p.locator('[data-group=more]').first().tap()
  await check('#campShelf')
  assert.equal(await p.locator('a.toYaeiZ').count(),1)
  await p.evaluate(()=>{
   CampNav.close()
   document.documentElement.setAttribute('data-native-viewport','')
   CampNav.open('more')
  })
  assert.equal(await link.count(),0)
  assert.equal(await p.evaluate(()=>{CampNav.close();menu();return document.querySelectorAll('.campStoreLink').length}),0)
  assert.deepEqual(errors,[])
  console.log('Auto-resume, native exclusion, no script errors OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
