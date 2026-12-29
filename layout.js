// Coordinates are in metres. A quarter turn is clockwise on the plan.
const Layout=(()=>{
 const catalog={
  tank:['貯水タンク',1,1],shelter:['シェルター',4.5,4],fire:['焚き火',1.7,1.7],logs:['薪置き場',1,1.5],
  stump:['切り株',.9,.9],stove:['コンロ',.5,.5],bed:['寝床',1.7,2.5],
  deck:['板張りの床',2,2],wall:['丸太の壁',2,.25],roof:['タープ',2,2],
  table:['テーブル',1.5,1],bench:['ベンチ',1.5,.5],chest:['木箱',1,.75],
  light:['ランタン柱',.5,.5],plant:['花の鉢',.75,.75]
 }
 const options=['deck','wall','roof','light','plant','custom']
 const origins={shelter:[0,-.75],fire:[-1.5,2.25],logs:[2.75,-.25],stump:[1.5,2.25],stove:[.75,2],bed:[0,0]}
 function initial(s,restore=true){
  const a=[]
  for(const [type,[x,z]] of Object.entries(origins)){
   if(s?.bare){
    if(type==='shelter'&&!s.built.includes(0)||type==='fire'&&!s.pit||type==='logs'||type==='stump')continue
    if(type==='stove'&&!s.usedStove||type==='bed'&&!s.usedBed&&!s.built.includes(4))continue
   }
   if(type==='stove'&&!s?.bag.includes(0))continue
   if(type==='bed'&&s&&!s.bag.includes(1)&&!s.built.includes(4))continue
   a.push({type,x:x+(s?.site?.loft&&['shelter','logs'].includes(type)?.75:0),z,r:0})
  }
  if(s?.pipe)a.push({type:'tank',x:4,z:3.5,r:0})
  if(restore&&s?.layout){
   for(let p of s.layout){
    if(options.includes(p.type))a.push({...p})
    else Object.assign(a.find(o=>o.type===p.type)||{},p)
   }
  }
  if(s?.bare){
   const bed=a.find(p=>p.type==='bed')
   if(bed&&!s.built.includes(0))bed.detached=true
   if(bed&&s.built.includes(0)&&bed.detached&&check(a,bed))Object.assign(bed,{detached:false,x:0,z:0})
   for(const p of a)if(!options.includes(p.type)&&check(a,p))Object.assign(p,free(a.filter(q=>q!==p),p.type,p.r,{detached:p.detached})||{})
  }
  const tank=a.find(p=>p.type==='tank');if(tank&&check(a,tank))Object.assign(tank,free(a,'tank'))
  return a
 }
 function dimensions({type,r,blocks}){
  const [,w,d]=type==='custom'?[null,...bounds(blocks).size]:catalog[type]
  return r%2?[d,w]:[w,d]
 }
 function rotate(x,z,r){
  return [[x,z],[-z,x],[-x,-z],[z,-x]][(r+4)%4]
 }
 function absolute(a,p){
  if(p.type!=='bed'||p.detached)return p
  const home=a[0],[dx,dz]=rotate(p.x,p.z,home.r)
  return {...p,x:home.x+dx,z:home.z+dz,r:(p.r+home.r)%4}
 }
 function overlap(a,b){
  const [w,d]=dimensions(a),[u,v]=dimensions(b)
  return Math.abs(a.x-b.x)<(w+u)/2-.001&&Math.abs(a.z-b.z)<(d+v)/2-.001
 }
 function check(a,p){
  const [w,d]=dimensions(p)
  if(p.type==='bed'&&!p.detached)return Math.abs(p.x)+w/2>1.36||Math.abs(p.z)+d/2>1.6?'寝床はシェルター内に置いてください':''
  if(Math.abs(p.x)+w/2>5.001||Math.abs(p.z)+d/2>5.001)return '白い枠の内側に置いてください'
  for(const q of a){
   if(q===p||q.type==='bed'&&!q.detached||!overlap(p,q))continue
   const both=[p.type,q.type]
   if(p.type!==q.type&&!both.includes('shelter')&&!both.includes('fire')&&(both.includes('deck')||both.includes('roof')))continue
   return label(q)+'と重なっています'
  }
  return ''
 }
 function free(a,type,r=0,data={}){
  const item={...data,type,x:0,z:0,r}
  const spots=[]
  for(let x=-4.75;x<=4.75;x+=.25)for(let z=-4.75;z<=4.75;z+=.25)spots.push({x,z})
  const score=p=>p.x*p.x+(p.z-3)**2
  spots.sort((a,b)=>score(a)-score(b))
  for(let spot of spots){
   Object.assign(item,spot)
   if(!check(a,item))return item
  }
 }
 function label(p){return p.type==='custom'?p.title:catalog[p.type][0]}
 function bounds(blocks){
  const xs=blocks.map(b=>b[0]),zs=blocks.map(b=>b[2])
  const x0=Math.min(...xs),x1=Math.max(...blocks.map(b=>b[0]+Stones.size(b)[0]-1)),z0=Math.min(...zs),z1=Math.max(...blocks.map(b=>b[2]+Stones.size(b)[2]-1))
  return {size:[(x1-x0+1)/4,(z1-z0+1)/4],cx:(x0+x1)/2,cz:(z0+z1)/2}
 }
 function cost(blocks){
  const stone=blocks.filter(b=>b[3]===1).length
  return {wood:Math.ceil((blocks.length-stone)/10),stone}
 }
 function stock(s,a){
  const left={wood:s.wood,stones:s.stones.slice()}
  for(const [list,sign] of [[s.layout||[],1],[a,-1]]){
   for(const p of list)if(s.bare&&options.includes(p.type)&&p.type!=='custom'){
    left.wood+=sign
   }else if(p.type==='custom'){
    const c=cost(p.blocks)
    left.wood+=c.wood*sign
    for(const b of p.blocks)if(b[3]){
     if(sign===1)left.stones.push(b[4])
     else{const ix=left.stones.indexOf(b[4]);if(ix<0)throw Error('石材の二重使用');left.stones.splice(ix,1)}
    }
   }
  }
  left.stone=left.stones.length;return left
 }
 function onRock(site,x,z){return !!site?.loft&&x>=-5&&x<=-1.75&&z>=-5&&z<=-1.75}
 function terrain(site,x,z){return site?(-Math.max(-6,Math.min(6,z))*site.rise/10):0}
 function base(site,p){
  let [w,d]=dimensions(p)
  const peak=terrain(site,p.x,p.z-d/2)
  const intersects=site?.loft&&p.x-w/2< -1.75&&p.z-d/2< -1.75
  return intersects?2.15+site.rise/2:peak
 }
 return {onRock,terrain,base,bounds,cost,stock,label,catalog,options,origins,initial,dimensions,rotate,absolute,overlap,check,free}
})()
if(typeof module!=='undefined')module.exports=Layout
