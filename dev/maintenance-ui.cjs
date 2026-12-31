const assert=require('node:assert/strict'),{chromium}=require('playwright'),finish=require('./finish-watch.cjs')
;(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,1300));errors.push(m.text().slice(0,200))}})
  await p.addInitScript(()=>{localStorage.setItem('campAutonomy','false');localStorage.setItem('yaei.intro','done')})
  await p.goto(process.argv[2]||require('node:url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const tap=selector=>p.locator(selector).first().tap()
  const shot=async file=>{
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
   await p.screenshot({path:'dev/'+file+'.jpg',quality:90})
  }
  await p.waitForFunction(()=>typeof world!=='undefined'&&world&&document.fonts.status==='loaded')
  await p.locator('#playerName').fill('小川のナツ')
  await shot('named-camp')
  await p.evaluate(()=>{
   Field.configure(0)
   begin(false,Field.survey(0,210,0))
   s.eventSeed=1;s.water=3;s.lumber=16;s.woodVersion=2
   const plan=Layout.initial(s)
   s.layout=plan.concat(Layout.diningLesson(s,plan).pieces)
   for(const f of s.layout.filter(WoodCare.eligible)){
    f.woodPaid=Layout.woodFor(f,s)
    f.wear=f.type==='table'?95:60
   }
   Tempo.set(0);save();hud()
  })
  const stat=()=>p.evaluate(()=>[s.water,s.lumber,Game.comfort(s).score,s.layout.find(f=>f.type==='table')?.wear||0,s.brokenFurniture?.length||0])
  async function work(mode,minutes){
   const button=p.locator('[data-care='+mode+']').first()
   assert.equal(await button.locator('..').locator('span').last().innerText(),minutes+'分')
   const before=await p.evaluate(()=>CampClock.minutes(s))
   await button.tap()
   assert.equal(await p.evaluate(()=>Journey.current?.action),'maintain')
   await finish(p)
   assert.equal(await p.evaluate(()=>CampClock.minutes(s)),before+minutes)
  }
  assert.deepEqual(await stat(),[3,16,27,95,0])
  await shot('comfort-hud')
  await tap('.forecast[data-a=vitals]')
  assert.match(await p.locator('#comfortDetails').innerText(),/カビ・傷み/)
  await shot('comfort-factors')
  await tap('#comfortDetails .careLink')
  await shot('care-panel')
  await work('care',15)
  assert.deepEqual(await stat(),[2,15,33,10,0])
  await p.evaluate(()=>{
   s.turn=3;s.clockMinutes=479
   s.layout.find(f=>f.type==='table').wear=99
   CampClock.advance(s,1)
   save();hud()
  })
  const atBreak=await stat()
  assert.equal(atBreak[4],1)
  await p.reload()
  await p.locator('body.play #campDock').waitFor()
  await p.evaluate(()=>Tempo.set(0))
  assert.deepEqual(await stat(),atBreak)
  await tap('[data-group=build]')
  await tap('[data-a=layout]')
  await shot('care-editor')
  await tap('[data-edit=care]')
  await shot('care-rebuild')
  await work('rebuild',30)
  const after=await stat()
  assert.deepEqual(after.slice(0,2),[2,10])
  assert(after[2]>atBreak[2])
  assert.equal(after[4],0)
  assert(await p.evaluate(()=>s.layout.some(p=>p.type==='table'&&!p.wear&&!p.mended)))
  assert.deepEqual(errors,[])
  console.log('Mold, repair, break, resume, rebuild, time and charged supplies verified',atBreak,after)
 }finally{await b.close()}
})()
