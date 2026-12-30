const {chromium,fs,out,say,log,page,start,snap,step,cut}=require('./lib.cjs')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist']})
 const edit=(p,a)=>p.locator('#designer [data-edit="'+a+'"]').first().tap()
 const plot=async(p,x,y)=>{const r=await p.locator('#plot').boundingBox();await p.touchscreen.tap(r.x+r.width*x,r.y+r.height*y);await p.waitForTimeout(300)}
 const nav=async(p,a)=>{await p.locator('#campDock [data-group=build]').tap();await p.waitForTimeout(300);if(a)await p.locator('#campShelf [data-a='+a+']').tap();await p.waitForTimeout(900)}
 const part=process.env.PART||''
 if(part==='poor'){
  const p=await page(b,390,844)
  say(JSON.stringify(await start(p)))
  await snap(p,'01-hud')
  await step('shelf',async()=>{await nav(p);await snap(p,'02-shelf');say('shelf '+await p.locator('#campShelf').innerText())})
  await step('editor',async()=>{await p.locator('#campShelf [data-a=layout]').tap();await p.waitForTimeout(1500);await snap(p,'03-editor');say('cut '+JSON.stringify(await cut(p,'#designer')))})
  await step('short',async()=>{await edit(p,'group2');await snap(p,'04-furniture');await p.locator('#buildItems [data-kind=table]').tap();await p.waitForTimeout(300);await snap(p,'05-table-short');await plot(p,.8,.8);await snap(p,'06-table-short-tap')})
  await step('build',async()=>{await edit(p,'endBrush').catch(()=>{});await edit(p,'group1');await snap(p,'07-build-tab');await edit(p,'kits');await snap(p,'08-kits');await edit(p,'placed');await snap(p,'09-placed')})
  await step('upgrade',async()=>{await edit(p,'upgrade');await p.waitForTimeout(500);await snap(p,'10-upgrade');await p.locator('#modal [data-a=close]').tap()})
  await step('craft',async()=>{await edit(p,'craft');await p.waitForTimeout(800);await snap(p,'11-craft');await p.locator('#quitCraft').tap()})
  await step('cancel',()=>edit(p,'cancel'))
  await step('process',async()=>{await nav(p,'processMenu');await snap(p,'12-process');await p.locator('#modal [data-a=close]').tap()})
  await p.context().close()
 }
 if(part==='menus')for(const a of ['terrace','roads','collection','spots'])await step(a,async()=>{const p=await page(b,390,844);await start(p,{wood:20,lumber:4});await nav(p,a);await snap(p,'13-'+a);await p.context().close()})
 if(part==='rich'){
  const p=await page(b,390,844)
  await start(p,{wood:60,lumber:60,stone:20})
  await step('rich',async()=>{
   await nav(p,'layout');await snap(p,'20-rich-editor')
   await edit(p,'group2');await p.locator('#buildItems [data-kind=table]').tap();await p.waitForTimeout(300);await snap(p,'21-table-brush')
   await plot(p,.8,.8);await snap(p,'22-table-placed')
   await edit(p,'turn');await edit(p,'group1');await p.locator('#buildItems [data-kind=wall]').tap();await plot(p,.3,.2);await snap(p,'23-wall')
   await edit(p,'endBrush').catch(()=>{})
   await edit(p,'preview');await p.waitForTimeout(1500);await snap(p,'24-3d')
   await edit(p,'upgrade');await p.waitForTimeout(500);await snap(p,'25-upgrade-rich')
   await p.locator('#modal [data-a=build][data-i="0"]').tap();await p.waitForTimeout(500);await snap(p,'26-upgrade-confirm')
   await p.locator('#modal [data-edit=backToPlan]').tap()
   await edit(p,'save');await p.waitForTimeout(1500);await snap(p,'27-after-save')
  })
  await p.context().close()
 }
 if(part==='sizes')for(const [w,h] of [[375,667],[320,568],[844,390]]){
  const p=await page(b,w,h);await start(p,{wood:60,lumber:60})
  await step('size'+w,async()=>{await nav(p);await snap(p,'30-'+w+'-shelf');await p.locator('#campShelf [data-a=layout]').tap();await p.waitForTimeout(1500);await snap(p,'31-'+w+'-editor');say(w+' cut '+JSON.stringify(await cut(p,'#designer')))})
  await p.context().close()
 }
 await b.close()
 fs.writeFileSync(out+'/log-'+part+'.txt',log.join('\n'))
})().catch(e=>{console.error(e);process.exitCode=1})
