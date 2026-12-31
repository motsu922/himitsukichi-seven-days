'use strict'
// Use a fresh browser context; no developer or player storage is accessed.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const url=process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true})
  const errors=[],open=async(target=url)=>{
   const p=await ctx.newPage()
   p.on('pageerror',e=>errors.push(e.message))
   p.on('console',m=>{if(m.text().includes('Unable to resume'))errors.push(m.text())})
   p.setDefaultTimeout(12000)
   await p.goto(target)
   return p
  }
  await ctx.addInitScript(()=>{
   localStorage.setItem('yaei.intro','done')
   localStorage.setItem('campAutonomy','false')
   localStorage.setItem('yaei.language','ja')
   window.titleRenders=0
   new MutationObserver(changes=>{
    for(const r of changes)for(const node of r.addedNodes)if(node.matches?.('#ui .brand,.brand'))titleRenders++
   }).observe(document,{subtree:true,childList:true})
  })
  let p=await open()
  await p.locator('#playerName').waitFor()
  const saved=await p.evaluate(async()=>{
   area=2;Field.configure(0)
   begin(false,Field.survey(area,210,0))
   Object.assign(s,{playerName:'木立',turn:8,water:9,wood:24,clockMinutes:65,
    layout:[{type:'table',x:2,z:3,r:0}],queue:[['rest',0]]})
   save();hud()
   return {site:s.site,invite:await VisitCode.encode(s)}
  })
  await p.close()
  p=await open()
  const check=async()=>{
   await p.locator('#campDock').waitFor()
   const state=await p.evaluate(()=>[titleRenders,!!world,s.map,s.turn,s.playerName,s.wood,s.water,
    JSON.stringify(s.site),s.layout[0].type,s.queue,Planner.running,!!document.querySelector('#playerName')])
   assert.deepEqual(state,[0,true,2,8,'木立',24,9,JSON.stringify(saved.site),'table',[['rest',0]],false,false])
  }
  await check()
  await p.reload()
  await check()
  await require('./nav.cjs')(p,'home')
  await p.locator('[data-a=home]').tap()
  await p.locator('#playerName').waitFor()
  await p.locator('[data-a=resume]').tap()
  await p.locator('#campDock').waitFor()
  assert.equal(await p.evaluate(()=>s.playerName),'木立')
  await p.close()

  p=await open(url+saved.invite)
  await p.locator('#visits[open]').waitFor()
  assert(await p.evaluate(()=>s===null&&saved.playerName==='木立'&&!Journey.current))
  await p.locator('[data-visit=close]').click()
  await p.reload()
  await check()

  // A legacy save without individual stones or water still starts normally.
  await p.evaluate(()=>{
   const data=JSON.parse(localStorage.getItem(key))
   delete data.hydration;delete data.stones;delete data.goal
   data.stone=2
   localStorage.setItem(key,JSON.stringify(data))
  })
  await p.reload()
  await check()
  assert.deepEqual(await p.evaluate(()=>[s.hydration,s.stones,s.goal]),[95,[1,2],null])
  await p.evaluate(()=>{
   const data=JSON.parse(localStorage.getItem(key))
   Object.assign(data,{end:'lost',loss:{quota:true,year:1},hp:42,passedYears:1,quotaOffset:1})
   localStorage.setItem(key,JSON.stringify(data))
  })
  await p.reload()
  await check()
  assert(await p.evaluate(()=>s.hp===42&&!s.end&&!s.loss&&!s.passedYears&&!s.quotaOffset))
  await p.evaluate(()=>{
   const data=JSON.parse(localStorage.getItem(key))
   data.end='lost';data.hp=0
   localStorage.setItem(key,JSON.stringify(data))
  })
  await p.reload()
  await p.locator('#playerName').waitFor()
  assert(await p.evaluate(()=>s===null&&saved.end==='lost'&&!document.querySelector('[data-a=resume]')))
  // Bad records must neither break startup nor be rewritten during launch.
  for(const raw of ['{"broken"', '{"map":88,"turn":1}', '{"map":0,"turn":0,"end":""}']){
   await p.evaluate(raw=>localStorage.setItem(key,raw),raw)
   await p.reload()
   await p.locator('#playerName').waitFor()
   assert.deepEqual(await p.evaluate(()=>[localStorage.getItem(key),s,saved]),[raw,null,null])
  }
  assert.deepEqual(errors,[])
  console.log('Direct cold start, reload, title navigation, invite priority, legacy, game over and invalid saves passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
