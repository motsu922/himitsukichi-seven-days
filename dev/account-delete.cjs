'use strict'
// No Firebase credentials or network. Exercise the real dialog, including
// its native Enter/submit behaviour, against disposable in-memory users.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs')
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true})
 try{
  const page=await browser.newPage({viewport:{width:375,height:715},isMobile:true,hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',route=>{
   const url=route.request().url()
   if(url==='https://yaei.invalid/')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width"><body></body>'})
   if(/^https:\/\/www\.gstatic\.com\/firebasejs\/[\d.]+\/firebase-(app|auth|firestore)\.js$/.test(url))
    return route.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},
     body:'export const {'+[
      'getApps','initializeApp','initializeAuth','getFirestore','doc','collection','getDocFromServer','getDocsFromServer',
      'where','limit','query','deleteDoc','deleteUser','signInWithEmailAndPassword','signOut','signInAnonymously','EmailAuthProvider','reauthenticateWithCredential'
     ].join(',')+'}=window.fixture'})
   errors.push('Unexpected request '+url)
   return route.abort()
  })
  await page.goto('https://yaei.invalid/')
  await page.addStyleTag({content:fs.readFileSync('cloud-save.css','utf8')})
  await page.evaluate(()=>{
   const member={uid:'owner',email:'alice@example.invalid',isAnonymous:false}
   const guest={uid:'guest',isAnonymous:true}
   const context=currentUser=>({currentUser,authStateReady:async()=>{}})
   const session=context(member),other=context(null),trace=[]
   Object.assign(window,{member,guest,session,other,trace,s:null,saved:null,firebaseWeb:{},
    icon:()=>'',Planner:{running:false},Echoes:{stop(){}},Life:{close(){}},
    CampNav:{close(){},infoLinks(){return document.createElement('footer')}},
    fixture:{
     getApps:()=>[],initializeApp:(config,name)=>({name}),
     initializeAuth:app=>app.name==='YAEI'?session:other,getFirestore:app=>app,
     doc:(db,...path)=>path.join('/'),getDocFromServer:async()=>({data:()=>undefined}),
     collection:(db,...path)=>path.join('/'),where:()=>0,limit:()=>0,query:path=>path,
     getDocsFromServer:async path=>{
      trace.push('read '+path)
      if(window.failRead)throw Error('offline')
      return {docs:[]}
     },
     signInAnonymously:async auth=>{trace.push('new guest');auth.currentUser=guest},
     signInWithEmailAndPassword:async(auth,email)=>{auth.currentUser=email===member.email?member:{...member,uid:'someone-else',email}},
     signOut:async auth=>{auth.currentUser=null},
     EmailAuthProvider:{credential:(email,pw)=>({email,pw})},
     reauthenticateWithCredential:async(user,cred)=>{
      trace.push('verify '+user.uid)
      if(cred.pw!=='test-password'||cred.email!==member.email)throw Object.assign(Error('wrong'),{code:'auth/wrong-password'})
     },
     deleteUser:async user=>{
      trace.push('auth '+user.uid)
      const target=user.isAnonymous?other:session
      if(target.currentUser!==user)throw Error('wrong session')
      target.currentUser=null
     },
     deleteDoc:async doc=>{trace.push('erase '+doc)}
    }})
   localStorage.setItem('hideout-3d-2','do not erase')
   localStorage.setItem('camp.footprints.v1.base.owner','{"uid":"owner"}')
   localStorage.setItem('camp.footprints.v1.base.guest','{"uid":"guest"}')
   localStorage.setItem('yaei.language','ja')
  })
  for(const file of ['locale','cloud-save','camp-social'])await page.addScriptTag({content:fs.readFileSync(file+'.js','utf8')})
  await page.evaluate(()=>{YaeiLocale.init();CloudSave.open()})
  page.setDefaultTimeout(4000)
  const button=k=>page.locator('#cloudPanel [data-cloud="'+k+'"]').last()
  const tap=k=>button(k).tap()
  const logs=()=>page.evaluate(()=>trace)
  const check=async password=>{
   await tap('accountCheck')
   await page.locator('#cloudPanel input[type=password]').fill(password)
   await page.locator('#cloudPanel button[type=submit]').tap()
  }
  await check('wrong')
  await page.waitForFunction(()=>document.querySelector('#cloudPanel output').textContent.includes('パスワード'))
  assert.deepEqual(await logs(),['verify owner'])
  await tap('refresh')
  await check('test-password')
  await button('erase').waitFor()
  for(const lang of ['en','zh','ko','th','pt','ja']){
   const name=await page.evaluate(l=>{
    YaeiLocale.change(l)
    const el=document.querySelector('[data-cloud=erase]')
    return [el.innerText,el.scrollWidth<=el.clientWidth+1]
   },lang)
   assert(name[1],lang)
   if(lang!=='ja')assert(!name[0].includes('削除'))
  }
  await tap('refresh')
  assert.deepEqual(await logs(),['verify owner','verify owner'])
  await check('test-password')
  await page.evaluate(()=>{window.failRead=true})
  await tap('erase')
  await button('refresh').waitFor()
  assert(!(await logs()).some(x=>/^(auth |erase )/.test(x)))
  assert((await page.locator('#cloudPanel output').innerText()).includes('完了できません'))
  await page.evaluate(()=>{window.failRead=false})
  await tap('refresh')
  await check('test-password')
  await tap('erase')
  await page.locator('.cloudBody [data-cloud=close]').waitFor()
  assert.deepEqual((await logs()).slice(-2),['erase players/owner','auth owner'])
  assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('hideout-3d-2'),!!localStorage.getItem('camp.footprints.v1.base.owner'),!!localStorage.getItem('camp.footprints.v1.base.guest')]),['do not erase',false,true])
  await tap('close')
  await page.evaluate(()=>CloudSave.open())
  await button('login').waitFor()
  assert.equal(await button('guestCheck').count(),0)
  assert(!(await logs()).includes('new guest'))
  await tap('close')
  await page.evaluate(async()=>{await CampSocial.connect();CloudSave.open()})
  await tap('guestCheck')
  await tap('refresh')
  await tap('guestCheck')
  await tap('erase')
  await page.locator('.cloudBody [data-cloud=close]').waitFor()
  assert.deepEqual((await logs()).slice(-2),['read campMembers/guest/sites','auth guest'])
  assert.deepEqual(await page.evaluate(()=>[other.currentUser,localStorage.getItem('hideout-3d-2'),localStorage.getItem('camp.footprints.v1.base.guest')]),[null,'do not erase',null])
  assert.equal((await logs()).filter(x=>x==='new guest').length,1)
  await tap('close')
  const before=await logs()
  await page.evaluate(()=>CloudSave.open({uid:member.uid,done:()=>window.rejoined=true}))
  await button('login').waitFor()
  assert.equal(await page.locator('.cloudBody button').count(),1)
  const reconnect=async email=>{
   await page.locator('#cloudPanel input[type=email]').fill(email)
   await page.locator('#cloudPanel input[type=password]').fill('mock-password')
   await tap('login')
  }
  await reconnect('wrong@example.invalid')
  await button('logout').waitFor()
  assert(!await page.evaluate(()=>window.rejoined))
  assert.equal(await button('upload').count(),0)
  await tap('logout')
  await reconnect('alice@example.invalid')
  await page.waitForFunction(()=>window.rejoined)
  assert(await page.locator('#cloudPanel').isHidden())
  assert.deepEqual(await logs(),before)
  console.log('Field login: same account only, no guest creation or cloud save controls')
  assert.deepEqual(errors,[])
  console.log('Offline dialog OK: password verification, cancel, retry, scoped cleanup, six languages, guest deletion, local save intact')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
