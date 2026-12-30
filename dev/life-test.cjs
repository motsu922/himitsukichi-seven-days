const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1280,height:800}}),errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e)})
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,440))}})
  p.setDefaultTimeout(23000)
  await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const snap=async label=>{await p.waitForTimeout(420);await p.screenshot({path:'dev/'+label+'.jpg',quality:91})}
  const edit=id=>p.locator('[data-edit='+id+']').first().click()
  await snap('ultra-title')
  assert(await p.evaluate(()=>world.ultra))
  await p.locator('[data-a=quality]').click()
  assert(!await p.evaluate(()=>world.ultra))
  await p.locator('[data-a=quality]').click()
  await p.evaluate(()=>{
   const original=Expedition
   Expedition=(w,...args)=>{
    window.w=w;window.stage=original(w,...args)
    const f=stage.frame;stage.frame=t=>f(window.fixed??t)
    return stage
   }
   begin(false,Field.survey(0,220,38))
   s.lumber=200;hud()
  })
  const maker=require('./maker.cjs')
  let r
  const move=(a,b,steps=2)=>p.mouse.move(r.x+r.width*(.5+a/14),r.y+r.height*(.5+b/14),{steps})
  const stroke=async (i,x,z,a,b)=>{
   const type={0:'deck',1:'wall',6:'bench'}[i]
   await maker.make(p,type,type==='bench'?'furniture':'house')
   r=await p.locator('#plot').boundingBox()
   if(type==='bench')await maker.put(p,.5+x/14,.5+z/14)
   else{
    await move(x,z);await p.mouse.down();await move(a,b,4)
    await snap('ultra-place'+i)
    await p.mouse.up()
   }
  }
  await stroke(0,-2,4,2,6)
  await edit('undo');await edit('redo')
  await stroke(1,-2,3,2,3)
  await stroke(6,1.5,5,1.5,5)
  await edit('preview');await snap('ultra-3d')
  await edit('save')
  const finish=()=>require('./finish-watch.cjs')(p)
  await finish()
  const pieces=await p.evaluate(()=>s.layout.map(p=>p.type))
  console.log(pieces)
  assert.equal(pieces.filter(v=>v==='deck').length,6)
  assert.equal(pieces.filter(v=>v==='wall').length,3)
  assert.equal(pieces.at(-1),'bench')
  assert.equal(await p.evaluate(()=>s.lumber),124)
  await p.evaluate(()=>{
   s.queue=[['rest',0,s.layout.findIndex(p=>p.type==='bench')]]
   Planner.run()
  })
  const paused=()=>p.locator('#pauseWatch').click()
  const at=async t=>p.evaluate(t=>{window.fixed=t||stage.duration/2;stage.dirty=true},t)
  await paused();await at();await snap('ultra-rest');await finish()
  await p.locator('#autoStatus').waitFor({state:'detached'})
  await p.evaluate(()=>{
   begin(false,Field.survey(0,-164,0))
   window.fixed=null
   s.queue=[['drift',0],['gear',9],['wood',1]]
   Planner.run()
  })
  await finish();await finish();await paused()
  const t=await p.evaluate(()=>{
   if(!s.bag.includes(9))throw Error('missing boat')
   for(let t=2;t<stage.duration/2;t+=3){
    const text=stage.frame(t)
    if(text.includes('ボート'))return t+5
   }
   throw Error('no river crossing')
  })
  await at(t);await snap('ultra-boat')
  assert.match(await p.locator('#phase').textContent(),/ボート/)
  await at(await p.evaluate(t=>stage.duration-t,t));await snap('ultra-boat-back')
  assert.match(await p.locator('#phase').textContent(),/ボート/)
  await finish()
  await p.locator('#autoStatus').waitFor({state:'detached'})
  await p.setViewportSize({width:390,height:844})
  await require('./nav.cjs')(p,'layout')
  await p.locator('[data-a=layout]:visible').first().click()
  await snap('ultra-edit-mobile')
  await edit('cancel')
  await require('./nav.cjs')(p,'autopilot')
  await p.locator('[data-a=autopilot]').click();await snap('ultra-life-mobile')
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
