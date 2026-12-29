async function pickSite(p){
 await p.locator('#field').waitFor()
 const a=await p.locator('#loftZone').boundingBox()
 await p.mouse.click(a.x+a.width*.42,a.y+a.height*.49)
 await p.locator('#landHere').click({timeout:5000})
}
module.exports=pickSite
