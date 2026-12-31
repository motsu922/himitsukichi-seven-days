'use strict'
// Regression test with a fresh WebKit profile, local map and network disabled.
// Pass a published game URL to repeat the checks using its static files.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {webkit}=require('playwright-core')
;(async()=>{
 const browser=await webkit.launch()
 const url=new URL(process.argv[2]||'https://yaei.invalid/index.html')
 try{
  const p=await browser.newPage({locale:'ja-JP',viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'})
  const errors=[]
  p.setDefaultTimeout(15000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>{
   const u=new URL(r.request().url())
   const folder=new URL('.',url).pathname
   const file=u.pathname.slice(folder.length)
   if(u.origin!==url.origin||!u.pathname.startsWith(folder)||! /^(assets\/)?[\w.-]*$/.test(file)||r.request().method()!=='GET')return r.abort()
   if(process.argv[2])return r.continue()
   const f=path.join(__dirname,'..',file)
   return fs.existsSync(f)?r.fulfill({path:f}):r.abort()
  })
  await p.addInitScript(()=>{
   for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(k,v)
  })
  const el=q=>p.locator(q),tap=q=>el(q).tap()
  const snapshot=()=>p.evaluate(()=>JSON.stringify([s.hp,s.hydration,s.queue,s.turn,s.clockMinutes,s.wood,s.water,s.food,Journey.current?.action]))
  await p.goto(url.href)
  await p.waitForSelector('[data-a=go]')
  await p.evaluate(()=>{
   Tempo.set(0);Field.configure(324916);area=0;begin(false,Field.survey(0,192,10))
   s.turn=1;s.clockMinutes=30;s.playerName='なつめ';world.set(area,s);hud()
  })
  await p.waitForSelector('#camperFace svg')
  assert.match(await el('#camperName').innerText(),/なつめ/)
  assert.equal(await el('#campDock button').count(),5)
  assert.deepEqual((await el('.miniBars strong').allInnerTexts()).slice(0,4),['体力','満腹度','水分','満足度'])
  const idle=await snapshot()
  await tap('#nextIdea')
  await el('#modal[open] .foundChoice [data-a=fetch]').first().waitFor()
  await tap('#modal header [data-a=close]')
  for(const [group,action] of [['collect','waterMenu'],['live','cookMenu'],['build','makeMenu'],['more','help']]){
   await tap('[data-group='+group+']')
   const button='#campShelf [data-a='+action+']'
   await tap(button)
   if(action==='help')assert.equal(await el('.campKeys p').count(),5)
   await tap('#modal[open] header .backPath')
   await el(button).waitFor()
   assert.equal(await p.evaluate(()=>document.activeElement.dataset.a),action)
   assert.equal(await el('[data-group='+group+']').getAttribute('aria-expanded'),'true')
   await p.keyboard.press('Escape')
   assert.equal(await el('#campShelf').count(),0)
  }
  assert.equal(await snapshot(),idle)
  await p.evaluate(()=>{s.hydration=10;s.water=1;s.hp=50;s.goal=0;hud()})
  const thirsty=await snapshot()
  assert.equal(await el('.profile').getAttribute('data-mood'),'critical')
  assert.match(await el('#nextIdea').innerText(),/水を飲みたい/)
  for(const target of ['#camperFace','.bar[data-need="水分"]','#nextIdea']){
   await tap(target)
   assert.equal(await el('#lifeCard .lifeChoice').first().getAttribute('data-job'),'drink')
   assert.match(await el('#lifeMode').innerText(),/再生時に開始/)
   await p.keyboard.press('Escape')
  }
  assert.equal(await snapshot(),thirsty)
  await p.evaluate(()=>{s.hp=90;s.hydration=90;hud()})
  assert.match(await el('#nextIdea').innerText(),/料理の目標/)
  await tap('#cutBar .cutEdit')
  await tap('#cutPage header button')
  await p.evaluate(()=>{s.goal=null;s.hobby='fish';s.shortcuts=['drink','wash','rest','cook:0','wood:0'];hud()})
  assert.equal(await el('#cutBar .cut').count(),6)
  await tap('#hobbyMark')
  await tap('#hobbyPage header button')
  const wish=await p.evaluate(()=>Hobby.wishes(s)[0].job[0])
  await tap('#nextIdea')
  assert.equal(await el('#lifeCard .lifeChoice').first().getAttribute('data-job'),wish)
  await p.keyboard.press('Escape')
  for(const [width,height] of [[320,568],[568,320],[390,844],[844,390],[1180,760]]){
   await p.setViewportSize({width,height})
   for(const language of ['en','zh','pt','th','ko','ja']){
    await p.evaluate(lang=>{YaeiLocale.change(lang);return new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok())))},language)
    const covered=await p.evaluate(()=>{
     const invalid=[]
     for(const n of document.querySelectorAll('#camperFace,.campFind,#campDock button,#campAssist button,#cutBar button,#nextIdea,#tempoToggle,#soundToggle')){
      const r=n.getBoundingClientRect()
      if(!r.width||r.left<0||r.right>innerWidth+1||r.bottom>innerHeight+1||!n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))invalid.push(n.id||n.dataset.a||n.dataset.group)
     }
     return invalid
    })
    assert.deepEqual(covered,[],language+' '+width+'×'+height+' obscured buttons '+covered)
   }
  }
  assert.deepEqual(errors,[])
  console.log('Camp portrait, needs, goals, menu return paths, no unintended orders and 30 HUD layouts passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
