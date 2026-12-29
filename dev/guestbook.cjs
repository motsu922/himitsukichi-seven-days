// Node-only test with a fake relay. Never send development traffic to ntfy.
const assert=require('node:assert/strict')
const g=require('../guestbook.js')
const stored=new Map(),requests=[]
Object.defineProperty(globalThis,'localStorage',{value:{
 getItem:key=>stored.get(key)??null,setItem:(key,value)=>stored.set(key,value)
}})
let reply='',offline=false
globalThis.fetch=async(url,options)=>{
 requests.push({url,...options})
 if(offline)throw Error('offline')
 return new Response(options.method==='POST'?'{}':reply)
}
;(async()=>{
 const state={map:2,site:{x:211,z:-40,seed:98765},log:['private']},hash='#visit=snapshot'
 const old=structuredClone(state)
 assert.equal(g.attach(state,hash),hash)
 assert.deepEqual(g.split(hash),{hash,room:null})
 await g.receive(state)
 assert.equal(requests.length,0)
 g.enable(state,true)
 const link=g.attach(state,hash),{room}=g.split(link)
 assert.match(link,/^#visit=snapshot&book=[a-f0-9]{32}$/)
 assert.equal(g.attach({...state,turn:22},hash),link)
 assert.equal(g.split(link).hash,hash)
 assert.equal(g.split(link+'/../x').room,null)
 assert.equal(g.attach({...state,site:{...state.site,seed:99}},hash),hash)
 const pass=g.ticket(room)
 assert.match(g.name(pass.id),/^[ァ-ヶー]+\d{4}$/u)
 assert.equal(await g.leave(pass,false),false)
 assert.equal(await g.leave({...pass,room:'invalid'},true),false)
 assert.equal(requests.length,0)
 assert.deepEqual(await Promise.all([g.leave(pass,true),g.leave(pass,true)]),[true,false])
 assert.deepEqual(g.ticket(room),{...pass,sent:true})
 assert.equal(await g.leave(pass,true),false)
 assert.equal(requests.length,1)
 const first=requests[0],topic='camp-steps-'+room
 assert.equal(first.url,'https://ntfy.sh/'+topic)
 assert.equal(first.body,'camp1-'+pass.id)
 assert.equal(first.method,'POST')
 const time=Math.floor(Date.now()/1000)
 const line=(message,when=time,channel=topic)=>JSON.stringify({event:'message',topic:channel,time:when,message,sender:'discard me'})
 reply=[line(first.body),line(first.body),line(first.body,time-86400),line('camp1-999999'),line('camp1-45',time,'other'),
  line('camp1-42',time+3600),line('<img src=x>'),'invalid',JSON.stringify({event:'open'})].join('\n')
 const list=(await g.receive(state)).entries
 assert.deepEqual(list,[{id:pass.id,time},{id:pass.id,time:time-86400}])
 assert.deepEqual((await g.receive(state)).entries,list)
 assert.equal(requests[2].url,'https://ntfy.sh/'+topic+'/json?poll=1&since='+(time-1))
 reply=Array.from({length:61},(_,i)=>line('camp1-'+i,time-i)).join('\n')
 const history=(await g.receive(state)).entries
 assert.equal(history.length,50)
 assert(history.every((row,i)=>!i||row.time<=history[i-1].time))
 offline=true
 await assert.rejects(g.receive(state),/offline/)
 assert.deepEqual(g.book(state).entries,history)
 const count=requests.length
 g.enable(state,false)
 assert.equal(g.attach(state,hash),hash)
 assert.deepEqual((await g.receive(state)).entries,history)
 assert.equal(requests.length,count)
 g.enable(state,true)
 assert.equal(g.attach(state,hash),link)
 assert(!JSON.stringify([...stored]).includes('discard me'))
 for(const r of requests){
  assert.equal(r.referrerPolicy,'no-referrer')
  assert.equal(r.credentials,'omit')
  assert.equal(r.redirect,'error')
  assert(!JSON.stringify(r).includes('private'))
 }
 assert.deepEqual(state,old)
 console.log('Guestbook passed: opt-in, room isolation, deduplication, bounded persistence and offline history')
})().catch(e=>{console.error(e);process.exitCode=1})
