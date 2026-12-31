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
  assert(await el('.cleanGauge + .thermal [data-icon="snow"]').isVisible())
  await p.evaluate(()=>{s.heat=true;hud()})
  assert(await el('.thermal [data-icon="fire"]').isVisible())
  await p.evaluate(()=>{s.heat=false;s.turn=61;s.heatGuideYear=Game.dateOf(s).year;hud()})
  assert(await el('.cleanGauge + .thermal [data-icon="sun"]').isVisible())
  await p.evaluate(()=>{s.turn=1;s.bathWarmUntil=CampClock.minutes(s)+120;hud()})
  assert(await el('.thermal [data-icon="spa"]').isVisible())
  assert(await el('.thermal').evaluate(el=>el.querySelector('strong').getBoundingClientRect().left>=el.querySelector('[data-icon=spa]').getBoundingClientRect().right))
  if(process.env.YAEI_CAPTURE)await p.screenshot({path:'dev/temperature-mobile.jpg',quality:95})
  await p.evaluate(()=>{delete s.bathWarmUntil;hud()})
  const idle=await snapshot()
  assert(await el('#lifeBar').isVisible())
  await tap('#nextIdea')
  await el('#modal[open] .foundChoice [data-a=fetch]').first().waitFor()
  // Tempo moves the controls into the active dialog on the next frame.
  await el('#modal[open] #soundToggle').waitFor()
  assert(await el('#lifeBar').isHidden(),'The speaker covers the level when a dialog uses the top row')
  await tap('#modal header [data-a=close]')
  await el('body>#tempoRoot #soundToggle').waitFor()
  assert(await el('#lifeBar').isVisible())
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
     for(const n of document.querySelectorAll('#camperFace,.status header button,.campFind,#campDock button,#campAssist button,#cutBar button,#nextIdea,#tempoToggle,#soundToggle')){
      // On short screens the pinned actions intentionally use a vertical rail.
      // Check every button at its actual tap point after scrolling it into view.
      if(n.closest('#cutItems'))n.scrollIntoView({block:'nearest'})
      const r=n.getBoundingClientRect()
      if(!r.width||r.left<0||r.right>innerWidth+1||r.bottom>innerHeight+1||!n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))invalid.push(n.id||n.dataset.a||n.dataset.group||n.dataset.cut||n.className)
     }
     return invalid
    })
    assert.deepEqual(covered,[],language+' '+width+'×'+height+' obscured buttons '+covered)
   }
   // A fold starts on pointer-down. On touch screens, a moving hit target
   // could release the same tap on the map button next to the arrow.
   const fold=el('.foldStatus'),expanded=await fold.boundingBox()
   assert.ok(expanded.width>=44&&expanded.height>=44)
   for(const open of [false,true]){
    await fold.tap({position:{x:8,y:22}})
    assert.equal(await fold.getAttribute('aria-expanded'),String(open))
    assert.equal(await el('#camperFace').isVisible(),open)
    assert.equal(await el('#camperWindow').isVisible(),open)
    assert.equal(await el('#campSky b').isVisible(),true)
    assert.equal(await el('#campSky .forecast').isVisible(),true)
    assert.equal(await el('#camperWindow #campSky').count(),0)
    assert.equal(await el('#campClock').isVisible(),true)
    assert.equal(await el('#field').count(),0)
    const r=await fold.boundingBox()
    assert.ok(r.width>=44&&r.height>=44&&Math.abs(r.x-expanded.x)<3&&Math.abs(r.y-expanded.y)<3,'stable toggle at '+width+'×'+height)
   }
  }
  const beforePlanning=await snapshot()
  await tap('#campDock [data-a=planner]')
  const gather='[data-plan=plus][data-index="0"]'
  for(const count of [1,2]){
   await tap(gather)
   assert.equal(await el(gather+' .ordered').innerText(),'×'+count)
   assert.equal(await el('[data-plan=review] b').innerText(),String(count))
   assert.equal(await el('#planner .job,#itinerary,#projection,.planWhen').count(),0)
   assert.doesNotMatch(await el('#planner').innerText(),/実行順|行動順|終了予測|停止時の予測/)
  }
  await tap('[data-plan=undo]')
  assert.equal(await el(gather+' .ordered').innerText(),'×1')
  for(const [width,height] of [[320,568],[568,320],[390,844],[844,390],[1180,760]]){
   await p.setViewportSize({width,height})
   for(const language of ['en','zh','pt','th','ko','ja']){
    const errors=await p.evaluate(async lang=>{
     YaeiLocale.change(lang)
     await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok())))
     const bad=[]
     for(const el of document.querySelectorAll('#planner nav button,#planner header button,#planner footer button')){
      const r=el.getBoundingClientRect()
      if(!r.width||!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push(el.dataset.plan)
     }
     const list=document.getElementById('choices')
     if(list.scrollWidth>list.clientWidth+1||list.clientHeight<74)bad.push('choices')
     return bad
    },language)
    assert.deepEqual(errors,[],language+' '+width+'×'+height+' '+errors)
   }
  }
  await tap('[data-plan=undo]')
  assert.equal(await el('#planner [data-plan=review]').count(),0)
  assert(await el('[data-plan=run]').isDisabled())
  await tap('#planner header [data-a=close]')
  assert.equal(await snapshot(),beforePlanning)
  assert.deepEqual(errors,[])
  console.log('Camp portrait, needs, goals, menu return paths, no unintended orders and undo and 30 HUD / planner layouts passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
