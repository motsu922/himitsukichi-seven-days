const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1160,height:730}}),errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  p.setDefaultTimeout(60000)
  await p.addInitScript(()=>{
   localStorage.setItem('campQuality','standard')
   localStorage.setItem('campAutonomy','false')
  })
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await p.evaluate(()=>{
   // World already owns the camper. Borrow the photo callback to observe
   // that same rig without taking a postcard or creating another actor.
   const photos=CampPhotos
   let actor
   try{CampPhotos=w=>w.actor;actor=world.postcard()}finally{CampPhotos=photos}
   Field.configure(324916);watchOn=false;begin(false,Field.survey(0,-284,-164))
   Tempo.set(4);world.explore()
   const pose=actor.pose
   window.slopeTest={step:'ready',sample:null}
   actor.pose=(t,options)=>{
    pose(t,options)
    const {x,y,z}=actor.root.position
    const distance=Math.hypot(x+.65,z-4.08)
    const {step}=slopeTest
    // The default camera's left direction crosses a natural slope, cresting
    // at a grade of .74 after 14 m. Turn around beyond the steep section.
    if(!(step==='flat'&&distance>=2||step==='up'&&distance>=12.4||
         step==='turn'&&distance>=17.5||step==='down'&&distance<=12.9||
         step==='home'&&distance<=4))return
    const {grade=0,effort=0,scramble=0}=options.hike||{}
    const stick=actor.root.getObjectByName('WalkingStick')
    slopeTest.sample={step,distance,y,grade,effort,scramble,stick:!!stick?.visible}
    // Finish rendering this frame, then suspend subsequent world frames.
    // Software rendering can vary widely in speed between screenshots.
    world.region(()=>{})
   }
  })
  await p.waitForSelector('#roam')
  async function advance(step,shot=false){
   await p.evaluate(step=>{
    slopeTest.step=step;slopeTest.sample=null
    world.region(null)
   },step)
   await p.waitForFunction(()=>slopeTest.sample)
   const sample=await p.evaluate(()=>slopeTest.sample)
   console.log(sample)
   if(shot)await p.screenshot({path:'dev/hill-'+step+'.jpg',quality:93})
   return sample
  }
  await p.keyboard.down('a')
  const flat=await advance('flat'),up=await advance('up',true),turn=await advance('turn')
  await p.keyboard.up('a')
  await p.keyboard.down('d')
  const down=await advance('down',true),home=await advance('home')
  await p.keyboard.up('d')
  await p.evaluate(()=>{slopeTest.step='done';world.region(null)})
  assert(!flat.stick&&!home.stick)
  assert(up.y>flat.y+1&&turn.y>up.y&&turn.y>down.y&&down.y>home.y+1)
  assert(up.grade>=.575&&up.effort>0&&up.scramble>.65&&up.stick)
  assert(down.grade<-.30&&down.scramble<.1&&down.stick)
  assert.deepEqual(errors,[])
  console.log('Free exploration, steep ascent, braced descent and stowing the walking stick passed')
 }finally{await b.close()}
})()
