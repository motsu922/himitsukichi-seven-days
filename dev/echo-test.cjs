const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.argv[2]||require('node:url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{
  const ctx=await browser.newContext({viewport:{width:1240,height:780},serviceWorkers:'block'})
  const players=[],published=[],errors=[]
  const previous='8199d08a49f20fad8199d08a49f20fad'
  // Exercise the client without joining or publishing to the live Firestore.
  await ctx.exposeBinding('emitPulse',async(_,{ref,body})=>{
   published.push({ref,body})
   await Promise.all(players.map(p=>p.evaluate(pulse=>deliver(pulse),body.pulse)))
  })
  await ctx.addInitScript(()=>{
   localStorage.setItem('campAutonomy','false')
   // Opt in explicitly below. Neither player should auto-join or send a visit.
   localStorage.setItem('yaei.echoShare','0')
   localStorage.setItem('yaei.echoVisit','0')
   if(localStorage.getItem('yaei.muted')===null)localStorage.setItem('yaei.muted','true') // start from a muted game
   window.BroadcastChannel=class extends BroadcastChannel{
    constructor(topic){super('test-'+topic)}
    postMessage(data){if(window.localRelay)super.postMessage(data)}
   }
   window.mics=0;window.calls=[];window.echoStops=0
   if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>{mics++;throw Error('unexpected microphone request')}
   // Advance just the one-second gameplay timer; decode and playback use real Web Audio.
   let now=10000,tick
   performance.now=()=>now
   const interval=window.setInterval
   window.setInterval=(fn,ms,...args)=>{
    if(ms===1000&&fn.name==='tick'){tick=fn;return 0}
    return interval(fn,ms,...args)
   }
   window.advance=seconds=>{for(let i=0;i<seconds;i++){now+=1000;tick()}}
   const next=new WeakMap(),echoes=new WeakSet(),connect=AudioNode.prototype.connect
   const {start,stop}=AudioBufferSourceNode.prototype
   AudioNode.prototype.connect=function(to,...args){next.set(this,to);return connect.call(this,to,...args)}
   AudioBufferSourceNode.prototype.start=function(at,...args){
    const f=next.get(this),gain=next.get(f),pan=next.get(gain)
    // Birds and the wind also use panning and a filter. Count only the
    // recorded 2.342 s echo, allowing for context sample-rate conversion.
    if(pan instanceof StereoPannerNode&&f instanceof BiquadFilterNode&&Math.abs(this.buffer.duration-2.342)<.001){
     echoes.add(this)
     calls.push({at,now,gain:gain.gain.value,hz:f.frequency.value,pan:pan.pan.value,duration:this.buffer.duration})
    }
    return start.call(this,at,...args)
   }
   AudioBufferSourceNode.prototype.stop=function(...args){
    if(echoes.has(this))echoStops++
    return stop.apply(this,args)
   }
  })
  async function player(){
   const p=await ctx.newPage()
   p.on('pageerror',e=>errors.push(e.message))
   await p.goto(url)
   players.push(p)
   await p.evaluate(previous=>{
    if(typeof CampSocial==='undefined')window.CampSocial={}
    window.connections=0;window.listening=false
    CampSocial.connect=async()=>{
     connections++
     if(window.rejectConnect)throw Error('offline')
     if(window.deferConnect)await new Promise(resolve=>{window.resumeConnect=resolve})
     return {db:{},sdk:{
      doc:(_,collection,id)=>collection+'/'+id,
      serverTimestamp:()=>'server-timestamp',
      onSnapshot(ref,opts,notify,error){
       if(ref!=='signals/echo'||!opts.includeMetadataChanges)throw Error('unexpected subscription')
       window.listening=true
       window.deliver=(pulse,age=0,metadata={})=>{
        if(window.listening)notify({metadata,data:()=>({pulse,at:{toMillis:()=>Date.now()-age}})})
       }
       window.deny=error
       deliver('c'.repeat(32),0,{fromCache:true})
       deliver(previous)
       return ()=>{window.listening=false}
      },
      setDoc:async(ref,body)=>{
       deliver(body.pulse,0,{hasPendingWrites:true})
       await emitPulse({ref,body})
      }
     }}
    }
    begin(false,Field.survey(0,210,0))
   },previous)
   assert.equal(await p.locator('#linkState').textContent(),'交流オフ')
   return p
  }
  const a=await player(),b=await player()
  const click=async(p,id)=>{
   await require('./nav.cjs')(p,'call')
   await p.click('#call');await p.click('[data-echo='+id+']')
  }
  const advance=(p,n)=>p.evaluate(n=>advance(n),n)
  const count=p=>p.evaluate(()=>calls.length)
  const played=(p,n)=>p.waitForFunction(n=>calls.length===n,n,{polling:100,timeout:45000})
  // Calls still play their gesture and bubble with no change to the user's mute.
  await click(a,'call')
  assert(await a.evaluate(()=>muted&&!!Echoes.gesture()))
  assert.match(await a.textContent('#echoBubble'),/ヤッホー/)
  assert.equal(await count(a),0)
  await a.evaluate(()=>setCampMuted(false))
  await advance(a,7);await click(a,'call');await played(a,4)
  await a.evaluate(()=>setCampMuted(true))
  assert(await a.evaluate(()=>echoStops>0),'stop queued reflections instead of suspending them for later')
  for(const p of players)assert.equal(await p.evaluate(()=>connections),0)
  assert.equal(await count(b),0)
  for(const p of [a,b]){
   await click(p,'join')
   await p.waitForFunction(()=>document.querySelector('#linkState').textContent==='交流オン')
   assert(await p.evaluate(()=>muted))
   assert.match(await p.textContent('[data-echo-sound]'),/音をオン/)
   await p.click('[data-echo=close]')
  }
  for(const p of players)assert(await p.evaluate(()=>listening))
  await b.evaluate(()=>setCampMuted(false))
  await b.evaluate(previous=>{
   deliver(previous)
   deliver('1'.repeat(32),60000)
   deliver('not-a-signal')
   deliver('2'.repeat(32),0,{hasPendingWrites:true})
  },previous)
  assert.equal(await count(b),0)
  await advance(a,7);await click(a,'call')
  // The calling player remains muted. The listener explicitly enabled sound.
  await played(b,4)
  assert.equal(await count(a),4)
  assert(await a.evaluate(()=>muted))
  await a.evaluate(()=>setCampMuted(false))
  assert.match(await b.textContent('#echoBubble'),/誰かのやまびこ/)
  const local=await a.evaluate(()=>calls[0]),far=await b.evaluate(()=>calls)
  assert.ok(local.duration>1&&local.duration<4&&local.gain>far[0].gain)
  assert.ok(far.every((v,i)=>v.hz<local.hz&&v.pan!==0&&(!i||v.at>far[i-1].at&&v.gain<far[i-1].gain)))
  // Don't replay the same event or stale cache data when reconnecting.
  assert.equal(published.length,1)
  assert.equal(published[0].ref,'signals/echo')
  assert.deepEqual(Object.keys(published[0].body).sort(),['at','pulse'])
  assert.equal(published[0].body.at,'server-timestamp')
  assert.match(published[0].body.pulse,/^[0-9a-f]{32}$/)
  await advance(b,10)
  await b.evaluate(pulse=>{
   deliver(pulse)
   deliver('3'.repeat(32),0,{fromCache:true})
   deliver('4'.repeat(32))
  },published[0].body.pulse)
  // Force a permission failure. The next signal can travel only by tab.
  await a.evaluate(()=>{window.localRelay=true;deny()})
  assert.equal(await a.textContent('#linkState'),'同じ端末のタブのみ')
  assert.equal(await a.evaluate(()=>listening),false)
  await advance(a,7);await click(a,'call')
  await played(a,8);await advance(b,880)
  assert.equal(await count(b),4)
  await advance(b,12);await played(b,8)
  assert.match(await b.textContent('#echoBubble'),/誰かのやまびこ/)
  await advance(b,890);assert.equal(await count(b),8)
  for(let i=0;i<16&&await count(b)===8;i++)await advance(b,60)
  await played(b,12)
  assert.match(await b.textContent('#echoBubble'),/山の向こう/)
  const gap=await b.evaluate(()=>calls[8].now-calls[4].now)
  assert.ok(gap>=900000&&gap<=1800000)
  await click(a,'join');await a.click('[data-echo=close]')
  assert.equal(await a.textContent('#linkState'),'交流オフ')
  await b.evaluate(()=>setCampMuted(true))
  await advance(b,1801)
  assert.equal(await count(b),12)
  await click(a,'join');await a.waitForFunction(()=>document.querySelector('#linkState').textContent==='交流オン')
  await a.click('[data-echo=close]')
  await require('./nav.cjs')(a,'home')
  await a.click('[data-a=home]:visible')
  await a.waitForSelector('body.menu',{state:'attached'})
  for(const p of [a,b]){
   assert.equal(await p.textContent('#linkState'),'交流オフ')
   assert.equal(await p.evaluate(()=>mics),0)
  }
  for(const p of players)assert.equal(await p.evaluate(()=>listening),false)
  assert.equal(published.length,1)
  // An opt-out while sign-in is in flight must cancel the subscription.
  const states=await b.evaluate(async()=>{
   const states=[],test=EchoLink(()=>states.push('received'),v=>states.push(v))
   window.deferConnect=true
   test.start();test.stop()
   resumeConnect()
   await new Promise(r=>setTimeout(r,0))
   if(listening)throw Error('listener started after opt-out')
   window.rejectConnect=true
   test.start();await new Promise(r=>setTimeout(r,0));test.stop()
   return states
  })
  assert.deepEqual(states,['connecting','off','connecting','local','off'])
  assert.deepEqual(errors,[])
  console.log('Echo opt-in, local playback, mock Firestore, stale/duplicate guards, tab fallback, interval, mute and disconnect passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
