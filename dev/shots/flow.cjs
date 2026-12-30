// Walk through the new build menu on a phone, taking pictures as it goes.
const {chromium,fs,out,say,log,page,start,snap,step,cut}=require('./lib.cjs')
const part=process.env.PART||'main'
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist']})
 const sizes={main:[390,844],arrange:[390,844],small:[320,568],tank:[390,844],tanksmall:[375,667],ptsmall:[320,568],zh:[390,844],ko:[375,667],mid:[375,667],wide:[844,390],desk:[1280,800],en:[390,844],th:[390,844],sick:[390,844]}
 const [w,h]=sizes[part],p=await page(b,w,h,{lang:{en:'en',th:'th',zh:'zh',ko:'ko',ptsmall:'pt'}[part]||'ja',dpr:part==='desk'?1:2})
 p.on('console',m=>{if(m.type()==='error')say('CONSOLE '+m.text().slice(0,200))})
 p.setDefaultTimeout(30000)
 const hit=async q=>{await p.evaluate(q=>{const e=[...document.querySelectorAll(q)].find(e=>e.offsetParent&&!e.disabled);if(!e)throw Error('no '+q);e.scrollIntoView({block:'nearest'});e.click()},q);await p.waitForTimeout(350)}
 const plot=async(x,y,x2,y2)=>{const r=await p.locator('#plot').boundingBox(),c=(a,b)=>[r.x+r.width*a,r.y+r.height*b]
  if(x2==null)await p.touchscreen.tap(...c(x,y))
  else await p.evaluate(([a,b])=>{const el=document.getElementById('plot'),f=(t,[x,y])=>el.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:7,pointerType:'touch',isPrimary:true,button:0,buttons:1,clientX:x,clientY:y}));el.setPointerCapture=()=>{};f('pointerdown',a);f('pointermove',[(a[0]+b[0])/2,(a[1]+b[1])/2]);f('pointermove',b);f('pointerup',b)},[c(x,y),c(x2,y2)])
  await p.waitForTimeout(400)}
 const shelf=async()=>{await hit('#campDock [data-group=build]')}
 const state=()=>p.evaluate(()=>JSON.stringify({lumber:s.lumber,wood:s.wood,n:(s.layout||[]).length,turn:s.turn,min:s.clockMinutes,popup,edit:!!document.querySelector('#designer')}))
 const N=n=>part+'-'+n
 // Text wider than its box, or controls off the screen or under one another.
 const check=async(name,sel)=>say(name+' cut '+JSON.stringify(await p.evaluate(sel=>{const r=[];for(const e of document.querySelectorAll(sel+' button,'+sel+' b,'+sel+' small,'+sel+' em')){if(!e.offsetParent)continue;const q=e.getBoundingClientRect(),strip=e.closest('#buildItems,.makeBody');if(!q.width)continue
  if(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline')r.push('CUT '+e.textContent.trim().slice(0,30))
  if(!strip&&(q.right>innerWidth+1||q.left<-1||q.bottom>innerHeight+1||q.top<-1))r.push('OFF '+e.textContent.trim().slice(0,30))
  if(!strip&&e.tagName==='BUTTON'){const t=document.elementFromPoint(q.x+q.width/2,q.y+q.height/2);if(t&&!e.contains(t)&&!t.contains(e))r.push('COVERED '+e.textContent.trim().slice(0,20)+' by '+(t.id||t.className||t.tagName))}
 }return r},sel)))
 const give=part==='sick'?{wood:12,lumber:6,hp:35,unwell:true,bruisedUntil:9,stress:80,full:20}:{wood:12,lumber:part==='main'?6:40}
 say(JSON.stringify(await start(p,give)))
 await p.evaluate(()=>{s.stones=[1,2,3,4];s.stone=4;s.serial=5;s.salvage={...s.salvage,radio:1};save();hud()})
 await step('shelf',async()=>{await shelf();await snap(p,N('1shelf'));await check('shelf','#campShelf')})
 await step('make',async()=>{await hit('#campShelf [data-a=makeMenu]');await p.waitForTimeout(1500);await snap(p,N('2make'));await hit('[data-make=pick][data-kind=table]');await snap(p,N('3pick'));await check('make','#modal')})
 if(part.startsWith('tank'))await step('tank',async()=>{
  const old=await p.evaluate(()=>JSON.parse(localStorage.getItem(key)||'null'))
  // A camp saved by the published game: things placed, no tank, neither notice seen.
  await p.evaluate(()=>{const plan=Layout.initial(s).filter(q=>q.type!=='tank');const pieces=[{type:'table',x:4,z:3.5,r:0},{type:'campChair',x:4,z:5,r:2},{type:'bench',x:-4,z:-3,r:1}].map(q=>({...q,woodPaid:Layout.woodFor(q,s)}))
   s.layout=[...plan,...pieces];s.woodVersion=2;s.turn=5;delete s.makeNews;delete s.base50;delete s.updateNews;localStorage.setItem(key,JSON.stringify(s))})
  const was=await p.evaluate(()=>s.layout.map(q=>[q.type,q.x,q.z,q.r].join()))
  await p.evaluate(()=>{window.save=()=>{}});await p.reload();await p.waitForTimeout(4500);await snap(p,N('1news'));say('news '+await p.evaluate(()=>popup))
  const now=await p.evaluate(()=>Layout.initial(s).map(q=>[q.type,q.x,q.z,q.r].join()));say('lost '+JSON.stringify(was.filter(x=>!now.includes(x)))+' new '+JSON.stringify(now.filter(x=>!was.includes(x))))
  await p.evaluate(()=>{closeMenu();Tempo.set(0)});await p.waitForTimeout(2500);say('popup after '+await p.evaluate(()=>popup));await snap(p,N('2camp'))
  await shelf();await hit('#campShelf [data-a=makeMenu]');for(const k of ['furniture','house','rest','decor']){await hit('[data-make=tab][data-kind='+k+']');say(k+' tank card '+await p.locator('#modal [data-kind=tank]').count())}
  await p.evaluate(()=>closeMenu());await shelf();await hit('#campShelf [data-a=layout]');await p.waitForTimeout(1200);await hit('#buildItems [data-kind=tank]');await snap(p,N('3tank'));await check('tank','#designer')
  say('buttons '+JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('#designer .buildActions button')].filter(b=>b.offsetParent).map(b=>b.innerText.trim()))))
  const f=await p.locator('#buildMarks .footprint').last().boundingBox(),r=await p.locator('#plot').boundingBox()
  await p.mouse.move(f.x+f.width/2,f.y+f.height/2);await p.mouse.down();await p.mouse.move(r.x+r.width*.2,r.y+r.height*.7,{steps:5});await p.mouse.up();await p.waitForTimeout(300);await snap(p,N('4moved'))
  await hit('#designer [data-edit=save]');await p.waitForTimeout(900);say('tank '+await p.evaluate(()=>JSON.stringify(s.layout.find(q=>q.type==='tank'))+' journey '+(Journey.current?.action||'none')));await snap(p,N('5camp'))
  await p.reload();await p.waitForTimeout(3500);say('reloaded '+await p.evaluate(()=>JSON.stringify(Layout.initial(s).find(q=>q.type==='tank'))+' popup '+popup))
  // Build something and watch: the status panel stays, the editor is gone.
  await p.evaluate(()=>{Tempo.set(0);s.lumber=20;save();hud()});await shelf();await hit('#campShelf [data-a=makeMenu]');await hit('[data-make=tab][data-kind=furniture]');await p.evaluate(()=>{const b=document.querySelector('#modal [data-make=pick][data-kind=stool]');if(b.getAttribute('aria-pressed')!=='true')b.click()});await hit('[data-make=go]');await p.waitForTimeout(900);await snap(p,N('6place'));await check('place','#designer');say('status over editor '+await p.evaluate(()=>{const e=document.querySelector('#ui .status');return !!(e&&e.offsetParent&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(document.querySelector('#ui')).display!=='none')}))
  await hit('#designer [data-edit=save]');await p.waitForTimeout(2500);await snap(p,N('7work'))
 })
 if(['main','small','ptsmall','zh','ko','mid','wide','en','th','desk','sick'].includes(part)){
  await step('short',async()=>{await hit('[data-make=pick][data-kind=campDiner]');await snap(p,N('4short'))})
  for(const k of ['house','rest','decor'])await step(k,async()=>{await hit('[data-make=tab][data-kind='+k+']');await p.waitForTimeout(700);await snap(p,N('5'+k));await check(k,'#modal')})
  await step('stuff',async()=>{await hit('#modal [data-a=processMenu]');await snap(p,N('6stuff'));await check('stuff','#modal')})
  if(part!=='sick')await step('place',async()=>{
   await hit('[data-make=tab][data-kind=furniture]');await hit('[data-make=pick][data-kind=table]');await hit('[data-make=go]');await p.waitForTimeout(1200);await snap(p,N('7place'));await check('place','#designer');say(await state())
   await hit('#designer [data-edit=turn]');await hit('#designer [data-edit=cancel]');await snap(p,N('8leave'));await check('leave','#designer');await hit('#designer [data-edit=stay]')
   await hit('#designer [data-edit=more]');await p.waitForTimeout(500);await snap(p,N('9more'));await hit('[data-make=pick][data-kind=stool]').catch(e=>say('stool '+e.message))
  })
 }
 if(part==='main')await step('build',async()=>{
  await p.evaluate(()=>closeMenu());say('before '+await state());await hit('#designer [data-edit=save]');await p.waitForTimeout(1500);await snap(p,N('a-building'));say('after '+await state())
 })
 if(part==='arrange'){
  await step('wall',async()=>{await hit('[data-make=tab][data-kind=house]');await hit('[data-make=pick][data-kind=wall]');await hit('[data-make=go]');await p.waitForTimeout(1000);await snap(p,N('3wall'));await plot(.2,.15,.62,.15);await plot(.15,.3,.15,.5);await snap(p,N('4walls'));say(await state()+' plan '+await p.locator('#buildSelection').innerText());await hit('#designer [data-edit=endBrush]');await snap(p,N('5endbrush'));await check('endbrush','#designer');await hit('#designer [data-edit=save]');await p.waitForTimeout(600);say(await state())})
  await p.evaluate(()=>{const plan=Layout.initial(s),{pieces}=Layout.diningLesson(s,plan);return pieces.length})
  // A camp with things in it, reloaded from its own save.
  await step('rearrange',async()=>{
   await p.evaluate(()=>{const plan=Layout.initial(s),{pieces}=Layout.diningLesson(s,plan);s.layout=[...plan,...pieces.map(q=>({...q,woodPaid:Layout.woodFor(q,s)}))];s.woodVersion=2;s.turn=4;delete s.makeNews;save()})
   await p.reload();await p.waitForTimeout(5000);await snap(p,N('6news'));await p.evaluate(()=>{closeMenu();Tempo.set(0)})
   await shelf();await hit('#campShelf [data-a=layout]');await p.waitForTimeout(1500);await snap(p,N('7arrange'));await check('arrange','#designer')
   await hit('#buildItems [data-kind=campChair]');await snap(p,N('8table'));await check('table','#designer')
   const before=await p.evaluate(()=>JSON.stringify(s.layout));await hit('#designer [data-edit=turn]');await hit('#designer [data-edit=save]');await p.waitForTimeout(800);say('turned '+(before!==await p.evaluate(()=>JSON.stringify(s.layout)))+' '+await state())
   await shelf();await hit('#campShelf [data-a=layout]');await p.waitForTimeout(1000);await hit('#buildItems [data-stowed]');await snap(p,N('9radio'));await hit('#buildItems [data-kind=table]:not([data-stowed])');await hit('#designer [data-edit=remove]');await snap(p,N('a-removed'));await hit('#designer [data-edit=cancel]');await hit('#designer [data-edit=leave]');say(await state())
   await p.evaluate(()=>{s.lumber=90;save();hud()});await p.waitForTimeout(300);await shelf();await hit('#campShelf [data-a=makeMenu]');await hit('[data-make=tab][data-kind=house]');await hit('[data-make=pick][data-kind="kit:cottage"]');await snap(p,N('b-cottage'));await hit('[data-make=pick][data-kind="kit:room"]');await hit('[data-make=go]');await p.waitForTimeout(800);await plot(.62,.62,.85,.85);await snap(p,N('c-room'));await hit('#designer [data-edit=preview]');await p.waitForTimeout(1500);await snap(p,N('d-3d'));await check('3d','#designer');say(await state())
  })
 }
 if(['zh','ko','ptsmall','en','th','small','wide','mid'].includes(part))await step('arrange2',async()=>{await p.evaluate(()=>{document.querySelector('#designer')&&document.querySelector('#designer [data-edit=cancel]')?.click();document.querySelector('#leaveAsk [data-edit=leave]')?.click();closeMenu?.();const plan=Layout.initial(s),{pieces}=Layout.diningLesson(s,plan);s.layout=[...plan,...pieces.map(q=>({...q,woodPaid:Layout.woodFor(q,s)}))];save()});await p.reload();await p.waitForTimeout(4000);await snap(p,N('n-news'));await p.evaluate(()=>{closeMenu();Tempo.set(0)});await shelf();await hit('#campShelf [data-a=layout]');await p.waitForTimeout(1200);await snap(p,N('p-arrange'));await check('arrange2','#designer');await hit('#buildItems [data-kind=table]');await snap(p,N('q-table'));await check('table2','#designer');await hit('#designer [data-edit=cancel]');await p.evaluate(()=>show('help'));await p.waitForTimeout(500);await p.evaluate(()=>document.querySelectorAll('#modal details').forEach(d=>d.open=/作る|並べ替え|家具/.test(d.textContent)||true));await p.evaluate(()=>[...document.querySelectorAll('#modal h3,#modal summary')].find(h=>/並べ替え|Rearr|調|调|배치|จัด|Reorg/.test(h.textContent))?.previousElementSibling?.scrollIntoView());await snap(p,N('r-help'))})
 await b.close();fs.writeFileSync(out+'/log-'+part+'.txt',log.join('\n'))
})().catch(e=>{say('CRASH '+e.stack);fs.writeFileSync(out+'/log-'+part+'.txt',log.join('\n'));process.exit(1)})
