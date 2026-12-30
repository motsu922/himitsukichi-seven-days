const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href

;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
 const errors=[]
 async function openPage(width,height,address){
  const context=await browser.newContext({viewport:{width,height}})
  const page=await context.newPage()
  page.setDefaultTimeout(30000)
  await page.addInitScript(()=>localStorage.setItem('campAutonomy','false'))
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,300))})
  await page.goto(address)
  return page
 }
 const savedGame=p=>p.evaluate(()=>localStorage.getItem(key))
 const journal=async p=>{
  await require('./nav.cjs')(p,'visits')
  await p.locator('#campShelf [data-a=visits]').click()
 }
 try{
  const host=await openPage(1280,720,url)
  await host.evaluate(()=>{
   // Compare saves across both windows without normal idle clock changes.
   Tempo.set(0)
   begin(false,Field.survey(0,220,38))
   s.layout=[{type:'bench',x:2,z:1.5,r:0},{type:'table',x:2,z:.5,r:0},
    {type:'farm',x:-3,z:2,r:0,crop:22,growth:0,wet:false}]
   s.wood=15;s.queue=[['wood',0]];s.log=['private host entry'];s.playerName='森 & 棚🌱'
   window.issued=[]
   CampSocial.publish=async hash=>{issued.push(hash);return '#visit=F_'+'d'.repeat(32)}
   save();hud()
  })
  const ownerSave=await savedGame(host)
  await journal(host)
  await host.locator('[data-visit=invite]').click()
  const field=host.locator('#inviteLink'),toggle=host.locator('[data-visit=includeName]')
  const anonymous=await field.inputValue()
  assert(!await toggle.isChecked())
  assert(!await host.evaluate(async href=>(await VisitCode.decode(new URL(href).hash)).hostName,anonymous))
  await toggle.check()
  await host.waitForFunction(url=>document.querySelector('#inviteLink').value!==url,anonymous)
  const invitation=await field.inputValue()
  assert.match(invitation,/^https:\/\/yaei-wild-camp-922\.web\.app\/#visit=[\w-]+$/)
  assert.equal(await host.evaluate(()=>issued.length),0)
  await host.locator('[data-visit=publish]').click()
  assert.match(await field.inputValue(),/#visit=F_[0-9a-f]{32}$/)
  assert.deepEqual(await host.evaluate(()=>issued),[new URL(invitation).hash])
  await toggle.uncheck()
  assert.equal(await field.inputValue(),anonymous)
  await toggle.check()
  await host.locator('[data-visit=close]').click()
  await journal(host)
  await host.locator('[data-visit=invite]').click()
  assert(!await toggle.isChecked())
  assert.equal(await field.inputValue(),anonymous)
  assert.equal(await savedGame(host),ownerSave)

  // The second context has its own storage. Exercise the startup hash even
  // for a file-based test; don't navigate to a different site's live build.
  const address=new URL(url)
  address.hash=new URL(invitation).hash
  const guest=await openPage(390,844,address.href)
  const go=guest.locator('[data-visit=visit]')
  await guest.locator('#visits .visitPreview').waitFor()
  assert.equal(await guest.locator('#visits .visitHost').textContent(),'森 & 棚🌱 の基地')
  assert.equal(await savedGame(guest),null)
  assert.equal(await guest.locator('#roam').count(),0)
  await guest.keyboard.press('Escape')
  await guest.locator('#visits').waitFor({state:'detached'})
  assert.equal(await guest.evaluate(()=>location.hash),'')
  await guest.evaluate(()=>{
   Tempo.set(0)
   begin(false,Field.survey(0,320,-36))
   if(s.seeds[22])throw Error('Cancelling the preview must not grant seeds')
   s.wood=2;s.queue=[['get',0]];s.playerName='こちらは非公開';save();hud()
   const visit=world.visit
   world.visit=(base,leave)=>{window.guestSnapshot=base;window.returnAgain=leave;visit(base,leave)}
   const collect=Souvenirs.collect
   Souvenirs.collect=(base,player)=>collect(base,player,()=>0)
   window.synced=0
   const changed=CloudSave.changed
   CloudSave.changed=player=>{synced++;changed(player)}
  })
  const visitorSave=await savedGame(guest)
  await journal(guest)
  await guest.locator('#visitCode').fill('#visit=invalid')
  await guest.locator('#visits .visitError').waitFor()
  assert(await go.isDisabled())
  await guest.locator('#visitCode').fill(invitation)
  await guest.locator('#visits .visitPreview').waitFor()
  await go.click()
  await guest.locator('body.visiting #back').waitFor()
  const readVisit=()=>guest.evaluate(()=>structuredClone(guestSnapshot))
  const snapshot=await readVisit()
  assert.equal(snapshot.site.x,220)
  assert.equal(snapshot.hostName,'森 & 棚🌱')
  assert(!snapshot.playerName)
  assert.deepEqual(snapshot.layout.map(p=>p.type),['bench','table','farm'])
  assert(!snapshot.log.includes('private host entry'))
  assert(!snapshot.queue?.length)
  assert.notEqual(snapshot.wood,15)
  for(const id of ['mode','use','belt','fish'])assert(await guest.locator('#'+id).isHidden())

  // Keyboard commands and hidden build/gather controls must be inert as well.
  await guest.keyboard.press('Digit2')
  await guest.keyboard.press('e')
  await guest.mouse.click(195,420,{button:'right'})
  await guest.evaluate(()=>['mode','fish','use'].forEach(id=>document.getElementById(id)?.click()))
  await guest.keyboard.down('w');await guest.waitForTimeout(220);await guest.keyboard.up('w')
  assert.deepEqual(await readVisit(),snapshot)
  assert.equal(await savedGame(guest),visitorSave)
  await guest.locator('#back').click()
  await guest.locator('#roam').waitFor({state:'detached'})
  assert.deepEqual(await guest.evaluate(()=>[s.site.x,s.wood,s.queue]),[320,2,[['get',0]]])
  const returned=JSON.parse(await savedGame(guest))
  assert.equal(returned.playerName,'こちらは非公開')
  assert.equal(returned.seeds[22],1)
  assert.equal(returned.collection.tv,1)
  assert.equal(returned.salvage.tv,1)
  assert.match(await guest.locator('#toast').textContent(),/ミニトマトの種.*帰り道/)
  await guest.evaluate(()=>returnAgain())
  assert.equal(await guest.evaluate(()=>synced),1)
  assert.deepEqual(JSON.parse(await savedGame(guest)),returned)
  assert.equal(await savedGame(host),ownerSave)
  assert.deepEqual(errors,[])
  console.log('Visit passed: previews, read-only host, one reward and save-sync on return')
 }finally{await browser.close()}
})()
