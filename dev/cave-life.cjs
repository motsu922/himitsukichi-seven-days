const {chromium}=require('playwright'),assert=require('node:assert/strict')
const open=process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  for(const kind of ['cave','falls']){
   const p=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'no-preference'}),errors=[]
   p.setDefaultTimeout(40000)
   p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
   p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,400))})
   await p.addInitScript(()=>{
    localStorage.setItem('campQuality','ultra')
    localStorage.setItem('campAutonomy','false')
   })
   const click=sel=>p.locator(sel).first().click()
   const settle=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
   await p.goto(open)
   await click('#wardrobe [data-save]')
   await p.uncheck('#publicStart')
   await click('[data-a=go]')
   await p.fill('#fieldSeed','324916')
   await click('#applySeed')
   await p.waitForFunction(()=>Field.seed===324916)
   const markers=p.locator('#mapMarkers button[data-landmark='+kind+']')
   assert.equal(await markers.count(),2)
   await markers.first().click()
   assert.match(await p.locator('#siteData').innerText(),kind==='cave'?/洞窟/:/滝/)
   await click('#landHere')
   await p.waitForSelector('#campDock',{state:'attached'})
   await require('./site.cjs').finishTent(p)
   await p.waitForSelector('#campDock')
   await settle()
   const inspect=()=>p.evaluate(kind=>{
    const photos=CampPhotos
    let w
    try{CampPhotos=env=>env;w=world.postcard()}finally{CampPhotos=photos}
    const cave=kind==='cave',model=w.scene.getObjectByName(cave?'CampCave':'Waterfall')
    if(!model?.visible)throw Error('Missing landmark '+kind)
    const parts=[]
    model.traverseVisible(o=>{
     if(!o.isMesh)return
     if(!o.geometry.attributes.position.array.every(Number.isFinite))throw Error(o.name+' contains invalid positions')
     parts.push(o.name)
    })
    const {x,z}=Field.landmarks(0).find(o=>o.kind===kind)
    const site=s.site
    const rain=structuredClone(s)
    while(rain.turn<60&&!Game.weather(rain).rain)rain.turn++
    return {
     map:s.map,seed:site.seed,selected:!!site[kind],coords:[site.x-x,site.z-z],
     offset:[model.position.x,model.position.z],tent:Game.hasTent(s),layout:Layout.initial(s).filter(o=>o.folding).length,
     turn:s.turn,rain:Game.weather(rain).rain,exposure:Game.climate(rain).rain,ultra:world.ultra,parts
    }
   },kind)
   const before=await inspect(),offset=kind==='cave'?0:20
   console.log(kind,before)
   assert.deepEqual([before.map,before.seed,before.selected,before.turn,before.tent,before.layout,before.ultra],[0,324916,true,0,true,1,true])
   assert.deepEqual(before.coords,[0,offset])
   assert.deepEqual(before.offset,[0,offset?-offset:0])
   assert(before.parts.length>0)
   assert(before.rain>0)
   if(kind==='cave')assert.equal(before.exposure,0)
   else{
    assert(before.parts.includes('Falling water')&&before.parts.includes('Plunge pool'))
    await p.evaluate(()=>world.reset())
    await p.mouse.move(640,440)
    await p.mouse.down()
    await p.mouse.move(690,392,{steps:5})
    await p.mouse.up()
    await p.mouse.wheel(0,920)
   }
   await settle()
   await p.screenshot({path:'dev/'+kind+'.jpg',quality:92})
   await p.reload()
   await p.waitForSelector('#campDock')
   await settle()
   const restored=await inspect()
   assert.deepEqual(restored,before)
   assert.deepEqual(errors,[])
   await p.close()
  }
  console.log('Cave and waterfall markers, camp sites, mesh data, shelter and reload passed')
 }finally{await browser.close()}
})()
