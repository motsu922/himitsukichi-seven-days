const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.log(e)})
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,350))})
p.setDefaultTimeout(9500)
await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
const snap=async name=>{await p.waitForTimeout(380);await p.screenshot({path:'dev/'+name+'.jpg',quality:91})}
const click=async a=>{
 await require('./nav.cjs')(p,a)
 await p.locator('[data-a="'+a+'"]:visible').first().click()
}
await snap('actor-menu')
assert.equal(await p.locator('[data-a=pick]').count(),0)
await click('go');await require('./site.cjs')(p)
await snap('actor-home')
await click('materialsMenu');await click('wood')
await p.waitForTimeout(3500)
await p.locator('#pauseWatch').click()
await snap('chop')
await p.locator('#skipWatch').click()
assert.equal(await p.evaluate(()=>s.turn),1)
await click('getMenu');await click('worms');await p.locator('#skipWatch').click()
await click('getMenu');await p.locator('[data-a=get]').nth(2).click()
await p.waitForTimeout(3380);await snap('fishing')
await p.locator('#skipWatch').click()
await p.locator('#watchBar').waitFor({state:'detached'})
assert.equal(await p.evaluate(()=>s.turn),3)
await click('sleep')
if(await p.locator('#skipWatch').isVisible())await p.locator('#skipWatch').click()
await click('getMenu');await click('get');await p.waitForTimeout(2290);await snap('gather')
assert.deepEqual(errors,[])
}finally{await b.close()}
})()
