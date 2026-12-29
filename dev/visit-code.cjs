const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {gzipSync,gunzipSync}=require('node:zlib'),vm=require('node:vm')
const src=['rare-furniture','salvage','game','field','stones','layout','visit-code'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n')
const {VisitCode,Game,Field,Layout,Stones}=vm.runInThisContext(src+';({VisitCode,Game,Field,Layout,Stones})')
const packet=link=>JSON.parse(gunzipSync(Buffer.from(link.slice(7),'base64url')))
const linkFor=value=>'#visit='+gzipSync(typeof value==='string'?value:JSON.stringify(value)).toString('base64url')
const invalid=async link=>assert.rejects(()=>VisitCode.decode(link),/[ぁ-んァ-ン一-龠]/u)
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
 for(const [map,seed] of [[0,1],[1,721986],[2,2147483647]]){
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
  p=>p[8]=[4,4],p=>p[9]=[1,0,[12]],p=>p[10]=[[100,0,0,0]],p=>p[10]=[[0,999999,0,0]],
  p=>p[10]=[[15,0,0,0,2,[8,8]]],p=>p[10]=[[15,0,0,0,1,[[0,0,1]]]],
  p=>p[10]=[[15,0,0,0,0,[[9,3,0]]]],p=>p[10]=[[15,0,0,0,10,[1]]],
  p=>p[10]=[[15,0,0,0,0,[[0,3,0],2]]],p=>p[10]=[[15,0,0,0,0,[]]],
  p=>p[10]=Array(97).fill([7,0,0,0]),p=>p[11]=Array(385).fill([1,0,0,0,0,0]),
  p=>p[11]=[[5,0,0,0,2,0]],p=>p[11]=[[1,0,9999999,0,0,0]],
  p=>p[12]=[[0,0,9]],p=>p[12]=[[16,15,1],[16,15,2]],p=>p[13]=[[1,1,58]],p=>p.push(0)
 ]){
  const data=packet(blank);mutate(data);await invalid(linkFor(data))
 }
 for(const link of ['#visit=','no','#visit=!!!','#visit='+'a'.repeat(8000),blank.slice(0,-4),
  linkFor('{"__proto__":{"bad":1}}'),linkFor('9'.repeat(1024*1024))])await invalid(link)
 await assert.rejects(()=>VisitCode.encode({...empty,layout:Array(97).fill({type:'deck',x:0,z:0,r:0})}),/大きすぎ/)
 await terrainVisits()
 console.log('Visit links OK')
})().catch(e=>{console.error(e);process.exitCode=1})
