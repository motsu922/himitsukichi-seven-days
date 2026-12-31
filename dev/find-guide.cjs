'use strict'
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('url')
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1080,height:780},hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.setDefaultTimeout(13000)
  const base=process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href
  await p.goto(new URL('finds.html',base).href)
  assert.equal(await p.locator('#findGuide li').count(),82)
  const details=await p.evaluate(()=>Salvage.types.map(k=>[k,FindActions[k],VisitObjects.describe(k),VisitObjects.notes[k]]))
  for(const [k,[a,b],c,d] of details)assert(a&&b&&c&&(d||k.startsWith('spray'))&&!(a+b).includes('undefined'),k)
  const count=()=>p.locator('#findGuide li').count()
  const search=p.locator('#findGuide input[type=search]')
  assert(await p.locator('#findGuide .fgExit [data-icon=next]').isVisible())
  await p.screenshot({path:'dev/find-guide-desktop.jpg',quality:90})
  await search.fill('ビリヤード')
  assert.equal(await count(),1)
  assert.match(await p.locator('.fgGuest').innerText(),/対戦/)
  await search.fill('')
  for(const [i,n] of [82,40,40,2].entries()){
   await p.locator('[data-kind="'+i+'"]').click()
   assert.equal(await count(),n)
  }
  await p.setViewportSize({width:320,height:700})
  await p.goto(base)
  await p.evaluate(()=>collectionView())
  await p.locator('[data-book=actions]').tap()
  assert.equal(await count(),82)
  await p.screenshot({path:'dev/find-guide-phone.jpg',quality:92})
  await search.fill('テレビ')
  assert(await p.locator('#findGuide .fgExit [data-icon=x]').isVisible())
  assert.equal(await count(),1)
  assert(await p.evaluate(()=>{const g=document.querySelector('#findGuide');return g.scrollWidth<=g.clientWidth&&getComputedStyle(g.querySelector('i')).backgroundImage!=='none'}))
  await p.locator('#findGuide .fgExit').tap()
  await p.locator('#collectionDialog [data-book=close]').tap()
  assert.deepEqual(errors,[])
  console.log('Standalone and in-game discovery guide, search, 40 appliances, 40 pieces of furniture, 2 paints, speech, 320px UI passed')
 }finally{await browser.close()}
})()
