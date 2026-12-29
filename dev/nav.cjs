// Reveal a camp shortcut without activating it. Callers choose click, tap or an
// assertion, and can use the same helper for actions already inside a dialog.
const groups={
 collect:['materialsMenu','getMenu','waterMenu','farmMenu','explore','fieldAlbum'],
 live:['cookMenu','fireMenu','rest','sleep','tablet','tidy','momentMenu','autopilot'],
 build:['layout','craft','buildMenu','roads','collection','spots'],
 social:['visits','shareCamp','sunView','call','scenery'],
 more:['wardrobe','help','home','watchToggle','reset','journal','quality']
}
module.exports=async function nav(page,action){
 if(action==='#call')action='call'
 const group=Object.keys(groups).find(k=>groups[k].includes(action))
 if(!group)return
 const target=action==='call'?'#call':'[data-a="'+action+'"]'
 if(await page.locator(target+':visible').count())return
 const opener=page.locator('body.play:not(:has(dialog[open])) [data-group="'+group+'"]')
 if(await opener.count())await opener.first().click()
}
