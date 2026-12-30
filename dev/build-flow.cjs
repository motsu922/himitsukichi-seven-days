// One path from the camp dock to furniture, the draft layout and shelter upgrades.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1200,height:780},hasTouch:true,reducedMotion:'no-preference'}),errors=[]
  p.setDefaultTimeout(20000)
  p.on('pageerror',error=>errors.push(error.message))
  await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  await p.goto(process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const click=selector=>p.locator(selector).tap()
  const edit=action=>click('#designer [data-edit="'+action+'"]')
  const proposal='#modal [data-a=build][data-i="0"]'
  const snap=name=>p.screenshot({path:'dev/build-'+name+'.jpg',quality:90})
  const saved=()=>p.evaluate(()=>localStorage.getItem(key))
  const open=async()=>{
   await click('#campDock [data-group=build]')
   assert.equal(await p.locator('#campShelf [data-a=layout]').count(),1)
   assert.equal(await p.locator('#campShelf :is([data-a=craft],[data-a=buildMenu],[data-a=toggleTent])').count(),0)
   await click('#campShelf [data-a=layout]')
   for(const key of ['craft','upgrade']){
    const button=p.locator('#designer [data-edit="'+key+'"]')
    assert(await button.isVisible(),key+' missing')
    assert(await button.evaluate(b=>{
     const r=b.getBoundingClientRect()
     return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
    }),key+' not directly reachable')
   }
  }
  const place=async()=>{
   await edit('group2')
   await click('#buildItems [data-kind=table]')
   const r=await p.locator('#plot').boundingBox()
   await p.touchscreen.tap(r.x+r.width*.81,r.y+r.height*.81)
   assert(await p.locator('#designer [data-edit=undo]').isEnabled())
  }
  const funds=await p.evaluate(()=>{
   Field.configure(0);begin(false,Field.survey(0,210,0));Tempo.set(1)
   const cost=Game.cost(s,0)+Layout.woodFor({type:'table'},s)
   s.wood=cost-1;save();hud()
   return cost
  })
  const original=await saved()
  await open();await snap('start')
  await edit('craft');await click('#quitCraft')
  await p.locator('#craft').waitFor({state:'detached'})
  await place();await edit('upgrade')
  assert(await p.locator(proposal).isDisabled(),'must reserve wood for draft furniture')
  await click('#modal [data-a=close]')
  assert(await p.locator('#designer [data-edit=undo]').isEnabled())
  await edit('cancel')
  assert.equal(await saved(),original)
  await p.setViewportSize({width:390,height:844})
  await p.evaluate(cost=>{s.wood=cost;save();hud()},funds)
  const before=await saved()
  await open();await snap('mobile')
  await place();await edit('upgrade')
  assert(await p.locator(proposal).isEnabled())
  assert(await p.locator('#modal [data-a=toggleTent]').isVisible())
  await snap('upgrade')
  await click(proposal)
  assert.equal(await saved(),before)
  await snap('confirm')
  await click('[data-edit=commitUpgrade]')
  await p.waitForSelector('#watchBar')
  assert.equal(await p.locator('#designer').count(),0)
  await require('./finish-watch.cjs')(p)
  const current=JSON.parse(await saved())
  assert.deepEqual(current.built,[0])
  assert.equal(current.wood,0)
  assert.equal(current.layout.filter(p=>p.type==='table').length,1)
  assert.equal(current.turn,1)
  assert.deepEqual(errors,[])
  console.log('Layout, craft, unspent wood, cancellation, confirmed upgrade and animation passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
