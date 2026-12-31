// A HUD marker anchored to the camper. It never writes to the simulation.
const Thought=(()=>{
 const wishes={
  wash:['手や体を洗いたい','<circle fill="#a7e8ff" cx="7" cy="5" r="2.4"/><circle fill="#a7e8ff" cx="15" cy="6.3" r="1.6"/><path d="M20 1v4m-2-2h4"/><rect x="2" y="10" width="20" height="11" rx="5" fill="#76d6bc"/><path stroke="white" d="M5.5 15q0-2 2.5-2h5"/>'],
  unwell:['病気で体がだるい。手当てしてほしい','<g transform="rotate(36 12 12)"><path d="M9 4a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0Z" fill="#f4f3de"/><path d="M12 7v10" stroke="#e63d28" stroke-width="2.8"/><circle cx="12" cy="17" r="2.8" fill="#e63d28" stroke="none"/></g>'],
  both:['ケガ・病気で動くのがつらい','<path d="M8 8V4h8v4" stroke-width="2.6"/><rect x="2" y="7" width="20" height="14" rx="3" fill="#ef7257"/><path d="M12 10v8m-4-4h8" stroke="white" stroke-width="3"/>'],
  drink:['水を飲みたい','<path fill="#57b7e5" d="M12 2C10 7 4.5 11 4.5 15a7.5 7.5 0 0 0 15 0C19.5 11 14 7 12 2Z"/><path stroke="white" d="M8 15q0 3 3 3"/>'],
  eat:['おなかがすいた','<path stroke="#996140" d="M8 8q-3-2 0-5m5 5q-3-2 0-6m5 6q-3-2 0-4"/><path fill="#ef9c56" d="M3 11h18q-1 9-9 9t-9-9Z"/><path d="M9 21h6M5 14h14"/>'],
  rest:['体を休めたい','<path fill="#e67161" d="M12 21C8 17 2 13 2 8a5.6 5.6 0 0 1 10-3 5.6 5.6 0 0 1 10 3q0 5-10 13Z"/><path d="M12 8v7m-3.5-3.5h7" stroke="#fff" stroke-width="2.6"/>'],
  bruise:['ケガが痛む。少し休みたい','<g transform="rotate(-42 12 12)"><rect x="1" y="7" width="22" height="10" rx="4" fill="#f5bb80"/><rect x="9" y="8" width="6" height="8" rx="1" fill="#fff6de"/><path d="M5 11h.2m0 3h.2M19 11h.2m0 3h.2"/></g>'],
  relax:['ひと息つきたい','<path fill="#a9cb7a" d="M4 9h13v5q0 6-6 6H9q-5 0-5-6Z"/><path d="M17 10q8 0 2 6h-2M3 21h16M8 6Q5 4 8 2m5 4q-3-2 0-4"/>'],
  warm:['火にあたりたい','<path fill="#f5793b" d="M12 22Q1 20 5 9l3 2q4-4 2-10 8 4 7 10l3-2q4 11-8 13Z"/><path fill="#ffdc61" stroke="none" d="M12 21q-6-2-1-7l2-3q6 9-1 10Z"/>'],
  cool:['木陰で涼みたい','<path d="M14 4v17M10 21h8"/><path fill="#56a973" d="M7 15Q0 14 5 8q-1-4 5-4 5-5 8 2 8 5 1 9Z"/><path d="M3 18h5m-7 3h5"/>'],
  flies:['コバエがうっとうしい。食器を洗いたい','<path fill="#e9f6f4" d="M10.8 12Q3.2 13.5 1.6 8.800 1.800 4 6 5q4 1.500 5.400 6Zm2.400 0Q20.800 13.500 22.400 8.800 22.200 4 18 5q-4 1.500-5.400 6Z"/><ellipse cx="12" cy="15" rx="4" ry="6.2" fill="#7d8468"/><path d="M8.4 14h7.2m-6.8 3.4h6.4M8 12.5 4 11m4 5-4 1m5.500 3L7 22m9-9.500 4-1.500m-4 5 4 1m-5.500 3 2.500 2" stroke-width="1.3"/><circle cx="10" cy="8.900" r="1.900" fill="#d9483b"/><circle cx="14" cy="8.900" r="1.900" fill="#d9483b"/>'],
  dry:['服を乾かしたい','<path fill="#70b6c8" d="M8 4q4 5 8 0l6 4-3 5-2-1v9H7v-9l-2 1-3-5Z"/><path stroke="#f9f7e1" d="M10 12v5m4-4v3"/>'],
  sleep:['眠りたい','<path fill="#ffd453" d="M12 2A10 10 0 1 0 22 15Q10 18 12 2Z"/><path d="m18 3 1 5m-3-2 5-1"/>'],
  shelter:['雨風をしのぐ屋根がほしい','<path fill="#f0b758" d="M2 20 11 4l4 1 7 15Z"/><path fill="#886035" d="M6 20 11 10l5 10Z"/><path d="m9 2 3 4 2-4m-3 2 8 16"/>'],
  explore:['辺りを探検したい','<path fill="#6caa79" d="m1 20 7-13 4 6 4-8 7 15Z"/><path fill="#fff" d="m12 13 4-8 4 8-4-2Z"/><circle cx="6" cy="4" r="2.4" fill="#ffd252"/>']
 }
 const faces={
  good:['元気','#a0d781','M8 10v1m8-1v1m-8 3q4 5 8 0'],
  tired:['お疲れ','#ffcc65','M6 10l3-1m6 0 3 1m-9 6q3-1 6 0'],
  critical:['要注意','#ff8871','M6 8l3 2-3 1m12-3-3 2 3 1M8 17q4-5 8 0']
 }
 function read(s){
  const game=typeof Game!=='undefined'?Game:require('./game.js')
  const c=game.climate(s)
  let need=s.turn%4===3?'sleep':s.bare&&!s.site?.cave&&!game.hasTent(s)&&!s.built.includes(0)?'shelter':'explore',score=-1
  // Compare each gauge relative to the onset of discomfort and damage.
  // If two needs tie, the one checked first wins.
  const want=(key,value)=>{if(value>=0&&value>score){score=value;need=key}}
  want('drink',(45-s.hydration)/26)
  want('eat',(40-s.full)/26)
  want('rest',(55-s.hp)/30)
  want('relax',(s.stress-50)/35)
  want('warm',(c.cold-20)/55)
  want('cool',(c.hot-20)/55)
  const soak=game.soaked(s).kind
  if(soak!=='cool')want('dry',(s.wet-(soak==='cold'?30:45))/75)
  // One plate's worth is a nuisance, a table full of them is hard to bear.
  const flies=game.flies(s)
  if(flies)want('flies',Math.min(.95,.1+flies/14))
  if(s.unwell)want(s.bruisedUntil>s.turn?'both':'unwell',1.15)
  else if(s.bruisedUntil>s.turn)want('bruise',.8)
  else want('wash',Math.min(1.1,(45-game.hygiene(s))/25))
  if(c.rain>=40||c.wind>=9)want('shelter',Math.max(c.rain/110,c.wind/17))
  const condition=score>=1?'critical':score>=0?'tired':'good'
  // With every need met, the hobby is what comes to mind (hobby.js).
  const hobby=typeof Hobby!=='undefined'?Hobby:require('./hobby.js')
  const wish=condition==='good'&&(need==='explore'||need==='sleep')&&hobby.of(s)&&!game.weather(s).rain&&hobby.wishes(s)[0]
  if(wish)return {need:'hobby',condition,label:wish.why+' ・ '+faces.good[0],icon:hobby.defs[hobby.of(s)].icon}
  return {need,condition,label:wishes[need][0]+' ・ '+faces[condition][0]}
 }
 const svg=art=>'<svg viewBox="0 0 24 24" fill="none" stroke="#293e33" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+art+'</svg>'
 let button,anchor,current,last=-Infinity,boxes=[],width,height,px,py
 function create(){
  anchor=new THREE.Vector3()
  button=document.createElement('button')
  button.id='thought';button.type='button'
  button.onclick=()=>{
   if(button.hidden||Planner.running||document.querySelector('dialog[open]'))return
   const need=button.dataset.need,key=actions[need]
   if(need==='hobby')return HobbyUI.open()
   if(need==='wash')return show('waterMenu')
   if(key&&button.dataset.condition!=='good'){
    const b=button.getBoundingClientRect()
    Life.quick([b.x+b.width*.5,b.y+b.height*.5],key,wishes[need][0])
   }else show('vitals')
  }
  document.body.append(button)
 }
 function refresh(s){
  const {need,condition,label,icon:own}=read(s)
  if(button.dataset.need!==need||own&&button.dataset.tip!==label||button.dataset.condition!==condition){
   const [,color,face]=faces[condition]
   button.dataset.need=need;button.dataset.condition=condition
   button.dataset.tip=button.title=label
   button.setAttribute('aria-label',label+(need==='wash'?'。手洗いと水浴びを開く':condition!=='good'&&actions[need]?'。対処できる行動を選ぶ':need==='hobby'?'。趣味を開く':'。体調と天気を開く'))
   button.innerHTML=(own?CampIcons.icon(own,26):svg(wishes[need][1]))+svg(`<circle cx="12" cy="12" r="10.5" fill="${color}"/><path d="${face}"/>` )+'<i aria-hidden="true"></i>'+(condition==='critical'?'<strong aria-hidden="true">!</strong>':'')
  }
  const items='.status,.stock,.shortcuts,.dock,.log,.goal,#lifeRail,#lifeCard,#tools,#social,#immersive,#toast.on,#firstCamp,#campDock,#cutBar,#campControls'
  boxes=Array.from(document.querySelectorAll(items),el=>el.getBoundingClientRect()).filter(b=>b.width&&b.height)
 }
 function hide(){
  if(button&&!button.hidden)button.hidden=true
 }
 function frame(cam,root,s,t,visible=true,pose={}){
  if(!visible||!s||s.end||!root.visible)return hide()
  if(!button)create()
  button.toggleAttribute('data-plead',!!pose.plead)
  const W=innerWidth,H=innerHeight
  if(s!==current||t-last>.24||t<last||W!==width||H!==height){
   refresh(s);last=t;current=s;width=W;height=H
  }
  // Project the cap in metres. Relocate the bubble to either side when the
  // top edge or the control panels leave too little room above the head.
  const down=.447*(pose.bendDown||0)+.786*(pose.seated||0)
  anchor.set(0,1.77-down,.03+.53*Math.sin(pose.lean||0)-down*.26).applyMatrix4(root.matrixWorld).applyMatrix4(cam.matrixWorldInverse)
  if(anchor.z>=-cam.near)return hide()
  const scale=H*.5*cam.projectionMatrix.elements[5]/-anchor.z
  anchor.applyMatrix4(cam.projectionMatrix)
  if(Math.abs(anchor.x)>1||Math.abs(anchor.y)>1||anchor.z>1)return hide()
  const x=W*(.5+.5*anchor.x),y=H*(.5-.5*anchor.y),small=W<=760||H<=500
  const w=small?60:70,h=small?34:40,pad=scale*.18+12
  function place(a,b,side){
   if(a<5||a+w>W-5||b<6||b+h>H-6)return false
   if(boxes.some(r=>a<r.right+4&&a+w>r.left-4&&b<r.bottom+4&&b+h>r.top-4))return false
   if(px!==Math.round(a)||py!==Math.round(b)){
    px=Math.round(a);py=Math.round(b)
    button.style.transform='translate3d('+px+'px,'+py+'px,0)'
    button.dataset.edge=px<80?'left':px+w>W-80?'right':''
    button.toggleAttribute('data-low',py<82)
   }
   if(button.dataset.side!==side)button.dataset.side=side
   if(button.hidden)button.hidden=false
   return true
  }
  const above=y-h-.105*scale-14
  if(!place(x-w*.32,above,'top')&&!place(x+pad,y-h*.77,'right')&&!place(x-w-pad,y-h*.77,'left')
    &&!place(x+pad,y-h*.25,'right')&&!place(x-w-pad,y-h*.25,'left'))hide()
 }
 const actions={drink:'水分',eat:'満腹度',rest:'体力',relax:'満足度',cool:'暑さ',warm:'寒さ',dry:'寒さ',sleep:'bed',flies:'コバエ'}
 return {frame,read}
})()
if(typeof module!=='undefined')module.exports=Thought

