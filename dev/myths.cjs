const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url=process.argv[2]||require('node:url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href
;(async()=>{
 const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1160,height:730}}),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
  p.setDefaultTimeout(35000)
  await p.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  const click=sel=>p.locator(sel).first().click()
  const photos=new Map()
  // Start a fresh instance per period, so the real encounter cooldown stays
  // intact. Only this test advances the observation clock and forces a roll.
  for(const [turn,id,name] of [[1,'myth-tsuchinoko','ツチノコ'],[3,'myth-ufo','UFO']]){
   await p.goto(url)
   await p.evaluate(turn=>{
    Field.configure(41306)
    begin(false,Field.survey(0,210,0))
    s.turn=turn;save();world.set(s.map,s);hud();Tempo.set(0)
    const notes=world.fieldNotes,frame=notes.frame
    let step=0
    notes.frame=data=>{
     const time=step===0?0:step===1?8:11,random=Math.random
     step++
     if(time===8)Math.random=()=>0
     try{frame({...data,time})}finally{Math.random=random}
    }
   },turn)
   const pos=await p.waitForFunction(id=>{
    const row=world.fieldNotes.visible().find(r=>r.item.id===id)
    if(!row||row.item.object.scale.x<.9||document.elementFromPoint(row.x,row.y)?.id!=='scene')return
    return [row.x,row.y,row.item.rare]
   },id)
   const [x,y,rare]=await pos.jsonValue()
   assert(rare)
   await p.mouse.click(x,y)
   await p.waitForSelector('#observation .shutter:enabled')
   const label=await p.locator('#observation header b').innerText()
   assert(label.includes(name)&&label.includes('超レア'),label)
   const photo=await p.locator('#natureLens').evaluate(c=>c.toDataURL('image/jpeg',.9))
   assert.match(photo,/^data:image\/jpeg;base64,/)
   assert(photo.length>10000)
   photos.set(name,photo)
   await click('[data-lens=take]')
   await p.waitForSelector('.notesResult button')
   assert((await p.locator('.notesResult').innerText()).includes('図鑑に記録'))
   await click('[data-notes-close]')
   await p.waitForSelector('#observation',{state:'detached'})
   console.log(name,'photographed at',Math.round(x),Math.round(y))
  }
  await p.reload()
  await p.locator('body.play #campDock').waitFor()
  await click('[data-group=collect]');await click('[data-a=fieldAlbum]')
  await p.waitForSelector('.notesGrid img')
  const group=p.locator('.notesGrid h3').filter({hasText:'不思議な出会い'})
  assert.match(await group.innerText(),/2\s*\/\s*2/)
  assert.equal(await p.locator('.notesGrid img').count(),2)
  for(const [name,image] of photos){
   const button=p.locator('.notesGrid button').filter({hasText:name})
   assert(await button.locator('img').getAttribute('src')===image,name+' の保存画像が一致しません')
   await button.click()
   assert((await p.locator('#observation header b').innerText()).includes('超レア'))
   await click('.notesButtons button')
  }
  assert.deepEqual(errors,[])
  console.log('Both mystery encounters selected in 3D, photographed and restored from the browser album')
 }finally{await b.close()}
})()
