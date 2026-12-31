'use strict'
// Fresh WebKit profile. Observe real specimens and verify that only the
// photographer's selection reaches IndexedDB. Never touch a real player.
const {webkit}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await webkit.launch()
 try{
  const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'ja-JP',serviceWorkers:'block'})
  const errors=[]
  p.setDefaultTimeout(22000)
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  await p.addInitScript(()=>{
   localStorage.setItem('campAutonomy','false')
   localStorage.setItem('yaei.intro','done')
   localStorage.setItem('yaei.muted','true')
  })
  const url=process.argv[2]
  await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort())
  await p.goto(url)
  const $=s=>p.locator(s),tap=s=>$(s).first().tap()
  const shot=async name=>{
   if(process.env.YAEI_CAPTURE)await p.screenshot({path:'dev/album-'+name+'.jpg',quality:93,scale:'css'})
  }
  const close=async()=>{await tap('[data-notes-close]');await p.waitForSelector('#observation',{state:'detached'})}
  const book=async()=>{await tap('[data-group=collect]');await tap('[data-a=fieldAlbum]');await p.waitForSelector('.notesGrid')}
  const saved=()=>$('.notesGrid img').first().getAttribute('src')
  const photo=async()=>{await tap('[data-lens=take]:enabled');await p.waitForSelector('.notesResult button')}
  await p.waitForSelector('[data-a=go]')
  await p.evaluate(()=>{Field.configure(41306);area=0;begin(false,Field.survey(0,210,0));s.eventSeed=1;hud()
   window.chimes=0
   const sound=CampAudio.discovery
   CampAudio.discovery=()=>{window.chimes++;sound()}
  })
  await book()
  assert.equal(await $('.notesGrid img').count(),0)
  // Count the illustrated entries only. Rare entries have a separate star in their label.
  assert.equal(await $('.notesGrid .unseen > svg').count(),154)
  assert(await $('.notesGrid .unseen small [data-icon=star]').count()>0)
  await $('.albumTabs select').selectOption('虫')
  assert.equal(await $('.notesGrid .unseen > svg').count(),38)
  await shot('unseen')
  await close()
  await tap('[data-group=collect]');await tap('#campShelf [data-a=explore]')
  await p.waitForFunction(()=>world.fieldNotes.visible().filter(o=>o.item.id.startsWith('flora-')).length>1)
  await shot('roam')
  await tap('#wildCamera')
  await p.waitForSelector('[data-lens=take]:enabled')
  const title=()=>$('#observation header b').innerText()
  // Moving insects may fly away between the two camera sessions.
  const still=()=>p.evaluate(()=>world.fieldNotes.catalog.some(e=>e.id.startsWith('flora-')&&document.querySelector('#observation header b').textContent.includes(e.name)))
  for(let j=0;!await still()&&j<12;j++)await tap('[data-step="1"]')
  assert(await still(),'A stationary plant is available')
  const first=await title()
  await tap('[data-step="1"]')
  await p.waitForSelector('[data-lens=take]:enabled')
  assert.notEqual(await title(),first)
  await tap('[data-step="-1"]')
  assert.equal(await title(),first)
  await photo()
  assert.match(await $('.notesResult').innerText(),/図鑑に記録/)
  assert.equal(await p.evaluate(()=>window.chimes),1)
  await shot('first')
  await tap('[data-lens=zoom]')
  await photo()
  const pair=$('.compare img'),original=await pair.first().getAttribute('src')
  assert(original!==await pair.last().getAttribute('src'),'Zoom should change the new photo')
  await shot('choice')
  await tap('.compare button:first-of-type')
  await tap('[data-lens=album]')
  assert(await saved()===original,'Keep the old photo')
  await tap('[data-photo]')
  await tap('.love')
  await p.waitForSelector('.love[aria-pressed=true]')
  const note='朝の散歩で見つけた！ <雲> & 風'
  await $('.memo textarea').fill(note)
  await tap('.memoFooter button')
  await p.waitForSelector('.memoFooter button:disabled')
  await shot('note')
  await close()
  await tap('#wildCamera')
  await p.waitForSelector('[data-lens=take]:enabled')
  for(let j=0;await title()!==first&&j<20;j++)await tap('[data-step="1"]')
  assert.equal(await title(),first)
  await tap('[data-lens=zoom]')
  await photo()
  const selected=await pair.last().getAttribute('src')
  await tap('.compare button:last-of-type')
  await p.waitForSelector('.notesResult:not(.compare) strong')
  assert.match(await $('.notesResult').innerText(),/更新しました/)
  assert.equal(await p.evaluate(()=>window.chimes),1,'Updating a photo must not replay the discovery cue')
  await close();await tap('#back')
  await p.reload()
  await p.waitForSelector('body.play #campDock')
  await book()
  assert.equal(await $('.notesGrid img').count(),1)
  assert(await saved()===selected,'Keep the new photo across reload')
  await shot('guide')
  await tap('[data-category=loved]')
  assert.equal(await $('.notesGrid img').count(),1)
  await tap('[data-photo]')
  assert.equal(await $('.memo textarea').inputValue(),note)
  await tap('.albumPage .notesButtons button:first-child')
  await tap('[data-category=loved]')
  for(const [width,height] of [[390,844],[844,390],[320,568]]){
   await p.setViewportSize({width,height})
   for(const lang of ['ja','en','zh','ko','th','pt']){
    const fit=await p.evaluate(async lang=>{
     YaeiLocale.change(lang)
     await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
     return ['#observation','.albumTabs','.notesGrid'].every(k=>{const el=document.querySelector(k);return el.scrollWidth<=el.clientWidth+1})
    },lang)
    assert(fit,lang+' '+width)
   }
  }
  assert.deepEqual(errors,[])
  console.log('WebKit: 154 hidden entries, lens switching, photo choice, notes, favourites, reload and six languages passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
