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
   Field.configure(0);watchOn=false;begin(false,Field.survey(0,210,0))
   s.wood=42;hud()
  })
  const click=sel=>p.viewportSize().width<700?p.locator(sel).tap():p.locator(sel).click()
  const edit=id=>click('#designer [data-edit="'+id+'"]')
  const card=type=>'#buildItems [data-kind="'+type+'"]'
  const stock=async()=>Number(await p.locator('#stocks .resourceMark b').first().textContent())
  async function shelf(){
   await click('[data-group=build]');await click('[data-a=layout]');await edit('group2')
   assert.equal(await p.locator('#buildItems [data-kind]').count(),9)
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
  await edit('save')
  assert.deepEqual(await p.evaluate(()=>[s.woodVersion,s.wood]),[2,left])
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
  assert(await p.evaluate(()=>!s.layout.some(o=>o.type==='armchair')))
  assert.deepEqual(errors,[])
  console.log('Furniture OK: 9 unique previews, prices, placement, rotation, save, mobile shortfall and refund')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
