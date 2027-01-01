'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const {gzipSync,gunzipSync}=require('node:zlib')
const src=['rare-furniture','extra-appliances','salvage','camp-clock','health','game','skills','field','stones','layout','wood-care','player-name','farm','visit-code','guestbook']
 .map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n')
const {Game,Field,VisitCode,Guestbook,PlayerName}=vm.runInThisContext(src+';({Game,Field,VisitCode,Guestbook,PlayerName})')
const names=['あおい⛺🌿','森 & 棚🌱','🌲','シネマ','Cassie','Maddie','林小溪','산마루','ต้นน้ำ','João','A.B.']
const blocked=['死\u200bね','ぶっ殺す','Ｆ.Ｕ.Ｃ.Ｋ','kíll yourself'.replace(' ',''),'去死','씨발','ไปตาย','caralho','a＠b.c','ｗｗｗ．abc','https://go','x。com','t.me/a','090-123-456','０９０１２３４','LINE：aaa','加微信','카톡아이디','แอดไลน์','me chama']
const stored=new Map(),sent=[],room='af'.repeat(16)
Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>stored.get(k)??null,setItem:(k,v)=>stored.set(k,v)}})
globalThis.CampSocial={
 async settings(){return {uid:'host',room,enabled:true}},
 async leave(...args){sent.push(args)},
 async receive(){return ['木の葉','去死'].map((name,id)=>({id,name,time:Math.floor(Date.now()/1000)}))}
}
;(async()=>{
 for(const name of names)assert.equal(PlayerName.shared(name),name)
 for(const name of blocked)assert.equal(PlayerName.shared(name),'',name)
 const camp=Game.start(0,Field.survey(0,210,0))
 camp.playerName='x.com'
 const plain=await VisitCode.encode(camp)
 assert.equal(await VisitCode.encode(camp,{includeName:true}),plain)
 assert.equal(camp.playerName,'x.com')
 assert.equal(PlayerName.label(camp.playerName),'x.com')
 const data=JSON.parse(gunzipSync(Buffer.from(plain.slice(7),'base64url')))
 data.push([-2,...Array.from(camp.playerName,c=>c.codePointAt(0))])
 const old='#visit='+gzipSync(JSON.stringify(data)).toString('base64url')
 const guest=await VisitCode.decode(old)
 assert.equal(guest.hostName,undefined)
 assert.equal(guest.map,camp.map)
 await Guestbook.enable(camp,true)
 await Guestbook.leave({room,id:4,name:'x.com'},true)
 const other='ab'.repeat(16)
 await Guestbook.leave({room:other,id:5,name:'João'},true)
 assert.deepEqual(sent,[[room,4],[other,5,'João']])
 await Guestbook.receive(camp)
 const entries=Guestbook.book(camp).entries
 assert.equal(entries.find(e=>e.id===0).name,'木の葉')
 assert.equal(entries.find(e=>e.id===1).name,undefined)
 console.log('Shared names: six languages, contact filtering, old links, guestbook and private saves OK')
})().catch(e=>{console.error(e);process.exitCode=1})
