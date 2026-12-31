'use strict'
// Furniture pairings (nearby.js, combos.js) and the ways to unwind (lounge.js).
const assert=require('node:assert/strict'),path=require('node:path'),root=path.join(__dirname,'..')
for(const [name,file] of Object.entries({Game:'game',Layout:'layout',Stones:'stones',Nearby:'nearby',Combos:'combos',Hobby:'hobby'}))globalThis[name]=require(path.join(root,file+'.js'))
const Lounge=require(path.join(root,'lounge.js')),Field=require(path.join(root,'field.js'))
const camp=()=>{const s=Game.start(0,Field.survey(0,210,0));s.pit=null;return s}
const floorOf=(s,plan)=>(x,z)=>Layout.support(s.site,plan,{type:'stool',x,z,r:0})
const typeFor=tag=>tag[0]==='='?tag.slice(1):Object.keys(Nearby.words).find(k=>Nearby.words[k].split(' ').includes(tag)&&Layout.catalog[k])

// Every row can be built from furniture in the game, and the camper has a way
// to show it.
const prefer={seat:'campChair',back:'campChair',soft:'armchair',wide:'bench',perch:'stool',partner:'campChair',table:'roundTable',ledge:'stool',box:'chest',cover:'tarp',fire:'RFstove',light:'light',books:'RFbookcase',water:'RFfountain',shade:'RFparasol',bed:'vineBed',kitchen:'slatCounter'}
let shown=0
const flat=['tarp','deck','cottage']
function arrange(c,turn){
 const ground=c.at==='ground',need=c.need.map(w=>w.split('*')[0]).filter(t=>t!=='inside'&&t!=='deck')
 const pick=t=>t==='water'?'tank':prefer[t]||typeFor(t)
 const anchor=ground?pick(need[0]):pick(c.at),rest=(ground?need.slice(1):need).map(pick)
 assert(anchor&&rest.every(Boolean),c.id+' cannot be placed: '+need)
 const s=camp(),first={type:anchor,x:0,z:4.5,r:0},pieces=[first]
 if(c.need.includes('inside'))pieces.push({type:'cottage',x:0,z:4,r:0,cw:6,cd:6})
 if(c.need.includes('deck'))pieces.push({type:'deck',x:0,z:4.5,r:0})
 const [w,d]=Layout.dimensions(first),spots=[[0,1],[1,0],[-1,0],[0,-1],[1,1],[-1,1]]
 for(const type of turn%2?rest.reverse():rest){
  if(type==='tarp'){pieces.push({type,x:0,z:4.5,r:0});continue}
  const [u,v]=Layout.dimensions({type,r:0})
  for(let k=0;k<6;k++){
   const [dx,dz]=spots[(k+(turn>>1))%6],p={type,x:dx*((w+u)/2+.05),z:4.5+dz*((d+v)/2+.05),r:0}
   if(pieces.some(q=>!flat.includes(q.type)&&Layout.overlap(q,p)))continue
   pieces.push(p);break
  }
 }
 s.layout=pieces
 const found=Combos.all(s).some(x=>x.id===c.id),plan=Nearby.plan(s),p=plan.find(q=>q.type===anchor&&q.x===0&&q.z===4.5)
 let offered=false
 if(found){
  const standing=['sink','bath','kitchen','bench-work'].includes(c.at),ways=standing?Combos.at(s,p,plan):undefined
  const place=standing?Lounge.standOf(0,4.5+d/2+.36,0,Math.PI):ground?Lounge.beside(s,plan,0,4.5+d/2+.36,0,Math.PI,Combos.beside(s,p,plan)):Nearby.is(p,'daybed')||Nearby.is(p,'hammock')?Lounge.bed(s,plan,p):Lounge.seat(s,plan,p,floorOf(s,plan))
  const stay=place&&Lounge.session(s,place,{seed:7,total:60,ways})
  offered=!!stay&&stay.combos.some(x=>x.id===c.id)
  // Playing it never breaks, whatever the season and the hour.
  if(offered)for(const at of [1,63,130,195]){s.turn=at;const q=Lounge.session(s,place,{seed:at,total:40,ways});for(let e=0;e<40;e+=2.5){const o=q.pose(e,e);assert([...o.right,...o.left,...o.rf,...o.lf,o.lean,o.look].every(Number.isFinite),c.id+' '+o.act);if(standing)assert(o.act!=='nod'||c.act==='nod')}}
 }
 return {found,offered,layout:pieces}
}
for(const c of Combos.rows){
 assert(Lounge.acts[c.act],c.id+' has no act')
 assert(['rest','meal','wash','study','sleep','make','field','drink'].includes(c.on),c.id)
 assert(Combos.statName[c.stat]&&c.n>0,c.id)
 let best={}
 for(let turn=0;turn<12&&!best.offered;turn++){const r=arrange(c,turn);if(r.offered||!best.found)best=r}
 assert(best.found,c.id+' never matches '+JSON.stringify(best.layout))
 assert(best.offered,c.id+' is never offered '+JSON.stringify(best.layout))
 shown++
}
console.log(shown+' pairings, each one buildable and shown by the camper')

