const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.argv[2]||require('node:url').pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href
;(async()=>{
 const browser=await chromium.launch({...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{}),headless:true,args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{
  const ctx=await browser.newContext({viewport:{width:1240,height:780},serviceWorkers:'block'})
  const peers=new Set(),published=[],errors=[]
  let forward=true
  // Only in-process MQTT frames. The browser cannot contact the real broker.
  await ctx.routeWebSocket(/.*/,socket=>{
   socket.onClose(()=>peers.delete(socket))
   socket.onMessage(packet=>{
    switch(packet[0]){
     case 0x10:socket.send(Buffer.from([0x20,2,0,0]));break
     case 0x82:peers.add(socket);socket.send(Buffer.from([0x90,3,0,1,0]));break
     case 0xc0:socket.send(Buffer.from([0xd0,0]));break
     case 0xe0:peers.delete(socket);break
     case 0x30:
      published.push(packet.subarray(4+packet.readUInt16BE(2)).toString())
      if(forward)for(const peer of peers)peer.send(packet)
    }
   })
  })
  await ctx.addInitScript(()=>{
   localStorage.setItem('campAutonomy','false')
   window.WebSocket=class extends WebSocket{constructor(_,protocol){super('wss://relay.invalid/mqtt',protocol)}}
   window.BroadcastChannel=class extends BroadcastChannel{
    constructor(topic){super('test-'+topic)}
    postMessage(data){if(window.localRelay)super.postMessage(data)}
   }
   window.mics=0;window.calls=[]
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
   const next=new WeakMap(),connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start
   AudioNode.prototype.connect=function(to,...args){next.set(this,to);return connect.call(this,to,...args)}
   AudioBufferSourceNode.prototype.start=function(at,...args){
    const f=next.get(this),gain=next.get(f),pan=next.get(gain)
    if(pan instanceof StereoPannerNode&&f instanceof BiquadFilterNode)
     calls.push({at,now,gain:gain.gain.value,hz:f.frequency.value,pan:pan.pan.value,duration:this.buffer.duration})
    return start.call(this,at,...args)
   }
  })
  async function player(){
   const p=await ctx.newPage()
   p.on('pageerror',e=>errors.push(e.message))
   await p.goto(url)
   await p.evaluate(()=>begin(false,Field.survey(0,210,0)))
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
  const played=(p,n)=>p.waitForFunction(n=>calls.length===n,n)
  await click(a,'call');await played(a,4)
  assert.equal(peers.size,0);assert.equal(await count(b),0)
  for(const p of [a,b]){
   await click(p,'join')
   await p.waitForFunction(()=>document.querySelector('#linkState').textContent==='交流オン')
   await p.click('[data-echo=close]')
  }
  assert.equal(peers.size,2)
  await advance(a,7);await click(a,'call')
  await played(a,8);await played(b,4)
  assert.match(await b.textContent('#echoBubble'),/誰かの声/)
  const local=await a.evaluate(()=>calls[0]),far=await b.evaluate(()=>calls)
  assert.ok(local.duration>1&&local.duration<4&&local.gain>far[0].gain)
  assert.ok(far.every((v,i)=>v.hz<local.hz&&v.pan!==0&&(!i||v.at>far[i-1].at&&v.gain<far[i-1].gain)))
  // Check the same-context fallback independently of broker delivery.
  forward=false
  await a.evaluate(()=>{window.localRelay=true})
  await advance(b,10);await advance(a,7);await click(a,'call')
  await played(a,12);await advance(b,880)
  assert.equal(await count(b),4)
  await advance(b,12);await played(b,8)
  assert.match(await b.textContent('#echoBubble'),/誰かの声/)
  await advance(b,890);assert.equal(await count(b),8)
  for(let i=0;i<16&&await count(b)===8;i++)await advance(b,60)
  await played(b,12)
  assert.match(await b.textContent('#echoBubble'),/山の向こう/)
  const gap=await b.evaluate(()=>calls[8].now-calls[4].now)
  assert.ok(gap>=900000&&gap<=1800000)
  await click(a,'join');await a.click('[data-echo=close]')
  assert.equal(await a.textContent('#linkState'),'交流オフ')
  await b.click('[data-a=sound]')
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
  assert.equal(peers.size,0)
  assert.equal(published.length,2)
  assert.ok(published.every(s=>/^Y1\.[a-f0-9]{20}$/.test(s)))
  assert.deepEqual(errors,[])
  console.log('Echo opt-in, local playback, mock relay, tab fallback, interval, mute and disconnect passed')
 }finally{await browser.close()}
})()
