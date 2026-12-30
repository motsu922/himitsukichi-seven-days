'use strict'
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const desktop={width:1280,height:760},phone={width:390,height:844}
  const p=await browser.newPage({viewport:desktop,hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
  p.setDefaultTimeout(30000)
  const el=sel=>p.locator(sel)
  const press=sel=>p.viewportSize().width===phone.width?el(sel).tap():el(sel).click()
  const settle=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  const shot=async name=>{
   await settle()
   await p.screenshot({path:'dev/impact-'+name+'.jpg',quality:94})
  }
  await p.addInitScript(()=>{
   localStorage.setItem('campAutonomy','false')
   localStorage.setItem('yaei.intro','done')
  })
  await p.goto(process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await press('[data-a=go]')
  await el('#fieldSeed').fill('0')
  await press('#applySeed')
  await p.waitForFunction(()=>Field.seed===0)
  await press('#easySite')
  await press('#landHere')
  await require('./finish-watch.cjs')(p)
  await el('#campDock').waitFor()
  await p.evaluate(()=>{
   // Keep recovery away from the caps and record the real committed actions,
   // never the copies made by the menu and planner for preview calculations.
   Object.assign(s,{hp:68,stress:44,eventSeed:1})
   hud()
   window.commits=[]
   const execute=perform
   perform=function(a,i,queued,...args){
    const {turn,hp,stress}=s
    const minutes=Game.workMinutes(s,a,i),time=Game.timeLabel(s,a,i),estimate=Game.estimate(s,a,i)
    const ok=execute(a,i,queued,...args)
    if(ok&&queued)window.commits.push({a,i,turn,next:s.turn,minutes,time,estimate,hp:s.hp-hp,stress:s.stress-stress})
    return ok
   }
  })
  await p.evaluate(()=>document.fonts.ready)
  const header=async selector=>{
   await settle()
   const dims=await el(selector).evaluate(h=>{
    const m=h.closest('dialog'),r=m.getBoundingClientRect(),b=h.getBoundingClientRect(),css=getComputedStyle(h)
    return {left:b.left-r.left-m.clientLeft,right:b.right-r.left-m.clientLeft-m.clientWidth,
     top:b.top-r.top-m.clientTop,overflow:m.scrollWidth-m.clientWidth,
     corners:[css.borderBottomLeftRadius,css.borderBottomRightRadius],inside:r.left>=0&&r.right<=innerWidth}
   })
   assert(dims.inside&&dims.overflow<=1&&['left','right','top'].every(k=>Math.abs(dims[k])<=1),
    selector+' must span the visible dialog: '+JSON.stringify(dims))
   assert.deepEqual(dims.corners,['0px','0px'])
  }
  const effect=sel=>el(sel+' .actionImpact').evaluate(e=>({
   text:[...e.children].map(c=>c.textContent.trim()),slots:Number(e.dataset.slots),label:e.getAttribute('aria-label'),title:e.title
  }))
  const fits=async selector=>{
   const clipped=await el(selector+' .actionImpact').evaluateAll(nodes=>nodes.filter(e=>{
    const box=e.closest('button,.job').getBoundingClientRect()
    return [...e.children].some(c=>{
     const r=c.getBoundingClientRect()
     return r.width&&(r.left<box.left-1||r.right>box.right+1||r.top<box.top-1||r.bottom>box.bottom+1)
    })
   }).map(e=>e.title))
   assert.deepEqual(clipped,[],selector+' estimates must fit inside their rows')
  }
  const inspectMenu=async (menu,name)=>{
   await press('#campDock [data-group=collect]')
   await press('#campShelf [data-a='+menu+']')
   await header('#modal>header')
   await fits('#modal .shortJobs')
   assert(await el('.shortHead').evaluate(e=>{
    const title=document.querySelector('#modal>header')
    return getComputedStyle(e).position!=='sticky'&&e.getBoundingClientRect().top>=title.getBoundingClientRect().bottom
   }))
   await shot(name)
   const moved=await el('#modal').evaluate(m=>{
    const head=m.querySelector('.shortHead'),y=head.getBoundingClientRect().top
    m.scrollTop=190
    return [y,m.scrollTop]
   })
   await header('#modal>header')
   const y=await el('.shortHead').evaluate(h=>h.getBoundingClientRect().top)
   assert(moved[1]>80&&Math.abs(moved[0]-y-moved[1])<1,'Short job title must scroll with its panel')
   await shot(name+'-scroll')
   await press('#modal>header [data-a=close]')
  }
  await inspectMenu('materialsMenu','materials')
  await p.setViewportSize(phone)
  await inspectMenu('getMenu','food-mobile')
  await press('#campDock [data-a=planner]')
  await header('#planner>header')
  const previews=[]
  const add=async title=>{
   const button='#choices [data-plan=plus][title="'+title+'を予約"]'
   const before=await effect(button)
   await press(button)
   previews.push(before)
   assert.deepEqual(await effect('#itinerary .job:last-child'),before,title)
  }
  await add('ひと仕事・木材')
  await add('木材を集める')
  await add('木の実の茂み')
  await press('#planner [data-plan=tab][data-index="4"]')
  await add('休憩する')
  await add('夜に眠る')
  assert.equal(await el('#itinerary .job.blocked').count(),0)
  const projection=await el('#projection>b').innerText()
  const total=await el('#projection .totalMinutes').innerText()
  const starts=await el('#itinerary .job>div>small:first-child').allTextContents()
  assert(await p.evaluate(()=>s.turn===0&&s.hp===68&&s.stress===44&&!s.wood&&!window.commits.length))
  for(const [size,name] of [[phone,'queue-mobile'],[desktop,'queue']]){
   await p.setViewportSize(size)
   await settle()
   await el('#itinerary').evaluate(e=>{e.scrollTop=0})
   await header('#planner>header')
   await fits('#planner')
   for(const [i,estimate] of previews.entries())
    assert.deepEqual(await effect('#itinerary .job:nth-child('+(i+1)+')'),estimate)
   await shot(name)
  }
  await p.setViewportSize(phone)
  await press('#planner [data-plan=run]')
  for(let i=0;i<previews.length;i++)await require('./finish-watch.cjs')(p)
  await p.waitForFunction(()=>!Planner.running&&!s.queue.length)
  const actual=await p.evaluate(()=>window.commits)
  assert.deepEqual(actual.map(({a,i})=>[a,i]),[['quick',0],['wood',0],['get',0],['rest',0],['sleep',0]])
  assert.deepEqual(actual.map(r=>r.next),[0,1,2,3,4])
  const sign=n=>(n>0?'＋':n<0?'−':'±')+Math.abs(n)
  const periods=await p.evaluate(()=>Game.periods)
  const at=turn=>(1+Math.floor(turn/4))+'日目 '+periods[turn%4]
  assert(projection.includes(at(actual.at(-1).next)))
  const duration=await p.evaluate(()=>Game.durationText(window.commits.reduce((sum,c)=>sum+c.minutes,0)))
  assert.equal(total.trim(),'計 約'+duration)
  for(const [k,{turn,next,hp,stress,time,estimate}] of actual.entries()){
   assert(starts[k].startsWith(at(turn)))
   assert.equal(estimate.time,time)
   assert.equal(estimate.slots,next-turn)
   assert.equal(estimate.hp,hp)
   assert.equal(estimate.stress,stress)
   const slots=next-turn
   const title='予測　所要時間 '+time+(slots?'　時間帯＋1枠':'')+'　体力 '+sign(hp)+'　ストレス '+sign(stress)
   assert.deepEqual(previews[k],{text:[time,hp?sign(hp):'0',stress?sign(stress):'0'],slots,label:title,title})
  }
  assert.deepEqual(errors,[])
  console.log('Impact UI OK:',actual)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
