const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1200,height:760}}),errors=[]
  p.setDefaultTimeout(35000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,210))})
  await p.addInitScript(()=>{localStorage.setItem('showJourneys','false');localStorage.setItem('campAutonomy','false')})
  await p.goto(process.argv[2]||pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const types=['table','RFsofa','custom']
  const button=op=>p.locator('#designer [data-edit="'+op+'"]')
  const edit=op=>button(op).click()
  const select=async type=>{
   const clear=button('select')
   if(await clear.isVisible())await clear.click()
   await p.locator('#buildItems [data-edit=choose][data-kind="'+type+'"]').click()
  }
  const paint=async color=>{
   const op='paint'+color
   await edit(op)
   assert.equal(await button(op).getAttribute('aria-pressed'),'true')
  }
  async function placed(){
   await require('./nav.cjs')(p,'layout')
   await p.locator('[data-a=layout]:visible').first().click()
  }
  const state=()=>p.evaluate(types=>{
   const items=types.map(type=>s.layout.find(o=>o.type===type))
   const returned=Layout.stock(s,s.layout.filter(o=>!types.includes(o.type)))
   return {finishes:items.map(o=>Object.hasOwn(o,'paint')?o.paint:'original'),
    costs:items.map(o=>Layout.woodFor(o,s)),wood:s.wood,stones:s.stones,blocks:items[2].blocks,
    refund:[returned.wood-(s.lumber||0),returned.stones,returned.salvage.RFsofa],
    spray:[s.collection.sprayBlack||0,s.collection.sprayWhite||0]}
  },types)
  // Inspect the render buffers, not just the editor's pressed state. The
  // first block in this low stool is an unmodified two-by-two natural rock.
  const colors=()=>p.evaluate(types=>{
   const photos=CampPhotos
   let env
   try{CampPhotos=w=>w;env=world.postcard()}finally{CampPhotos=photos}
   const layout=Layout.initial(s),tone={}
   for(const type of types){
    const i=layout.findIndex(o=>o.type===type),piece=layout[i]
    const attr=env.geo['extra'+i].geometry.attributes.color
    let first=0
    if(type==='custom'){
     const rock=piece.blocks[0]
     if(!rock[3])throw Error('The mixed-material fixture must start with a rock')
     first=Stones.data(rock[4]).faces.length*3
     tone.stone=Array.from(attr.array.slice(0,first*3))
    }
    let brightness=0
    for(let j=first;j<attr.count;j++)brightness+=attr.getY(j)
    tone[type]=brightness/(attr.count-first)
   }
   return tone
  },types)
  await p.evaluate(()=>{
   Field.configure(0);begin(false,Field.survey(0,210,0))
   const stool=StoneFurniture.templates([1])[0]
   Object.assign(s,{wood:12.25,woodVersion:2,stones:[2,3,4],stone:3,serial:5,collection:{RFsofa:1},layout:[
    {type:'table',x:-3,z:-1,r:0},{type:'RFsofa',x:3.5,z:-1,r:1},
    {type:'custom',title:stool.name,role:stool.role,blocks:stool.blocks,x:3.5,z:2,r:2}
   ]})
   save();hud()
  })
  const initial=await state(),base=await colors()
  assert.deepEqual(initial.refund,[initial.costs.reduce((a,b)=>a+b,0),[2,3,4,1],1])
  assert(base.stone.length>0)
  await placed();await select('table')
  for(const op of ['paintWhite','paintBlack'])assert(await button(op).isDisabled())
  await edit('cancel')
  await p.evaluate(()=>{s.collection.sprayBlack=1;save();hud()})
  await placed();await select('table')
  assert(await button('paintWhite').isDisabled())
  await paint('Black')
  await edit('undo');assert.equal(await button('paintOriginal').getAttribute('aria-pressed'),'true')
  await edit('redo');assert.equal(await button('paintBlack').getAttribute('aria-pressed'),'true')
  for(const type of ['RFsofa','custom']){await select(type);await paint('Black')}
  await edit('save')
  const black=await colors()
  assert.deepEqual(await state(),{...initial,finishes:types.map(()=>'black'),spray:[1,0]})
  assert.deepEqual(black.stone,base.stone)
  for(const type of types)assert(black[type]<base[type],type+' should be darker')
  await p.evaluate(()=>{s.collection.sprayWhite=1;save();hud()})
  await placed()
  for(const type of types){await select(type);await paint('White')}
  await edit('save')
  const white=await colors()
  assert.deepEqual(white.stone,base.stone)
  for(const type of types)assert(white[type]>base[type]&&white[type]>black[type]+.25,type+' should be lighter')
  await placed();await select('table');await paint('Black');await edit('save')
  const mixed={...initial,finishes:['black','white','white'],spray:[1,1]}
  assert.deepEqual(await state(),mixed)
  const visit=await p.evaluate(async types=>{
   const guest=await VisitCode.decode(await VisitCode.encode(s))
   return types.map(type=>guest.layout.find(o=>o.type===type).paint)
  },types)
  assert.deepEqual(visit,mixed.finishes)
  await p.reload()
  await p.locator('body.play #campDock').waitFor()
  assert.deepEqual(await state(),mixed)
  await p.setViewportSize({width:390,height:844})
  await placed()
  for(const type of types){
   await select(type)
   for(const op of ['paintWhite','paintBlack'])assert(await button(op).isEnabled())
   await paint('Original')
  }
  await edit('save')
  assert.deepEqual(await state(),{...initial,spray:[1,1]})
  assert.deepEqual(await colors(),base)
  assert.deepEqual(errors,[])
  console.log('Paint OK: unlocks, table, sofa, mixed stone/wood, undo/redo, refunds, visits and mobile reset')
 }finally{await browser.close()}
})()
