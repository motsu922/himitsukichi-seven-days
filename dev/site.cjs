async function skipTent(p){
 const skip=p.locator('#skipWatch')
 if(await skip.isVisible())await skip.click()
}
async function pickSite(p,seed=0){
 await p.locator('#field').waitFor()
 // Use the real map controls to restore the terrain these walking distances
 // and material costs were measured on, including after returning to the map.
 const input=p.locator('#fieldSeed')
 if(await input.count()&&await input.inputValue()!==String(seed)){
  await input.fill(String(seed))
  await p.locator('#applySeed').click()
  await p.waitForFunction(expected=>Field.seed===expected,seed)
 }
 const a=await p.locator('#loftZone').boundingBox()
 await p.mouse.click(a.x+a.width*.42,a.y+a.height*.49)
 await p.locator('#landHere').click({timeout:30000})
 await p.locator('#field').waitFor({state:'detached'})
 await skipTent(p)
}
module.exports=pickSite
module.exports.skipTent=skipTent
