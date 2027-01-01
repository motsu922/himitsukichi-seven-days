// Public campsite snapshots. The URL contains a versioned, numbers-only tuple, never a save file.
// Keep these enum orders stable even when the editor changes its catalog order.
const VisitCode=(()=>{
 const prefix='#visit=',version=2,maxSeed=2147483647,maxHash=8000,maxBytes=96*1024
 const maxLayout=192 // Allow 49 floor tiles, 49 roofs, walls and furniture.
 const types=['shelter','fire','logs','stump','stove','bed','tank','deck','wall','roof','table','bench','chest','light','plant','custom',...Layout.recovered.slice(0,50),'farm',...Layout.recovered.slice(50),...Layout.shapes,'tarp','cottage','sauna','coldBath','goemon','hammock','vineChair','vineShelf','vineBed',...Layout.workshopTypes,'bucket',...Layout.ironTypes,...Layout.themedTypes]
 const roles=['desk','chair','kitchen','shelf','bed','rack','heater','work','wash','decor','grill']
 const parts=['timber','floor','post','beam','bamboo','stone','soil']
 const appearance=[0,1,2,5,8,9,11,12,13]
 // Wire colours are append-only. Zero is each garment's original shade;
 // the remaining IDs are the shared Wardrobe palette, never raw user text.
 const garments=[['cap','#d1572e'],['jacket','#3a7369'],['pants','#424b50'],['boots','#875737']]
 const dyes=['#315280','#a04243','#cc9134','#718344','#8b5981','#dacbb0','#252931']
 // Optional suffix on the original outfit tuple. Its first choices recreate older hosts.
 const styles=[
  ['hair',['classic','crop','bob','ponytail','bun','waves']],
  ['hairColor',['#382820','#201c1b','#78432b','#c18a52','#9c9994','#863e3f']],
  ['headwear',['cap','none','beanie','bucket','wide']],
  ['style',['shell','hoodie','vest','plaid','overalls']]
 ]
 const outfitTag=-1,nameTag=-2
 const flags=['bare','usedStove','usedBed','ladder','heat','embers','putOut']
 const tooBig='基地のデータが大きすぎます。建築物や家具を減らしてから共有してください。'
 const invalid='訪問リンクが正しくありません。リンク全体をコピーし直してください。'
 const invalidLayout='基地を共有できません。配置データを確認してください。'
 class LinkError extends Error{}
 function check(ok,message=invalid){if(!ok)throw new LinkError(message)}
 function int(n,min,max){
  check(Number.isSafeInteger(n)&&n>=min&&n<=max)
  return n
 }
 function list(value,max,min=0){
  check(Array.isArray(value)&&value.length>=min)
  check(value.length<=max,tooBig)
  return value
 }
 function row(value,length){check(Array.isArray(value)&&value.length===length);return value}
 const bit=(mask,n)=>!!(mask&(1<<n))
 const mask=values=>values.reduce((sum,on,j)=>sum+(on?1<<j:0),0)
 const scale=n=>{check(Number.isFinite(n));return Math.round(n*10000)}
 const coord=n=>int(n,-10100000,10100000)/10000
 const member=(items,n)=>items[int(n,0,items.length-1)]

 const gemKinds=['crystal','amethyst','ruby','goldFigure','gold']
 function snapshot(s,includeName){
  const site=s.site||{x:210,z:0}
  const shown=mask([...flags.map(k=>!!s[k]),s.raw>0,s.raw>=Game.tankCapacity])
  const upgrades=mask(Game.builds.map((_,i)=>s.built.includes(i)))
  const equipment=mask(appearance.map(i=>i===11?Game.hasTent(s):s.bag.includes(i)))
  const pit=list(s.pit||[],2).slice()
  // Never include furniture names, account details or notes.
  let count=0
  // Old saves can retain a tank position after it was dismantled.
  // Mirror Layout.initial: it is no longer there and its spot can be reused.
  const placed=(s.layout||[]).filter(p=>!p.joinery)
  // The main camp's tank always stands (Dec 30); a sub spot's only where it stayed.
  // A saved tank that now overlaps something is left out: the guest's camp
  // stands it again on a free spot, as Layout.initial does at home.
  const keepTank=p=>(s.tank||!s.spotId)&&!Layout.check(placed.filter(q=>q!==p),p,s.site)
  const layout=list(placed.filter(p=>p.type!=='tank'||keepTank(p)),maxLayout).map(p=>{
   const data=[types.indexOf(p.type),scale(p.x),scale(p.z),p.r]
   if(Layout.spa[p.type]?.stone)data.push(row(p.stoneIds,Layout.spa[p.type].stone).slice())
   if(p.type==='cottage')data.push(int(p.cw,4,14)/2,int(p.cd,4,14)/2)
   // Private coffee plants use the empty-bed wire value so existing
   // invitations and older clients never treat them as giftable crops.
   if(p.type==='farm')data.push(p.crop===42?0:(p.crop||0)*8+(p.growth||0)*2+Number(!!p.wet))
   if(p.type==='bed')data.push(+!!p.detached)
   if(p.type==='custom'){
    const cells=list(p.blocks,1000,1)
    count+=cells.length;check(count<=2048,tooBig)
    data.push(roles.indexOf(p.role),cells.map(([x,y,z,m,id,r])=>{
     const location=int(x,0,9)+10*int(y,0,9)+100*int(z,0,9)
     // Iron is a wood cell's number plus 1000.
     return int(m,0,2)===1?[location,id,r]:location+(m===2?1000:0)
    }))
   }
   const paint=Layout.paintable(p)&&['black','white'].includes(p.paint)?(p.paint==='black'?1:2):0
   // Keep the old colour-only format on pristine furniture. Guests see
   // the original finish at the instant this invitation was made.
   if(p.wear&&WoodCare.eligible(p))data.push([paint,int(p.wear,1,99)])
   else if(paint)data.push(paint)
   return data
  })
  const pieces=list(s.pieces||[],384).map(p=>[
   parts.indexOf(p.k),scale(p.x),scale(p.y),scale(p.z),p.dir??0,p.k==='stone'?p.id:0
  ])
  const dug=[],hidden=[]
  for(const [key,depth] of Object.entries(s.dug||{})){
   check(/^-?\d{1,4},-?\d{1,4}$/.test(key))
   dug.push([...key.split(',').map(Number),depth])
   check(dug.length<=768,tooBig)
  }
  // Reproduce cleared patches of vegetation without sharing harvesting times.
  for(const [key,until] of Object.entries(s.picked||{})){
   if(until<=s.turn)continue
   const m=/^trail(-?\d{1,2}):(-?\d{1,2})_(\d{1,2})$/.exec(key)
   if(m)hidden.push(m.slice(1).map(Number))
   check(hidden.length<=256,tooBig)
  }
  // A zero seed keeps the original terrain format (version 1).
  const seed=site.seed===undefined?0:int(site.seed,0,maxSeed)
  // The empty place held waterwheels and windmills until Dec 31, 2026.
  const data=[seed?version:1,s.map,site.x,site.z,s.turn,shown,upgrades,equipment,pit,[],layout,pieces,dug,hidden]
  if(seed)data.push(seed)
  if(s.seedOffer)data.push([s.seedOffer.id,s.seedOffer.token])
  if(typeof Wardrobe!=='undefined'){
   const outfit=Wardrobe.load()
   const record=[outfitTag,Number(outfit.gender==='female'),...garments.map(([part])=>1+dyes.indexOf(outfit[part]))]
   const look=styles.map(([part,options])=>Math.max(0,options.indexOf(outfit[part])))
   if(look.some(Boolean))record.push(...look)
   data.push(record)
  }
  // One invitation at a time. Never infer consent from a saved preference
  // or copy a previously visited host's name into a new invitation.
  if(includeName===true&&typeof PlayerName!=='undefined'){
   const name=PlayerName.shared(s.playerName)
   if(name)data.push([nameTag,...Array.from(name,c=>c.codePointAt(0))])
  }
  // A widened plot sends its half-size in tenths of a metre. Unwidened
  // camps keep the original byte layout.
  if(site.radius>7)data.push([-4,Math.round(Layout.extent(site)*10)])
  // A save carried over from the 16-day year shows its own season to guests.
  if(s.calendarShift)data.push([-5,s.calendarShift])
  // Finds on display, so guests see the same shelves. Older cards carry none.
  const finds=gemKinds.map(k=>Math.max(0,Math.min(999,Math.floor(s.gems?.[k]||0))))
  if(finds.some(Boolean))data.push([-6,...finds])
  // Optional earthworks use integer half-extents and two nullable lanes.
  // Older cards keep their original byte layout.
  if(site.terrace){
   const {w,d,north,south,x=0,z=0,level=0}=site.terrace
   // The old sentinel 9 is a legal stair position on larger plots.
   data.push(x||z||level||w>7||d>7?[-3,w,d,north??99,south??99,x,z,level]:[-3,w,d,north??9,south??9])
  }
  return data
 }

 let nextGuestId=-1
 function survey(map,x,z,seed,source){
  int(map,0,Game.maps.length-1);int(x,-495,495);int(z,-495,495)
  // The title screen may be sharing an inactive save. Never change the field
  // while encoding. For guests, survey synchronously before restoring our map.
  if(source)return seed===Field.seed?Field.survey(map,x,z):source
  const previous=Field.seed
  try{
   Field.configure(seed)
   return Field.survey(map,x,z)
  }finally{Field.configure(previous)}
 }
 function restore(packet,source){
  check(Array.isArray(packet))
  const terrace=packet.at(-1)?.[0]===-3?row(packet.at(-1),packet.at(-1).length===8?8:5):null
  if(terrace)packet=packet.slice(0,-1)
  const finds=packet.at(-1)?.[0]===-6?row(packet.at(-1),1+gemKinds.length):null
  if(finds)packet=packet.slice(0,-1)
  const shifted=packet.at(-1)?.[0]===-5?row(packet.at(-1),2):null
  if(shifted)packet=packet.slice(0,-1)
  const widened=packet.at(-1)?.[0]===-4?row(packet.at(-1),2):null
  if(widened)packet=packet.slice(0,-1)
  check(packet[0]===1||packet[0]===version,'このバージョンの訪問リンクには対応していません。')
  const seeded=packet[0]===version,offerAt=seeded?15:14
  const named=packet.length>offerAt&&packet.at(-1)?.[0]===nameTag
  const nameAt=packet.length-Number(named)
  const outfit=nameAt>offerAt&&packet[nameAt-1]?.[0]===outfitTag
  const end=nameAt-Number(outfit)
  check(end===offerAt||end===offerAt+1)
  const [,map,x,z,turn,shown,built,equipment,pit,pipe,layout,pieces,dug,hidden]=packet
  const seed=seeded?int(packet[14],1,maxSeed):0
  let site=survey(map,x,z,seed,source)
  check(!site.err)
  if(widened){
   const r=int(widened[1],71,Math.round(Layout.stages.at(-1)*10))/10
   check(Layout.stages.includes(r))
   site={...site,radius:r}
  }
  if(terrace){
   const extended=terrace.length===8,limit=extended?Math.floor(Layout.extent(site)):7
   const w=int(terrace[1],1,limit),d=int(terrace[2],1,limit)
   const x=extended?int(terrace[5],w-limit,limit-w):0,z=extended?int(terrace[6],d-limit,limit-d):0
   const level=extended?int(terrace[7],z-d+1,z+d-1):0
   const lane=n=>n===(extended?99:9)?null:int(n,x+1-w,x+w-1)
   check(site.rise>0)
   site={...site,terrace:{w,d,north:lane(terrace[3]),south:lane(terrace[4]),...(x||z||level?{x,z,level}:{})}}
  }
  const guest=Game.start(map,site)
  if(shifted)guest.calendarShift=int(shifted[1],1,Game.yearDays-1)
  if(finds)guest.gems=Object.fromEntries(gemKinds.map((k,i)=>[k,int(finds[i+1],0,999)]))
  guest.turn=int(turn,0,Number.MAX_SAFE_INTEGER-100)
  guest.log=[]
  if(named){
   const codes=list(packet[nameAt],13,2).slice(1)
   for(const n of codes)check(int(n,1,0x10ffff)<0xd800||n>0xdfff)
   const name=String.fromCodePoint(...codes)
   check(typeof PlayerName!=='undefined'&&PlayerName.clean(name)===name)
   // An older invitation may have a valid but now anonymous name.
   const display=PlayerName.shared(name)
   if(display)guest.hostName=display
  }
  const cropId=id=>{check([1,2,10,19,20,21,22,23,24,25,26].includes(id));return id}
  if(end===offerAt+1){
   const [id,token]=row(packet[offerAt],2)
   guest.seedOffer={id:cropId(id),token:int(token,1,2**48)}
  }
  if(outfit){
   const record=packet[end],base=2+garments.length
   check(Array.isArray(record)&&(record.length===base||record.length===base+styles.length))
   guest.hostOutfit={gender:member(['male','female'],record[1])}
   garments.forEach(([part,original],j)=>{
    guest.hostOutfit[part]=dyes[int(record[2+j],0,dyes.length)-1]||original
   })
   styles.forEach(([part,options],j)=>{
    guest.hostOutfit[part]=member(options,record.length===base?0:record[base+j])
   })
  }
  guest.woodVersion=2
  int(shown,0,511);int(built,0,127);int(equipment,0,511)
  flags.forEach((k,i)=>guest[k]=bit(shown,i))
  guest.built=Game.builds.map((_,i)=>i).filter(i=>bit(built,i))
  guest.bag=appearance.filter((_,i)=>bit(equipment,i))
  // Only the tank's visible water state (empty, partly full or full) affects the scene.
  guest.raw=bit(shown,8)?Game.tankCapacity:bit(shown,7)?1:0
  const used=new Set()
  function stone(id,unique=true){
   int(id,1,999999)
   check(Stones.profile(id)&&(!unique||!used.has(id)))
   if(unique)used.add(id)
   guest.serial=Math.max(guest.serial,id+1)
   return id
  }
  if(list(pit,2).length)guest.pit=row(pit,2).map(id=>stone(id))
  // An older invitation may show a waterwheel or windmill. Read past it.
  if(list(pipe,3).length){
   const [source,wind,stones]=row(pipe,3)
   check((source===0&&map!==1)||(source===1&&wind===1))
   int(wind,0,1);list(stones,12).forEach(id=>stone(id))
  }

  let count=0
  function furniture(cells){
   const occupied=new Uint8Array(1000)
   return list(cells,1000,1).map(cell=>{
    check(++count<=2048,tooBig)
    const isRock=Array.isArray(cell)
    const iron=!isRock&&int(cell,0,1999)>=1000
    const n=int(isRock?row(cell,3)[0]:iron?cell-1000:cell,0,999)
    const block=[n%10,Math.floor(n/10)%10,Math.floor(n/100),isRock?1:iron?2:0]
    if(isRock)block.push(stone(cell[1]),int(cell[2],0,3))
    const [w,h,d]=Stones.size(block)
    check(block[0]+w<=10&&block[1]+h<=10&&block[2]+d<=10)
    for(let x=0;x<w;x++)for(let y=0;y<h;y++)for(let z=0;z<d;z++){
     const i=n+x+y*10+z*100
     check(!occupied[i]);occupied[i]=1
    }
    return block
   })
  }
  const fixed=new Set()
  guest.layout=list(layout,maxLayout).map(item=>{
   const [t,a,b,r]=list(item,7,4),type=member(types,t)
   const size=type==='custom'||type==='cottage'?6:type==='bed'||type==='farm'||Layout.spa[type]?.stone?5:4
   check(item.length===size||item.length===size+1)
   const p={type,x:coord(a),z:coord(b),r:int(r,0,3)}
   if(Layout.spa[type]?.stone)p.stoneIds=row(item[4],Layout.spa[type].stone).map(id=>stone(id))
   if(type==='cottage'){p.cw=int(item[4],2,7)*2;p.cd=int(item[5],2,7)*2}
   if(type==='shelter'&&Game.hasTent(guest)&&!guest.built.includes(0))p.folding=true
   if(!Layout.options.includes(type)){
    check(!fixed.has(type));fixed.add(type)
   }
   if(type==='farm'){
    const code=int(item[4],0,215)
    p.crop=code?cropId(Math.floor(code/8)):0;p.growth=code>>1&3;p.wet=!!(code&1)
   }
   if(type==='bed')p.detached=!!int(item[4],0,1)
   if(type==='custom'){
    p.role=member(roles,item[4]);p.title=Game.roles[p.role][0]
    p.blocks=furniture(item[5])
   }
   if(item.length>size){
    let paint=item[size]
    if(Array.isArray(paint)){
     check(WoodCare.eligible(p))
     const [color,wear]=row(paint,2)
     p.wear=int(wear,1,99)
     paint=int(color,0,2)
    }else int(paint,1,2)
    if(paint){
     check(Layout.paintable(p))
     p.paint=paint===1?'black':'white'
    }
   }
   const [w,d]=Layout.dimensions(p)
   check(Math.abs(p.x)+w/2<=Layout.extent(guest.site)+.001&&Math.abs(p.z)+d/2<=Layout.extent(guest.site)+.001)
   return p
  })
  check(guest.layout.filter(p=>p.type==='farm').length<=4)
  for(const item of guest.layout)check(!Layout.check(guest.layout,item,guest.site))

  // Outdoor positions are local metres. Allow a small reach beyond the walkable boundary.
  const inRegion=(a,b)=>Math.abs(a+x)<=506&&Math.abs(b+z)<=506
  guest.pieces=list(pieces,384).map(record=>{
   const [kind,a,b,c,dir,id]=row(record,6)
   const p={k:member(parts,kind),x:coord(a),y:coord(b),z:coord(c),dir:int(dir,0,3),id:null}
   check(inRegion(p.x,p.z)&&Math.abs(p.y)<=200)
   if(p.k==='stone')p.id=stone(id,false) // Creative building can repeat a rock profile.
   else check(id===0)
   return p
  })
  guest.dug={}
  for(const rec of list(dug,768)){
   const [a,b,d]=row(rec,3)
   check(inRegion(int(a,-2020,2020)/2,int(b,-2020,2020)/2))
   const key=a+','+b
   check(!guest.dug[key]);guest.dug[key]=int(d,1,8)
  }
  guest.picked={}
  for(const rec of list(hidden,256)){
   const [a,b,j]=row(rec,3)
   // Resources.woodlandEdge uses slots 58–63 on the four central tiles.
   // The original 0–57 stations can also be harvested farther afield.
   const near=(a===-1||a===0)&&(b===-1||b===0)
   const key='trail'+int(a,-51,51)+':'+int(b,-51,51)+'_'+int(j,0,near?63:57)
   check(!guest.picked[key]);guest.picked[key]=guest.turn+1
  }
  return guest
 }

 function base64(bytes){
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
 }
 async function transform(bytes,encode){
  const Stream=encode?globalThis.CompressionStream:globalThis.DecompressionStream
  check(typeof Stream==='function','このブラウザでは基地の共有に対応していません。')
  const reader=new Blob([bytes]).stream().pipeThrough(new Stream('gzip')).getReader()
  const limit=encode?Math.floor((maxHash-prefix.length)*3/4):maxBytes
  const chunks=[]
  let length=0
  try{
   for(;;){
    const {value,done}=await reader.read()
    if(done)break
    length+=value.byteLength
    if(length>limit){await reader.cancel().catch(()=>{});throw new LinkError(tooBig)}
    chunks.push(value)
   }
  }finally{reader.releaseLock()}
  const output=new Uint8Array(length)
  let offset=0
  for(const chunk of chunks){output.set(chunk,offset);offset+=chunk.length}
  return output
 }
 async function encode(s,options){
  try{
   const packet=snapshot(s,options?.includeName)
   restore(packet,s.site||{}) // Validate without loading an inactive save's terrain.
   const bytes=new TextEncoder().encode(JSON.stringify(packet))
   check(bytes.length<=maxBytes,tooBig)
   return prefix+base64(await transform(bytes,true))
  }catch(e){throw e instanceof LinkError&&e.message!==invalid?e:new LinkError(invalidLayout)}
 }
 async function decode(hash){
  try{
   check(typeof hash==='string'&&hash.startsWith(prefix))
   check(hash.length<=maxHash,tooBig)
   const code=hash.slice(prefix.length)
   check(/^[a-zA-Z0-9_-]+$/.test(code)&&code.length%4!==1)
   const raw=atob(code.replaceAll('-','+').replaceAll('_','/'))
   const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0))
   check(base64(bytes)===code)
   const text=new TextDecoder('utf-8',{fatal:true}).decode(await transform(bytes,false))
   check(/^[0-9,\[\]-]+$/.test(text))
   const guest=restore(JSON.parse(text))
   // Give each visit a fresh mesh-cache namespace, distinct from local positive IDs.
   for(const p of guest.pieces)p.uid=nextGuestId--
   return guest
  }catch(e){throw e instanceof LinkError?e:new LinkError(invalid)}
 }
 return {encode,decode,isLinkError:e=>e instanceof LinkError}
})()