// Keep the animation local to the camper. It never consumes a turn or an item.
function NeedGesture(){
 let last='',active='',age=0,again=0,voice=0,previous=0,clock=0,checked,condition,refresh=0
 const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
 return function(s,t,enabled,idle){
  const now=performance.now(),delta=Math.max(0,Math.min(.18,t-clock,(now-previous)*.0013))
  previous=now;clock=t
  if(!s||s.end){last=active='';checked=null;return}
  if(!enabled){active='';return}
  if(checked!==s||now>=refresh){
   checked=s;condition=Thought.read(s);refresh=now+200
  }
  const {need,condition:level}=condition,plead=level==='critical',id=need+level
  if(level==='good'){last=active='';return}
  if(active!==id){
   active=''
   if(!idle||Tempo.paused||last===id&&now<again)return
   active=last=id;age=0;again=now+(plead?26000:48000)
   if(plead&&now>=voice&&!muted&&ambience&&!document.hidden){
    Mumble.speak(Wardrobe.load().gender);nextMurmur=now+55000;voice=now+44000
   }
  }else age+=delta
  const u=age,duration=plead?4.4:2.95
  if(u>=duration){active='';return}
  const w=ease(u/.48)*ease((duration-u)/.55),breath=Math.sin(5*u)
  const turnToPlayer=plead?ease((u-.28)/.75)*ease((duration-u)/.77):0
  const p={need,plead,turnToPlayer,lean:.08*w,look:.1*breath*w*(1-turnToPlayer),focus:.23*w}
  switch(need){
   case 'wash':{
    const rub=.042*Math.sin(12*u)
    p.focus=.54*w
    p.leftHand=[.036+rub,1.19,.37,w]
    p.rightHand=[-.036-rub,1.235,.36,w]
    break
   }
   case 'flies':
    // Waving them off, one side and then the other.
    p.look=.42*Math.sin(3.1*u)*w;p.focus=.05*w;p.lean=-.05*w
    p.rightHand=[-.1+.2*Math.sin(10*u),1.56+.07*Math.cos(20*u),.31,w]
    if(plead)p.leftHand=[.16+.15*Math.sin(10*u+2),1.42+.06*Math.cos(19*u),.3,w]
    break
   case 'unwell':case 'both':
    p.focus=.35*w;p.lean=.17*w
    p.leftHand=[.067,1.60+.02*breath,.23,w]
    p.rightHand=[-.036,1.05,.208,w]
    break
   case 'eat':
    p.lean=(.18+.043*breath)*w;p.focus=.49*w
    p.leftHand=[.018+.067*Math.sin(6*u),1.07+.04*Math.cos(6*u),.236,w]
    p.rightHand=[-.07,1.17,.257,w];break
   case 'drink':
    p.focus=(-.13+.13*breath)*w;p.leftHand=[.027,1.45+.04*breath,.154,w];break
   case 'warm':
    p.lean=(.13+.026*Math.sin(30*u))*w
    p.leftHand=[-.207,1.3+.036*breath,.158,w];p.rightHand=[.21,1.2-.025*breath,.192,w];break
   case 'cool':
    p.leftHand=[.04+.137*Math.sin(3.1*u),1.637,.195,w];p.focus=-.08*w;break
   case 'dry':
    p.leftHand=[-.174,1.165+.128*breath,.218,w];p.rightHand=[-.26,.99,.31,w];break
   case 'bruise':
    p.lean=.43*w;p.bendDown=.31*w;p.leftHand=[.163,.674+.063*breath,.25,w];break
   case 'shelter':
    p.leftHand=[.053,1.8,.133,w];p.rightHand=[-.067,1.81,.145,w];p.focus=-.32*w;break
   case 'relax':
    p.leftHand=[.123,1.59,.127,w];p.rightHand=[-.124,1.59,.13,w];p.look=.17*breath*w;break
   case 'rest':
    p.lean=(.34+.056*breath)*w;p.bendDown=.19*w;p.focus=.38*w
    p.leftHand=[.18,.77,.35,w];p.rightHand=[-.18,.77,.35,w];break
  }
  if(plead){
   const wave=ease((u-.68)/.52)*ease((duration-u-.22)/.55)
   p.focus+=( -.31-p.focus)*turnToPlayer
   p.lean*=1-.68*turnToPlayer;p.bendDown=(p.bendDown||0)*(1-turnToPlayer)
   const r=p.rightHand||[-.26,.8,.05,w]
   p.rightHand=[-.412+.202*Math.sin(u*9),1.77+.07*Math.sin(18*u),.21].map((x,i)=>r[i]+(x-r[i])*wave)
   p.rightHand.push(w)
  }
  return p
 }
}