// Distance, walls and height count; far away pieces do not.
{
 const s=camp(),seat={type:'campChair',x:0,z:4,r:0},ids=()=>Combos.all(s).map(c=>c.id)
 s.layout=[seat,{type:'stool',x:0,z:4.75,r:0}];assert(ids().includes('stool-feet'))
 s.layout=[seat,{type:'stool',x:0,z:6.5,r:0}];assert(!ids().includes('stool-feet'))
 s.layout=[seat,{type:'plant',x:1.5,z:4,r:0}];assert(ids().includes('flower-seat'))
 s.layout=[seat,{type:'plant',x:1.5,z:4,r:0},{type:'wall',x:.75,z:4,r:1}];assert(!ids().includes('flower-seat'),'a wall keeps them apart')
}
// With and without a stool the same chair is used differently.
{
 const run=stool=>{const s=camp();s.turn=1;s.layout=[{type:'campChair',x:0,z:4,r:0},...(stool?[{type:'stool',x:0,z:4.75,r:0}]:[])]
  const plan=Nearby.plan(s),place=Lounge.seat(s,plan,plan.find(p=>p.type==='campChair'),floorOf(s,plan)),postures=new Set()
  Lounge.reset();for(let seed=1;seed<30;seed++){const q=Lounge.session(s,place,{seed,total:60});for(let t=0;t<60;t+=3)postures.add(q.pose(t,t).posture)}
  return postures}
 const a=run(true),b=run(false)
 assert(a.has('feetup')&&!b.has('feetup')&&b.has('out')&&!a.has('out'))
}
// A stay changes as it goes on and rarely repeats itself.
{
 const s=camp();s.layout=[{type:'campChair',x:0,z:4,r:0}]
 const plan=Nearby.plan(s),place=Lounge.seat(s,plan,plan.find(p=>p.type==='campChair'),floorOf(s,plan))
 let repeats=0,all=0;Lounge.reset()
 for(let seed=1;seed<40;seed++){const q=Lounge.session(s,place,{seed,total:90}),names=[];for(let t=0;t<90;t+=1){const n=q.pose(t,t).act;if(names.at(-1)!==n)names.push(n)}
  assert(names.length>=5);for(let i=1;i<names.length;i++){all++;if(names[i]===names[i-2])repeats++}}
 assert(repeats/all<.05,'repeats '+repeats+'/'+all)
 // No pose jumps between two frames.
 const q=Lounge.session(s,place,{seed:5,total:120});let last
 for(let t=0;t<120;t+=1/30){const o=q.pose(t,t);if(last)for(const k of ['right','left','rf','lf'])for(let i=0;i<3;i++)assert(Math.abs(o[k][i]-last[k][i])<.12,'jump in '+o.act+' '+k+' '+(o[k][i]-last[k][i]).toFixed(2));last=o}
}
// Small effects, once a day each, under daily caps; nothing for a bare camp.
{
 const s=camp();Object.assign(s,{hp:60,stress:60,full:60,hydration:60,hygiene:60,wet:0,layout:[]})
 assert.equal(Combos.enjoy(s,'rest',0),'')
 s.layout=[{type:'campChair',x:0,z:4,r:0},{type:'stool',x:0,z:4.75,r:0},{type:'plant',x:1.25,z:4,r:0},{type:'radio',x:-1,z:4,r:0},{type:'light',x:-1,z:4.75,r:0}]
 const before=s.stress;let notes=0
 for(let i=0;i<12;i++)if(Combos.enjoy(s,'rest',0))notes++
 assert(notes>=2&&before-s.stress>0&&before-s.stress<=Combos.daily.calm,'calm '+(before-s.stress))
 const day=s.stress;Combos.enjoy(s,'rest',0);assert.equal(s.stress,day,'nothing more the same day')
 s.turn+=4;assert.match(Combos.enjoy(s,'rest',0),/居心地/);assert(s.stress<day)
}
// The living standard and the winter goal never read the pairings.
assert(!/Combos|cosy/.test(require('node:fs').readFileSync(path.join(root,'comfort.js'),'utf8')))
console.log('lounge ok')
