const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1280,height:760}}),errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await p.evaluate(()=>{
   const old=Game.start(0,Field.survey(0,-391,-244))
   Object.assign(old,{end:'won',turn:28,built:[0,2],water:5,stress:46,wood:31,pit:[1,2],serial:3})
   old.food[1]=2
   localStorage.setItem(key,JSON.stringify(old))
  })
  await p.reload()
  const button=a=>p.locator('[data-a="'+a+'"]:visible').first()
  const action=async a=>{await require('./nav.cjs')(p,a);await button(a).click()}
  assert.match(await button('resume').innerText(),/8日目/)
  await button('resume').click()
  assert.deepEqual(await p.evaluate(()=>[s.turn,s.end,s.wood,s.built,JSON.parse(localStorage.getItem(key)).end]),[28,'',31,[0,2],''])
  await p.waitForTimeout(600)
  const snap=async name=>p.screenshot({path:'dev/'+name+'.jpg',quality:86})
  await snap('endless')
  await action('momentMenu')
  await p.locator('[data-memory="0"]').click()
  await p.locator('[data-memory-now]').click()
  await p.waitForSelector('#watchBar.following')
  await p.waitForTimeout(1100)
  await require('./finish-watch.cjs')(p)
  assert.deepEqual(await p.evaluate(()=>[s.turn,s.water,s.food[1],s.stress]),[28,4,1,36])
  await p.evaluate(()=>{s.turn=400;hud()})
  await action('sunView')
  await p.waitForFunction(()=>document.querySelector('#solarTime').textContent.includes('日の出'))
  await snap('sky')
  await action('sunView')
  assert.equal(await p.evaluate(()=>s.turn),400)
  for(const [width,height] of [[1024,768],[390,810],[844,390],[320,600]]){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(300)
   const blocked=await p.evaluate(()=>Array.from(document.querySelectorAll('#campDock button,#campShelf button,#immersive')).filter(b=>{
    const r=b.getBoundingClientRect()
    return r.width&&!b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
   }).map(b=>b.dataset.a||b.dataset.group||b.id))
   if(blocked.length)console.log(width,'Overlap',blocked)
   await snap('field-'+width)
  }
  assert.deepEqual(errors,[])
  console.log('Legacy resume, tea, sky preview and 101st day passed')
 }finally{await b.close()}
})()
