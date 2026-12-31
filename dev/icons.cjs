// Test the bundled game or pass the development server URL as the first argument.
// Set ICON_CAPTURES to a directory to keep visual references from both viewports.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path'),maker=require('./maker.cjs')
const url=process.argv[2]||require('node:url').pathToFileURL(path.resolve('秘密基地シミュレーター.html')).href
async function inspect(browser,touch){
 const device=touch?'phone':'desktop',errors=[]
 const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:touch,reducedMotion:'reduce'})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,220))})
 page.setDefaultTimeout(20000)
 const one=s=>page.locator(s).first()
 const press=s=>touch?one(s).tap():one(s).click()
 const act=async a=>{
  await require('./nav.cjs')(page,a)
  await press('[data-a='+a+']:visible')
 }
 const menu=a=>press('#modal [data-a='+a+']')
 const snap=async name=>{
  if(!process.env.ICON_CAPTURES)return
  await page.screenshot({path:path.join(process.env.ICON_CAPTURES,'icons-'+device+'-'+name+'.jpg'),quality:91})
 }
 async function marks(root,min,labels=[]){
  const scope=page.locator(root)
  await scope.waitFor()
  const list=await scope.locator('.resourceMark').evaluateAll(nodes=>nodes.map(node=>{
   const svg=node.querySelector('svg'),value=node.querySelector('b')
   const bounds=svg?.getBoundingClientRect()
   return {title:node.title,label:node.getAttribute('aria-label'),value:value?.textContent,
    drawn:!!(bounds?.width&&bounds.height&&svg.getBBox().width&&svg.getBBox().height)}
  }))
  assert(list.length>=min,device+' '+root+' expected at least '+min+' icons, saw '+list.length)
  for(const m of list){
   assert(m.drawn&&m.title&&m.title===m.label&&/\d/.test(m.value),JSON.stringify(m))
  }
  for(const name of labels)assert(list.some(m=>m.title.startsWith(name)),root+' missing '+name)
  console.log(device,root,list.length,'illustrated quantities')
 }
 async function holdWood(){
  const target=one('#modal .resourceMark[title^="木材"]')
  await target.scrollIntoViewIfNeeded()
  const r=await target.boundingBox(),cdp=await page.context().newCDPSession(page)
  const point={x:r.x+r.width/2,y:r.y+r.height/2}
  assert(await target.evaluate((node,pt)=>node.contains(document.elementFromPoint(pt.x,pt.y)),point),'touch target covered')
  const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  await send('touchStart',[point])
  try{
   const tip=one('#iconHint')
   await tip.waitFor({state:'visible',timeout:3000})
   await page.waitForFunction(()=>document.querySelector('#iconHint')?.innerText.includes('木材'),null,{timeout:2000})
   const b=await tip.boundingBox()
   assert(b.x>=0&&b.x+b.width<=390&&b.y>=0&&b.y+b.height<=844,'tooltip outside phone viewport')
   console.log('touch tooltip',await tip.innerText())
   await snap('hold')
  }finally{await send('touchEnd',[]);await cdp.detach()}
 }
 try{
  await page.addInitScript(()=>{
   for(const [key,value] of Object.entries({campAutonomy:'false','yaei.intro':'done','yaei.muted':'true','yaei.echoShare':'0'}))localStorage.setItem(key,value)
  })
  await page.goto(url)
  await act('go')
  await require('./site.cjs')(page)
  await page.evaluate(()=>Tempo.set(0))
  if(touch)await page.setViewportSize({width:390,height:844})
  await act('materialsMenu')
  await marks('#modal',4,['木材','自然石','蔦',await page.evaluate(()=>Game.countries[s.map].material)])
  await snap('materials')
  if(touch)await holdWood()
  await menu('mixed')
  await require('./finish-watch.cjs')(page,true)
  const stock=await page.evaluate(()=>[s.wood,s.stone])
  assert(stock.every(n=>n>=3))
  for(const [action,labels] of [['getMenu',['木の実','魚']],['cookMenu',['木の実','香草']],['upgrade',['木材']]]){
   if(action==='upgrade')await maker.list(page,'house')
   else await act(action)
   await marks('#modal',2,labels)
   assert(await page.locator('#modal').evaluate(el=>el.scrollWidth<=el.clientWidth+1),action+' overflows horizontally')
   await snap(action)
   if(action==='getMenu'){
    await press('#modal [data-a=get][data-i="0"]')
    await require('./finish-watch.cjs')(page,true)
   }
   else if(action==='cookMenu')await menu('close')
  }
  await maker.list(page)
  assert.deepEqual(await page.locator('#modal .makeStock b').allTextContents(),[stock[0],0,stock[1]].map(String))
  await maker.pick(page,'table')
  assert.match(await page.locator('#modal .makeNeed').innerText(),/板材\s*0 \/ 5\s*足りません/)
  await snap('layout')
  await maker.make(page,'craft')
  await marks('#bill',2,['板材','自然石'])
  for(const [id,name] of ['板材','自然石'].entries()){
   const btn=one('#craft [data-mat="'+id+'"]')
   assert.equal(await btn.getAttribute('aria-label'),name)
   assert(await btn.locator('svg').isVisible())
  }
  await press('#craft [data-mat="1"]')
  await press('#stoneTurn')
  await press('#workView canvas')
  await page.selectOption('#role','chair')
  assert.equal(await one('#bill .resourceMark[title^="自然石"] b').innerText(),'1')
  await snap('craft')
  await press('#finishCraft')
  await press('[data-edit=save]')
  assert.deepEqual(await page.evaluate(()=>[s.stone,s.layout.at(-1)?.role,s.layout.at(-1)?.blocks[0][5]]),[stock[1]-1,'chair',1])
  assert.deepEqual(errors,[])
  console.log('Passed',device,'menus, layout inventory and natural stone furniture')
 }catch(e){await snap('failure');console.error(device,errors);throw e}
 finally{await page.context().close()}
}
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{for(const touch of [false,true])await inspect(browser,touch)}finally{await browser.close()}
})()
