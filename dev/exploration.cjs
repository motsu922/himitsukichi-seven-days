const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[]
  p.setDefaultTimeout(30000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const click=async a=>{await require('./nav.cjs')(p,a);await p.locator('[data-a="'+a+'"]:visible').first().click()}
  const pick=k=>p.locator('[data-item="'+k+'"]').click()
  const stock=()=>p.evaluate(()=>[s.wood,s.pieces?.length||0,s.soil||0,s.turn])
  const frames=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  await p.evaluate(()=>{
   Field.configure(324916);begin(false,Field.survey(0,210,0))
   const old=TrailCompass
   TrailCompass=(ui,position,...args)=>{window.feet=position;return old(ui,position,...args)}
   const photos=CampPhotos
   try{CampPhotos=w=>w;window.rig=world.postcard()}finally{CampPhotos=photos}
  })
  await click('explore');await frames()
  assert.equal(await p.locator('#mode,#descend').count(),0)
  assert(!/自由建築|無制限|上昇|下降/.test(await p.locator('#roam').textContent()))
  await pick('timber')
  assert((await p.locator('#modeTip').textContent()).includes('5本'))
  await p.mouse.click(500,362)
  assert.deepEqual(await stock(),[0,0,0,0])
  await p.evaluate(()=>s.wood=5)
  await p.mouse.click(500,362)
  assert.deepEqual(await stock(),[0,1,0,0])
  const part=await p.evaluate(()=>s.pieces[0])
  assert.equal(part.woodPaid,20)
  // Holding Space must end in a landing even if the key has not been released.
  const base=await p.evaluate(()=>feet.y)
  await p.keyboard.down('Space')
  await p.waitForFunction(y=>feet.y>y+.25,base)
  await p.waitForFunction(y=>Math.abs(feet.y-y)<.01,base)
  await p.keyboard.up('Space')
  // Test digging away from the protected camp, then replacing that exact cell.
  await p.evaluate(()=>{
   const z=Layout.radius+6
   feet.set(0,Resources.earth(s,0,z),z)
  });await frames()
  await p.mouse.move(500,245);await p.mouse.down();await p.mouse.move(500,390);await p.mouse.up();await frames()
  await pick('dig')
  await p.mouse.click(705,438)
  assert.deepEqual(await stock(),[0,1,1,0])
  await frames()
  const center=await p.evaluate(()=>{
   const [x,z]=Object.keys(s.dug)[0].split(',').map(n=>n/2+.25)
   const v=new THREE.Vector3(x,Resources.earth(s,x,z),z).project(rig.cam)
   return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2]
  })
  await pick('soil')
  await p.mouse.click(...center)
  assert.deepEqual(await stock(),[0,1,0,0])
  assert.deepEqual(await p.evaluate(()=>s.dug),{})
  await p.locator('#back').click();await p.reload()
  await p.locator('body.play #campDock').waitFor();await click('explore');await frames()
  assert.deepEqual(await stock(),[0,1,0,0])
  assert.deepEqual(await p.evaluate(()=>s.pieces[0]),part)
  await pick('erase')
  await p.mouse.click(500,362)
  assert.deepEqual(await stock(),[5,0,0,0])
  assert.equal(await p.evaluate(()=>s.sandbox),undefined)
  await p.locator('#back').click()
  assert.deepEqual(errors,[])
  console.log('Survival-only exploration, timber cost and refund, jumping, earthwork and reload passed')
 }finally{await b.close()}
})()
