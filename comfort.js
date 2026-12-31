'use strict'
// Derived from the active camp. Nothing to migrate, persist or roll during previews.
const CampComfort=(()=>{
 const loungeSeats=['RFsofa','RFegg','RFthrone','RFrocker']
 function faces(seat,desk){
  // Match Trail.dining's forward and lateral reach, including edited rotations.
  const x=desk.x-seat.x,z=desk.z-seat.z,r=seat.r||0
  const forward=[z,-x,-z,x][r]
  return forward>.3&&forward<2.45&&Math.abs(r%2?z:x)<1.1
 }
 // Displays: every shelf or decorative piece holds three finds, best first.
 // Each kind counts less per piece as more go on show: the kind's value times
 // (number shown)^0.4, so a shelf of one gem never outweighs a varied camp.
 // No upper limit. Gold dust sits in one jar until ten grains make a figure.
 const taper=(value,n)=>n>0?Math.round(value*Math.pow(n,.4)):0
 // Every spot the camper keeps (user's pick, Dec 30): the current one is s
 // itself, the others are their saved plots laid over s, as spots.js does.
 const spotName=id=>id?'サブスポット '+id:'メインスポット'
 function places(s){
  const here=s.spotId||0,list=[{id:here,name:spotName(here),view:s,current:true}]
  ;(s.spots||[]).forEach((plot,id)=>{if(plot&&id!==here)list.push({id,name:spotName(id),view:{...s,...plot,spotId:id},current:false})})
  return list.sort((a,b)=>a.id-b.id)
 }
 const many=s=>places(s).length>1
 const where=(s,name)=>many(s)?name+' ・ ':''
 function displays(s){
  const game=typeof Game!=='undefined'?Game:require('./game.js')
  const rack=p=>['shelf','decor'].includes(game.furnitureRole(p))
  // Shelves at every spot count; the current spot's shelves are filled first so
  // the gems shown in 3D are the best ones. Gems are owned once, never twice.
  const racks=(s.layout||[]).filter(rack),away=places(s).filter(x=>!x.current).reduce((n,x)=>n+(x.view.layout||[]).filter(rack).length,0)
  const shelves=racks.length+away
  const owned=[]
  for(const [k,[,points]] of Object.entries(game.gems||{}))if(k!=='gold')for(let n=0;n<(s.gems?.[k]||0);n++)owned.push([k,points])
  if(s.gems?.gold>0)owned.push(['gold',game.gems.gold[1]])
  owned.sort((a,b)=>b[1]-a[1])
  const shown=owned.slice(0,shelves*3),counts={}
  for(const [k] of shown)counts[k]=(counts[k]||0)+1
  const kindPoints=k=>k==='gold'?(counts.gold?taper(game.gems.gold[1],s.gems.gold):0):taper(game.gems[k][1],counts[k]||0)
  const kinds=['ruby','amethyst','crystal','goldFigure','gold']
  const points=kinds.reduce((n,k)=>n+kindPoints(k),0),sets=0
  const spots=racks.map((piece,i)=>({piece,items:shown.slice(i*3,i*3+3).map(([k])=>k)})).filter(r=>r.items.length)
  // One line per kind: how many are on show, how many are owned, and their points.
  const rows=[]
  for(const k of ['ruby','amethyst','crystal','goldFigure']){
   const have=s.gems?.[k]||0,on=counts[k]||0
   if(have)rows.push([game.gems[k][0],kindPoints(k),on+'個を飾る'+(have>on?'（ほか'+(have-on)+'個は棚が足りず0点）':'')+' ・ 1個なら'+game.gems[k][1]+'点、増えるほど1個の点は小さく'])
  }
  if(s.gems?.gold>0)rows.push(['砂金',kindPoints('gold'),s.gems.gold+'粒をびんに'+(counts.gold?'':'（棚が足りず0点）')+' ・ 10粒で金の置物'])
  return {shelves,owned,shown,sets,points,spots,rows,hidden:owned.length-shown.length}
 }
 // 総資産, no upper limit (provisional values). Three parts:
 // - gems and gold on show (above);
 // - finds owned, one per kind: showpieces 2, appliances 1. Finds carry over
 //   after a game over, so they stay a light share. The discovery book is not used.
 //   Lounge seats placed in camp already count as chairs, so they are left out;
 // - original furniture, one per design shape: 1 point per 4.5 blocks (24 at most),
 //   at least 8 blocks. Chairs and tables count in the camp score instead.
 //   The best five designs count in full, the next five at half, the rest a quarter.
 const finds=()=>typeof Salvage!=='undefined'?Salvage:require('./salvage.js')
 // 建物: material put into walls, floors, the cottage, baths and widening the
 // plot. Points are 1.6 x (material)^0.7, so big builds count but rows of walls
 // pay less and less. A wall counts only where it meets another wall, a floor,
 // the cottage or the shelter. Tarps and roofs stay in the camp's rain score.
 // Taking a piece down takes its points away; the material comes back.
 const structures={wall:'丸太の壁',deck:'板張りの床',cottage:'コテージ',sauna:'サウナ',coldBath:'水風呂',goemon:'五右衛門風呂',fireStove:'屋根付きの焚き火コンロ'}
 function buildings(s,all=places(s)){
  const L=typeof Layout!=='undefined'?Layout:require('./layout.js')
  const near=(a,b)=>{
   const [w,d]=L.dimensions(a),[u,v]=L.dimensions(b)
   return Math.abs(a.x-b.x)<(w+u)/2+.3&&Math.abs(a.z-b.z)<(d+v)/2+.3
  }
  // Material is added up over every spot before the curve, so splitting a
  // build between spots earns nothing extra. Walls join only within a spot.
  const sums={},alone={count:0},name=(k,spot)=>all.length>1?k+':'+spot:k
  for(const {view,name:spot} of all){
  const placed=view.layout||[]
  const frame=placed.filter(p=>['wall','deck','cottage','shelter'].includes(p.type))
  for(const p of placed){
   if(!structures[p.type])continue
   if(p.type==='wall'&&!frame.some(q=>q!==p&&near(p,q))){alone.count++;continue}
   const spa=L.spa[p.type],raw=(spa?spa.wood+(spa.stone||0):L.woodFor(p,s))||0
   // Walls count at half their material, so lining up walls stays a small part.
   const m=p.type==='wall'?raw/2:raw
   const row=sums[name(p.type,spot)]??={type:p.type,spot,count:0,material:0};row.count++;row.material+=m
  }
  // Widening: wood .5 and stone .3 per added square metre (terrace.js), paid at each spot.
  const r=L.extent(view.site||null),added=Math.max(0,(2*r)**2-14**2)
  if(added>0)sums[name('widen',spot)]={type:'widen',spot,count:1,material:Math.ceil(added*.5)+Math.ceil(added*.3)}
  }
  const total=Object.values(sums).reduce((n,x)=>n+x.material,0)
  const points=total?Math.round(1.6*Math.pow(total,.7)):0
  const names={...structures,widen:'基地の拡張'}
  const rows=Object.values(sums).sort((a,b)=>b.material-a.material).map(x=>[names[x.type],Math.round(points*x.material/total),(all.length>1?x.spot+' ・ ':'')+(x.type==='widen'?'':x.count+'つ ・ ')+'素材'+(x.type==='wall'?x.material*2+'（壁は半分で計算）':x.material)])
  const drift=points-rows.reduce((n,r)=>n+r[1],0);if(rows.length)rows[0][1]+=drift
  if(alone.count)rows.push(['離れて立つ壁',0,alone.count+'枚 ・ ほかの壁や床、建物とつながると点になる'])
  return {points,material:total,rows}
 }
 function assets(s){
  const game=typeof Game!=='undefined'?Game:require('./game.js')
  const gem=displays(s),catalog=finds().catalog,owned=new Set(),at={}
  const all=places(s),placed=all.flatMap(x=>(x.view.layout||[]).map(p=>(at[p.type]??=x.name,p)))
  const tagged=all.flatMap(x=>(x.view.layout||[]).map(p=>[p,x.name]))
  for(const p of placed)if(catalog[p.type]&&!loungeSeats.includes(p.type))owned.add(p.type)
  for(const [k,n] of Object.entries(s.salvage||{}))if(n>0&&catalog[k])owned.add(k)
  const value=k=>k.startsWith('RF')?2:1
  const found=[...owned].reduce((n,k)=>n+value(k),0)
  const findRows=[...owned].sort((a,b)=>value(b)-value(a)).map(k=>[finds().names[k]||k,value(k),(s.salvage?.[k]>0||!many(s)?'':at[k]+' ・ ')+(k.startsWith('RF')?'家具の発見品':'家電の発見品')])
  const shapes=new Map()
  for(const [p,spot] of tagged){
   if(p.type!=='custom'||!Array.isArray(p.blocks)||p.blocks.length<8||['chair','desk'].includes(p.role))continue
   const size=(typeof Layout!=='undefined'?Layout:require('./layout.js')).bounds(p.blocks).size.slice().sort((a,b)=>a-b).join('x')
   const key=(p.role||'')+':'+size+':'+Math.floor(p.blocks.length/4)
   // Iron blocks count half as much again: a little more, never a fortune.
   const v=Math.min(24,Math.floor((p.blocks.length+p.blocks.filter(b=>b[3]===2).length/2)/4.5))
   if(!shapes.has(key)||shapes.get(key).v<v)shapes.set(key,{v,title:p.title||'オリジナル家具',spot,blocks:p.blocks.length,copies:(shapes.get(key)?.copies||0)+1})
   else shapes.get(key).copies++
  }
  const list=[...shapes.values()].sort((a,b)=>b.v-a.v)
  const weight=i=>i<5?1:i<10?.5:.25
  const crafted=list.reduce((n,x,i)=>n+Math.floor(x.v*weight(i)),0)
  const craftRows=list.map((x,i)=>[x.title,Math.floor(x.v*weight(i)),where(s,x.spot)+x.blocks+'ブロック'+(x.copies>1?' ・ 同じ形'+x.copies+'個は1回分':'')+(weight(i)<1?' ・ '+(i+1)+'番目なので'+(weight(i)===.5?'半分':'4分の1'):'')])
  const built=buildings(s,all)
  return {gems:gem.points,found,crafted,built:built.points,kinds:owned.size,designs:shapes.size,points:gem.points+found+crafted+built.points,gem,findRows,craftRows,builtRows:built.rows,material:built.material}
 }
 // The base factors of one spot (dining, roof, weather, light, tidiness, wear).
 function base(s){
  const game=typeof Game!=='undefined'?Game:require('./game.js')
  const parts=s.layout||[]
  const chairs=parts.filter(p=>game.furnitureRole(p)==='chair'||loungeSeats.includes(p.type))
  const desks=parts.filter(p=>game.furnitureRole(p)==='desk')
  const paired=chairs.some(p=>desks.some(q=>faces(p,q)))
  const dining=(chairs.length?8:0)+(desks.length?7:0)+(paired?15:0)
  const protection=game.protect(s),shelter=Math.round(protection[0]/5)
  const {rain,wind}=game.climate(s,false,protection)
  const wet=Math.ceil(rain/10),draft=Math.max(0,Math.ceil(wind-4))
  const light=s.built.includes(5)||parts.some(p=>p.type==='light'||p.type==='ironLantern')?15:s.bag.includes(5)?5:0
  const dishes=game.dirty(s)
  // The base is worth 50 (user's pick, Dec 30; it was 100). Each part keeps
  // its share and is worked out at the old scale first, so raw keeps that
  // value for the stress bonus, which still reads the camp at the old scale.
  const half=(raw,old,max)=>({points:Math.floor(raw*max/old),raw,max})
  const factors=[
   {label:'食卓',...half(dining,30,15),tip:paired?'椅子からテーブルに手が届く':
    !chairs.length?'椅子を置こう':!desks.length?'椅子の前にテーブルを置こう':'椅子を近くのテーブルに向けよう'},
   {label:'雨よけ',...half(shelter,20,10),tip:shelter===20?'屋根で雨をしのげる':
    game.hasTent(s)||s.built.includes(0)?'タープで屋根を広げよう':'テントやタープを張ろう'},
   {label:'雨風',...half(Math.max(0,20-wet-draft),20,10),tip:draft>wet?'防風壁で風を弱めよう':
    wet?'屋根を広げて雨を防ごう':'雨風が気にならない'},
   {label:'灯り',...half(light,15,7),tip:light===15?'夜も明るく過ごせる':'ランタン柱や飾りライトを置こう'},
   {label:'片付け',...half(Math.max(0,15-5*dishes),15,8),tip:dishes?'食器を洗おう（残り'+dishes+'点）':'洗い物が片付いている'}
  ]
  const care=typeof WoodCare!=='undefined'?WoodCare:typeof require==='function'?require('./wood-care.js'):null
  // Upkeep: a tired piece costs 2, a moldy one 6, up to 40 in all.
  const mold=care?parts.filter(care.mold).length:0,worn=care?.worn?parts.filter(care.worn).length:0
  if(mold||worn)factors.push({label:mold?'カビ・傷み':'傷み',points:-Math.min(40,6*mold+2*worn),raw:-Math.min(40,6*mold+2*worn),max:0,tip:'家具'+(mold+worn)+'点を手入れしよう'})
  return factors
 }
 function inspect(s){
  const game=typeof Game!=='undefined'?Game:require('./game.js')
  // The base score is the best spot's, its wear and mold included, so a spot
  // left behind costs nothing and each spot is judged as it stands.
  const sum=f=>Math.max(0,f.reduce((n,x)=>n+x.points,0))
  const all=places(s).map(x=>({...x,factors:base(x.view)}))
  const here=all.find(x=>x.current),best=all.reduce((a,b)=>sum(b.factors)>sum(a.factors)?b:a,here)
  const factors=best.factors.map(f=>all.length>1?{...f,spot:best.name,tip:best.name+'の基地 ・ '+f.tip}:f)
  const {shelves,owned,shown,sets,points:display}=displays(s)
  // 日々の充実: variety of work, dishes and time to unwind over the last week.
  const days=game.fulfilment?.(s)
  if(days)factors.push({label:'日々の充実',points:days.points,max:100,days:true,
   tip:days.points>=100?'充実した毎日':days.variety<40?'いろいろな作業や遠出をしよう（7日で'+days.kinds+'種）':days.meals<30?'違う料理を食べよう（7日で'+days.dishes+'品）':'ひと息つく時間をとろう（7日で'+days.calm+'日）'})
  const wealth=assets(s)
  factors.push({label:'総資産',points:wealth.points,max:0,display:true,
   parts:[['宝石・砂金',wealth.gems,!owned.length?'洞窟や川で探そう':!shelves?'棚を置くと飾れて点になる':shown.length<owned.length?'飾った'+shown.length+'個分 ・ 残り'+(owned.length-shown.length)+'個は棚あと'+Math.ceil((owned.length-shown.length)/3)+'つで点になる':shown.length+'個を飾っている',wealth.gem.rows],
    ['発見品',wealth.found,wealth.kinds?wealth.kinds+'種類 ・ 同じものは1回分':'素材集めで見つかることがある',wealth.findRows],
    ['オリジナル家具',wealth.crafted,wealth.designs?wealth.designs+'種類の形':'8ブロック以上の、形の違う家具を作ろう',wealth.craftRows],
    ['建物',wealth.built,wealth.material?'使った素材'+wealth.material+' ・ 大きく作るほど伸び、増えるほど伸び方はゆるやか':'壁や床、コテージ、お風呂を作ろう',wealth.builtRows]],
   tip:'宝石・発見品・オリジナル家具・建物'})
  const score=Math.max(0,factors.reduce((n,f)=>n+f.points,0))
  // The stress bonus keeps reading the camp itself (base factors and wear),
  // so displays and busy days raise the quota score without easing stress.
  const camp=Math.max(0,here.factors.reduce((n,x)=>n+(x.raw??x.points),0))
  return {score,camp,spot:best.name,bonus:Math.max(0,Math.min(4,Math.floor(camp/10)-6)),factors}
 }
 return {displays,assets,buildings,inspect,places}
})()
if(typeof module!=='undefined')module.exports=CampComfort
