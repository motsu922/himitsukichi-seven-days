const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {gzipSync,gunzipSync}=require('node:zlib'),vm=require('node:vm')
const src=['rare-furniture','extra-appliances','salvage','camp-clock','health','game','skills','field','stones','layout','wood-care','player-name','farm','visit-code'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n')
const {VisitCode,Game,Field,Layout,Stones,Farm}=vm.runInThisContext(src+';({VisitCode,Game,Field,Layout,Stones,Farm})')
const packet=link=>JSON.parse(gunzipSync(Buffer.from(link.slice(7),'base64url')))
const linkFor=value=>'#visit='+gzipSync(typeof value==='string'?value:JSON.stringify(value)).toString('base64url')
const invalid=async link=>assert.rejects(()=>VisitCode.decode(link),/[ぁ-んァ-ン一-龠]/u)
async function woodlandVisits(){
 const Game=require('../game'),Field=require('../field')
 const original=Field.seed
 try{
  Field.configure(324916)
  const camp=Game.start(0,Field.survey(0,210,0))
  assert(Game.act(camp,'wood',0))
  const cut=Object.keys(camp.picked)
  assert(cut.some(k=>/_(?:5[89]|6[0-3])$/.test(k)), 'Expected a newly harvested woodland-edge tree')
  const saved=JSON.parse(JSON.stringify(camp))
  const guest=await VisitCode.decode(await VisitCode.encode(saved))
  assert.deepEqual(Object.keys(guest.picked),cut)
  assert.equal(guest.wood,0)
  // All six edge slots survive a round trip, and the next slot is invalid.
  const ids=['-1:-1','0:-1','-1:-1','0:-1','-1:0','0:0'].map((tile,n)=>'trail'+tile+'_'+(58+n))
  saved.picked=Object.fromEntries(ids.map(k=>[k,saved.turn+9]))
  const link=await VisitCode.encode(saved)
  assert.deepEqual(Object.keys((await VisitCode.decode(link)).picked),ids)
  const malformed=packet(link)
  malformed[13]=[[0,0,64]]
  await invalid(linkFor(malformed))
  saved.turn+=9
  assert.deepEqual(packet(await VisitCode.encode(saved))[13],[])
  console.log('Woodland-edge logging, reloaded saves, all six shared tree slots and regrowth passed')
 }finally{Field.configure(original)}
}
async function formerTank(){
 const camp=Game.start(0,Field.survey(0,210,0))
 camp.layout=Layout.initial(camp)
 const tank=camp.layout.find(p=>p.type==='tank')
 assert(tank)
 // The main camp always has its tank (Dec 30).
 assert(camp.layout.some(item=>item.type==='tank'))
 camp.layout=camp.layout.filter(item=>item.type!=='tank')
 camp.bag.push(14);camp.wood=2
 assert(Farm.act(camp,'till'))
 const bed=Farm.beds(camp)[0]
 // A player on an earlier build can have tilled the old tank's spot.
 camp.layout.push({...tank,x:bed.x,z:bed.z})
 const before=JSON.stringify(camp)
 const guest=await VisitCode.decode(await VisitCode.encode(camp))
 assert.equal(JSON.stringify(camp),before)
 // The shared tank moves off the tilled bed rather than covering it.
 const shown=Layout.initial(guest).find(item=>item.type==='tank'),plot=Farm.beds(guest)[0]
 assert(shown&&(shown.x!==plot.x||shown.z!==plot.z))
 assert.equal(Farm.beds(guest).length,1)
 console.log('Cleared tank sites remain shareable with both old and new saves')
}
async function plotVisits(){
 assert.deepEqual([Layout.size,Layout.radius],[14,7])
 // A pre-expansion invitation can stand at the old map edge. Its furniture
 // stays in metres, including the old corner that is now inside the plot.
 const old=[1,0,495,0,0,1,0,0,[],[],[[13,47500,-47500,0]],[],[],[]]
 const legacy=await VisitCode.decode(linkFor(old))
 assert.deepEqual(legacy.layout,[{type:'light',x:4.75,z:-4.75,r:0}])
 assert.deepEqual(packet(await VisitCode.encode(legacy)),old)
 const camp=Game.start(0,Field.survey(0,397,130))
 assert(camp.site.loft)
 assert(Layout.onRock(camp.site,-5,-5)&&Layout.onRock(camp.site,-1.75,-1.75))
 assert(!Layout.onRock(camp.site,-6,-4)&&!Layout.onRock(camp.site,-4,-6))
 assert.equal(Layout.terrain(camp.site,0,7),-7*camp.site.rise/10)
 // Each bench just touches two edges, with its long dimension rotated.
 for(const r of [0,1,2,3]){
  const seat={type:'bench',x:0,z:0,r},[w,d]=Layout.dimensions(seat)
  seat.x=(7-w/2)*(r<2?1:-1);seat.z=(7-d/2)*(r%2?1:-1)
  camp.layout=[seat]
  const link=await VisitCode.encode(camp)
  assert.deepEqual((await VisitCode.decode(link)).layout,camp.layout)
  for(const axis of ['x','z']){
   const extra=.05*Math.sign(seat[axis])
   const beyond={...seat,[axis]:seat[axis]+extra}
   assert(Layout.check([],beyond))
   await assert.rejects(()=>VisitCode.encode({...camp,layout:[beyond]}))
   const data=packet(link)
   data[10][0][axis==='x'?1:2]+=extra*10000
   await invalid(linkFor(data))
  }
 }
 // Seven by seven floors and roofs already exceed the old 96-part limit.
 camp.layout=[]
 for(const type of ['deck','roof'])for(let x=-6;x<=6;x+=2)for(let z=-6;z<=6;z+=2){
  camp.layout.push({type,x,z,r:0})
 }
 const share=async()=>{
  const link=await VisitCode.encode(camp)
  assert(link.length<=8000)
  assert.deepEqual((await VisitCode.decode(link)).layout,camp.layout)
 }
 await share()
 for(let j=0;j<94;j++)camp.layout.push({type:'light',x:j%10-4.5,z:Math.floor(j/10)-4.5,r:0})
 assert.equal(camp.layout.length,192)
 await share()
 console.log('14 m plot, legacy coordinates, rotated limits and 192-part snapshot OK')
}
async function spaVisits(){
 const host=Game.start(0,Field.survey(0,210,0))
 const stones=Array.from({length:85},(_,i)=>i+1)
 Object.assign(host,{tentAt:-1,lumber:168,stone:85,stones,serial:86,staves:2,woodVersion:2})
 const plan=[{type:'sauna',x:-4,z:0,r:2},{type:'coldBath',x:4,z:0,r:3}]
 const grill={type:'custom',x:0,z:5,r:1,title:Game.roles.grill[0],role:'grill',blocks:[[0,0,0,1,1,0]]}
 assert.equal(Layout.options.at(-1-Layout.ironTypes.length-Layout.clothTypes.length),'bucket')
 const pail={type:'bucket',x:3,z:4,r:1}
 const rainy={...host,layout:[{...pail,rain:{at:8,l:2,snow:true}}]}
 const pailLink=await VisitCode.encode(rainy)
 const snapshot=await VisitCode.decode(pailLink)
 assert.deepEqual(snapshot.layout,[pail])
 assert.equal(await VisitCode.encode(snapshot),pailLink)
 assert.equal(rainy.layout[0].rain.l,2,'Sharing must not consume the host’s water')
 // Iron: blocks in an original piece, the covered stove and the furniture.
 const irons={...host,layout:[{type:'custom',x:4,z:-3,r:1,title:Game.roles.desk[0],role:'desk',blocks:[[0,0,0,2],[1,0,0,0],[9,9,9,2]]},
  {type:'fireStove',x:-3.5,z:3.5,r:0,stoneIds:[1,2,3,4,5,6,7,8]},{type:'ironTable',x:4,z:4,r:0},{type:'ironLantern',x:-4,z:-4,r:0,paint:'white'}]}
 const forged=await VisitCode.decode(await VisitCode.encode(irons))
 assert.deepEqual(forged.layout,irons.layout)
 // Woven and cloth pieces (Jan 1) travel in visit links too.
 const spots={recliner:[2,5,2],hexaTarp:[-4,-4.5,0],rectaTarp:[3.5,-4.8,0],wingTarp:[-4.5,4.5,1],matCheck:[0,5.2,0],matArrow:[3.5,1.2,1],matWave:[-4.5,4.5,0],partition:[5.5,1,3]}
 const woven={...host,layout:Layout.clothTypes.map(type=>{const [x,z,r]=spots[type];return {type,x,z,r}})}
 assert.deepEqual((await VisitCode.decode(await VisitCode.encode(woven))).layout,woven.layout)
 const options=Layout.options.filter(k=>k!=='bucket'&&!Layout.ironTypes.includes(k)&&!Layout.clothTypes.includes(k))
 assert.deepEqual(options.slice(-7-Layout.workshopTypes.length,-Layout.workshopTypes.length),['sauna','coldBath','goemon','hammock','vineChair','vineShelf','vineBed'])
 assert.deepEqual(plan.map(p=>Layout.woodFor(p)),[120,48])
 assert.deepEqual(plan.map(Layout.dimensions),[[4,4],[2.5,2.5]])
 for(const p of plan){
  assert(Layout.check([p],{...p,z:5}))
  for(const type of ['cottage','tarp','roof','deck','shelter','table','wall']){
   const q={...p,type}
   assert(Layout.check([p],q));assert(Layout.check([q],p))
  }
 }
 const short=Layout.stock({...host,stones:stones.slice(0,80)},plan)
 assert.equal(short.stone,-4)
 assert.equal(Layout.stock({...host,staves:undefined},plan).staves,-2)
 assert.equal(Layout.stock(host,plan).stone,1)
 assert(!plan[0].stoneIds&&!plan[1].stoneIds)
 plan.push(grill)
 const left=Layout.stock(host,plan,true)
 assert.equal(left.wood,0);assert.equal(left.stone,0)
 assert.equal(left.staves,0)
 assert.deepEqual(plan[0].stoneIds,stones.slice(1,49))
 assert.deepEqual(plan[1].stoneIds,stones.slice(49))
 const paid={...host,...left,lumber:left.wood,layout:plan,skills:{4:900}}
 const moved=Layout.initial(paid).filter(p=>p.type!=='tank')
 moved[0].x+=.25;moved[1].r=0
 assert.deepEqual(Layout.stock(paid,moved,true),left)
 assert.deepEqual(moved[0].stoneIds,plan[0].stoneIds)
 assert.equal(Layout.stock(paid,moved.slice(1)).wood,120)
 assert.deepEqual(Layout.stock(paid,moved.slice(1)).stones,plan[0].stoneIds)
 const refund=Layout.stock(paid,[])
 assert.equal(refund.wood,168)
 assert.equal(refund.staves,2)
 assert.deepEqual(refund.stones.sort((a,b)=>a-b),stones)
 assert.deepEqual(plan.slice(0,2).map(p=>Layout.woodFor(p,paid)),[87.5,35])
 const link=await VisitCode.encode(paid),guest=await VisitCode.decode(link)
 assert.deepEqual(guest.layout.map(p=>p.stoneIds),plan.map(p=>p.stoneIds))
 assert.equal(guest.layout[2].role,'grill')
 assert.equal(await VisitCode.encode(guest),link)
 for(const change of [
  p=>p[0][4].pop(),p=>p[1][4].push(400),p=>p[0][4][0]=1,
  p=>p[0][4][0]=p[1][4][0],p=>p[1][4][0]=0,
  p=>p.push([p[1][0],0,-48000,0,p[1][4].map(x=>x+1000)])
 ]){
  const data=packet(link);change(data[10]);await invalid(linkFor(data))
 }
 console.log('Sauna and cold bath footprint, unique stones, DIY, refunds and grill visits passed')
}
async function vineVisits(){
 const host=Game.start(0,Field.survey(0,210,0))
 const stones=Array.from({length:24},(_,i)=>i+1)
 Object.assign(host,{tentAt:-1,lumber:72,stone:24,stones,serial:25,plantRope:3,weave:7,staves:2,woodVersion:2})
 const plan=[
  {type:'goemon',x:-4,z:1,r:0},{type:'hammock',x:4,z:2,r:0},
  {type:'vineChair',x:-4,z:-3,r:1,paint:'black'},{type:'vineShelf',x:-1,z:-3,r:0,paint:'white'},
  {type:'vineBed',x:2,z:-3,r:0},{type:'vineChair',x:-4,z:-5,r:0}
 ]
 assert.deepEqual(plan.map(Layout.dimensions),[[2.5,2.5],[3.5,1.5],[1.25,1.25],[1.75,.75],[2.25,1.25],[1.25,1.25]])
 assert.deepEqual(plan.map(p=>Layout.woodFor(p)),[24,14,8,6,12,8])
 assert.deepEqual(plan.map(Layout.paintable),[false,false,true,true,true,true])
 for(const p of plan){
  assert(!Layout.check(plan,p))
  const copy={...p,x:0,z:4}
  assert.equal(!!Layout.check(plan,copy),!!Layout.spa[p.type].unique)
 }
 assert.equal(Layout.stock({...host,weave:undefined,vine:100},plan).weave,-7)
 assert.equal(Layout.stock({...host,plantRope:2,vine:100},plan).plantRope,-1)
 assert.equal(Layout.stock({...host,staves:1,wood:100},plan).staves,-1)
 const left=Layout.stock(host,plan,true)
 assert.deepEqual([left.wood,left.stone,left.plantRope,left.weave,left.staves],[0,0,0,0,0])
 assert.deepEqual(plan[0].stoneIds,stones)
 assert(!plan.slice(1).some(p=>p.stoneIds))
 const paid={...host,...left,lumber:left.wood,layout:plan,skills:{4:900}},moved=Layout.initial(paid)
 moved[1].r++;moved[2].x+=.5
 assert.deepEqual(Layout.stock(paid,moved,true),left)
 const refund=Layout.stock(paid,[])
 assert.deepEqual([refund.wood,refund.stone,refund.plantRope,refund.weave,refund.staves],[72,24,3,7,2])
 assert.deepEqual(refund.stones,stones)
 const link=await VisitCode.encode(paid),guest=await VisitCode.decode(link)
 assert.deepEqual(guest.layout,plan.map(({woodPaid,...p})=>p))
 assert.equal(await VisitCode.encode(guest),link)
 for(const change of [
  p=>p[0][4].pop(),p=>p[0][4][0]=2,p=>p[1].push(1),
  p=>p.push([p[1][0],0,48000,0])
 ]){
  const data=packet(link);change(data[10]);await invalid(linkFor(data))
 }
 console.log('Goemon, hammock, woven furniture, processed materials, refunds and painted visits passed')
}
async function cottageVisits(){
 const camp=Game.start(0,Field.survey(0,210,0))
 camp.tentAt=-1
 const visit=async layout=>{
  for(const p of layout)assert.equal(Layout.check(layout,p),'')
  const link=await VisitCode.encode({...camp,layout}),guest=await VisitCode.decode(link)
  assert.deepEqual(guest.layout,layout)
  assert.equal(await VisitCode.encode(guest),link)
  return packet(link)
 }
 const house={type:'cottage',x:0,z:0,cw:4,cd:6,r:0}
 for(const r of [0,1,2,3]){
  const room={...house,r}
  assert.deepEqual(Layout.dimensions(room),r%2?[6,4]:[4,6])
  assert.equal(Layout.woodFor(room,camp),84)
  const seat=(dx,dz)=>{
   const [x,z]=Layout.rotate(dx,dz,r)
   return Layout.check([room],{type:'stool',x,z,r})
  }
  assert.match(seat(0,1.5),/入口/)
  assert.match(seat(1.5,0),/壁/)
  assert.equal(seat(1,1.5),'')
  await visit([room])
 }
 for(const [side,cost] of [[4,62],[14,431]]){
  const square={...house,cw:side,cd:side}
  assert.equal(Layout.woodFor(square,camp),cost)
  await visit([square])
 }
 const rooms=[{...house,x:-3.5,r:1},{...house,x:3.5,cw:6,cd:4,r:2}]
 const plan=[...rooms,
  {type:'table',x:-3.5,z:0,r:1,paint:'black'},
  {type:'RFsofa',x:3.5,z:0,r:2,paint:'white'},
  {type:'custom',x:-2,z:0,r:2,role:'shelf',title:Game.roles.shelf[0],blocks:[[0,0,0,0],[0,1,0,0]],paint:'white'},
  {type:'bench',x:0,z:4,r:3}]
 for(const [piece,room] of [[plan[2],rooms[0]],[plan[3],rooms[1]],[plan[4],rooms[0]]]){
  assert.equal(Layout.cabinAt(plan,piece.x,piece.z),room)
  assert.equal(Layout.support(camp.site,plan,piece),Layout.base(camp.site,room)+.04)
 }
 assert(Layout.check([rooms[0]],{...rooms[1],x:2}))
 const painted=await visit(plan)
 const aged=await visit(plan.map(p=>WoodCare.eligible(p)?{...p,wear:73}:p))
 for(const value of [0,100,5.1]){
  const data=structuredClone(aged)
  data[10][2][4]=[1,value]
  await invalid(linkFor(data))
 }
 const plain=plan.map(({paint,...p})=>p)
 await visit(plain)
 const stock={...camp,lumber:168,woodVersion:2,layout:[]}
 assert.deepEqual(Layout.stock(stock,plan),Layout.stock(stock,plain))
 const built=structuredClone(rooms)
 const remaining=Layout.stock(stock,built,true)
 assert.equal(remaining.wood,0)
 assert.deepEqual(built.map(p=>p.woodPaid),[84,84])
 const paid={...stock,lumber:remaining.wood,layout:built}
 assert.equal(Layout.stock(paid,[]).wood,168)
 assert.equal(Layout.stock(paid,[built[0],{...built[1],cw:4}]).wood,22)
 // Dimensions are stored in 2 m units. Reject malformed tuples even at the
 // plot centre, where an undersized or odd-sided cabin would fit.
 const single=await visit([house])
 for(const [key,index] of [['cw',4],['cd',5]])for(const metres of [0,2,5,16]){
  const bad={...house,[key]:metres},data=structuredClone(single)
  assert(Layout.check([],bad))
  await assert.rejects(()=>VisitCode.encode({...camp,layout:[bad]}))
  data[10][0][index]=metres/2
  await invalid(linkFor(data))
 }
 single[10][0].pop()
 await invalid(linkFor(single))
 for(const mutate of [a=>a[0].push(1),a=>a[2][4]=0,a=>a[4][6]=3]){
  const data=structuredClone(painted)
  mutate(data[10]);await invalid(linkFor(data))
 }
 console.log('Cottage dimensions, rotations, shared rooms, paint, costs and refunds OK')
}
async function terrainVisits(){
 const local=4239,legacy=[1,0,210,0,0,1,0,0,[],[],[],[],[],[]]
 const offer={id:20,token:123456789}
 Field.configure(0)
 const oldSite=Field.survey(0,210,0)
 Field.configure(local)
 // Check actual v1 tuples, both before and after gifts were introduced.
 for(const data of [legacy,[...legacy,[offer.id,offer.token]]]){
  const guest=await VisitCode.decode(linkFor(data))
  assert.deepEqual(guest.site,oldSite)
  assert.deepEqual(guest.seedOffer,data.length===15?offer:undefined)
  assert.deepEqual(packet(await VisitCode.encode(guest)),data)
  guest.site.seed=0
  assert.deepEqual(packet(await VisitCode.encode(guest)),data)
  assert.equal(Field.seed,local)
 }
 const links=[]
 for(const [map,seed] of [[0,1],[1,721986],[2,2147483647],[3,324916]]){
  Field.configure(seed)
  const host=Game.start(map,Field.survey(map,210,0))
  assert.equal(host.site.err,'')
  assert.equal(host.site.seed,seed)
  if(map!==1)host.seedOffer=offer
  Field.configure(local)
  const link=await VisitCode.encode(host)
  assert.equal(Field.seed,local)
  assert.equal(packet(link)[0],2)
  assert.equal(packet(link)[14],seed)
  links.push({link,host})
 }
 await Promise.all(links.map(async({link,host})=>{
  const guest=await VisitCode.decode(link)
  assert.equal(Field.seed,local)
  assert.deepEqual(guest.site,host.site)
  assert.equal(guest.pipe,undefined)
  // An invitation from before Dec 31 may carry a waterwheel or windmill.
  const older=packet(link);older[9]=[host.map===1?1:0,Number(host.map===1),[]]
  assert.deepEqual({...await VisitCode.decode(linkFor(older)),eventSeed:guest.eventSeed},guest)
  assert.deepEqual(guest.seedOffer,host.seedOffer)
  assert.equal(await VisitCode.encode(guest),link)
 }))
 const {link,host}=links[0]
 for(const seed of [-1,0,2147483648,[],[1]]){
  const data=packet(link);data[14]=seed
  await invalid(linkFor(data))
  assert.equal(Field.seed,local)
 }
 for(const seed of [-1,2147483648,1.5,'1',null]){
  await assert.rejects(()=>VisitCode.encode({...host,site:{...host.site,seed}}))
 }
 await invalid(linkFor([2,...legacy.slice(1)]))
 await invalid(linkFor([...packet(link),0]))
 const survey=Field.survey
 let during
 try{
  Field.survey=()=>{during=Field.seed;throw Error('survey failed')}
  await invalid(link)
  assert.equal(during,host.site.seed)
  assert.equal(Field.seed,local)
 }finally{Field.survey=survey;Field.configure(0)}
 console.log('Seeded visits, legacy links and field restoration OK')
}
const script=name=>fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8')
async function firebaseOutfit(hash,expected,hostName){
 // Use only the local emulator and demo identities, never a real invite.
 const target=/^(?:localhost|127\.0\.0\.1):(\d+)$/.exec(process.env.FIRESTORE_EMULATOR_HOST)
 assert(target)
 const {initializeTestEnvironment}=require('@firebase/rules-unit-testing'),sdk=require('firebase/firestore')
 const env=await initializeTestEnvironment({projectId:'demo-yaei',firestore:{host:'127.0.0.1',port:+target[1],
  rules:fs.readFileSync(path.join(__dirname,'..','firestore.rules'),'utf8')}})
 try{
  const client=uid=>{
   const db=env.authenticatedContext(uid,{firebase:{sign_in_provider:'anonymous',identities:{}}}).firestore()
   const session=async()=>({uid,sdk,db})
   return new Function('navigator','CloudSave',script('camp-social')+';return CampSocial')({onLine:true},{session})
  }
  const host=client('host'),visitor=client('visitor')
  const guestbook=new Function(script('guestbook')+';return Guestbook')()
  for(const room of [null,'ba'.repeat(16)]){
   const link=await host.publish(hash+(room?'&book='+room:''))
   assert.match(link,/^#visit=F_[a-f0-9]{32}$/)
   const snapshot=guestbook.split(await visitor.resolve(link))
   assert.deepEqual(snapshot,{hash,room})
   const guest=await VisitCode.decode(snapshot.hash)
   assert.deepEqual(guest.hostOutfit,expected)
   assert.equal(guest.hostName,hostName)
   await host.revoke(link)
  }
  console.log('Firestore emulator: appearance, name opt-in and optional guestbooks passed')
 }finally{await env.cleanup()}
}
async function names(){
 const camp=Game.start(0,Field.survey(0,210,0)),plain=await VisitCode.encode(camp)
 camp.playerName='あおい⛺🌿';camp.includeName=true
 assert.equal(await VisitCode.encode(camp),plain)
 assert.equal(await VisitCode.encode(camp,{includeName:1}),plain)
 const named=await VisitCode.encode(camp,{includeName:true})
 const alias=[-2,...Array.from(camp.playerName,c=>c.codePointAt(0))]
 assert.deepEqual(packet(named),[...packet(plain),alias])
 const guest=await VisitCode.decode(named)
 assert.equal(guest.hostName,camp.playerName)
 assert(!guest.playerName)
 assert.equal(await VisitCode.encode(guest),plain)
 assert.equal(await VisitCode.encode(guest,{includeName:true}),plain)
 for(const name of [null,{},'','<>','\u202e\u0000']){
  assert.equal(await VisitCode.encode({...camp,playerName:name},{includeName:true}),plain)
 }
 const long=await VisitCode.encode({...camp,playerName:'  <カ\u3099>\u202e'+'🌿'.repeat(14)},{includeName:true})
 assert.equal((await VisitCode.decode(long)).hostName,'ガ'+'🌿'.repeat(11))
 for(const invalidCodes of [[],[-1],[0],[10],[32],[60],[62],[0x202e],[0xd800],[0xd800,0xdc00],[0x110000],[[65]],Array(13).fill(65)]){
  await invalid(linkFor([...packet(plain),[-2,...invalidCodes]]))
 }
 await invalid(linkFor([...packet(named),alias]))
}
async function outfitVisits(){
 const old=await VisitCode.encode(Game.start(0,Field.survey(0,210,0)))
 let stored,link,outfit,named
 const hostName='焚き火と山🏕'
 const wardrobe=new Function('localStorage',script('wardrobe')+';return Wardrobe')({getItem:()=>JSON.stringify(stored)})
 try{
  globalThis.Wardrobe=wardrobe
  assert.equal((await VisitCode.decode(old)).hostOutfit,undefined)
  const plain=Game.start(0,Field.survey(0,210,0))
  const defaults=await VisitCode.encode(plain)
  assert.deepEqual(packet(defaults),[...packet(old),[-1,0,0,0,0,0]])
  assert.deepEqual((await VisitCode.decode(defaults)).hostOutfit,wardrobe.load())
  const looks={
   hair:['classic','crop','bob','ponytail','bun','waves'],
   hairColor:['#382820','#201c1b','#78432b','#c18a52','#9c9994','#863e3f'],
   headwear:['cap','none','beanie','bucket','wide'],
   style:['shell','hoodie','vest','plaid','overalls']
  }
  const base=[-1,0,0,0,0,0],source=packet(old)
  for(const [j,[key,options]] of Object.entries(looks).entries()){
   assert.equal(wardrobe.load()[key],options[0])
   for(let i=1;i<options.length;i++){
    stored={[key]:options[i]}
    const single=await VisitCode.encode(plain)
    const suffix=[0,0,0,0];suffix[j]=i
    assert.deepEqual(packet(single),[...source,[...base,...suffix]])
    stored=undefined
    assert.deepEqual((await VisitCode.decode(single)).hostOutfit,{...wardrobe.load(),[key]:options[i]})
   }
   for(const bad of [-1,options.length,[1]]){
    const suffix=[0,0,0,0];suffix[j]=bad
    await invalid(linkFor([...source,[...base,...suffix]]))
   }
  }
  for(const badLength of [1,2,3,5])await invalid(linkFor([...source,[...base,...Array(badLength).fill(0)]]))
  for(const seed of [0,324916])for(const offer of [null,{id:19,token:482051}]){
   Field.configure(seed)
   const camp=Game.start(0,Field.survey(0,210,0))
   if(offer)camp.seedOffer=offer
   camp.playerName=hostName
   stored={gender:'female',cap:'#315280',jacket:'#718344',pants:'#252931',boots:'#a04243',note:'PRIVATE'}
   const original=wardrobe.load(),previous=await VisitCode.encode(camp)
   assert.deepEqual(packet(previous).at(-1),[-1,1,1,4,7,2])
   Object.assign(stored,{hair:'waves',hairColor:'#863e3f',headwear:'wide',style:'overalls'})
   assert.deepEqual((await VisitCode.decode(previous)).hostOutfit,original)
   outfit=wardrobe.load()
   link=await VisitCode.encode(camp)
   const data=packet(link)
   assert.deepEqual(data.at(-1),[-1,1,1,4,7,2,5,5,4,4])
   assert.match(JSON.stringify(data),/^[0-9,\[\]-]+$/)
   named=await VisitCode.encode(camp,{includeName:true})
   assert.deepEqual(packet(named).slice(0,-1),data)
   const withName=await VisitCode.decode(named)
   assert.deepEqual(withName.hostOutfit,outfit)
   assert.deepEqual(withName.seedOffer,camp.seedOffer)
   assert.equal(withName.hostName,hostName)
   stored=undefined
   const guest=await VisitCode.decode(link)
   assert.equal(guest.hostName,undefined)
   assert.deepEqual(guest.hostOutfit,outfit)
   assert.deepEqual(guest.seedOffer,camp.seedOffer)
   assert.equal(wardrobe.load().gender,'male')
   const legacy=data.slice(0,-1)
   assert.equal((await VisitCode.decode(linkFor(legacy))).hostOutfit,undefined)
   for(const malformed of [[-1],[-1,0,0,0,0],[-1,2,0,0,0,0],[-1,0,8,0,0,0],[-1,0,0,0,-1,0],
    [-1,0,0,0,0,[1]],[-1,1,0,0,0,0,0],[2,0,0,0,0,0]])await invalid(linkFor([...legacy,malformed]))
   await invalid(linkFor([...data,data.at(-1)]))
  }
 }finally{delete globalThis.Wardrobe;Field.configure(0)}
 assert.deepEqual((await VisitCode.decode(link)).hostOutfit,outfit)
 if(process.env.FIRESTORE_EMULATOR_HOST){
  await firebaseOutfit(link,outfit,undefined)
  await firebaseOutfit(named,outfit,hostName)
 }
 console.log('Wardrobe: strict appearance IDs, seeded and original maps, seed gifts and both older link formats passed')
}
;(async()=>{
 for(const map of [0,1,2]){
  const s=Game.start(map,Field.survey(map,397,130))
  assert.equal(s.site.err,'')
  Object.assign(s,{turn:15,bag:[0,1,2,3,5,8,9],built:[0,1,2,3,4,5],ladder:true,pit:[2,8],usedBed:true,
   heat:true,raw:4,usedStove:true,log:['PRIVATE_NOTE'],hp:17,wood:505,stones:[99],food:[2,3,4,0,0,0,0],
   queue:[['cook',1]],sandbox:{note:'PRIVATE_CREATIVE'},picked:{'trail-1:0_7':19,'trail2:2_3':13},
   dug:{'-18,26':1,'-19,25':8},pieces:[
    {uid:214,k:'stone',id:6,dir:3,x:-1.125,y:3.781246,z:7.5},
    {uid:333,k:'bamboo',dir:1,x:8.0625,y:-.25,z:12.75}
   ]})
  s.layout=Layout.initial(s)
  const add=(type,data={})=>{
   const p=Layout.free(s.layout,type,1,data);assert(p);s.layout.push(p)
  }
  add('custom',{role:'shelf',title:'PRIVATE_FURNITURE',blocks:[[0,0,0,0],[2,0,2,1,3,1]]})
  add('wall');add('deck')
  const before=JSON.stringify(s)
  const link=await VisitCode.encode(s)
  assert.match(link,/^#visit=[a-zA-Z0-9_-]+$/)
  assert(link.length<8000)
  assert.match(JSON.stringify(packet(link)),/^[0-9,\[\]-]+$/)
  const a=await VisitCode.decode(link),b=await VisitCode.decode(link)
  assert.equal(before,JSON.stringify(s))
  assert.deepEqual(a.site,s.site);assert.equal(a.turn,15);assert.deepEqual(Game.weather(a),Game.weather(s))
  assert.deepEqual(a.built,s.built);assert.deepEqual(a.bag,[0,1,2,5,8,9])
  assert.deepEqual(a.pit,s.pit)
  assert.equal(a.ladder,true);assert.equal(a.heat,true)
  assert.equal(a.layout.length,s.layout.length)
  const custom=a.layout.find(p=>p.type==='custom')
  assert.equal(custom.title,Game.roles.shelf[0]);assert.equal(custom.role,'shelf')
  assert.deepEqual(custom.blocks,[[0,0,0,0],[2,0,2,1,3,1]])
  assert.deepEqual(Stones.size(custom.blocks[1]),[1,1,3])
  assert.deepEqual(a.dug,s.dug);assert.deepEqual(Object.keys(a.picked),['trail-1:0_7'])
  assert.equal(a.pieces[0].id,6);assert.equal(a.pieces[0].dir,3)
  assert(Math.abs(a.pieces[0].y-s.pieces[0].y)<.0001);assert.equal(a.pieces[1].x,8.0625)
  assert.notEqual(a.pieces[0].uid,b.pieces[0].uid)
  assert.equal(a.hp,100);assert.equal(a.wood,0);assert.equal(a.stones.length,0)
  assert(!a.queue&&!a.sandbox&&!JSON.stringify(a).includes('PRIVATE'))
  assert.equal(await VisitCode.encode(a),link)
  a.pieces.pop();assert.equal(b.pieces.length,2)
  console.log('map',map,'snapshot',link.length,'characters')
 }
 const empty=Game.start(0,Field.survey(0,280,240))
 const blank=await VisitCode.encode(empty)
 const fresh=await VisitCode.decode(blank)
 assert.deepEqual(fresh.layout,[])
 assert.deepEqual(fresh.pieces,[])
 for(const mutate of [
  p=>p[0]=7,p=>p[1]=-1,p=>p[2]=999,p=>p[4]=-1,p=>p[5]=5.5,p=>p[6]=128,
  p=>p[8]=[4,4],p=>p[9]=[1,0,[12]],p=>p[10]=[[999,0,0,0]],p=>p[10]=[[0,999999,0,0]],
  p=>p[10]=[[15,0,0,0,2,[8,8]]],p=>p[10]=[[15,0,0,0,1,[[0,0,1]]]],
  p=>p[10]=[[15,0,0,0,0,[[9,3,0]]]],p=>p[10]=[[15,0,0,0,11,[1]]],
  p=>p[10]=[[15,0,0,0,0,[[0,3,0],2]]],p=>p[10]=[[15,0,0,0,0,[]]],
  p=>p[10]=Array(193).fill([7,0,0,0]),p=>p[11]=Array(385).fill([1,0,0,0,0,0]),
  p=>p[11]=[[5,0,0,0,2,0]],p=>p[11]=[[1,0,9999999,0,0,0]],
  p=>p[12]=[[0,0,9]],p=>p[12]=[[16,15,1],[16,15,2]],p=>p[13]=[[1,1,58]],p=>p.push(0)
 ]){
  const data=packet(blank);mutate(data);await invalid(linkFor(data))
 }
 for(const link of ['#visit=','no','#visit=!!!','#visit='+'a'.repeat(8000),blank.slice(0,-4),
  linkFor('{"__proto__":{"bad":1}}'),linkFor('9'.repeat(1024*1024))])await invalid(link)
 await assert.rejects(()=>VisitCode.encode({...empty,layout:Array(193).fill({type:'deck',x:0,z:0,r:0})}),/大きすぎ/)
 await woodlandVisits()
 await formerTank()
 await plotVisits()
 await spaVisits()
 await vineVisits()
 await cottageVisits()
 await terrainVisits()
 await names()
 await outfitVisits()
 console.log('Visit links OK')
})().catch(e=>{console.error(e);process.exitCode=1})
