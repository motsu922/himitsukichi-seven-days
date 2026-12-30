'use strict'
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const maker=require('./maker.cjs')
const finish=require('./finish-watch.cjs')
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[]
  const check=async minutes=>{
   const text=await p.locator('[data-edit=save] small').innerText()
   if(minutes)assert.equal(text.split(' ・ ')[0],await p.evaluate(n=>Game.durationText(n),minutes))
   else assert.doesNotMatch(text,/分/)
  }
  const edit=action=>p.locator('[data-edit="'+action+'"]').first().tap()
  const table=async n=>{
   await maker.make(p,'table','furniture',[n,.8])
  }
  const read=()=>p.evaluate(()=>[CampClock.minutes(s),s.lumber,s.layout?.filter(f=>f.type==='table').length||0])
  p.setDefaultTimeout(30000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,350))})
  await p.addInitScript(()=>{localStorage.setItem('campAutonomy','false');localStorage.setItem('yaei.intro','done')})
  await p.goto(process.argv[2]||require('node:url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await p.waitForFunction(()=>typeof world!=='undefined'&&world&&document.fonts.status==='loaded')
  await p.evaluate(()=>{
   Field.configure(0);begin(false,Field.survey(0,210,0));Tempo.set(0)
   Object.assign(s,{eventSeed:1,lumber:10,turn:3,clockMinutes:440});save();hud()
  })
  const before=await read()
  await table(.78)
  await check(30)
  await table(.22)
  await check(60)
  // One step for the drag, one for the piece.
  await edit('undo');await check(60);await edit('undo');await check(30)
  await edit('redo');await edit('redo');await check(60)
  assert.deepEqual(await read(),before)
  await edit('save')
  await p.locator('#watchBar').waitFor()
  const after=[before[0]+60,0,2]
  assert.deepEqual(await read(),after)
  // Only the piece completed before 06:00 was present at dawn.
  assert.deepEqual(await p.evaluate(()=>s.layout.filter(f=>f.type==='table').map(f=>f.wear||0)),[6,0])
  await p.reload()
  await finish(p)
  assert.deepEqual(await read(),after)
  await p.evaluate(()=>{Tempo.set(0);startEditor()})
  await check(0)
  await p.locator('#buildItems [data-kind=table]').first().tap()
  await edit('turn');await check(0)
  await edit('save')
  assert.equal(await p.locator('#watchBar').count(),0)
  assert.deepEqual(await read(),after)
  assert.deepEqual(errors,[])
  console.log('Two assembled pieces, undo, redo, dawn, mid-job reload, rotation and no duplicate debit OK')
 }finally{await browser.close()}
})()
