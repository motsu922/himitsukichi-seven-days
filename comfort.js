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
 // Three gems of one kind on show add a set bonus. No upper limit.
 function displays(s){
  const game=typeof Game!=='undefined'?Game:require('./game.js')
  const racks=(s.layout||[]).filter(p=>['shelf','decor'].includes(game.furnitureRole(p))),shelves=racks.length
  const owned=[]
  for(const [k,[,points]] of Object.entries(game.gems||{}))if(k!=='gold')for(let n=0;n<(s.gems?.[k]||0);n++)owned.push([k,points])
  // Loose gold dust sits in one jar until ten grains make a figure.
  if(s.gems?.gold>0)owned.push(['gold',Math.floor(game.gems.gold[1]*s.gems.gold)])
  owned.sort((a,b)=>b[1]-a[1])
  const shown=owned.slice(0,shelves*3),counts={}
  for(const [k] of shown)counts[k]=(counts[k]||0)+1
  const sets=['ruby','amethyst','crystal'].reduce((n,k)=>n+Math.floor((counts[k]||0)/3),0)
  const points=shown.reduce((n,[,p])=>n+p,0)+10*sets
  const spots=racks.map((piece,i)=>({piece,items:shown.slice(i*3,i*3+3).map(([k])=>k)})).filter(r=>r.items.length)
  return {shelves,owned,shown,sets,points,spots}
 }
 // 総資産, no upper limit (provisional values). Three parts:
 // - gems and gold on show (above);
 // - finds owned, one per kind: showpieces 2, appliances 1. Finds carry over
 //   after a game over, so they stay a light share. The discovery book is not used.
 //   Lounge seats placed in camp already count as chairs, so they are left out;
 // - original furniture, one per design shape: 2 + 1 per 8 blocks (12 at most),
 //   at least 8 blocks. Chairs and tables count in the camp score instead.
 //   The best five designs count in full, the next five at half, the rest a quarter.
 const finds=()=>typeof Salvage!=='undefined'?Salvage:require('./salvage.js')
 function assets(s){
  const game=typeof Game!=='undefined'?Game:require('./game.js')
  const gem=displays(s),catalog=finds().catalog,placed=s.layout||[],owned=new Set()
  for(const p of placed)if(catalog[p.type]&&!loungeSeats.includes(p.type))owned.add(p.type)
  for(const [k,n] of Object.entries(s.salvage||{}))if(n>0&&catalog[k])owned.add(k)
  const found=[...owned].reduce((n,k)=>n+(k.startsWith('RF')?2:1),0)
  const shapes=new Map()
  for(const p of placed){
   if(p.type!=='custom'||!Array.isArray(p.blocks)||p.blocks.length<8||['chair','desk'].includes(p.role))continue
   const size=(typeof Layout!=='undefined'?Layout:require('./layout.js')).bounds(p.blocks).size.slice().sort((a,b)=>a-b).join('x')
   const key=(p.role||'')+':'+size+':'+Math.floor(p.blocks.length/4)
   shapes.set(key,Math.max(shapes.get(key)||0,Math.min(12,2+Math.floor(p.blocks.length/8))))
  }
  const crafted=[...shapes.values()].sort((a,b)=>b-a).reduce((n,v,i)=>n+Math.floor(v*(i<5?1:i<10?.5:.25)),0)
  return {gems:gem.points,found,crafted,kinds:owned.size,designs:shapes.size,points:gem.points+found+crafted,gem}
 }
 function inspect(s){
  const game=typeof Game!=='undefined'?Game:require('./game.js')
  const parts=s.layout||[]
  const chairs=parts.filter(p=>game.furnitureRole(p)==='chair'||loungeSeats.includes(p.type))
  const desks=parts.filter(p=>game.furnitureRole(p)==='desk')
  const paired=chairs.some(p=>desks.some(q=>faces(p,q)))
  const dining=(chairs.length?8:0)+(desks.length?7:0)+(paired?15:0)
  const protection=game.protect(s),shelter=Math.round(protection[0]/5)
  const {rain,wind}=game.climate(s,false,protection)
  const wet=Math.ceil(rain/10),draft=Math.max(0,Math.ceil(wind-4))
  const light=s.built.includes(5)||parts.some(p=>p.type==='light')?15:s.bag.includes(5)?5:0
  const dishes=game.dirty(s)
  const factors=[
   {label:'食卓',points:dining,max:30,tip:paired?'椅子からテーブルに手が届く':
    !chairs.length?'椅子を置こう':!desks.length?'椅子の前にテーブルを置こう':'椅子を近くのテーブルに向けよう'},
   {label:'雨よけ',points:shelter,max:20,tip:shelter===20?'屋根で雨をしのげる':
    game.hasTent(s)||s.built.includes(0)?'タープで屋根を広げよう':'テントやタープを張ろう'},
   {label:'雨風',points:Math.max(0,20-wet-draft),max:20,tip:draft>wet?'防風壁で風を弱めよう':
    wet?'屋根を広げて雨を防ごう':'雨風が気にならない'},
   {label:'灯り',points:light,max:15,tip:light===15?'夜も明るく過ごせる':'ランタン柱や飾りライトを置こう'},
   {label:'片付け',points:Math.max(0,15-5*dishes),max:15,tip:dishes?'食器を洗おう（残り'+dishes+'点）':'洗い物が片付いている'}
  ]
  const care=typeof WoodCare!=='undefined'?WoodCare:typeof require==='function'?require('./wood-care.js'):null
  // Upkeep: a tired piece costs 2, a moldy one 6, up to 40 in all.
  const mold=care?parts.filter(care.mold).length:0,worn=care?.worn?parts.filter(care.worn).length:0
  if(mold||worn)factors.push({label:mold?'カビ・傷み':'傷み',points:-Math.min(40,6*mold+2*worn),max:0,tip:'家具'+(mold+worn)+'点を手入れしよう'})
  const {shelves,owned,shown,sets,points:display}=displays(s)
  // 日々の充実: variety of work, dishes and time to unwind over the last week.
  const days=game.fulfilment?.(s)
  if(days)factors.push({label:'日々の充実',points:days.points,max:100,days:true,
   tip:days.points>=100?'充実した毎日':days.variety<40?'いろいろな作業や遠出をしよう（7日で'+days.kinds+'種）':days.meals<30?'違う料理を食べよう（7日で'+days.dishes+'品）':'ひと息つく時間をとろう（7日で'+days.calm+'日）'})
  const wealth=assets(s)
  factors.push({label:'総資産',points:wealth.points,max:0,display:true,
   parts:[['宝石・砂金',wealth.gems,!owned.length?'洞窟や川で探そう':!shelves?'棚を置くと飾れる':shown.length<owned.length?'棚があと'+Math.ceil((owned.length-shown.length)/3)+'つ必要':shown.length+'点を飾っている'+(sets?'（そろい'+sets+'組）':'')],
    ['発見品',wealth.found,wealth.kinds?wealth.kinds+'種類':'素材集めで見つかることがある'],
    ['オリジナル家具',wealth.crafted,wealth.designs?wealth.designs+'種類の形':'形の違う家具を作ろう']],
   tip:'宝石・発見品・オリジナル家具'})
  const score=Math.max(0,factors.reduce((n,f)=>n+f.points,0))
  // The stress bonus keeps reading the camp itself (base factors and wear),
  // so displays and busy days raise the quota score without easing stress.
  const camp=Math.max(0,factors.filter(f=>!f.display&&!f.days).reduce((n,f)=>n+f.points,0))
  return {score,camp,bonus:Math.max(0,Math.min(4,Math.floor(camp/10)-6)),factors}
 }
 return {displays,assets,inspect}
})()
if(typeof module!=='undefined')module.exports=CampComfort
