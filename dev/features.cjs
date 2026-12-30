// Browser integration checks. Run against the portable build or pass the Pages URL.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const open=process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1280,height:768},reducedMotion:'no-preference'})
  const errors=[]
  p.setDefaultTimeout(30000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',e=>{if(e.type()==='error'){errors.push(e.text().slice(0,350));console.error(errors.at(-1))}})
  await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  await p.goto(open)
  const snap=async name=>{
   await p.waitForTimeout(360)
   await p.screenshot({path:'dev/features-'+name+'.jpg',quality:92})
  }
  const click=selector=>p.locator(selector).first().click()
  const action=async op=>{
   await require('./nav.cjs')(p,op)
   await click('[data-a="'+op+'"]:visible')
  }
  const card=type=>p.locator('#buildItems [data-kind="'+type+'"]')
  const edit=op=>click('#designer [data-edit="'+op+'"]')
  const place=async(x,z)=>{
   const r=await p.locator('#plot').boundingBox()
   await p.mouse.click(r.x+r.width*(.5+x/14),r.y+r.height*(.5+z/14))
  }
  // Search for a valid seeded camp with a real first-trip find. Do not replace
  // the discovery logic, save, graphics or game rules with mocks.
  const site=await p.evaluate(()=>{
   Field.configure(0)
   const trip=Expedition
   Expedition=(w,...args)=>{window.envTest=w;return trip(w,...args)}
   for(let z=0;z<470;z++)for(let x=130;x<460;x++){
    if(Salvage.pick({map:0,site:{x,z},turn:0},'get')!=='tv')continue
    const choice=Field.survey(0,x,z)
    if(choice.err||Salvage.pick(Game.start(0,choice),'get')!=='tv')continue
    begin(false,choice);s.queue=[['get',0]];Planner.run()
    return [x,z]
   }
  })
  assert(site,'expected a reachable camp where the first trip finds a TV')
  await require('./finish-watch.cjs')(p)
  await p.locator('#autoStatus').waitFor({state:'detached'})
  assert.deepEqual(await p.evaluate(()=>[s.turn,s.lastFind,s.salvage.tv,s.collection.tv]),[0,'tv',1,1])
  console.log('TV discovered on a real outing at',site)
  await action('cookMenu')
  await click('#modal [data-a=rationMenu]')
  await snap('rations')
  await click('#modal [data-a=pack][data-i="0"]')
  await require('./finish-watch.cjs')(p)
  assert.deepEqual(await p.evaluate(()=>[s.turn,Game.portions(s),s.lastSnack]),[0,1,null])
  for(let i=0;i<2;i++){
   // Two nearby outings no longer take a whole day or guarantee hunger.
   if(i===1)await p.evaluate(()=>{s.full=Game.rationThreshold;hud()})
   await action('materialsMenu')
   await click('#modal [data-a=wood]')
   await require('./finish-watch.cjs')(p)
  }
  assert.deepEqual(await p.evaluate(()=>[s.turn,Game.portions(s),s.lastSnack?.i,s.lastSnack?.gain]),[0,0,0,24])
  console.log('Packed food consumed outdoors',await p.evaluate(()=>s.log[0]))

  // Assemble the lamp in the evening, with enough planks for the post.
  await p.evaluate(()=>{s.turn=2;s.clockMinutes=290;s.lumber=Layout.woodFor({type:'light'},s);hud()})
  await action('layout')
  await edit('group4')
  await card('tv').locator('img').waitFor()
  assert(await card('tv').locator('img').evaluate(i=>i.naturalWidth>0&&i.naturalHeight>0))
  await card('tv').click();await place(2,1.25)
  assert(await card('tv').isDisabled())
  assert(await p.locator('[data-edit=copy]').isDisabled())
  await edit('undo');assert(await card('tv').isEnabled())
  await edit('redo');assert(await card('tv').isDisabled())
  await edit('group3');await card('light').click();await place(-1.75,.75)
  await snap('editor')
  await edit('save')
  await require('./finish-watch.cjs')(p)
  assert.deepEqual(await p.evaluate(()=>[s.turn,s.lumber,s.salvage.tv,s.layout.map(o=>o.type)]),[3,0,0,['shelter','tv','light']])
  // Real time-of-day interpolation finishes before sampling point lights.
  await p.waitForFunction(()=>envTest.sky.intensity<.65&&envTest.scene.getObjectByName('Camp lights').children.some(l=>l.isPointLight&&l.intensity>4))
  const lights=()=>p.evaluate(()=>envTest.scene.getObjectByName('Camp lights').children.filter(l=>l.isPointLight).map(l=>l.intensity))
  await snap('lantern')
  const lantern=await lights()
  console.log('Lantern',lantern)
  assert(lantern.some(n=>n>4))
  assert.equal(lantern.at(-1),0)
  await action('fireMenu')
  await click('#modal [data-a=gear][data-i="10"]')
  await require('./finish-watch.cjs')(p,true)
  await p.waitForFunction(()=>s.torchOn&&envTest.scene.getObjectByName('Camp lights').children.filter(l=>l.isPointLight).at(-1).intensity>0)
  await snap('torch')
  console.log('Lantern and torch intensities',await lights())

  // Project the placed device onto the canvas and click its geometry.
  const hit=await p.evaluate(()=>{
   const parts=Layout.initial(s),index=parts.findIndex(piece=>piece.type==='tv'),piece=parts[index]
   const {cam}=envTest
   for(const y of [.28,.2,.45,.12]){
    const v=new THREE.Vector3(piece.x,Layout.base(s.site,piece)+y,piece.z).project(cam)
    const x=(1+v.x)*innerWidth/2,z=(1-v.y)*innerHeight/2
    if(world.buildView.pick(x,z,true)===index)return [x,z]
   }
  })
  assert(hit,'TV should be reachable from the default camp camera')
  await p.mouse.click(...hit)
  const active='#devicePanel[open]'
  await p.locator(active).waitFor()
  await snap('appliance')
  const before=await p.evaluate(()=>[s.hp,s.stress])
  assert(await p.locator(active+' .deviceButtons button').isDisabled())
  await click(active+' [data-device=charge]')
  await click(active+' .deviceButtons button:not(:disabled)')
  assert.deepEqual(await p.evaluate(()=>[s.hp,s.stress,s.wattHours,s.deviceAt.tv]),[before[0]-6,Math.max(0,before[1]-17),88,3])
  assert(await p.evaluate(()=>!!Appliances.reason(s,'tv')))
  await require('./finish-watch.cjs')(p,true)
  const kitchen=await p.evaluate(()=>{
   const test=structuredClone(s)
   test.layout.push({type:'microwave',x:0,z:3,r:0})
   test.full=20;test.wood=0;test.food[2]=1
   return [Game.act(test,'device','microwave:1'),test.food[2],test.wood,test.full,test.wattHours]
  })
  assert.deepEqual(kitchen,[true,0,0,50,30])

  await action('explore')
  await p.locator('#torchSwitch').waitFor()
  await p.keyboard.press('f')
  await p.waitForFunction(()=>!s.torchOn)
  await click('#torchSwitch')
  await p.waitForFunction(()=>s.torchOn)
  await snap('walk')
  await click('#back')
  await action('journal')
  await click('#modal [data-a=collection]')
  await p.locator('#collectionDialog .bookPortrait img').waitFor()
  assert.equal(await p.locator('.bookGrid button').count(),82)
  assert.equal(await p.locator('.bookGrid .collected').count(),await p.evaluate(()=>Object.keys(s.collection).length))
  assert.equal(await p.locator('.bookGrid .unknown img').count(),0)
  await snap('collection')
  for(const [group,count] of [['家電',40],['家具',40],['塗料',2]]){
   await p.locator('#collectionDialog nav').getByRole('button',{name:group,exact:true}).click()
   assert.equal(await p.locator('.bookGrid button').count(),count)
  }
  await p.keyboard.press('Escape')

  // Verify that every thumbnail is actually visible, not merely a valid URL.
  const bad=await p.evaluate(async()=>{
   const canvas=document.createElement('canvas')
   canvas.width=canvas.height=64
   const context=canvas.getContext('2d',{willReadFrequently:true}),invalid=[]
   for(const type of Salvage.types){
    const img=new Image()
    img.src=world.thumbnail(type)
    await img.decode()
    context.clearRect(0,0,64,64);context.drawImage(img,0,0,64,64)
    const pixels=context.getImageData(0,0,64,64).data
    let count=0
    for(let i=3;i<pixels.length;i+=4)if(pixels[i]>48)count++
    if(count<50||count===4096)invalid.push([type,count])
   }
   return invalid
  })
  assert.deepEqual(bad,[])
  assert.deepEqual(errors,[])
  console.log('Passed night lighting, field torch, appliance power and effects, collection and 82 visible thumbnails')
 }finally{await browser.close()}
})()
