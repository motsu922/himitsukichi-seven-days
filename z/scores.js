// Anonymous REST client, isolated from YAEI's signed-in Firebase app.
// Reads and offline games require no account. The first score creates a
// Z-only identity. Its UID never appears in the public ranking.
function createZScores(){
 'use strict'
 const api='AIzaSyC3Q6KsapFDVyFKW5429QbYjZHiBHAIiyQ',project='yaei-wild-camp-922'
 const base='projects/'+project+'/databases/(default)/documents'
 const host='https://firestore.googleapis.com/v1/'+base
 const key='yaeiwithz.v1.rank-session'
 const offline=location.protocol==='file:'
 const read=()=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
 const id=()=>read()?.id||''
 async function call(url,data,token,form=false,timeout=11000){
  if(offline)throw Error('offline')
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),timeout)
  try{
   const headers={}
   if(token)headers.Authorization='Bearer '+token
   const opts={signal:ctrl.signal,cache:'no-store',referrerPolicy:'strict-origin',headers}
   if(data){
    opts.method='POST'
    headers['Content-Type']=form?'application/x-www-form-urlencoded':'application/json'
    opts.body=form?new URLSearchParams(data):JSON.stringify(data)
   }
   const r=await fetch(url,opts)
   if(!r.ok){
    if(r.status===404&&!data)return null
    throw Error('Network '+r.status)
   }
   return await r.json()
  }finally{clearTimeout(timer)}
 }
 async function sign(){
  let saved=read(),token
  if(saved){
   const r=await call('https://securetoken.googleapis.com/v1/token?key='+api,{grant_type:'refresh_token',refresh_token:saved.refresh},null,true)
   if(r.user_id!==saved.uid)throw Error('Wrong identity')
   token=r.id_token;saved.refresh=r.refresh_token
  }else{
   const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
   const r=await call('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+api,{returnSecureToken:true})
   token=r.idToken;saved={id,uid:r.localId,refresh:r.refreshToken}
  }
  localStorage.setItem(key,JSON.stringify(saved))
  return {...saved,token}
 }
 // The optional name is entered in Z. Nothing is copied from a YAEI profile.
 function nickname(input){
  const name=input.trim().normalize('NFC').replace(/[ \u3000]+/g,' ')
  return !name||/^[\p{L}\p{N}][\p{L}\p{M}\p{N} _・-]{0,15}$/u.test(name)?name:null
 }
 function handle(input){
  if(typeof input!=='string')return null
  const value=input.trim()
  if(!value)return ''
  return /^@?[A-Za-z0-9_]{1,15}$/.test(value)?value.replace(/^@/,''):null
 }
 const stats=['score','kills','seconds','cleared']
 function row(doc){
  if(!doc?.fields)return null
  const values={id:doc.name.split('/').pop(),nickname:nickname(doc.fields.nickname?.stringValue||'')||'',
   xHandle:handle(doc.fields.xHandle?.stringValue||'')||''}
  for(const k of stats)values[k]=Number(doc.fields[k].integerValue)
  return values
 }
 async function list(){
  const docs=await call(host+':runQuery',{structuredQuery:{from:[{collectionId:'zScores'}],orderBy:[{field:{fieldPath:'score'},direction:'DESCENDING'}],limit:25}})
  const rows=docs.map(d=>row(d.document)).filter(Boolean)
  let mine=id()&&rows.find(o=>o.id===id())
  if(!mine&&id())mine=row(await call(host+'/zScores/'+id()))
  return {rows,mine}
 }
 // A run competes with everyone else's best, not with the player's own
 // previous best. Keep ties level and count this player only once, even
 // if the device hasn't published yet. Don't create an identity to read.
 async function position(score,stillOpen=()=>true){
  if(!Number.isSafeInteger(score)||score<0)throw Error('Invalid score')
  const me=id(),deadline=Date.now()+11000
  const query={
   from:[{collectionId:'zScores'}],
   select:{fields:[{fieldPath:'score'}]},
   orderBy:[{field:{fieldPath:'__name__'},direction:'ASCENDING'}],limit:25
  }
  let rank=1,total=1,registered=false,readTime
  // Rules require a limit <=25, including for aggregation queries. Project
  // only scores and use one snapshot, so concurrent posts cannot move the
  // finish line. Never report a partial rank if the budget is exhausted.
  while(stillOpen()){
   const remaining=deadline-Date.now()
   if(remaining<=0)throw Error('Ranking timeout')
   const rows=await call(host+':runQuery',{structuredQuery:query,readTime},null,false,remaining)
   if(!Array.isArray(rows)||rows.some(r=>r.error))throw Error('Invalid ranking')
   const docs=rows.filter(r=>r.document).map(r=>r.document)
   if(docs.length>query.limit)throw Error('Invalid ranking')
   for(const doc of docs){
    const value=Number(doc.fields?.score?.integerValue)
    if(!doc.name||!Number.isSafeInteger(value)||value<=0)throw Error('Invalid entry')
    if(me&&doc.name.split('/').pop()===me){registered=true;continue}
    total++
    if(value>score)rank++
   }
   if(docs.length<query.limit)return {rank,total,registered}
   readTime??=rows.at(-1).readTime
   if(!readTime)throw Error('Missing snapshot')
   const name=docs.at(-1).name
   if(name===query.startAt?.values[0].referenceValue)throw Error('Stalled ranking')
   query.startAt={values:[{referenceValue:name}],before:false}
  }
  throw Error('Result closed')
 }
 // Serialize first sign-up, auto-posts and manual changes. Web Locks also
 // protect the shared anonymous session when two tabs finish together.
 let pending=Promise.resolve()
 function enqueue(task){
  if(globalThis.navigator?.locks)return navigator.locks.request(key,task)
  const result=pending.then(task)
  pending=result.catch(()=>{})
  return result
 }
 async function publish(run,input,xInput){
  if(!run||!run.score)throw Error('No run')
  const name=input===undefined?undefined:nickname(input)
  const x=xInput===undefined?undefined:handle(xInput)
  if(name===null)throw Error('Invalid nickname')
  if(x===null)throw Error('Invalid X handle')
  return enqueue(()=>save(run,{nickname:name,xHandle:x}))
 }
 async function save(run,profile){
  const me=await sign(),record='/zScores/'+me.id,owner='/zOwners/'+me.uid
  const existing=row(await call(host+record))
  const fields={},fieldPaths=[]
  const scoreWrite={update:{name:base+record,fields},currentDocument:{exists:!!existing}}
  if(!existing||run.score>existing.score){
   for(const k of stats)fields[k]={integerValue:String(run[k])}
   fieldPaths.push(...stats)
   scoreWrite.updateTransforms=[{fieldPath:'at',setToServerValue:'REQUEST_TIME'}]
  }
  // Auto-posts never touch profile fields, even if another client just
  // changed them. Only an explicitly empty input removes a public field.
  for(const [k,value] of Object.entries(profile)){
   if(value===undefined)continue
   fieldPaths.push(k)
   if(value)fields[k]={stringValue:value}
  }
  if(existing&&!scoreWrite.updateTransforms&&fieldPaths.every(k=>existing[k]===profile[k]))return false
  if(existing)scoreWrite.updateMask={fieldPaths}
  const writes=[]
  if(!existing)writes.push({update:{name:base+owner,fields:{id:{stringValue:me.id}}},currentDocument:{exists:false}})
  writes.push(scoreWrite)
  await call(host+':commit',{writes},me.token)
  return true
 }
 async function erase(){
  if(!id())return
  const me=await sign()
  await call(host+':commit',{writes:[{delete:base+'/zScores/'+me.id},{delete:base+'/zOwners/'+me.uid}]},me.token)
 }
 return {id,list,position,publish,remove:()=>enqueue(erase),offline,nickname,handle}
}
