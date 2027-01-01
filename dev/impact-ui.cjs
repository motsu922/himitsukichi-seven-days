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
  await el('#playerName').waitFor()
  await p.evaluate(()=>{
   Field.configure(0);area=0;begin(false,FirstCamp.suggest(0));closeMenu()
  })
  await el('#campDock').waitFor()
  await p.evaluate(()=>{
   // Keep recovery away from the caps and record the real committed actions,
   // never the copies made by the menu and planner for preview calculations.
   Object.assign(s,{hp:68,stress:44,eventSeed:1})
   hud()
   window.commits=[]
   const execute=perform
   perform=function(a,i,queued,...args){
    const {turn,hp,stress}=s,clean=Game.hygiene(s),start=CampClock.minutes(s)
    const timing=Game.timing(s,a,i),estimate=Game.estimate(s,a,i)
    const ok=execute(a,i,queued,...args)
    if(ok&&queued)window.commits.push({a,i,turn,next:s.turn,start,end:CampClock.minutes(s),timing,estimate,hp:s.hp-hp,stress:s.stress-stress,clean:Game.hygiene(s)-clean})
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
  const effect=row=>row.locator('.actionImpact').evaluate(e=>({
   text:[...e.children].map(c=>c.textContent.trim()),label:e.getAttribute('aria-label'),title:e.title
  }))
  const fits=async selector=>{
   const clipped=await el(selector+' .actionImpact').evaluateAll(nodes=>nodes.filter(e=>{
    const box=e.closest('button,.job').getBoundingClientRect()
    return [...e.children,...e.querySelectorAll('.routeTiming i')].some(c=>{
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
  // Three outings fit into the evening. Rest crosses 22:00 and sleep
  // then fills only the remaining night, up to 06:00 the next day.
  await p.evaluate(()=>{Object.assign(s,{turn:2,clockMinutes:160});hud();CampClock.reset()})
  await press('#campDock [data-a=planner]')
  await header('#planner>header')
  assert.equal(await el('#planner [data-slots]').count(),0)
  assert.doesNotMatch(await el('#planner').innerText(),/＋1枠|追加枠/)
  const noForecast=async()=>{
   assert.equal(await el('#planner :is(#projection,.planWhen,.totalMinutes)').count(),0)
   assert.doesNotMatch(await el('#planner').innerText(),/終了予測|停止時の予測/)
   assert.doesNotMatch(await el('#choices').innerText(),/\d{1,2}:\d{2}/)
  }
  await noForecast()
  const previews=[]
  const add=async title=>{
   const button='#choices [data-plan=plus][title="'+title+'を予約"]'
   const before=await effect(el(button))
   await press(button)
   previews.push(before)
   assert.equal(await el('#planner .job').count(),0)
   await noForecast()
   await press('#planner [data-plan=review]')
   assert.equal(await el('#choices .job').count(),previews.length)
   assert.equal(await el('#choices .job.blocked').count(),0,await el('#choices').innerText())
   assert.deepEqual(await effect(el('#choices .job').last()),before,title)
   await press('#planner [data-plan=back]')
  }
  await add('ひと仕事・木材')
  await add('木材を集める')
  await add('木の実の茂み')
  await press('#planner [data-plan=tab][data-index="4"]')
  await add('休憩する')
  await add('夜に眠る')
  // The timeline remains internal. Check it against committed actions below.
  const plan=await p.evaluate(()=>{
   const {p,rows,minutes}=Planner.simulate()
   return {end:CampClock.minutes(p),minutes,steps:rows.map(({at,until})=>[at,until])}
  })
  await press('#planner [data-plan=review]')
  assert.equal(await el('#choices [data-plan=plus]').count(),0)
  await noForecast()
  assert(await p.evaluate(()=>s.turn===2&&s.hp===68&&s.stress===44&&!s.wood&&!window.commits.length))
  for(const [size,name] of [[phone,'queue-mobile'],[{width:320,height:568},'queue-small'],[desktop,'queue']]){
   await p.setViewportSize(size)
   await settle()
   await el('#choices').evaluate(e=>{e.scrollTop=0})
   await header('#planner>header')
   await fits('#planner')
   for(const [i,estimate] of previews.entries())
    assert.deepEqual(await effect(el('#choices .job').nth(i)),estimate)
   await shot(name)
  }
  await p.setViewportSize(phone)
  await press('#planner [data-plan=run]')
  for(let i=0;i<previews.length;i++)await require('./finish-watch.cjs')(p)
  await p.waitForFunction(()=>!Planner.running&&!s.queue.length)
  const actual=await p.evaluate(()=>window.commits)
  assert.deepEqual(actual.map(({a,i})=>[a,i]),[['quick',0],['wood',0],['get',0],['rest',0],['sleep',0]])
  assert.deepEqual(actual.map(r=>r.next),[2,2,2,3,4])
  assert(actual.some(r=>r.timing.travel>0&&r.timing.meters>0))
  const sign=n=>(n>0?'＋':n<0?'−':'±')+Math.abs(n)
  const fmt=n=>String(n).padStart(2,'0')
  const clock=n=>fmt(Math.floor(n/60)%24)+':'+fmt(n%60)
  const day=n=>1+Math.floor((n-360)/1440)
  const duration=n=>(n>=60?Math.floor(n/60)+'時間':'')+(n%60?n%60+'分':'')
  assert.equal(actual.at(-1).end,1800)
  assert.equal(plan.end,actual.at(-1).end)
  assert.equal(plan.minutes,actual.at(-1).end-actual[0].start)
  for(const [k,{start,end,hp,stress,clean,timing,estimate}] of actual.entries()){
   const {time,minutes,work,travel,meters}=timing
   if(k)assert.equal(start,actual[k-1].end)
   const until=(day(start)!==day(end)?day(end)+'日目 ':'')+clock(end)
   assert.deepEqual(plan.steps[k],[day(start)+'日目 '+clock(start),until])
   assert.equal(end-start,minutes)
   assert.equal(work+travel,minutes)
   assert.deepEqual([estimate.time,estimate.work,estimate.travel,estimate.meters],[time,work,travel,meters])
   assert.equal(estimate.hp,hp)
   assert.equal(estimate.stress,stress)
   assert.equal(estimate.hygiene,clean)
   const {injuryRisk,hygiene}=estimate
   const parts=travel?['作業'+duration(work),'徒歩'+duration(travel),'往復'+Math.round(meters)+'m']:[]
   const title='予測　所要時間 '+time+(parts.length?'　'+parts.join('　'):'')+'　体力 '+sign(hp)+'　満足度 '+sign(-stress)+'　清潔 '+sign(hygiene)+(injuryRisk?'　作業中のケガ '+injuryRisk+'%':'')
   const text=[time,hp?sign(hp):'0',stress?sign(-stress):'0',hygiene?sign(hygiene):'0']
   if(injuryRisk)text.push('ケガ '+injuryRisk+'%')
   if(parts.length)text.push(parts.join(' '))
   assert.deepEqual(previews[k],{text,label:title,title})
  }
  assert.deepEqual(errors,[])
  console.log('Impact UI OK:',actual)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
