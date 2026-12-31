'use strict'
// Local, isolated WebKit profile. Opening a search result must never place an order.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {webkit}=require('playwright-core')
;(async()=>{
 const browser=await webkit.launch()
 try{
  const page=await browser.newPage({locale:'ja-JP',viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(18000)
  await page.route('**/*',r=>{
   const u=new URL(r.request().url()),file=path.join(__dirname,'..',u.pathname)
   return u.origin==='https://yaei.invalid'&&/^\/(assets\/)?[\w.-]+$/.test(u.pathname)&&fs.existsSync(file)?r.fulfill({path:file}):r.abort()
  })
  await page.addInitScript(()=>{
   for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(k,v)
  })
  await page.goto('https://yaei.invalid/index.html')
  await page.waitForSelector('[data-a=go]')
  await page.evaluate(()=>{
   Tempo.set(0);Field.configure(324916);area=0;begin(false,Field.survey(0,192,10))
   s.turn=1;s.clockMinutes=30;world.set(area,s);hud()
  })
  const snapshot=()=>page.evaluate(()=>JSON.stringify([s.turn,s.queue,s.clockMinutes,s.hp,s.wood,s.stone,s.worms,s.water,s.food,s.bag,s.built,s.lumber,s.plantRope,Journey.current?.action,s.hobby,s.shortcuts,s.cutHidden,s.stress]))
  const before=await snapshot()
  const open=page.locator('#tools [data-a=actionFinder]'),input=page.locator('#finderQuery')
  await open.tap()
  assert.equal(await page.evaluate(()=>document.activeElement.id),'finderQuery')
  assert.equal(await page.locator('#finderList button').count(),9)
  await input.fill('<img src=x onerror="alert(1)">')
  assert.equal(await page.locator('#actionFinder img,#finderList button').count(),0)
  await page.locator('#actionFinder .finderClear').tap()
  for(const [width,height] of [[320,568],[844,390],[844,173],[390,844]]){
   await page.setViewportSize({width,height})
   await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))))
   const fits=await page.evaluate(()=>{
    const dialog=document.querySelector('#actionFinder'),r=dialog.getBoundingClientRect(),list=dialog.querySelector('#finderList')
    return r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&list.clientHeight>52&&list.scrollWidth<=list.clientWidth+1
   })
   assert.ok(fits,width+'×'+height)
  }
  await input.fill('水')
  await input.press('ArrowDown')
  assert.equal(await input.getAttribute('aria-activedescendant'),'finderItem1')
  await input.press('ArrowUp')
  assert.equal(await input.getAttribute('aria-activedescendant'),'finderItem0')
  for(const [q,selector] of [
   ['いす','[data-kind=campChair]'],['釣り','[data-a=get][data-i="2"]'],['ミミズ','[data-a=worms]'],
   ['飲み水','[data-a=boil]'],['てあらい','[data-a=wash]'],['珈琲','[data-a=cellarMenu][data-i=coffee]'],
   ['板材','[data-a=process][data-i="3"]'],['ハンモック','[data-kind=hammock]'],['火床','[data-a=heat]'],
   ['ロープ','[data-a=process][data-i="0"]'],['木の実のサラダ','[data-a=goal][data-i="0"]'],
   ['ストレス','[data-icon^=mood]'],['満足度','[data-icon^=mood]'],['居心地','#comfortDetails'],['生活レベル','#comfortDetails']
  ]){
   await input.fill(q)
   if(q==='釣り')await page.locator('#finderItem0').tap()
   else await input.press('Enter')
   await page.waitForSelector('#modal[open] .foundChoice:is('+selector+',:has('+selector+'))')
   await page.locator('#modal .backPath').tap()
   assert.equal(await input.inputValue(),q)
  }
  for(const [query,dialog] of [['趣味','#hobbyPage'],['釣り名人','#hobbyPage'],['ピン留め','#cutPage']]){
   await input.fill(query)
   await input.press('Enter')
   await page.locator(dialog+'[open] header .circle').tap()
   assert.equal(await snapshot(),before)
   await open.tap()
  }
  for(const [lang,query,menu] of [['en','Fishing','getMenu'],['zh','钓鱼','getMenu'],['ko','낚시','getMenu'],['th','ตกปลา','getMenu'],['pt','TABUAS','processMenu'],['ja','イス','makeMenu']]){
   await page.locator('#actionFinder .finderClose').tap()
   await page.evaluate(code=>YaeiLocale.change(code),lang)
   await open.tap()
   await input.fill(query)
   assert.equal(await page.locator('#finderItem0').getAttribute('data-finder-menu'),menu,lang)
   for(const [term,destination] of [['趣味','hobbyMenu'],['ショートカット','shortcuts']]){
    await input.fill(await page.evaluate(t=>YaeiLocale.translate(t),term))
    assert.equal(await page.locator('#finderItem0').getAttribute('data-finder-menu'),destination,lang)
   }
  }
  await input.fill('休憩')
  await input.press('Enter')
  await page.waitForSelector('#campShelf .foundChoice[data-a=rest]')
  assert.equal(await snapshot(),before)
  assert.deepEqual(errors,[])
  console.log('Action finder OK. 6 languages, touch, keyboard, back, highlights, no orders.')
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
