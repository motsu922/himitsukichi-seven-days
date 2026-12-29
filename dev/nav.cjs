// Reveal a camp shortcut without activating it. Callers choose click, tap or an
// assertion, and can use the same helper for actions already inside a dialog.
const groups={
 collect:['materialsMenu','getMenu','waterMenu','farmMenu','explore','fieldAlbum'],
 live:['spaMenu','cookMenu','fireMenu','rest','sleep','tablet','tidy','momentMenu'],
 build:['layout','roads','collection','spots'],
 social:['visits','shareCamp','sunView','call','scenery'],
 more:['wardrobe','help','home','watchToggle','reset','journal','quality']
}
module.exports=async function nav(page,action){
 if(action==='#call')action='call'
 if(['craft','upgrade','toggleTent'].includes(action)){
  if(action==='toggleTent'&&await page.locator('#modal [data-a=toggleTent]:visible').count())return
  if(!await page.locator('#designer:visible').count()){
   await nav(page,'layout')
   await page.locator('#campShelf [data-a=layout]').click()
  }
  if(action==='toggleTent')await page.locator('#designer [data-edit=upgrade]').click()
  return
 }
 const group=Object.keys(groups).find(k=>groups[k].includes(action))
 if(!group)return
 const target=action==='call'?'#call':'[data-a="'+action+'"]'
 if(await page.locator(target+':visible').count())return
 const opener=page.locator('body.play:not(:has(dialog[open])) [data-group="'+group+'"]')
 if(await opener.count())await opener.first().click()
}
