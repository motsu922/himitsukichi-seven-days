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
  const score=Math.max(0,factors.reduce((n,f)=>n+f.points,0))
  return {score,bonus:Math.max(0,Math.floor(score/10)-6),factors}
 }
 return {inspect}
})()
if(typeof module!=='undefined')module.exports=CampComfort
