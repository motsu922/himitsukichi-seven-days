// Drive 建築: the 作る list, the spot on the map and 並べ替え.
const press=(page,sel)=>page.locator(sel).first().click()
const open=page=>page.locator('#modal .makeTabs:visible').count()
async function dock(page,action){
 if(!await page.locator('#campShelf [data-a='+action+']:visible').count())await press(page,'#campDock [data-group=build]')
 await press(page,'#campShelf [data-a='+action+']')
}
async function list(page,tab='furniture'){
 if(!await open(page)){
  if(await page.locator('#designer:visible').count())await press(page,'#designer [data-edit=more]')
  else await dock(page,'makeMenu')
 }
 await press(page,tab==='stuff'?'#modal .makeTabs [data-a=processMenu]':'#modal .makeTabs [data-kind='+tab+']')
}
const card=kind=>'#modal .makeGrid [data-kind="'+kind+'"]'
async function pick(page,kind,tab){
 await list(page,tab)
 const button=page.locator(card(kind))
 if(await button.getAttribute('aria-pressed')!=='true')await button.click()
}
// Drag the piece that is selected to a point given as fractions of the plot.
async function put(page,fx,fz){
 // This helper targets fractions of the entire site, including the edges.
 const fit=page.locator('#designer [data-edit=fit]')
 if(await fit.isVisible()){
  await fit.click()
  const snap=page.locator('#designer [data-edit=snap]')
  if((await snap.innerText()).includes('50'))await snap.click()
 }
 const r=await page.locator('#plot').boundingBox()
 const f=await page.locator('#buildMarks .footprint').last().boundingBox()
 await page.mouse.move(f.x+f.width/2,f.y+f.height/2);await page.mouse.down()
 await page.mouse.move(r.x+r.width*fx,r.y+r.height*fz,{steps:4});await page.mouse.up()
}
async function make(page,kind,tab,at){
 await pick(page,kind,tab)
 await press(page,'#modal [data-make=go]')
 if(at)await put(page,...at)
}
// The water tank always stands somewhere; put it where a check needs no room.
const tank=(page,x,z)=>page.evaluate(([x,z])=>{s.layout=Layout.initial(s).map(p=>p.type==='tank'?{...p,x,z}:p);hud()},[x,z])
module.exports={tank,dock,list,card,pick,put,make}
