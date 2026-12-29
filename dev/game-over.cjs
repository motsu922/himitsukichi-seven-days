const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1160,height:730},reducedMotion:'no-preference'}),errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))})
  p.setDefaultTimeout(40000)
  await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await p.evaluate(()=>{
   Field.configure(324916);begin(false,Field.survey(0,210,0))
   s.eventSeed=1;watchOn=true;Tempo.set(1)
   const photos=CampPhotos
   let rig
   try{CampPhotos=env=>env;rig=world.postcard()}finally{CampPhotos=photos}
   const {actor,cam}=rig,pose=actor.pose
   window.stages=[]
   actor.pose=(t,o={})=>{pose(t,o);if('collapse' in o)stages.push(o.collapse)}
   Object.assign(s,{hp:3,full:0,water:0,hydration:0,stress:100})
   perform('wood',0)
  })
  await p.locator('#skipWatch').click()
  await p.locator('#skipLoss').waitFor()
  await p.locator('#modal[open] .lossTitle').waitFor()
  await p.waitForFunction(()=>stages.includes(1))
  assert(await p.evaluate(()=>stages.some(i=>i>.18&&i<.82)))
  assert.deepEqual(await p.evaluate(()=>[s.loss.day,s.loss.period,...s.loss.causes.slice(0,3)]),[1,0,'空腹','水分不足','ストレス'])
  await p.waitForTimeout(1850)
  await p.screenshot({path:'dev/game-over.jpg',quality:92})
  await p.keyboard.press('Escape')
  assert.equal(await p.locator('#modal[open] .lossTitle').innerText(),'GAME OVER')
  await p.setViewportSize({width:375,height:717})
  await p.waitForTimeout(500)
  await p.screenshot({path:'dev/game-over-mobile.jpg',quality:91})
  await p.locator('#modal [data-a=home]').click()
  assert.equal(await p.locator('[data-a=resume]').count(),0)
  await p.locator('[data-a=go]').click()
  await p.locator('#field').waitFor()
  assert.deepEqual(errors,[])
  console.log('Collapse, loss causes, mobile layout and new start passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
