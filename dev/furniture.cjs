const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1360,height:910},hasTouch:true}),errors=[]
  p.setDefaultTimeout(40000)
  p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  await p.evaluate(()=>{
   Field.configure(0);begin(false,Field.survey(0,210,0));Tempo.set(0)
   s.wood=11;s.lumber=42;hud()
  })
  const click=sel=>p.viewportSize().width<700?p.locator(sel).tap():p.locator(sel).click()
  const edit=id=>click('#designer [data-edit="'+id+'"]')
  const card=type=>'#buildItems [data-kind="'+type+'"]'
  const stock=async()=>Number(await p.locator('#stocks .resourceMark b').first().textContent())
  async function assemble(types){
   const minutes=await p.evaluate(types=>types.reduce((sum,type)=>sum+Layout.assemblyMinutes({type}),0),types)
   assert(minutes>0)
   await edit('save')
   assert.deepEqual(await p.evaluate(()=>[Journey.current?.action,CampClock.minutes(s)-CampClock.minutes(Journey.current.before)]),['maintain',minutes])
   await require('./finish-watch.cjs')(p)
  }
  async function shelf(){
   await click('[data-group=build]');await click('[data-a=layout]');await edit('group2')
   assert.equal(await p.locator('#buildItems [data-kind]').count(),24)
   const costs=await p.locator('#buildItems [data-kind]').evaluateAll(cards=>cards.map(c=>Layout.materialCost(c.dataset.kind,s)))
   assert.deepEqual(costs,[...costs].sort((a,b)=>a-b),'furniture must be sorted by total material cost')
   const types=await p.evaluate(()=>Layout.workshopTypes)
   assert.equal(types.length,12)
   for(const type of types){
    const item=p.locator(card(type))
    const bill=await p.evaluate(type=>{
     const spec=Layout.spa[type]
     return ['wood','stone',...Layout.components].map(k=>spec[k]).filter(Boolean).map(String)
    },type)
    assert.deepEqual(await item.locator('.resourceMark b').allTextContents(),bill,type)
    assert.match(await item.getAttribute('title'),/板材/)
   }
   for(const [type,wood,weave] of [['vineChair',8,2],['vineShelf',6,1],['vineBed',12,2]]){
    assert.deepEqual(await p.locator(card(type)+' .resourceMark b').allTextContents(),[String(wood),String(weave)])
    assert.match(await p.locator(card(type)).getAttribute('title'),/編み地/)
   }
  }
  async function shot(name){
   await p.waitForFunction(()=>getComputedStyle(document.querySelector('#toast')).opacity==='0')
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
   await p.screenshot({path:'dev/'+name+'.jpg',quality:94})
  }
  // Positions in metres. The last two columns give quarter turns and timber cost.
  const plan=[
   ['table',-2,2.5,0,5],['roundTable',.5,2.5,0,4],['lowTable',3,2.5,0,3],['longTable',3.75,-.5,1,7],
   ['bench',-2,3.5,2,4],['stool',.5,3.5,0,2],['campChair',4.75,-.5,1,3],['armchair',3,3.5,2,5],['chest',-3,-.5,0,4]
  ]
  await shelf()
  let left=42
  const images=new Set()
  for(const [type,x,z,r,cost] of plan){
   const item=p.locator(card(type))
   await item.scrollIntoViewIfNeeded()
   const img=item.locator('img.model')
   await img.waitFor()
   images.add(await img.getAttribute('src'))
   assert.equal(Number(await item.locator('.resourceMark b').textContent()),cost,type)
   await item.click()
   assert.equal(await item.getAttribute('aria-pressed'),'true')
   assert.equal(Number(await p.locator('#buildSelection .resourceMark b').textContent()),cost)
   assert.equal(await stock(),left,'selecting a model should not spend any wood')
   for(let i=0;i<r;i++)await edit('turn')
   const box=await p.locator('#plot').boundingBox()
   await p.mouse.click(box.x+box.width*(.5+x/14),box.y+box.height*(.5+z/14))
   left-=cost
   assert.equal(await stock(),left,type+' placement')
  }
  assert.equal(images.size,9,'each piece needs its own 3D thumbnail')
  await edit('preview')
  await p.mouse.move(780,440);await p.mouse.wheel(0,-750)
  await click(card('roundTable'))
  assert.match(await p.locator('#buildSelection').innerText(),/直径 1\.2 m/)
  await shot('furniture')
  await assemble(plan.map(([type])=>type))
  assert.deepEqual(await p.evaluate(()=>[s.woodVersion,s.wood,s.lumber]),[2,11,left])
  assert.deepEqual(await p.evaluate(()=>s.layout.filter(o=>!o.folding).map(o=>[o.type,o.x,o.z,o.r])),plan.map(a=>a.slice(0,4)))
  await p.setViewportSize({width:390,height:844})
  await shelf()
  assert.equal(await p.locator(card('longTable')+' .resourceMark.missing').count(),1)
  await click(card('longTable'))
  assert.match(await p.locator('#editHint').innerText(),/あと.*2.*必要/s)
  await click(card('armchair'))
  assert.match(await p.locator('#buildSelection').innerText(),/座面46 cm/)
  assert(await p.locator('#buildItems').evaluate(el=>el.scrollWidth>el.clientWidth&&[...el.children].every(item=>item.scrollWidth<=item.clientWidth+1)))
  await shot('furniture-mobile')
  await edit('preview')
  await shot('furniture-mobile-3d')
  await edit('placed');await click(card('armchair'));await edit('remove')
  assert.equal(await stock(),left+5)
  await edit('save')
  assert(await p.evaluate(()=>!Journey.current),'removing a chair should not start assembly')
  assert(await p.evaluate(()=>!s.layout.some(o=>o.type==='armchair')))
  assert.deepEqual(await p.evaluate(()=>[s.wood,s.lumber]),[11,left+5])
  await p.evaluate(()=>{
   begin(false,Field.survey(0,210,0))
   Object.assign(s,{wood:11,lumber:72,stone:24,stones:Array.from({length:24},(_,i)=>i+1),serial:25,staves:2,vine:100,weave:7,plantRope:3})
   hud()
  })
  await shelf()
  const place=async(x,z)=>{
   const box=await p.locator('#plot').boundingBox()
   await p.touchscreen.tap(box.x+box.width*(.5+x/14),box.y+box.height*(.5+z/14))
  }
  const pieces=[['vineChair',-4,-3],['vineShelf',-1,-3],['vineBed',2,-3],['goemon',-4,1],['hammock',4,2]]
  for(const [type,x,z] of pieces){
   if(type==='goemon')await edit('group5')
   const item=p.locator(card(type))
   await item.scrollIntoViewIfNeeded()
   await item.locator('img.model').waitFor()
   images.add(await item.locator('img.model').getAttribute('src'))
   await click(card(type));await place(x,z)
   if(type==='vineChair'){await edit('copy');await place(-4,-5)}
   if(type==='hammock'||type==='goemon')assert(await item.isDisabled())
  }
  assert.equal(images.size,14)
  assert.equal(await stock(),0)
  await assemble([...pieces.map(([type])=>type),'vineChair'])
  const balance=()=>p.evaluate(()=>[s.wood,s.lumber,s.stone,s.staves,s.plantRope,s.weave,s.vine])
  assert.deepEqual(await balance(),[11,0,0,0,0,0,100])
  await shelf();await edit('reset');await edit('save')
  assert.deepEqual(await balance(),[11,72,24,2,3,7,100])
  const additions=await p.evaluate(()=>{
   Object.assign(s,{lumber:98,plantRope:6,weave:3,staves:1})
   hud()
   return Layout.workshopTypes
  })
  await shelf()
  for(const [i,type] of additions.entries()){
   const item=p.locator(card(type))
   await item.scrollIntoViewIfNeeded()
   const img=item.locator('img.model')
   await img.waitFor()
   images.add(await img.getAttribute('src'))
   await click(card(type))
   await place(-4.5+i%4*3,[-5.25,-3.25,4][Math.floor(i/4)])
  }
  assert.equal(images.size,26)
  assert.equal(await stock(),0)
  await assemble(additions)
  assert.deepEqual(await p.evaluate(()=>s.layout.filter(p=>Layout.workshopTypes.includes(p.type)).map(p=>p.type)),additions)
  assert.deepEqual(await balance(),[11,0,24,0,0,0,100])
  await shelf();await edit('reset');await edit('save')
  assert.deepEqual(await balance(),[11,98,24,1,6,3,100])
  assert.deepEqual([...new Set(errors)],[])
  console.log('Furniture OK: 26 previews, sorted prices, rotation, save, touch costs, processed materials, copy and refund')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
