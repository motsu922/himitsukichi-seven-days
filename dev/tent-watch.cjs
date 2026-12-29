const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1160,height:730},reducedMotion:'no-preference'}),errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  p.setDefaultTimeout(35000)
  await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const click=sel=>p.locator(sel).click()
  const build=async a=>{await click('[data-group=build]');await click('[data-a='+a+']')}
  const frames=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  const check=async at=>{
   assert.deepEqual(await p.evaluate(()=>{
    const saved=JSON.parse(localStorage.getItem(key))
    return [s.turn,s.tentAt??0,Game.hasTent(s),Layout.initial(s).filter(o=>o.folding).length,
     saved.turn,saved.tentAt??0,Game.hasTent(saved)]
   }),[0,at,at===0,Number(at===0),0,at,at===0])
  }
  const watching=async kind=>{
   await p.waitForSelector('body.watching #watchBar #phase')
   assert.equal(await p.locator('#watchBar header b').textContent(),await p.evaluate(k=>Journey.kinds[k][0],kind))
   assert(await p.locator('#scene').isVisible())
   assert(await p.evaluate(()=>+getComputedStyle(document.querySelector('#scene')).opacity>0))
   await check(kind==='pitchTent'?0:-1)
  }
  const done=async at=>{
   await p.locator('#watchBar').waitFor({state:'detached'})
   assert.equal(await p.locator('body.watching,.editing').count(),0)
   await check(at)
  }
  const arrival=()=>p.evaluate(()=>{Field.configure(324916);begin(false,Field.survey(0,210,0),true)})
  await arrival()
  await watching('pitchTent')
  await click('#pauseWatch')
  const progress=()=>p.locator('.watchProgress i').evaluate(el=>el.style.width)
  const still=await progress()
  await frames()
  assert.equal(await progress(),still)
  assert.equal(await p.locator('#pauseWatch').getAttribute('aria-label'),'再生')

  // Pause on real rendered frames, independent of the GPU's wall-clock frame rate.
  const capture=async(label,name)=>{
   await click('#pauseWatch')
   await p.waitForFunction(text=>{
    const phase=document.querySelector('#phase')
    if(!phase?.textContent.includes(text))return false
    const progress=parseFloat(document.querySelector('.watchProgress i').style.width)
    phase.dataset.start??=progress
    if(progress-Number(phase.dataset.start)<3)return false
    delete phase.dataset.start
    document.querySelector('#pauseWatch').click()
    return true
   },label)
   assert((await p.locator('#phase').textContent()).includes(label))
   assert.notEqual(await progress(),still)
   await p.screenshot({path:'dev/tent-'+name+'.jpg',quality:90})
  }
  await capture('ポールを起こす','raising')
  await capture('ペグを打つ','pegging')
  await click('#skipWatch');await done(0)

  await build('toggleTent');await watching('packTent')
  for(const rate of [2,4,8,16]){
   await click('#speedWatch')
   assert.equal(await p.locator('#speedWatch').textContent(),rate+'倍')
  }
  await done(-1)
  await p.reload();await click('[data-a=resume]');await frames()
  assert.equal(await p.locator('#watchBar').count(),0)
  await check(-1)
  await build('toggleTent');await watching('pitchTent')
  assert.equal(await p.locator('#speedWatch').textContent(),'16倍')
  await done(0)
  await p.reload();await click('[data-a=resume]');await frames()
  assert.equal(await p.locator('#watchBar').count(),0)
  await check(0)
  await p.evaluate(()=>Tempo.set(1))
  await build('layout');await click('[data-edit=placed]');await click('[data-kind=shelter]')
  await click('[data-edit=remove]');await click('[data-edit=save]')
  await watching('packTent');await click('#skipWatch');await done(-1)

  await require('./nav.cjs')(p,'watchToggle');await click('[data-a=watchToggle]')
  assert.equal(await p.evaluate(()=>watchOn),false)
  const immediate=async at=>{
   await frames()
   assert.equal(await p.locator('#watchBar').count(),0)
   await check(at)
  }
  await build('toggleTent');await immediate(0)
  await build('toggleTent');await immediate(-1)
  await arrival();await immediate(0)
  await p.reload();await click('[data-a=resume]');await immediate(0)
  assert.deepEqual(errors,[])
  console.log('Tent arrival, watch controls, full 16x pack and pitch, editor removal, save, reload and disabled playback passed')
 }finally{await b.close()}
})()
