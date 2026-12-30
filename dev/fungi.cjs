const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1160,height:730}}),errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  p.setDefaultTimeout(32000)
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const click=sel=>p.locator(sel).first().click()
  const snap=async name=>p.screenshot({path:'dev/'+name+'.jpg',quality:88})
  const trial=await p.evaluate(()=>{
   const scene=new THREE.Scene(),fungi=Fungi({scene,ground:()=>0}),botany=Botany({scene,ground:()=>0})
   for(let n=1;n<20;n++){
    Field.configure(n)
    const state=Game.start(0,Field.survey(0,212,0))
    fungi.reset();botany.reset();botany.frame({at:new THREE.Vector3(0,0,4),area:0,state,ultra:true})
    fungi.frame({at:new THREE.Vector3(0,0,4),area:0,state,ultra:true})
    const item=fungi.subjects().find(i=>{
     const {x,z}=i.object.position
     return i.foodId>=27&&z>2.45&&Math.hypot(x+.65,z-4.08)<2.58&&Math.abs(x+.65)>.73
    })
    if(item)return [n,item.key,item.name,item.foodId]
   }
  })
  console.log(trial);assert(trial)
  const [seed,key,name,food]=trial
  await p.evaluate(seed=>{Field.configure(seed);begin(false,Field.survey(0,212,0));s.wood=5;s.eventSeed=1;hud()},seed)
  await click('[data-group=collect]');await click('[data-a=explore]')
  await p.waitForTimeout(600)
  const pos=await p.evaluate(key=>{
   const entry=world.fieldNotes.visible().find(o=>o.item.key===key)
   return entry&&[entry.x,entry.y,document.elementFromPoint(entry.x,entry.y)?.id]
  },key)
  console.log(pos)
  assert(pos&&pos[2]==='scene')
  await p.mouse.click(pos[0],pos[1])
  await p.locator('.notesPicking button').waitFor()
  await click('.shutter');await p.waitForSelector('.notesResult button')
  await snap('mushroom')
  await click('.notesPicking button')
  await p.waitForSelector('#watchBar')
  await p.waitForFunction(()=>document.getElementById('phase').textContent.includes('を採る'))
  await snap('mushroom-harvest')
  await require('./finish-watch.cjs')(p)
  await p.waitForSelector('#roam')
  assert.deepEqual(await p.evaluate(([key,id])=>[s.turn,s.food[id],s.picked[key],s.fresh[id].length,world.fieldNotes.visible().some(o=>o.item.key===key)],[key,food]),[1,1,9,1,false])
  await click('#back')
  await click('[data-group=live]');await click('[data-a=cookMenu]')
  assert((await p.locator('#modal').innerText()).includes(name))
  await snap('mushroom-dish')
  assert.deepEqual(errors,[])
  console.log('Mushroom camera, harvesting on foot, stock, cooldown and cooking passed')
 }finally{await b.close()}
})()
