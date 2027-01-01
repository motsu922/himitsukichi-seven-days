// Read the same device-local slots as YAEI. No writes, uploads or profile lookup.
const ZInherit=(()=>{
 const main='hideout-3d-2',wardrobe='campOutfitV1',home='yaei.home-field.v1'
 function read(key,limit){
  try{
   const text=localStorage.getItem(key)
   if(text&&text.length<limit)return JSON.parse(text,(k,v)=>['__proto__','constructor','prototype'].includes(k)?undefined:v)
  }catch{}
  return null
 }
 function valid(s){
  return s&&Number.isInteger(s.map)&&Number.isSafeInteger(s.turn)&&s.turn>=0&&Array.isArray(s.layout)&&s.layout.length<2000&&s.layout.every(p=>p&&typeof p.type==='string'&&Number.isFinite(p.x)&&Number.isFinite(p.z))
 }
 function load(){
  const pin=read(home,2048)
  let source
  if(pin?.host===false&&/^G_[a-f0-9]{32}$/.test(pin.code)&&typeof pin.uid==='string'&&/^[\w-]{1,128}$/.test(pin.uid)&&Number.isInteger(pin.map)&&Number.isSafeInteger(pin.seed)){
   const guest=read([main,'field',pin.map,pin.seed,pin.code,pin.uid].join('.'),3000000)
   if(valid(guest)&&guest.eventSeed===pin.eventSeed&&guest.site?.seed===pin.seed&&!guest.end)source=guest
  }
  source??=read(main,3000000)
  const camp=valid(source)?source:null
  const outfit=read(wardrobe,4096)
  const look=outfit&&['male','female'].includes(outfit.gender)?outfit:null
  let plan=null
  try{if(camp)plan=ZCampImport.plan(camp)}catch{}
  const name=typeof camp?.playerName==='string'?camp.playerName.slice(0,16).trim():''
  return {plan,save:look||camp?{...camp,look}:null,name,look}
 }
 return {load,related:key=>key==null||key===home||key===wardrobe||key===main||key.startsWith(main+'.field.')}
})()
