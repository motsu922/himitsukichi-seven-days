// Anonymous REST client, isolated from YAEI's signed-in Firebase app.
// Reads and offline games require no account. The first score creates a
// Z-only identity. Its UID never appears in the public ranking.
// All Z clients on this page share the same fallback queue and memory
// when a browser denies persistent storage or Web Locks.
const zSessionState={memory:new Map(),pending:Promise.resolve()}
function createZScores(options){
 'use strict'
 const waves=!!options?.waves
 const api='AIzaSyC3Q6KsapFDVyFKW5429QbYjZHiBHAIiyQ',project='yaei-wild-camp-922'
 const base='projects/'+project+'/databases/(default)/documents'
 const host='https://firestore.googleapis.com/v1/'+base
 const key='yaeiwithz.v1.rank-session'
 const offline=location.protocol==='file:'
 const playKey=key+'.coop'
 function raw(k){
  if(zSessionState.memory.has(k))return zSessionState.memory.get(k)
  try{return localStorage.getItem(k)}catch{return null}
 }
 function read(k=key){try{return JSON.parse(raw(k))}catch{return null}}
 function retain(k,saved){
  const value=JSON.stringify(saved)
  try{localStorage.setItem(k,value);zSessionState.memory.delete(k)}
  catch{zSessionState.memory.set(k,value)}
 }
 const id=()=>read()?.id||''
 const newId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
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
    const err=Error('Network '+r.status)
    err.status=r.status
    if(form||url.startsWith('https://identitytoolkit.googleapis.com/')){
     const reason=(await r.json().catch(()=>null))?.error?.message
     err.code=typeof reason==='string'?reason.split(/[ :]/,1)[0]:''
    }
    throw err
   }
   return await r.json()
  }finally{clearTimeout(timer)}
 }
 const complete=s=>typeof s?.uid==='string'&&s.uid&&typeof s.refresh==='string'&&s.refresh
 async function sessionFor(k,saved){
  let token,identity
  if(saved){
   const r=await call('https://securetoken.googleapis.com/v1/token?key='+api,{grant_type:'refresh_token',refresh_token:saved.refresh},null,true)
   if(r.user_id!==saved.uid)throw Error('Wrong identity')
   token=r.id_token
   identity={...saved,refresh:r.refresh_token||saved.refresh}
  }else{
   const r=await call('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+api,{returnSecureToken:true})
   token=r.idToken
   identity={id:newId(),uid:r.localId,refresh:r.refreshToken}
  }
  if(!identity.uid||!identity.refresh||!token)throw Error('Invalid session')
  retain(k,identity)
  return {...identity,token}
 }
 async function sign(){
  const saved=read()
  if(!complete(saved)&&raw(key)!=null)throw Error('Incomplete session')
  return sessionFor(key,saved)
 }
 async function playSession(signal){
  // Keep an old ranking owner intact. Only a malformed record or a
  // definitively expired identity can switch play to a separate guest.
  // Never replace an identity on a timeout, rate limit or disabled account.
  for(const k of [key,playKey]){
   if(signal?.aborted)throw Error('cancelled')
   const saved=read(k)
   if(raw(k)==null)return sessionFor(k)
   if(!complete(saved))continue
   try{return await sessionFor(k,saved)}
   catch(e){
    if(e.status!==400||!['TOKEN_EXPIRED','INVALID_REFRESH_TOKEN','USER_NOT_FOUND','MISSING_REFRESH_TOKEN'].includes(e.code))throw e
   }
  }
  if(signal?.aborted)throw Error('cancelled')
  return sessionFor(playKey)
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
 // Share the anonymous session across seasons, never their rows, private
 // ownership links, ranking totals or deletion batches.
 const collectionId=waves?'zSoloWaveScores':'zScores'
 const collection='/'+collectionId+'/',links=waves?'/waves':'/runs'
 const stats=waves?['score','kills','waves']:['score','kills','seconds','cleared']
 function row(doc){
  if(!doc?.fields)return null
  const values={id:doc.name.split('/').pop(),nickname:nickname(doc.fields.nickname?.stringValue||'')||'',
   xHandle:handle(doc.fields.xHandle?.stringValue||'')||''}
  for(const k of stats)values[k]=Number(doc.fields[k].integerValue)
  return values
 }
 async function list(selected=waves?'':id()){
  const docs=await call(host+':runQuery',{structuredQuery:{from:[{collectionId}],orderBy:[{field:{fieldPath:'score'},direction:'DESCENDING'}],limit:25}})
  const rows=docs.map(d=>row(d.document)).filter(Boolean)
  let mine=selected&&rows.find(o=>o.id===selected)
  if(!mine&&selected)mine=row(await call(host+collection+selected))
  return {rows,mine}
 }
 // Count every other attempt, including this player's earlier runs.
 // The current run counts once whether already posted or still pending.
 async function position(score,stillOpen=()=>true,me=waves?'':id()){
  if(!Number.isSafeInteger(score)||score<0)throw Error('Invalid score')
  const deadline=Date.now()+11000
  const query={
   from:[{collectionId}],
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
    if(!doc.name||!Number.isSafeInteger(value)||value<0)throw Error('Invalid entry')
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
 async function enqueue(task){
  let started=false
  try{
   if(globalThis.navigator?.locks)return await navigator.locks.request(key,()=>{started=true;return task()})
  }catch(e){
   if(started||!['SecurityError','NotSupportedError','InvalidStateError'].includes(e.name))throw e
  }
  const result=zSessionState.pending.then(task)
  zSessionState.pending=result.catch(()=>{})
  return result
 }
 async function publish(run,input,xInput){
  if(!run||!Number.isSafeInteger(run.score)||run.score<0)throw Error('No run')
  if((waves||run.id!==undefined)&&!/^[0-9a-f]{32}$/.test(run.id))throw Error('Invalid run ID')
  const name=input===undefined?undefined:nickname(input)
  const x=xInput===undefined?undefined:handle(xInput)
  if(name===null)throw Error('Invalid nickname')
  if(x===null)throw Error('Invalid X handle')
  return enqueue(()=>save(run,{nickname:name,xHandle:x}))
 }
 async function save(run,profile){
  const me=await sign(),rid=run.id||me.id,record=collection+rid,owner='/zOwners/'+me.uid
  const legacy=!waves&&rid===me.id
  const doc=await call(host+record),existing=row(doc)
  if(waves&&existing){
   if(stats.some(k=>run[k]!==existing[k]))throw Error('Different WAVE result')
   if(!await call(host+owner+links+'/'+rid,null,me.token))throw Error('Missing private link')
  }
  // Never apply a delayed form submission to a later checkpoint.
  if(!legacy&&existing&&existing.score>run.score)return false
  const fields={},fieldPaths=[]
  const currentDocument=doc?.updateTime?{updateTime:doc.updateTime}:{exists:!!existing}
  const scoreWrite={update:{name:base+record,fields},currentDocument}
  if(!existing||run.score>existing.score){
   for(const k of stats)fields[k]={integerValue:String(run[k])}
   fieldPaths.push(...stats)
   scoreWrite.updateTransforms=[{fieldPath:'at',setToServerValue:'REQUEST_TIME'}]
  }
  // Each new result starts anonymous, even after a named sunrise. Retrying
  // the same score must leave any explicitly saved name or X handle intact.
  if(!legacy&&existing&&scoreWrite.updateTransforms)Object.assign(profile,{nickname:profile.nickname??'',xHandle:profile.xHandle??''})
  for(const [k,value] of Object.entries(profile)){
   if(value===undefined)continue
   fieldPaths.push(k)
   if(value)fields[k]={stringValue:value}
  }
  if(existing&&!scoreWrite.updateTransforms&&fieldPaths.every(k=>existing[k]===profile[k]))return false
  if(existing)scoreWrite.updateMask={fieldPaths}
  const writes=[]
  if(!existing){
   if(legacy)writes.push({update:{name:base+owner,fields:{id:{stringValue:me.id}}},currentDocument:{exists:false}})
   else writes.push({update:{name:base+owner+links+'/'+rid,fields:{}},
    updateTransforms:[{fieldPath:'at',setToServerValue:'REQUEST_TIME'}],currentDocument:{exists:false}})
  }
  writes.push(scoreWrite)
  await call(host+':commit',{writes},me.token)
  return true
 }
 async function erase(){
  if(!id())return
  const me=await sign(),owner='/zOwners/'+me.uid
  // Delete each score and its private link atomically. Reading the first
  // page again is safe after interruption, including on an old device.
  for(;;){
   const data=await call(host+owner+links+'?pageSize=5',null,me.token)
   const docs=data?.documents||[]
   if(!docs.length)break
   const writes=[]
   for(const doc of docs){
    const rid=doc.name.split('/').pop()
    if(!/^[0-9a-f]{32}$/.test(rid))throw Error('Invalid run ID')
    writes.push({delete:base+collection+rid},{delete:base+owner+links+'/'+rid})
   }
   await call(host+':commit',{writes},me.token)
  }
  if(!waves&&row(await call(host+'/zScores/'+me.id)))
   await call(host+':commit',{writes:[{delete:base+'/zScores/'+me.id},{delete:base+owner}]},me.token)
 }
 return {id,newId,list,position,publish,session:options=>enqueue(options?.play?()=>playSession(options.signal):sign),remove:()=>enqueue(erase),offline,nickname,handle}
}
