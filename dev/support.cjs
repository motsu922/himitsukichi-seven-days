// 開発を応援する: Stripe's return address credits one find per session.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto')
const Salvage=require('../salvage.js')
const saved=new Map()
const localStorage={getItem:key=>saved.get(key)??null,setItem:(key,value)=>saved.set(key,value),removeItem:key=>saved.delete(key)}
const source=fs.readFileSync(path.join(__dirname,'..','support.js'),'utf8')
const hash=/tokenHash='([0-9a-f]{64})'/.exec(source)[1]
// The real token lives only in the Stripe redirect URL. Swap in a test pair.
const token='TestTokenForSupportCheck24'
const testHash=crypto.createHash('sha256').update(token).digest('hex')
const Support=vm.runInNewContext(source.replace(hash,testHash)+';Support',{localStorage,Salvage,crypto:globalThis.crypto,TextEncoder})
const session='cs_test_a1B2c3D4e5F6g7H8i9J0'
;(async()=>{
 assert.equal(hash.length,64)
 assert.equal(await Support.redeem('wrong-token',session),'invalid')
 assert.equal(await Support.redeem(token,'not-a-session'),'invalid')
 assert.equal(await Support.redeem(token,'cs_test_<script>'),'invalid')
 assert.equal(Support.ledger().pending,0)
 assert.equal(await Support.redeem(token,session),'ok')
 assert.equal(await Support.redeem(token,session),'used')
 assert.equal(await Support.redeem(token,session.replace('a1','z9')),'ok')
 assert.deepEqual([Support.ledger().pending,Support.ledger().total],[2,2])

 // Thank-you codes round-trip and reuse the same one-per-session check.
 const code=Support.code(token,session)
 assert.deepEqual({...Support.parse(code)},{token,session})
 assert.equal(Support.parse('YAEI-abc'),null)
 assert.equal(Support.parse('YAEI-'+token+'-cs_live_x'),null)

 // A finished or missing camp receives nothing and keeps the credit.
 assert.deepEqual([...Support.deliver(null)],[])
 assert.deepEqual([...Support.deliver({end:'lost',log:[]})],[])

 // Each credit becomes one find, undiscovered ones first.
 const camp={log:[],collection:{},salvage:{}}
 for(const k of Salvage.types.slice(0,-3))camp.collection[k]=1
 const found=Support.deliver(camp,()=>0)
 assert.equal(found.length,2)
 const unseen=Salvage.types.slice(-3)
 for(const k of found)assert(unseen.includes(k),k)
 assert.equal(camp.log.length,2)
 assert.match(camp.log[0],/^発見品の.+が届きました$/)
 // Pending stays until the caller has saved.
 assert.equal(Support.ledger().pending,2)
 Support.settle(found.length)
 assert.equal(Support.ledger().pending,0)
 assert.equal(Support.ledger().total,2)

 // With every find collected, thanks draw from all 82.
 const full={log:[],collection:Object.fromEntries(Salvage.types.map(k=>[k,1])),salvage:{}}
 assert.equal(await Support.redeem(token,'cs_live_ZZZZZZZZZZZZ'),'ok')
 const again=Support.deliver(full,()=>.5)
 assert.equal(again.length,1)
 Support.settle(again.length)
 assert(Object.hasOwn(Salvage.catalog,again[0])||Salvage.sprays[again[0]])

 // Force every index, including both sprays, in a fully collected camp.
 for(const [i,type] of Salvage.types.entries()){
  assert.equal(await Support.redeem(token,'cs_test_FullCollection'+i),'ok')
  assert.deepEqual([...Support.deliver(full,()=>(i+.5)/82)],[type])
  Support.settle(1)
 }
 assert.equal(await Support.redeem(token,'cs_test_RollBack0123'),'ok')
 const snapshot=JSON.stringify(full)
 assert.equal(Support.deliverAndSave(full,()=>false).length,0)
 assert.equal(JSON.stringify(full),snapshot)
 assert.equal(Support.ledger().pending,1)
 const credited=Support.deliver(full)
 assert.equal(credited.length,1)
 // Interrupted after saving the game but before clearing the ledger.
 assert.equal(Support.deliver(JSON.parse(JSON.stringify(full))).length,0)
 assert.equal(Support.ledger().pending,0)
 // The App Store path is closed outside the iOS app.
 assert.equal(Support.fromApp('2000000123456789'),'invalid')
 assert.equal(Support.visible(),true)
 console.log('support ok',{found,again})
})().catch(e=>{console.error(e);process.exit(1)})
