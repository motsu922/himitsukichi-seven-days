const {chromium}=require('playwright-core'),fs=require('fs')
const out='dev/shots/out';fs.mkdirSync(out,{recursive:true})
const log=[];const say=x=>{log.push(x);console.log(x)}
async function page(browser,w,h,{lang='ja',dpr=2}={}){
 const c=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:dpr,hasTouch:true,isMobile:true,locale:'ja-JP',timezoneId:'Asia/Tokyo',serviceWorkers:'block'})
 const p=await c.newPage();p.setDefaultTimeout(40000)
 p.on('pageerror',e=>say('PAGEERROR '+e.message))
 await p.addInitScript(lang=>{localStorage.setItem('campAutonomy','false');localStorage.setItem('campQuality','standard');localStorage.setItem('yaei.language',lang);localStorage.setItem('yaeiLanguage',lang)},lang)
 await p.goto('http://localhost:8000/index.html')
 await p.waitForTimeout(2500)
 if(lang!=='ja')await p.evaluate(l=>YaeiLocale.set?.(l),lang).catch(()=>{})
 return p
}
const start=(p,give={},tutorial=false)=>p.evaluate(([give,tutorial])=>{
 Field.configure(0);begin(false,Field.survey(0,210,0));Tempo.set(0)
 if(!tutorial&&FirstCamp.active(s))FirstCamp.toggle?.()
 Object.assign(s,give);save();hud()
 return {wood:s.wood,lumber:s.lumber,stone:s.stone,world:!!world,built:s.built,loft:!!s.site?.loft}
},[give,tutorial])
const snap=async(p,name)=>{await p.waitForTimeout(500);await p.screenshot({path:out+'/'+name+'.png',timeout:90000});say('shot '+name)}
const step=async(name,f)=>{try{return await f()}catch(e){say('FAIL '+name+': '+e.message.split('\n').slice(0,4).join(' | '))}}
// Labels cut short, and controls outside the screen.
const cut=(p,sel)=>p.evaluate(sel=>[...document.querySelectorAll(sel+' button,'+sel+' b,'+sel+' small,'+sel+' span')].filter(e=>e.offsetParent&&(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline'||(r=>r.width&&(r.right>innerWidth+1||r.left<-1||r.bottom>innerHeight+1))(e.getBoundingClientRect())&&!e.closest('#buildItems'))).map(e=>e.tagName+':'+(e.dataset.edit||'')+':'+e.textContent.trim().slice(0,24)),sel)
module.exports={chromium,fs,out,say,log,page,start,snap,step,cut}
