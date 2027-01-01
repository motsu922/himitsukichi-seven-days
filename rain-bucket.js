'use strict'
// 雨水バケツ (user's ask, Dec 31): a small pail set out under the open sky. While
// rain or snow falls it gathers a little, and never more in a day than a camper
// needs to get through that day (「ただその日をしのぐぐらいの量しかたまらないようにして」).
// It is no replacement for the river: nothing gathers on a dry day.
const RainBucket=(()=>{
 const game=()=>typeof Game!=='undefined'?Game:require('./game.js')
 // Litres in a day, over every camp and every pail. Measured from play: about
 // 1 L to drink and 1 L for hands and dishes on a day spent indoors (provisional).
 const daily=2
 const find=s=>(s?.layout||[]).find(p=>p.type==='bucket')
 const amount=s=>find(s)?.rain?.l||0
 const snowy=s=>!!find(s)?.rain?.snow
 // Go through the time slots that have ended since the pail was last looked at,
 // one litre for each wet one. Worked out from the weather alone, so saves,
 // reloads, fast play and time away all agree.
 function collect(s){
  const p=find(s)
  if(!p)return
  const r=p.rain??={l:0,at:s.turn}
  for(let t=Math.max(r.at,s.turn-8);t<s.turn;t++){
   const w=game().weather(s,t),d=game().calendarDay(s,t)
   if(!w.rain||d<s.rainDay?.d)continue
   if(s.rainDay?.d!==d)s.rainDay={d,n:0}
   if(s.rainDay.n>=daily||r.l>=daily)continue
   s.rainDay.n++;r.l++;r.snow=/雪/.test(w.name)
  }
  r.at=s.turn
 }
 function reason(s){
  if(!find(s))return '雨水バケツがありません'
  if(!amount(s))return '雨や雪の日にたまります'
  return s.raw>=game().tankCapacity?'タンクが満水です':''
 }
 function pour(s){
  if(reason(s))return 0
  const r=find(s).rain,n=Math.min(r.l,game().tankCapacity-s.raw)
  s.raw+=n;r.l-=n
  return n
 }
 // A pale wooden pail with a rope handle, far smaller than the tank. What it
 // holds shows from above: water, or a heap of snow.
 function draw(w,p){
  const n=11,H=.4,at=(a,r,y)=>[r*Math.cos(a),y,r*Math.sin(a)]
  for(let j=0;j<n;j++){
   const a=j*2*Math.PI/n,c=j%3===1?'#d9ab6c':j%3===2?'#e6bd80':'#cf9d5e'
   w.quad(at(a,.17,.015),at(a+2*Math.PI/n,.17,.015),at(a+2*Math.PI/n,.225,H),at(a,.225,H),c)
   w.quad(at(a+2*Math.PI/n,.15,.03),at(a,.15,.03),at(a,.2,H),at(a+2*Math.PI/n,.2,H),'#a9793f')
   w.quad(at(a,.2,H),at(a+2*Math.PI/n,.2,H),at(a+2*Math.PI/n,.225,H),at(a,.225,H),'#f0cd94')
  }
  w.rod([0,.012,0],[0,.03,0],.168,'#9a6c38',.17,n)
  for(const [y,r] of [[.09,.189],[.29,.215]])w.rod([0,y,0],[0,y+.026,0],r,'#8a6a4a',r+.003,n)
  for(const x of [-1,1])w.rod([x*.215,.33,0],[x*.215,.49,0],.022,'#a87843')
  let from=null
  for(let j=0;j<=8;j++){
   const a=Math.PI*j/8,to=[-.215*Math.cos(a),.47+.15*Math.sin(a),0]
   if(from)w.rod(from,to,.013,'#efe0b6')
   from=to
  }
  const l=p.rain?.l||0
  if(!l)return
  const y=.09+.24*l/daily,r=.15+.05*y/H
  if(p.rain.snow){w.rod([0,y-.02,0],[0,y,0],r,'#f4f9ff',r,n);w.blob(0,y,0,r*.92,.05+.03*l,r*.92,'#ffffff')}
  else w.rod([0,y-.012,0],[0,y,0],r,'#4aa6c6',r,n)
 }
 // Crouch, take the rim in both hands, lift and tip.
 function activity(){
  const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)}
  return {pose(u,t){
   const down=ease(u*4)*ease((1-u)*4),tip=ease((u-.35)/.3)*ease((.95-u)/.2)
   return {bendDown:.72*down,lean:.5*down,focus:.45*down,look:.12*down,
    leftHand:[.2,.4+.16*tip+.012*Math.sin(t*5)*down,.5,down],rightHand:[-.2,.4+.3*tip,.5-.06*tip,down]}
  },dispose(){}}
 }
 return {daily,find,amount,snowy,collect,reason,pour,draw,activity}
})()
if(typeof module!=='undefined')module.exports=RainBucket
