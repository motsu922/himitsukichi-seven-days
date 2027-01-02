'use strict'
// Run node dev/bundle.cjs first. This uses an isolated, offline browser profile.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),finish=require('./finish-watch.cjs')
const report={items:{},failures:[],errors:[]}
;(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL,headless:true,args:['--enable-unsafe-swiftshader']})
 let at=''
 try{
 const p=await b.newPage({viewport:{width:390,height:844},locale:'ja-JP',isMobile:true,hasTouch:true,serviceWorkers:'block'})
 await p.route(/^https?:/,r=>r.abort())
 p.on('pageerror',err=>{report.errors.push([at,err.message,err.stack?.slice(0,320)]);console.error(at,err.message)})
 p.setDefaultTimeout(14000)
 await p.addInitScript(()=>{for(const [k,v] of Object.entries({campQuality:'low',campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(k,v)})
 await p.goto(pathToFileURL(path.resolve('秘密基地シミュレーター.html')).href,{timeout:90000})
 await p.addScriptTag({path:path.resolve(__dirname,'find-lab-fixture.js')})
 await finish.install(p)
 const rows=await p.evaluate(()=>Salvage.types.map((k,i)=>({k,i,name:Salvage.names[k],kind:Salvage.sprays[k]?'塗料':RareFurniture.catalog[k]?'家具':'家電',action:FindActions[k][0],detail:FindActions[k][1],wh:Appliances.use[k]?.[1]??0,visit:VisitObjects.describe(k)})))
 fs.writeFileSync('dev/find-lab-meta.json',JSON.stringify(rows,null,1))
 for(const {k,name,kind,wh} of rows){
  if(process.argv[2]&&!process.argv.slice(2).includes(k))continue
  at=k
  const entry=report.items[k]={name,kind}
  try{
   const panel=await p.evaluate(k=>{
    document.querySelectorAll('dialog[open]').forEach(d=>{d.close();d.remove()})
    const index=prepareDiscovery(k)
    if(Salvage.sprays[k])return {paint:true,index}
    const el=document.querySelector('#devicePanel[open]'),buttons=[...el.querySelectorAll('.deviceButtons button')]
    const btn=buttons.find(t=>!t.disabled)
    return {index,headline:el.querySelector('header b').textContent,enabled:buttons.filter(t=>!t.disabled).length,
       mode:btn?.dataset.a||'device',label:btn?.textContent,src:el.querySelector('img').src.length,
       overflow:el.scrollWidth>el.clientWidth+2,sample:!btn?buttons.map(t=>t.textContent.slice(0,50)).slice(0,3):undefined}
   },k)
   entry.panel=panel
   if(panel.paint){
    const id=k==='sprayBlack'?'paintBlack':'paintWhite'
    const btn=p.locator('#designer [data-edit='+id+']')
    await btn.tap();assert.equal(await btn.getAttribute('aria-pressed'),'true')
    await p.locator('#designer [data-edit=save]').tap()
    assert.equal(await p.evaluate(()=>s.layout.find(q=>q.type==='table').paint),id.slice(5).toLowerCase())
    entry.ok=true;continue
   }
   assert.equal(panel.headline,name);assert(panel.enabled>0&&panel.src>150,JSON.stringify(panel))
   await p.evaluate(()=>document.querySelector('#devicePanel img').decode())
   const outcome=await p.evaluate(k=>{
    const btn=document.querySelector('#devicePanel .deviceButtons button:enabled'),before=structuredClone(s)
    btn.click()
    const dialog=document.querySelector('dialog[open]')?.id||null
    if(dialog)return {dialog}
    if(!Journey.current)return {missing:'no journey',history:s.log[0]}
    const job=Journey.current,stage=job.stage
    const detail={action:job.action,code:job.i,inWorld:stage.inWorld,seconds:stage.duration}
    finishWatch()
    return {...detail,finished:!Journey.current,charged:before.wattHours-s.wattHours,used:s.deviceAt?.[k]!=null,
      hp:s.hp-before.hp,mood:before.stress-s.stress,elapsed:CampClock.minutes(s)-CampClock.minutes(before),
      prepared:s.prepared?.length||0,water:s.water-before.water,raw:s.raw-before.raw,wet:s.wet-before.wet,wood:s.wood-before.wood}
   },k)
   entry.outcome=outcome
   if(panel.mode==='device'){
    assert.equal(outcome.action,'device',JSON.stringify(outcome));assert.equal(outcome.code.split(':')[0],k)
    assert(outcome.inWorld&&outcome.finished&&outcome.used&&outcome.seconds>0)
    assert.equal(outcome.charged,wh)
    if(outcome.code.includes(':')||['nutMill','iceShaver'].includes(k))assert.equal(outcome.prepared,1)
   }else assert.equal(outcome.dialog,({billiards:'billiards',pastime:'pastimes',playMusic:'campMusic',studio:'studio'})[panel.mode])
   entry.ok=true
  }catch(e){entry.error=e.message.slice(0,340);report.failures.push(k);console.log('FAIL',k,entry.error);if(await p.evaluate(()=>!!Journey.current).catch(()=>true))break}
  if(Object.keys(report.items).length%10===0)console.log('Processed',Object.keys(report.items).length)
 }
 }finally{
  await b.close()
  console.log('Tested',Object.keys(report.items).length,'failures',report.failures,'errors',report.errors.length)
  fs.writeFileSync(process.argv[2]?'dev/qa82-ui-subset.json':'dev/qa82-ui.json',JSON.stringify(report,null,1))
  if(report.failures.length||report.errors.length)process.exitCode=1
 }
})().catch(e=>{console.error(e);process.exitCode=1})
