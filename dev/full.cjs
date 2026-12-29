const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.addInitScript(()=>localStorage.setItem('showJourneys','false'))
 await p.goto(require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
 await p.waitForTimeout(500)
 assert(await p.evaluate(()=>!!world))
 await p.screenshot({path:'dev/final.jpg',quality:92})
 const click=async(a,i)=>{
  await require('./nav.cjs')(p,a)
  await p.locator('[data-a="'+a+'"]'+(i==null?'':'[data-i="'+i+'"]')+':visible').first().click({timeout:16000})
 }
 await click('sound')
 await click('go')
 await p.locator('#field').waitFor()
 await require('./site.cjs')(p)
 assert.deepEqual(await p.evaluate(()=>s.bag),[])
 await click('getMenu');await click('get',0)
 await click('cookMenu');await click('cook',0);await click('tidy')
 await p.reload();await click('resume')
 assert(await p.evaluate(()=>s.turn===1&&s.meals[0]===0&&!s.scraps))
 const result=await p.evaluate(()=>{
   begin(false,Field.survey(0,-391,-244))
   s.eventSeed=8
   const plan=['drift','g0','mixed','wood','study','rest','b0','g1','g0','rest','study','rest','g3','wood','b4','g0','rest','rest','g0','g1','g0']
   const act=(k,i)=>perform(k,i)
   for(let n=0;n<28&&!s.end;n++){
    const night=n%4===3
    if(!night&&s.water<3&&!Skills.raining(s))act('fetch',1)
    if(s.turn!==n)continue
    if(Game.needsBoat(s,'get',0)&&s.wood>=4)act('gear',9)
    if(!s.bag.includes(3)&&s.stone)act('gear',3)
    if(s.water<3&&s.raw)act('boil')
    if(s.built.includes(0)&&s.wood>=3&&!s.bag.includes(1))act('gear',1)
    const opts=Game.recipes.map((r,i)=>({i,...Game.dish(s,i)})).filter(x=>!x.err).sort((a,b)=>Math.min(100-s.full,b.gain)-b.stress-Math.min(100-s.full,a.gain)+a.stress)
    if(s.full<63&&opts.length){act('cook',opts[0].i);act('tidy')}
    let op=night?'sleep':plan[Math.floor(n/4)*3+n%4]
    if(night&&Game.climate(s).cold>15&&s.wood>=2)act('heat')
    if(op==='study')act('study',3)
    else if(!act(op.length===2?(op[0]==='g'?'get':'build'):op,op.length===2?+op[1]:0))act('rest')
   }
 return [s.end,s.turn,s.hp,document.getElementById('modal').innerText]
 })
 console.log(result)
 assert.equal(result[0],'')
 assert.equal(result[1],28)
 assert.equal(await p.evaluate(()=>Skills.level(s,3)),2)
 assert.deepEqual(await p.evaluate(()=>{
   perform('rest',0)
   const morning=[s.turn,s.end]
   // Day eight is rainy. Reach the next dry morning before leaving camp.
   for(const op of ['rest','rest','sleep'])perform(op,0)
   Object.assign(s,{hp:1,stress:100,full:0,hydration:0,water:0})
   perform('wood',0)
   return [...morning,s.end]
 }),[29,'','lost'])
 await p.screenshot({path:'dev/clear.jpg',quality:90})
 await click('afterGame')
 await p.locator('#belt').waitFor()
 await p.locator('#back').click()
 await p.locator('#modal [data-a=home]').click()
 await click('resume')
 await p.locator('#belt').waitFor()
 console.log(errors)
 assert.equal(errors.length,0)
}finally{await b.close()}
})()
