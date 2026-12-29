const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1160,height:730},hasTouch:true}),errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))})
  p.setDefaultTimeout(40000)
  await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await p.evaluate(()=>{
   Field.configure(324916);begin(false,Field.survey(0,210,0))
   s.layout=['RFdesk','computer','RFeasel','RFpottery','RFloom','camera'].map((type,i)=>({type,x:i<3?3.75:-3.75,z:(i%3-1)*3,r:0}))
   s.stress=99;s.wattHours=0;watchOn=false;hud()
  })
  const launch=p.locator('#devicePanel [data-a=studio]')
  const dialog=p.locator('#studio'),paper=dialog.locator('canvas'),text=dialog.locator('textarea')
  const button=id=>dialog.locator('[data-studio='+id+']')
  const snap=name=>p.screenshot({path:'dev/studio-'+name+'.jpg',quality:91})
  const panel=k=>p.evaluate(type=>Appliances.open(Layout.initial(s).findIndex(o=>o.type===type)),k)
  const open=async k=>{
   await panel(k);await launch.click();await dialog.waitFor()
   assert(await button('finish').isDisabled(),k+' finished without interaction')
  }
  const close=async()=>{await button('close').click();await dialog.waitFor({state:'detached'})}
  const finish=async k=>{
   assert(await button('finish').isEnabled(),k)
   const predicted=await p.evaluate(type=>{
    const copy=structuredClone(s)
    if(!Game.act(copy,'device',type))throw Error(type+' unavailable')
    return [copy.wattHours,copy.stress,copy.turn,copy.deviceAt[type],copy.pastimes]
   },k)
   await button('finish').evaluate(el=>{el.click();el.click()})
   await dialog.waitFor({state:'detached'})
   assert.deepEqual(await p.evaluate(type=>[s.wattHours,s.stress,s.turn,s.deviceAt[type],s.pastimes],k),predicted,k)
  }
  await panel('computer')
  assert(await launch.isDisabled())
  await p.locator('#devicePanel [data-device=close]').click()
  await p.evaluate(()=>{s.wattHours=60;hud()})
  await open('RFdesk');await text.fill('下書き');await close()
  assert.deepEqual(await p.evaluate(()=>[localStorage.getItem('campStudioJournal.v1'),s.stress]),[null,99])
  const entry='森で初めての夜。\n<b>この文字はそのまま表示</b>'
  await open('RFdesk');await text.fill(entry);await finish('RFdesk')
  await open('computer')
  await dialog.locator('summary').click()
  assert.equal(await dialog.locator('details p').textContent(),entry)
  assert.equal(await dialog.locator('details b').count(),0)
  await text.fill('明日は渓流へ。');await snap('journal');await finish('computer')
  assert.deepEqual(await p.evaluate(()=>[JSON.parse(localStorage.getItem('campStudioJournal.v1')).length,s.wattHours]),[2,40])
  const png=async()=>{
   const [file]=await Promise.all([p.waitForEvent('download'),button('save').click()])
   assert.match(file.suggestedFilename(),/\.png$/)
   assert.equal(await file.failure(),null)
  }
  const stroke=async()=>{
   const r=await paper.boundingBox()
   await p.mouse.move(r.x+r.width*.31,r.y+r.height*.17);await p.mouse.down()
   await p.mouse.move(r.x+r.width*.22,r.y+r.height*.6,{steps:12});await p.mouse.up()
  }
  await open('RFeasel')
  const pixel=()=>paper.evaluate(el=>Array.from(el.getContext('2d').getImageData(279,95,1,1).data))
  const blank=await pixel()
  await stroke();assert.notDeepEqual(await pixel(),blank)
  await button('undo').click();assert.deepEqual(await pixel(),blank)
  await stroke();await png();await finish('RFeasel')
  await open('RFpottery')
  const shape=()=>paper.evaluate(el=>el.toDataURL().length)
  const original=await shape()
  await stroke();assert.notEqual(await shape(),original)
  await dialog.locator('.studioColors button').nth(2).click()
  await snap('pottery');await finish('RFpottery')
  await open('camera')
  await button('inside').click();await button('shutter').click()
  assert.deepEqual(await paper.evaluate(el=>[el.width,el.height]),[810,900])
  await button('outside').click()
  assert.deepEqual(await paper.evaluate(el=>[el.width,el.height]),[1242,900])
  await snap('photo');await png();await finish('camera')
  await p.setViewportSize({width:390,height:844})
  await open('RFloom')
  const r=await paper.boundingBox()
  await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)
  await button('reset').click();assert(await button('finish').isDisabled())
  await stroke();await snap('loom');await finish('RFloom')
  assert.deepEqual(errors,[])
  console.log('Journal, power gating, drawing, pottery, PNG photos and mobile loom passed')
 }finally{await b.close()}
})()
