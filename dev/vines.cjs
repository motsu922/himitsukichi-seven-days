const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:390,height:790},hasTouch:true}),errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  p.setDefaultTimeout(30000)
  await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const report=await p.evaluate(()=>{
   const play=Expedition
   Expedition=(w,terrain,...args)=>{
    const stage=play(w,terrain,...args),draw=stage.frame
    window.testTrip={w,stage,draw,initial:stage.duration}
    stage.frame=()=>'採集地へ'
    return stage
   }
   Field.configure(1);begin(false,Field.survey(0,147,-29));s.eventSeed=1
   const find=Vines.find,rolls=[.0799,.99999]
   const trial=(a,v,state=s,local=false)=>find(state,structuredClone(state),a,0,local,()=>v)
   const weather=structuredClone(s)
   while(!Skills.raining(weather))weather.turn++
   const skip=[trial('get',.08),trial('forage',0,s,true),trial('rest',0),trial('stone',0,weather),trial('wood',0,{...s,turn:3})]
   Vines.find=(...args)=>find(...args,()=>rolls.shift())
   hud()
   if(!perform('get',0))throw Error('No outing')
   const {stage,draw,initial}=testTrip
   let picked=false,before=false
   for(let t=.1;t<Math.min(initial,14);t+=.11){
    const message=draw(t)
    if(message.includes('蔦を採る'))before=true
    if(message.includes('蔦を発見')){picked=true;break}
   }
   return {skip,picked,before,n:s.vine,seconds:Math.round((stage.duration-initial)*10)}
  })
  assert.deepEqual(report,{skip:[0,0,0,0,0],picked:true,before:true,n:3,seconds:34})
  await require('./finish-watch.cjs')(p)
  assert.equal(await p.evaluate(()=>s.vine),3)
  await p.evaluate(()=>{show('materialsMenu')})
  await p.locator('#modal [data-a=processMenu]').click()
  await p.screenshot({path:'dev/process-menu.jpg',quality:89})
  assert.equal(await p.locator('#modal [data-a=process]').count(),3)
  await p.locator('#modal [data-a=process][data-i="0"]').click()
  await require('./finish-watch.cjs')(p)
  assert.deepEqual(await p.evaluate(()=>[s.vine,s.plantRope]),[0,1])
  const reserved=await p.evaluate(()=>{
   s.vine=6;s.queue=[['process',0],['process',0]]
   const rows=Planner.simulate()
   return [s.vine,s.plantRope,Autonomy.allowed(s,['process',0]),JSON.stringify(rows).includes('植物のロープ')]
  })
  assert.deepEqual(reserved,[6,1,false,true])
  assert.deepEqual(errors,[])
  console.log('Rare roadside encounter, vine yield, complete playback, recipe menu and queue passed.')
 }finally{await b.close()}
})()
