// node dev/support-ios.cjs — run the real game and WK bridge JS with a
// simulated message handler. No network, Apple account or purchase required.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const Salvage=require('../salvage.js')
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')
const tick=()=>new Promise(resolve=>setImmediate(resolve))

// Only model the dialog and buttons used by support.js. Replacing the markup
// must disconnect stale buttons while the store loads a localized price.
function dialog(){
 return {
  open:false,html:'',buttons:{},setAttribute(){},
  showModal(){this.open=true},close(){this.open=false},
  contains(button){return Object.values(this.buttons).includes(button)},
  set innerHTML(value){
   for(const button of Object.values(this.buttons))button.isConnected=false
   this.html=value
   this.buttons={}
   for(const [tag,action] of value.matchAll(/<button\b[^>]*data-support="(\w+)"[^>]*>/g)){
    this.buttons[action]={disabled:/\bdisabled\b/.test(tag),isConnected:true}
   }
  },
  querySelector(selector){return this.buttons[/data-support=["']?(\w+)/.exec(selector)?.[1]]||null}
 }
}
function assertAppOnly(d){
 assert(!/stripe|https?:|tokushoho|お礼コード|特定商取引|data-support="(?:code|copy)"|<a\b/i.test(d.html),
        'Web checkout or code visible in iPhone dialog')
}
function device(){
 const saved=new Map()
 const state={price:'US$3.49',reply:false,unfinished:new Set(),calls:[],finished:[],notices:[],gifts:[]}
 const localStorage={
  getItem:key=>saved.get(key)??null,
  setItem(key,value){if(state.full)throw Error('Disk full');saved.set(key,value)},
  removeItem:key=>saved.delete(key)
 }
 async function postMessage({action,id}){
  state.calls.push(action)
  switch(action){
   case 'supportInfo':
    if(!state.price)throw Error('Product unavailable')
    return {price:state.price}
   case 'supportBuy':
    if(state.reply instanceof Error)throw state.reply
    if(state.reply?.id)state.unfinished.add(state.reply.id)
    return state.reply
   case 'supportUnfinished':return [...state.unfinished]
   case 'supportFinish':
    state.finished.push(id)
    if(state.interrupt)throw Error('Interrupted before finish')
    return state.unfinished.delete(id)
   default:throw Error('Unexpected native call')
  }
 }
 const camp={log:[],collection:{},salvage:{}}
 state.launch=async(bridge=true)=>{
  const d=dialog()
  const context=vm.createContext({
   icon:require('../camp-icons').icon,
   location:new URL('yaei-local://localhost/index.html'),URLSearchParams,navigator:{},localStorage,Salvage,
   HTMLAnchorElement:class {click(){}},
   webkit:bridge?{messageHandlers:{yaei:{postMessage}}}:undefined,
   document:{body:{appendChild:el=>el},createElement:()=>d,addEventListener(){}}
  })
  context.window=context
  vm.runInContext(read('ios/YAEI/NativeActions.js'),context)
  const support=vm.runInContext(read('support.js')+';Support',context)
  await support.init({
   notice:msg=>state.notices.push(msg),
   credited(receipt){
    const found=support.deliver(camp)
    state.gifts.push(...found)
    support.settle(found.length)
    support.thank(found,receipt)
   }
  })
  await tick()
  return {support,d}
 }
 return state
}
async function test(){
 const phone=device()
 const {support,d}=await phone.launch()
 assert.equal(support.visible(),true)
 phone.price=null
 support.open()
 await tick()
 assertAppOnly(d)
 assert(d.open&&d.buttons.pay.disabled)
 await d.buttons.pay.onclick()
 assert(!phone.calls.includes('supportBuy'))
 d.close()
 phone.price='US$3.49'
 support.open()
 await tick()
 assertAppOnly(d)
 assert(d.html.includes(phone.price)&&d.html.includes('App Store'))
 const pay=d.buttons.pay
 assert(!pay.disabled)
 await pay.onclick() // User cancelled
 assert(!pay.disabled)
 assert.equal(phone.notices.length,0)
 phone.reply=new Error('Store offline')
 await pay.onclick()
 assert(!pay.disabled)
 assert.equal(phone.notices.length,1)
 phone.reply={pending:'1'}
 await pay.onclick()
 assert.equal(phone.notices.length,2)
 assert.equal(support.ledger().total,0)
 assert.deepEqual(phone.finished,[])

 // Ask to Buy approved while closed. Keep transaction IDs as strings.
 const first='12000000000000001',second='12000000000000002'
 phone.unfinished.add(first)
 phone.interrupt=true
 const approved=await phone.launch()
 assert.equal(phone.gifts.length,1)
 assert.equal(approved.support.ledger().pending,0)
 assert.deepEqual(phone.finished,[first])
 assert(approved.d.open)
 assertAppOnly(approved.d)
 phone.interrupt=false
 const retry=await phone.launch()
 assert.equal(phone.gifts.length,1)
 assert.deepEqual(phone.finished,[first,first])
 assert.equal(phone.unfinished.size,0)
 retry.support.open()
 await tick()
 phone.reply={id:second}
 const buy=retry.d.buttons.pay
 const before=phone.calls.filter(x=>x==='supportBuy').length
 await Promise.all([buy.onclick(),buy.onclick()])
 assert.equal(phone.calls.filter(x=>x==='supportBuy').length,before+1)
 assert.deepEqual(phone.finished,[first,first,second])
 assert.equal(phone.gifts.length,2)
 assert.notEqual(phone.gifts[0],phone.gifts[1])
 assertAppOnly(retry.d)
 assert.equal((await phone.launch()).support.ledger().total,2)
 assert.equal(phone.gifts.length,2)

 // Failure to persist a credit must leave the purchase with StoreKit.
 const third='12000000000000003'
 phone.full=true
 phone.unfinished.add(third)
 await phone.launch()
 assert(!phone.finished.includes(third))
 assert.equal(phone.gifts.length,2)
 phone.full=false
 await phone.launch()
 assert.deepEqual(phone.finished,[first,first,second,third])
 assert.equal(phone.gifts.length,3)
 const missing=await phone.launch(false)
 assert.equal(missing.support.visible(),false)
 missing.support.open()
 assertAppOnly(missing.d)
 console.log('iPhone support JS ok: pricing, cancellation, retry, deferred approval, deduplication, disk full, app-only UI')
}
test().catch(error=>{console.error(error);process.exitCode=1})
