// Pass a local HTTP build of the game. The save here never leaves Playwright.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const G=require('../game.js'),F=require('../field.js'),L=require('../layout.js'),T=require('../terrace.js')
const stone=160,bags=230,s=G.start(0,F.survey(0,210,0)),size={w:2,d:2}
const flight={side:'south',x:0}
assert(!G.act(s,'grade',size))
assert(!G.act(s,'stairs',flight))
Object.assign(s,{stones:Array.from({length:stone},(_,i)=>i+1),stone,serial:stone+1,sand:bags,lumber:100})
const invalid=[{w:0,d:2},{w:1,d:8},{w:2.5,d:2},null]
for(const p of invalid)assert(!G.act(s,'grade',p))
const q=T.quote(s,'grade',size)
assert.ok(q.minutes>0&&q.materials.stone&&q.materials.sand)
assert(G.act(s,'grade',size))
assert.equal(s.stones.length,stone-q.materials.stone)
assert.equal(s.stone,s.stones.length)
assert.equal(s.sand,bags-q.materials.sand)
assert.equal(L.terrain(s.site,1,1.5),0)
assert(!G.act(s,'grade',size))
assert(!G.act(s,'stairs',{...flight,x:-2}))
const sq=T.quote(s,'stairs',flight)
assert(G.act(s,'stairs',flight))
assert.equal(s.lumber,100-sq.materials.lumber)
assert(!G.act(s,'stairs',flight))
assert(!G.act(s,'grade',{w:1,d:1}))
assert(!G.act({...s,unwell:true},'grade',{w:3,d:4}))
assert(!G.act({...s,turn:3},'grade',{w:3,d:4}))
assert(!G.act({...s,site:{...s.site,rise:0}},'grade',{w:3,d:4}))
const plan={w:4,d:4},upgrade=T.quote(s,'grade',plan)
assert(T.quote({...s,site:{...s.site,terrace:null}},'grade',plan).materials.sand>upgrade.materials.sand)
assert(G.act(s,'grade',plan))
assert.equal(s.site.terrace.south,0)
console.log('Ground and stair costs, work restrictions, duplicate prevention and expansions OK')
if(process.argv[2])(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL,headless:true,args:['--enable-unsafe-swiftshader']})
 const p=await b.newPage({viewport:{width:390,height:844},locale:'ja-JP',serviceWorkers:'block'})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
 p.setDefaultTimeout(35000)
 await p.addInitScript(()=>{localStorage.setItem('yaei.intro','done');localStorage.setItem('campAutonomy','false');localStorage.setItem('yaei.muted','true')})
 const snap=async name=>{if(process.env.YAEI_CAPTURE)await p.screenshot({path:'dev/earth-'+name+'.png'})}
 const tab=async()=>{await p.click('[data-group=build]');await p.click('[data-a=terrace]')}
 const work=async kind=>{
  await p.click('[data-earth=build]')
  await p.waitForSelector('#watchBar')
  assert.equal(await p.evaluate(()=>Journey.current.action),kind)
  await p.evaluate(()=>{Tempo.set(1);Journey.current.advance(10000)})
  await p.waitForSelector('#watchBar',{state:'detached'})
 }
 try{
  await p.goto(process.argv[2])
  await p.evaluate(()=>{area=0;Field.configure(0);begin(false,Field.survey(0,210,0));save();hud()})
  await tab()
  assert(await p.isDisabled('[data-earth=build]'))
  await snap('low')
  await p.click('[data-material=sand]')
  await p.waitForSelector('#watchBar')
  assert.equal(await p.evaluate(()=>Journey.current.action),'sand')
  await p.evaluate(()=>{
   Journey.current.advance(10000)
   if(s.sand<5)throw Error('no sand')
   Object.assign(s,{stone:100,stones:Array.from({length:100},(_,i)=>i+1),serial:101,lumber:90,sand:100})
   save();hud()
  })
  await tab()
  await p.click('[data-earth="width+"]');await p.click('[data-earth="depth+"]')
  await snap('grade');await work('grade')
  await tab();await p.click('[data-earth=stairs]');await p.click('[data-earth=south]')
  await p.click('[data-earth="lane+"]')
  await snap('stairs');await work('stairs')
  const state=await p.evaluate(async()=>{
   const invite=await VisitCode.decode(await VisitCode.encode(s))
   return [s.site.terrace,invite.site.terrace,s.stone===s.stones.length,Layout.terrain(s.site,2,2)]
  })
  const plot={w:3,d:3,north:null,south:1}
  assert.deepEqual(state,[plot,plot,true,0])
  await snap('camp')
  await p.reload();await p.waitForSelector('#campDock')
  assert.deepEqual(await p.evaluate(()=>s.site.terrace),plot)
  await p.click('[data-group=build]');await p.click('[data-a=terrace]')
  await p.waitForSelector('#terrace[open]')
  await p.click('#terrace [data-earth=close]')
  await p.evaluate(()=>{
   Tempo.set(0)
   s.site={...s.site,radius:14,terrace:null}
   Object.assign(s,{turn:0,stress:0,hp:100,stone:200,stones:Array.from({length:200},(_,i)=>i+1),serial:201,lumber:100,sand:150})
   Field.configure(s.site.seed||0)
   save();hud();Terrace.open()
  })
  const target=await p.evaluate(()=>{
   const map=document.querySelector('[data-earth-map]')
   const {x,y}=new DOMPoint(36,16).matrixTransform(map.getScreenCTM())
   return {x,y}
  })
  await p.mouse.click(target.x,target.y)
  await p.click('[data-earth="cx+"]')
  await snap('offcenter')
  await work('grade')
  assert.deepEqual(await p.evaluate(()=>s.site.terrace),{w:2,d:2,x:10,z:4,level:4,north:null,south:null})
  await p.evaluate(()=>{Tempo.set(0);Terrace.open()})
  await p.click('[data-earth="width+"]')
  await p.click('[data-earth="cx-"]')
  await work('grade')
  await p.evaluate(()=>{Tempo.set(0);Terrace.open()})
  await p.click('[data-earth=stairs]')
  await p.click('[data-earth=north]')
  await work('stairs')
  await p.reload()
  await p.waitForSelector('body.play #campDock')
  const expanded=await p.evaluate(async()=>{
   const visiting=await VisitCode.decode(await VisitCode.encode(s))
   return [Layout.size,s.site.terrace,visiting.site.terrace,Layout.stair(s.site,'north').x]
  })
  const offset={w:3,d:2,x:9,z:4,level:4,north:9,south:null}
  assert.deepEqual(expanded,[28,offset,offset,9])
  assert.deepEqual(errors,[])
  console.log('Sand trip, both work animations, mobile editor, local reload and visit code OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
