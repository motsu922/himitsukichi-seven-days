const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {gzipSync,gunzipSync}=require('node:zlib'),vm=require('node:vm')
const src=['rare-furniture','extra-appliances','salvage','game','skills','field','stones','layout','visit-code'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n')
const {VisitCode,Game,Field,Layout,Stones}=vm.runInThisContext(src+';({VisitCode,Game,Field,Layout,Stones})')
const packet=link=>JSON.parse(gunzipSync(Buffer.from(link.slice(7),'base64url')))
const linkFor=value=>'#visit='+gzipSync(typeof value==='string'?value:JSON.stringify(value)).toString('base64url')
const invalid=async link=>assert.rejects(()=>VisitCode.decode(link),/[ぁ-んァ-ン一-龠]/u)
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
 const plain=plan.map(({paint,...p})=>p)
 await visit(plain)
 const stock={...camp,wood:168,woodVersion:2,layout:[]}
 assert.deepEqual(Layout.stock(stock,plan),Layout.stock(stock,plain))
 const built=structuredClone(rooms)
 const remaining=Layout.stock(stock,built,true)
 assert.equal(remaining.wood,0)
 assert.deepEqual(built.map(p=>p.woodPaid),[84,84])
 const paid={...stock,wood:remaining.wood,layout:built}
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
  host.pipe=Game.pipePlan(host,map===1?1:0,map===1)
  host.pipe.stones=[]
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
  assert.deepEqual(guest.pipe,host.pipe)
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
  s.pipe=Game.pipePlan(s,map===1?1:0,map===1)
  s.pipe.stones=Array.from({length:s.pipe.stone},(_,i)=>i+23)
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
  assert.deepEqual(a.pit,s.pit);assert.deepEqual(a.pipe,s.pipe)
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
  p=>p[10]=[[15,0,0,0,0,[[9,3,0]]]],p=>p[10]=[[15,0,0,0,10,[1]]],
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
 await plotVisits()
 await cottageVisits()
 await terrainVisits()
 console.log('Visit links OK')
})().catch(e=>{console.error(e);process.exitCode=1})
