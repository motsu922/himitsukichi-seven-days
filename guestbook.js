// Visits are read-only. A separate, optional Firestore guest book receives
// a generated alias, time and optionally the visitor's chosen display name.
const Guestbook=(()=>{
 const animals=['リス','キツネ','シカ','ウサギ','ヤマネ','タヌキ','モモンガ','カワウソ','ヤマネコ','フクロウ','ツバメ','ラッコ']
 const prefix='camp.footprints.v1.',pending=new Set()
 const valid=room=>typeof room==='string'&&/^[a-f0-9]{32}$/.test(room)
 const validName=id=>Number.isInteger(id)&&id>=0&&id<animals.length*10000
 const name=id=>animals[Math.floor(id/10000)]+String(id%10000).padStart(4,'0')
 const day=time=>new Date(time*1000+32400000).toISOString().slice(0,10)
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
   const display=typeof PlayerName!=='undefined'&&PlayerName.shared(row.name)
   if(!unique.has(key))unique.set(key,{id:row.id,time:row.time,...(display?{name:display}:{})})
  }
  return [...unique.values()].sort((a,b)=>b.time-a.time).slice(0,50)
 }
 function book(s){
  const data=read(place(s))
  if(!valid(data?.room))return {enabled:false,room:null,entries:[]}
  return {room:data.room,enabled:data.enabled===true,entries:merge(Array.isArray(data.entries)?data.entries.slice(0,50):[])}
 }
 async function update(s,change){
  const record=await CampSocial.settings(s,change),local=book(s)
  const same=record.room===local.room,legacy=!read(place(s))?.uid
  const entries=same||legacy?local.entries:[]
  const value={...record,entries}
  if(!record.room&&legacy){
   value.room=local.room;value.enabled=false
  }
  write(place(s),value)
  return book(s)
 }
 async function sync(s){
  try{return await update(s)}
  catch{return book(s)}
 }
 const enable=(s,on)=>update(s,on===true)
 function attach(s,hash){
  const data=book(s)
  return data.enabled&&read(place(s))?.uid?hash+'&book='+data.room:hash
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
 async function leave(pass,confirmed){
  if(confirmed!==true||!valid(pass?.room)||!validName(pass.id))return false
  const {room,id}=pass,key=alias(room),saved=read(key),today=day(Date.now()/1000)
  if(pending.has(room)||saved?.sent===today||validName(saved?.id)&&saved.id!==id)return false
  pending.add(room)
  try{
   write(key,{id})
   const display=pass.name&&typeof PlayerName!=='undefined'?PlayerName.shared(pass.name):''
   if(display)await CampSocial.leave(room,id,display)
   else await CampSocial.leave(room,id)
   write(key,{id,sent:today})
   return true
  }finally{pending.delete(room)}
 }
 async function receive(s){
  const data=book(s)
  if(!data.enabled)return data
  const incoming=await CampSocial.receive(data.room)
  const current=book(s)
  if(!current.enabled||current.room!==data.room)return current
  current.entries=merge(current.entries.concat(incoming))
  write(place(s),{...read(place(s)),entries:current.entries})
  return current
 }
 return {book,sync,enable,attach,split,ticket,leave,receive,name,day}
})()
if(typeof module!=='undefined')module.exports=Guestbook
