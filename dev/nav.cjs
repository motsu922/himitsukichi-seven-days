// Reveal a camp shortcut without activating it. Callers choose click, tap or an
// assertion, and can use the same helper for actions already inside a dialog.
const groups={
 collect:['materialsMenu','getMenu','waterMenu','farmMenu','explore','fieldAlbum'],
 live:['spaMenu','cookMenu','fireMenu','rest','sleep','tablet','tidy','momentMenu','pets'],
 build:['makeMenu','layout','roads','collection','spots'],
 social:['visits','shareCamp','sunView','call','scenery'],
 more:['dreamBook','wardrobe','help','home','reset','journal','quality']
}
const maker=require('./maker.cjs')
module.exports=async function nav(page,action){
 if(action==='#call')action='call'
 // The workbench is a card in 作る; the tent and the shelter are under 建物.
 if(action==='craft')return maker.make(page,'craft')
 if(['upgrade','toggleTent'].includes(action)){
  if(action==='toggleTent'&&await page.locator('#modal [data-a=toggleTent]:visible').count())return
  return maker.list(page,'house')
 }
 const group=Object.keys(groups).find(k=>groups[k].includes(action))
 if(!group)return
 const target=action==='call'?'#call':'[data-a="'+action+'"]'
 if(await page.locator(target+':visible').count())return
 const opener=page.locator('body.play:not(:has(dialog[open])) [data-group="'+group+'"]')
 if(await opener.count())await opener.first().click()
}
