// Optional, public, best-effort delivery. A room is random and belongs to
// this browser's campsite, never part of the game save or snapshot payload.
const Guestbook=(()=>{
 const animals=['リス','キツネ','シカ','ウサギ','ヤマネ','タヌキ','モモンガ','カワウソ','ヤマネコ','フクロウ','ツバメ','ラッコ']
 const prefix='camp.footprints.v1.',endpoint='https://ntfy.sh/',pending=new Set()
 const valid=room=>typeof room==='string'&&/^[a-f0-9]{32}$/.test(room)
 const validName=id=>Number.isInteger(id)&&id>=0&&id<animals.length*10000
 const name=id=>animals[Math.floor(id/10000)]+String(id%10000).padStart(4,'0')
 const day=time=>new Date(time*1000+32400000).toISOString().slice(0,10)
 const topic=room=>'camp-steps-'+room
 const place=s=>prefix+'base.'+[s.map,s.site?.seed||0,s.site?.x??210,s.site?.z??0].join('.')
 const alias=room=>prefix+'alias.'+room
 function read(key){
  try{return JSON.parse(localStorage.getItem(key))}catch{return null}
 }
 function write(key,value){
  try{localStorage.setItem(key,JSON.stringify(value))}
  catch{throw Error('この端末に保存できません。ブラウザの保存設定や空き容量をご確認ください。')}
 }
 function merge(rows){
  const unique=new Map()
  for(const row of rows){
   if(!validName(row?.id)||!Number.isSafeInteger(row.time)||row.time<1609459200||row.time>Date.now()/1000+300)continue
   const key=row.id+'-'+day(row.time)
   if(!unique.has(key))unique.set(key,{id:row.id,time:row.time})
  }
  return [...unique.values()].sort((a,b)=>b.time-a.time).slice(0,50)
 }
 function book(s){
  const data=read(place(s))
  if(!valid(data?.room))return {enabled:false,room:null,entries:[]}
  return {room:data.room,enabled:data.enabled===true,entries:merge(Array.isArray(data.entries)?data.entries.slice(0,50):[])}
 }
 function enable(s,on){
  const data=book(s)
  if(on&&!data.room)data.room=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
  data.enabled=on===true
  write(place(s),data)
 }
 function attach(s,hash){
  const data=book(s)
  return data.enabled?hash+'&book='+data.room:hash
 }
 function split(hash){
  const i=hash.indexOf('&book='),room=i<0?'':hash.slice(i+6)
  return valid(room)?{hash:hash.slice(0,i),room}:{hash,room:null}
 }
 // Generating the preview never contacts the relay or writes to storage.
 function ticket(room){
  if(!valid(room))return null
  const saved=read(alias(room))
  const id=validName(saved?.id)?saved.id:crypto.getRandomValues(new Uint32Array(1))[0]%(animals.length*10000)
  return {room,id,sent:saved?.sent===day(Date.now()/1000)}
 }
 async function request(url,body){
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),8000)
  try{
   const res=await fetch(url,{method:body?'POST':'GET',body,signal:controller.signal,
    cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'})
   if(!res.ok)throw Error('通信に失敗しました。')
   if(body){await res.body?.cancel();return}
   if(!res.body)return ''
   // Public topics can carry arbitrary data. Limit decompressed replay size.
   const reader=res.body.getReader(),decoder=new TextDecoder()
   let total=0,text=''
   for(;;){
    const {done,value}=await reader.read()
    if(done)return text+decoder.decode()
    total+=value.byteLength
    if(total>512*1024){await reader.cancel();throw Error('受信量が多すぎます。')}
    text+=decoder.decode(value,{stream:true})
   }
  }finally{clearTimeout(timeout)}
 }
 async function leave(pass,confirmed){
  if(confirmed!==true||!valid(pass?.room)||!validName(pass.id))return false
  const {room,id}=pass,key=alias(room),saved=read(key),today=day(Date.now()/1000)
  if(pending.has(room)||saved?.sent===today||validName(saved?.id)&&saved.id!==id)return false
  pending.add(room)
  try{
   write(key,{id})
   await request(endpoint+topic(room),'camp1-'+id)
   write(key,{id,sent:today})
   return true
  }finally{pending.delete(room)}
 }
 async function receive(s){
  const data=book(s)
  if(!data.enabled)return data
  const channel=topic(data.room)
  const since=data.entries.length?data.entries[0].time-1:'all'
  const text=await request(endpoint+channel+'/json?poll=1&since='+since)
  const incoming=[]
  for(const line of text.split('\n')){
   if(!line||line.length>2048)continue
   let m
   try{m=JSON.parse(line)}catch{continue}
   if(m?.event!=='message'||m.topic!==channel||typeof m.message!=='string'||!/^camp1-\d{1,6}$/.test(m.message))continue
   incoming.push({id:Number(m.message.slice(6)),time:m.time})
  }
  const current=book(s)
  if(!current.enabled||current.room!==data.room)return current
  current.entries=merge(current.entries.concat(incoming))
  write(place(s),current)
  return current
 }
 return {book,enable,attach,split,ticket,leave,receive,name,day}
})()
if(typeof module!=='undefined')module.exports=Guestbook
