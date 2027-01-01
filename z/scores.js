// Anonymous REST client, isolated from YAEI's signed-in Firebase app.
// The read path and every offline game require no account. Only the Post
// button creates a Z-only identity. Its UID never appears in the ranking.
function createZScores(){
 'use strict'
 const api='AIzaSyC3Q6KsapFDVyFKW5429QbYjZHiBHAIiyQ',project='yaei-wild-camp-922'
 const base='projects/'+project+'/databases/(default)/documents'
 const host='https://firestore.googleapis.com/v1/'+base
 const key='yaeiwithz.v1.rank-session'
 const offline=location.protocol==='file:'
 const read=()=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
 const id=()=>read()?.id||''
 async function call(url,data,token,form=false){
  if(offline)throw Error('offline')
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),11000)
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
 function row(doc){
  if(!doc?.fields)return null
  const values={id:doc.name.split('/').pop(),nickname:nickname(doc.fields.nickname?.stringValue||'')||''}
  for(const k of ['score','kills','seconds','cleared'])values[k]=Number(doc.fields[k].integerValue)
  return values
 }
 async function list(){
  const docs=await call(host+':runQuery',{structuredQuery:{from:[{collectionId:'zScores'}],orderBy:[{field:{fieldPath:'score'},direction:'DESCENDING'}],limit:25}})
  const rows=docs.map(d=>row(d.document)).filter(Boolean)
  let mine=id()&&rows.find(o=>o.id===id())
  if(!mine&&id())mine=row(await call(host+'/zScores/'+id()))
  return {rows,mine}
 }
 async function publish(run,input=''){
  if(!run||!run.score)throw Error('No run')
  const name=nickname(input)
  if(name===null)throw Error('Invalid nickname')
  const me=await sign(),record='/zScores/'+me.id,owner='/zOwners/'+me.uid
  const existing=row(await call(host+record))
  const fields=name?{nickname:{stringValue:name}}:{}
  if(existing&&existing.score>=run.score){
   if(existing.nickname===name)return false
   // A mask also clears the field when the nickname is blank. Leave the
   // score, stats and date intact, even if another tab just beat this run.
   await call(host+':commit',{writes:[{update:{name:base+record,fields},currentDocument:{exists:true},updateMask:{fieldPaths:['nickname']}}]},me.token)
   return true
  }
  const writes=[]
  if(!existing)writes.push({update:{name:base+owner,fields:{id:{stringValue:me.id}}},currentDocument:{exists:false}})
  for(const k of ['score','kills','seconds','cleared'])fields[k]={integerValue:String(run[k])}
  writes.push({update:{name:base+record,fields},currentDocument:{exists:!!existing},updateTransforms:[{fieldPath:'at',setToServerValue:'REQUEST_TIME'}]})
  await call(host+':commit',{writes},me.token)
  return true
 }
 async function remove(){
  if(!id())return
  const me=await sign()
  await call(host+':commit',{writes:[{delete:base+'/zScores/'+me.id},{delete:base+'/zOwners/'+me.uid}]},me.token)
 }
 return {id,list,publish,remove,offline,nickname}
}
