'use strict'
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1040,height:740},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 await p.addInitScript(()=>{localStorage.setItem('campAutonomy','false');localStorage.setItem('yaei.intro','done');localStorage.setItem('yaei.language','ja')})
 await p.goto(process.argv[2]||require('node:url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
 await p.evaluate(()=>{Field.configure(324916);begin(false,Field.survey(0,210,0));s.clockMinutes=195;save();hud();Tempo.set(3)})
 // Simulate elapsed seconds instead of waiting up to eight real minutes.
 await p.waitForTimeout(650)
 const first=await p.evaluate(()=>{
  const old=CampPhotos
  let env
  try{CampPhotos=w=>w;env=world.postcard()}finally{CampPhotos=old}
  const scene=CampPets.scene(env,env.ground)
  for(let n=0;n<1960;n++){
   scene.frame(s,n*.25,true,false)
   if(document.querySelector('#petMeet'))return n*.25
  }
  return -1
 })
 assert(first>=240&&first<490,'First visitor at '+first)
 await p.locator('#petMeet').waitFor()
 await p.waitForTimeout(850)
 await p.screenshot({path:'dev/pet-woods.jpg',quality:94})
 await p.locator('#petMeet').click()
 await p.locator('[data-pet=start]').tap()
 await p.screenshot({path:'dev/pet-challenge.jpg',quality:94})
 await p.waitForSelector('[data-pet=leave]',{timeout:13000})
 await p.locator('[data-pet=leave]').click()
 assert(await p.evaluate(()=>!s.pet&&!CampPets.pending(s)))
 const a=await p.evaluate(()=>[s.petBook,Tempo.rate])
 console.log('Untouched camp sighting, tap, timeout, no adoption, retained speed',a)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
