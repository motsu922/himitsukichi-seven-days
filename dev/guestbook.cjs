// Client state and opt-in tests. dev/social.cjs covers access control in Firestore.
const assert=require('node:assert/strict')
const g=require('../guestbook.js')
const stored=new Map(),requests=[]
Object.defineProperty(globalThis,'localStorage',{value:{
 getItem:key=>stored.get(key)??null,setItem:(key,value)=>stored.set(key,value)
}})
let reply=[],offline=false,enabled=false,roomId=crypto.randomUUID().replaceAll('-','')
globalThis.CampSocial={
 async settings(s,on){
  if(offline)throw Error('offline')
  if(on!==undefined)enabled=on
  return {uid:'test',room:roomId,enabled}
 },
 async leave(room,id){requests.push({room,id})},
 async receive(room){if(offline)throw Error('offline');requests.push({room});return reply}
}
;(async()=>{
 const state={map:2,site:{x:211,z:-40,seed:98765},log:['private']},hash='#visit=snapshot'
 const old=structuredClone(state)
 assert.equal(g.attach(state,hash),hash)
 assert.deepEqual(g.split(hash),{hash,room:null})
 await g.receive(state)
 assert.equal(requests.length,0)
 await g.enable(state,true)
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
 const first=requests[0]
 assert.deepEqual(first,{room,id:pass.id})
 const time=Math.floor(Date.now()/1000)
 const line=(id,time)=>({id,time,ignored:'discard me'})
 reply=[line(first.id,time),line(first.id,time),line(first.id,time-86400),line(999999,time),line(-1,time),
  line(42,time+3600),line('<img>',time),null,'invalid']
 const list=(await g.receive(state)).entries
 assert.deepEqual(list,[{id:pass.id,time},{id:pass.id,time:time-86400}])
 assert.deepEqual((await g.receive(state)).entries,list)
 assert.deepEqual(requests[2],{room})
 reply=Array.from({length:61},(_,i)=>line(i,time-i))
 const history=(await g.receive(state)).entries
 assert.equal(history.length,50)
 assert(history.every((row,i)=>!i||row.time<=history[i-1].time))
 offline=true
 await assert.rejects(g.receive(state),/offline/)
 assert.deepEqual(g.book(state).entries,history)
 const count=requests.length
 offline=false
 await g.enable(state,false)
 assert.equal(g.attach(state,hash),hash)
 assert.deepEqual((await g.receive(state)).entries,history)
 assert.equal(requests.length,count)
 await g.enable(state,true)
 assert.equal(g.attach(state,hash),link)
 assert(!JSON.stringify([...stored]).includes('discard me'))
 assert(!JSON.stringify(requests).includes('private'))
 const backup=g.book(state)
 stored.clear()
 await g.sync(state)
 assert.equal(g.book(state).room,backup.room)
 assert.equal(g.book(state).enabled,true)
 assert.deepEqual(state,old)
 console.log('Guestbook passed: opt-in, room isolation, deduplication, bounded persistence and offline history')
})().catch(e=>{console.error(e);process.exitCode=1})
