'use strict'
const assert=require('node:assert/strict'),mobile=!!process.env.YAEI_WEBKIT
const {chromium,webkit}=require(mobile?'playwright-core':'playwright')
;(async()=>{
 const b=await (mobile?webkit.launch():chromium.launch({channel:process.env.BROWSER_CHANNEL,args:['--enable-unsafe-swiftshader']}))
 try{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'ja-JP',serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  p.setDefaultTimeout(24000)
  const tap=async q=>p.locator(q).first().tap()
  const shot=async name=>{await p.waitForTimeout(300);await p.screenshot({path:'dev/157-'+name+'.jpg',quality:92})}
  const close=async()=>tap('#modal header [data-a=close]')
  await p.addInitScript(()=>{for(const [k,v] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(k,v)})
  await p.goto(process.argv[2])
  await p.waitForSelector('#playerName')
  await p.evaluate(()=>{
   Tempo.set(0);Field.configure(0);area=0;begin(false,Field.survey(0,397,130));closeMenu()
   Object.assign(s,{turn:40,clockMinutes:120,eventSeed:2,water:5,raw:8,wood:40,full:80,stress:25,pit:[1,2],serial:3,built:[],layout:[{type:'campChair',x:0,z:0,r:0},{type:'table',x:0,z:1,r:0}],spotId:0,makeNews:true})
   Object.assign(s,{tentAt:-1,woodVersion:2,lumber:55,plantRope:6,cloth:3,weave:3,guide:null,layout:[],weaving:{done:2,day:9}})
   const capture=Expedition
   Expedition=(w,...args)=>{window.stageWorld=w;return capture(w,...args)}
   s.food[1]=3;s.layout=Layout.initial(s);save();hud()
  })

  await p.evaluate(()=>startEditor({item:'astroBed',at:{x:2,z:1,r:0}}))
  const confirm='#designer [data-edit=save]'
  assert(!await p.locator(confirm).isDisabled())
  await tap(confirm)
  const finish=require('./finish-watch.cjs')
  for(let d=1;d<=4;d++){
   await p.waitForSelector('#watchBar.following')
   const label=await p.evaluate(()=>[s.log[0],Journey.current?.stage?.assembly?.length])
   console.log(d,label)
   assert.equal(label[1],1)
   await finish(p)
   const result=await p.evaluate(()=>{
    const f=s.layout.find(p=>p.type==='astroBed'),i=Layout.initial(s).findIndex(p=>p.type==='astroBed')
    const thing=TouchMenu.sections(s,f,i,false)
    const count=stageWorld.roots()['extra'+i].children.find(q=>q.name==='extra'+i)?.geometry.attributes.position.count
    return {done:f.joinery?.done??4,role:Game.furnitureRole(f)||'',cloth:s.cloth,rope:s.plantRope,kind:thing.kind,count}
   })
   console.log(result)
   assert.equal(result.done,d)
   assert.equal(result.kind,d===4?'bed':'project')
   assert.equal(result.role,d===4?'bed':'')
   assert.equal(result.cloth,1)
   assert.equal(result.rope,4)
   assert(result.count>0)
   if(d===4)break
   await p.evaluate(()=>{closeMenu();MakeMenu.open({tab:'furniture',pick:''})})
   assert(await p.locator('.inHand button').isDisabled())
   await p.evaluate(()=>{
    closeMenu()
    s=JSON.parse(JSON.stringify(s));s.turn+=4;s.clockMinutes=15;s.hp=90;s.full=95;s.hydration=98;s.stress=25;s.bruisedUntil=0
    hud();MakeMenu.open({tab:'furniture',pick:''})
   })
   if(d===2)await shot('unfinished')
   await tap('.inHand button')
  }
  const cloth=await p.evaluate(()=>{
   const result=[]
   for(const type of ['table','lakeChair',null]){
    s.layout=Layout.initial({...s,layout:type?[{type,x:1,z:-2,r:0}]:[]})
    hud()
    const kit=stageWorld.geo.unfinishedCloth
    result.push(kit?.parent===stageWorld.roots()['extra'+s.layout.findIndex(p=>p.type===type)]&&!!kit)
   }
   return result
  })
  assert.deepEqual(cloth,[true,true,false])
  assert.deepEqual(errors,[])
  console.log('Build, continue after reload, use, unfinished fabric on table and chair passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
