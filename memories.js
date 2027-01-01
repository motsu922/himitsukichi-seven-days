// These IDs are saved in the planner and shared with the camper's gestures.
const Memories=(()=>{
 const labels=['朝の香草茶','夕日に乾杯','焚き火で星見','ハンモックとラジオ','手作りの椅子で休む']
 const sounds=['森の音を聴く','波音を聴く','雪原の静けさに浸る','熱帯林の音を聴く']
 const breaths=['森で深呼吸','潮風に深呼吸','雪原で深呼吸','熱帯林で深呼吸']
 const gains=[13,10,20,24,14,8,8,9,11,13,9,10,4,4,4],snack=10
 // 12 and up: the watching moments of a hobby (hobby.js).
 const hobby=()=>typeof Hobby!=='undefined'?Hobby:require('./hobby.js')
 const eyesKey='campMomentEyes'
 let sessionEyes
 function firstPerson(){
  if(sessionEyes!==undefined)return sessionEyes
  try{return localStorage.getItem(eyesKey)==='true'}catch{return false}
 }
 function setFirstPerson(value){
  try{localStorage.setItem(eyesKey,String(value));sessionEyes=undefined}catch{sessionEyes=value}
 }
 // The indoor rules also cover blizzards. Only liquid rain has a sound bonus.
 const indoors=state=>(typeof Skills!=='undefined'?Skills:require('./skills.js')).raining(state)
 const rainSound=state=>(typeof Game!=='undefined'?Game:require('./game.js')).rainSound(state)
 // Only resolve the route when opening the book or actually taking a break.
 // jobs() also runs during each autonomy and reservation scan.
 // A pinned corner takes precedence over an idle favourite. Manual
 // furniture taps still have the first say in expedition.js.
 function dreamSeat(state,i,plan){
  const id=state.campDream
  if(!id)return
  const game=typeof Game!=='undefined'?Game:require('./game.js')
  const seats=plan.filter(p=>game.furnitureRole(p)==='chair')
  if(i===4&&id==='mySeat')return seats.find(p=>p.type==='custom')
  if(i===4&&id==='bow'||i===5&&id==='canopy')return seats.find(p=>p.type==='vineChair')
  if((i===1&&id==='porch')||(i===11&&id==='autumnNut')||(i===5&&id==='coral'))return seats.find(p=>p.type==='bench')
  if(i===0&&['myTable','round','morning','pineTea'].includes(id)){
   const layout=typeof Layout!=='undefined'?Layout:require('./layout.js')
   const tables=plan.filter(p=>game.furnitureRole(p)==='desk'&&(id==='myTable'?p.type==='custom':id!=='round'||p.type==='roundTable'))
   return seats.find(p=>tables.some(q=>{
    const [x,z]=layout.rotate(q.x-p.x,q.z-p.z,-p.r)
    const [w,d]=layout.dimensions({...q,r:q.r-p.r}),edge=layout.dimensions({...p,r:0})[1]/2
    return Math.abs(x)<=w/2+.1&&z>=edge+d/2&&z<=edge+d/2+.85
   }))
  }
 }
 const fireReach=2.4
 // Layout tools only rotate in quarter turns. A fire in the nearest quarter
 // of the view is in front, including both choices on a diagonal. Use the
 // actual seat route, not a second collision test on unrelated furniture.
 function fireView(state,plan,from){
  const result={hasChair:false,facing:false,place:null,reason:''}
  if(!state.site||(!plan&&!state.layout?.length))return result
  const nearby=typeof Nearby!=='undefined'?Nearby:require('./nearby.js')
  const layout=typeof Layout!=='undefined'?Layout:require('./layout.js')
  plan??=layout.initial(state)
  const seats=plan.filter(p=>!p.joinery&&nearby.is(p,'seat')&&Number.isInteger(p.r))
  result.hasChair=seats.length>0
  const fire=plan.find(p=>p.type==='fire')
  if(!fire||!seats.length)return result
  const facing=seats.filter(p=>{
   const [x,z]=layout.rotate(fire.x-p.x,fire.z-p.z,-p.r)
   return z>0&&Math.abs(x)<=z+.001
  })
  if(!facing.length)return result
  result.facing=true
  const close=facing.filter(p=>nearby.gap(p,fire)<=fireReach+.001)
  const clear=close.filter(p=>!nearby.parted(plan,state.site,p,fire))
  if(!clear.length){
   result.reason=close.length?'椅子と火の間の壁や段差を避ける':'焚き火から2.4m以内に椅子を置く'
   return result
  }
  const trail=typeof Trail!=='undefined'?Trail:require('./route.js')
  result.place=trail.chair(state,from||trail.idle(state),clear)
  if(!result.place)result.reason='椅子の横に通り道を空ける'
  else{
   const seat=result.place.seat
   // A tight or worn seat still faces the fire but earns no extra comfort.
   result.comfortable=nearby.gap(seat,fire)>=.45&&(seat.wear||0)<60
  }
  return result
 }
 function firePair(state,planning,comfort=false){
  const game=typeof Game!=='undefined'?Game:require('./game.js')
  if(state.site?.cave||!planning&&game.hazard(state).fireBlocked)return ''
  const view=fireView(state)
  return view.place&&(!comfort||view.comfortable)?'火を囲む椅子':''
 }
 function pairing(state,i,planning=false,customDesk=false){
  if(i===7&&Number.isFinite(state.longWalkUntil)){
   const clock=typeof CampClock!=='undefined'?CampClock:require('./camp-clock.js')
   return clock.minutes(state)<state.longWalkUntil?'遠出のあとのひと休み':''
  }
  if(i===2)return firePair(state,planning)
  if(![0,5].includes(i)||!state.layout?.length||!state.site)return ''
  const game=typeof Game!=='undefined'?Game:require('./game.js')
  const sheltered=planning?i===5:indoors(state),role=game.furnitureRole
  const isSeat=p=>role(p)==='chair'||['RFsofa','RFegg','RFthrone','RFrocker'].includes(p.type)
  if(!state.layout.some(isSeat)||i===0&&!game.equipped(state,'desk')||
   i===5&&(!planning&&!game.rainSound(state)||!state.layout.some(p=>p.type==='tarp'||p.type==='roof')))return ''
  const layout=typeof Layout!=='undefined'?Layout:require('./layout.js')
  const trail=typeof Trail!=='undefined'?Trail:require('./route.js')
  if(state.layout.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.z)||!Number.isInteger(p.r)||
   p.type==='custom'&&!p.blocks?.length))return ''
  const plan=layout.initial(state)
  const usable=p=>(p.wear||0)<60&&!layout.check(plan,p,state.site)
  const canopy=p=>p.type==='tarp'||p.type==='roof'
  function cover(p){
   const [w,d]=layout.dimensions(p)
   return plan.find(q=>{
    if(!canopy(q)&&q.type!=='cottage')return false
    const [a,b]=layout.dimensions(q)
    return Math.abs(p.x-q.x)+w/2<=a/2+.001&&Math.abs(p.z-q.z)+d/2<=b/2+.001
   })
  }
  const dry=p=>!sheltered||state.site.cave||cover(p)
  const level=p=>layout.support(state.site,plan,p)
  const room=p=>layout.cabinAt(plan,p.x,p.z)
  function facing(seat,p){
   const local=q=>layout.rotate(q.x-seat.x,q.z-seat.z,-seat.r)
   const size=q=>layout.dimensions({...q,r:q.r-seat.r})
   const edge=size(seat)[1]/2
   const [x,z]=local(p),[w,d]=size(p),gap=z-d/2-edge
   if(Math.abs(x)>w/2+.1||gap<0||gap>.85)return false
   if(!usable(p)||room(seat)!==room(p)||Math.abs(level(seat)-level(p))>.35)return false
   return !plan.some(q=>{
    if(q===seat||q===p||q.type==='deck'||q.type==='cottage'||canopy(q))return false
    const [a,b]=local(q),[u,v]=size(q)
    return Math.abs(a)<u/2+.12&&b+v/2>edge&&b-v/2<z-d/2
   })
  }
  // For seated moments, use the same reachable seat as the animation.
  const places=sheltered?plan.filter(p=>role(p)==='desk'||dry(p)):plan
  const seat=trail.chair(state,trail.idle(state),places,dreamSeat(state,i,places))?.seat
  if(!seat||!usable(seat))return ''
  if(i===5){
   const roof=cover(seat)
   return roof&&canopy(roof)&&usable(roof)?'タープの下の椅子':''
  }
  return plan.some(p=>role(p)==='desk'&&(!customDesk||p.type==='custom')&&dry(p)&&facing(seat,p))?'椅子と朝の食卓':''
 }
 function effect(state,i){
  const repeats=(state.pastimes||[]).slice(-3).filter(id=>id===i).length
  const scale=1+repeats*.85,game=typeof Game!=='undefined'?Game:require('./game.js')
  const gain=(i===5&&rainSound(state)?15:gains[i])+(i===0?game.mugBonus(state):0)
  const eased=n=>state.stress-game.settle(state.stress,-n),base=eased(Math.round(game.part*gain/scale))
  const reason=state.stress>base&&(i===2?firePair(state,false,true):pairing(state,i))
  const extra=reason?eased(Math.round(game.part*gain/scale)+Math.round(game.part*3/scale))-base:0
  return {relief:base+extra,note:extra?reason+'（＋'+extra+'込み）':''}
 }
 function jobs(state){
  const game=typeof Game!=='undefined'?Game:require('./game.js')
  const phase=state.turn%4,weather=game.weather(state)
  const has=type=>state.layout?.some(p=>!p.joinery&&p.type===type)
  const water=state.water>0?'':'飲み水が必要'
  const common=state.end?'旅が終了しました':state.momentTurn===state.turn?'この時間は休憩済み':''
  const rain=game.rainSound(state)
  const dry=weather.blizzard?'吹雪で外出不可':rain?'雨がやむのを待とう':indoors(state)?'雪がやむのを待とう':''
  const names=[...labels,rain?'雨音を聴く':sounds[state.map],breaths[state.map],
   'のびのびストレッチ','雲を眺める','火に手をかざす','タブレットでスケッチ','木の実をつまむ',...hobby().watchers.map(w=>w.name)]
  const activities=[
   ['sun','朝 ・ 香草1、飲み水1 L',phase!==0?'朝のひととき':water||(!state.food[1]?'香草が必要':'')],
   ['wave','夕方 ・ 飲み水1 L',phase!==2?'夕方のひととき':dry||water],
   ['moon','晴れた夜 ・ 焚き火',phase!==3?'夜のひととき':weather.w!==0?'晴れた夜を待とう':!state.heat&&!state.embers?'火を起こそう':''],
   ['sound','基地に配置 ・ 3 Wh',!has('RFhammock')&&!has('hammock')?'ハンモックを配置':!has('radio')?'ラジオを配置':(state.wattHours||0)<3?'充電が必要':''],
   ['hammer','椅子またはベンチ',!game.equipped(state,'chair')?'椅子かベンチを配置':''],
   rain?['rain','雨の日 ・ 手ぶらで','']:[['tree','wave','mountain','tree'][state.map],'いつでも ・ 手ぶらで',''],
   ['wind','ゆっくり息を吸って、吐く',''],
   ['heart','腕を伸ばして体をほぐす',''],
   ['sun','朝から夕方 ・ 雨の日を除く',phase===3?'朝を待とう':dry],
   ['fire','焚き火か熾火で手を温める',dry||(!state.heat&&!state.embers?'火を起こそう':'')],
   ['book','目の前の風景を描く',''],
   ['leaf','木の実1個',state.food[0]>0?'':'木の実が必要'],
   ...hobby().watchers.map(w=>['search',w.about,hobby().watchReason(state,w.i)||dry])
  ]
  return activities.map(([icon,description,err],i)=>({name:names[i],icon,description,err:common||err}))
 }
 // Bring the existing weather loop forward, keeping mute and visibility
 // under the same controls as the rest of the camp soundscape.
 function listen(state){
  if(!rainSound(state))return
  const view=document.defaultView
  if(!view&&(muted||document.hidden))return
  const rain=sound[1],base=rain.volume
  function update(){
   const listening=!muted&&!document.hidden
   if(listening&&rain.paused)audio()
   rain.volume=listening?Math.min(1,base*1.6):base
  }
  view?.addEventListener('campsoundchange',update)
  document.addEventListener?.('visibilitychange',update)
  update()
  return ()=>{
   view?.removeEventListener('campsoundchange',update)
   document.removeEventListener?.('visibilitychange',update)
   rain.volume=base
  }
 }
 function act(state,i,target){
  if(!Number.isInteger(i)||i<0||i>=gains.length)return ''
  const job=jobs(state)[i]
  if(job.err)return ''
  const before=state.stress,hydration=state.hydration,full=state.full
  const {relief,note}=effect(state,i)
  if(i===0)state.food[1]--
  if(i===3)state.wattHours-=3
  if(i===11){state.food[0]--;state.full=Math.min(100,full+snack)}
  if(i<=1){state.water--;state.hydration=Math.min(100,hydration+26)}
  state.stress=before-relief
  let furniture=''
  if(i===3||i===4){
   const g=typeof Game!=='undefined'?Game:require('./game.js')
   const crafted=state.layout?.find(p=>!p.joinery&&p.type==='hammock')
   const gear=i===3?g.restEffect(crafted||state.layout?.find(p=>p.type==='RFhammock')):g.restBenefit(state,'moment',target)
   const hp=Math.round((gear?.hp||0)*g.part),gain=Math.round((gear?.relief||0)*g.part)
   if(hp&&gain){
    const was=state.hp
    state.hp=Math.min(100,was+hp)
    state.stress=g.settle(state.stress,-gain)
    if(state.hp>was)furniture=' ・ 体力＋'+(state.hp-was)
   }
  }
  const seen=i>=12?' ・ '+hobby().watched(state,i):''
  state.pastimes=[...(state.pastimes||[]).slice(-2),i]
  state.momentTurn=state.turn
  const water=state.hydration>hydration?' ・ 水分＋'+(state.hydration-hydration):''
  const food=state.full>full?' ・ 満腹＋'+(state.full-full):''
  return job.name+seen+(before>0?'　満足度＋'+(before-state.stress):'')+(note?' ・ '+note:'')+water+food+furniture
 }
 // Draw a miniature view of the current hour in the same palette as the camp.
 function panorama(t,wet,snow){
  const phase=t%4,night=phase===3
  const [top,bottom,hill,land]=wet?(night?['#17283e','#395574','#254656','#102a38']:['#3a607a','#adc9cc','#507781','#214750']):[
   ['#458ba0','#ffe4a2','#659b83','#295949'],['#2c819d','#a8d6be','#427765','#194b42'],
   ['#955276','#ffbe71','#805568','#3f3749'],['#102542','#345b79','#254155','#122e38']
  ][phase]
  const pine=(x,y,h)=>`<path transform="translate(${x} ${y}) scale(${h/60})" d="M0 0l-11 24h6l-11 16h8l-14 20h44L8 40h8L5 24h6Z"/>`
  const stars=night?Array.from({length:24},(_,j)=>`<circle cx="${(j*53)%480}" cy="${5+(j*37)%53}" r="${.6+j%3*.34}" fill="#ffecc1"/>`).join(''):''
  const line=Array.from({length:18},(_,j)=>`<path d="M${323+Math.sin(5*j)*15} ${69+j*1.7}h${7+j%7*3}" stroke="#ffe598" opacity=".6"/>`).join('')
  const drops=wet?'<path stroke="#d2f6ff" '+(snow?'stroke-width="2.3" stroke-linecap="round" opacity=".84"':'opacity=".44"')+' d="'+Array.from({length:112},(_,j)=>'M'+(j*137%490)+' '+(j*83%117)+(snow?'h.1':'l-3 7')).join('')+'"/>':''
  return `<svg class="memory-scene" viewBox="0 0 480 110" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
   <defs><linearGradient id="memory-sky" x2="0" y2="1"><stop stop-color="${top}"/><stop offset=".7" stop-color="${bottom}"/></linearGradient></defs>
   <rect width="480" height="110" fill="url(#memory-sky)"/>
   ${wet?'':stars+'<circle cx="333" cy="'+[48,29,54,32][phase]+'" r="'+(night?12:19)+'" fill="#fff1bf"/>'}
   <path d="M0 57 70 22 100 39 133 20 207 47 249 35 312 61 365 53 442 25 480 41V68H0Z" fill="${hill}"/>
   <path d="M0 68H480V110H0Z" fill="${top}" opacity=".58"/>${wet?'<path d="M232 71h17m-8 3h11m68-2h31m-22 5h8m61-7h11m-37 9h9" stroke="#c3e6ed"/>':line}
   <g fill="${land}"><path d="M0 41Q125 57 219 78L318 97 405 92 480 62V110H0Z"/>
    ${pine(194,18,66)}${pine(229,45,45)}${pine(460,-13,109)}${pine(418,30,70)}
   </g>
   <path d="M236 91l28-32 26 32Z" fill="#fdaf56"/><path d="M264 59l26 32h21l-28-32Z" fill="#a95330"/>
   <path d="M264 67l-10 24h21Z" fill="${land}"/><path d="M370 94L390 95M372 97L389 92" stroke="#956037" stroke-width="4"/>
   ${wet?drops:'<path d="M381 94q-13-5-4-15l2 4 4-12q9 20-2 23" fill="#ff8745"/><path d="M381 94q-5-2 1-10q6 8-1 10" fill="#ffea8d"/>'}
   </svg>`
 }
 // Each small scene is drawn locally, including the mug, rattan hammock and field radio.
 function picture(i,rain,map){
  if(i>=12)return CampIcons.icon(Hobby.defs[Hobby.watcher(i).k].icon,48)
  const art=[
   '<circle cx="47" cy="17" r="10" fill="#ffb740"/><path stroke="#c67925" d="M47 3v2M33 17h2m21 0h3m-3-9 2-2M37 7l2 2"/><path fill="#438377" stroke="#224e45" d="M12 26h32v14q0 10-10 10H22q-10 0-10-10zM44 29q15-3 11 7-2 6-11 6v-5q7 0 6-4l-6 1z"/><path stroke="#fff3c2" d="M14 30h27"/><path stroke="#417d73" d="M20 21C12 13 25 15 21 7M30 21c-8-6 5-7 0-13"/><path fill="#d7eba2" d="M26 43q-9-5-6-10 9 1 6 10m1-2q0-10 10-9-1 10-10 9"/>',
   '<circle cx="31" cy="27" r="19" fill="#ef8c59"/><path stroke="#b86738" d="M31 2v4m-8 0 2 4m15-4-2 4M7 37h49"/>'+[-1,1].map(s=>`<g transform="translate(${31+s*13} 28) rotate(${s*18})"><path d="M-9-12H9L7 13Q0 17-7 13Z" fill="#f4fbeb" stroke="#325c62"/><path fill="#66b5bc" d="M-7-3q8-5 14 0L5 12H-5Z"/><path stroke="#fffef1" d="M-3 0v6"/></g>`).join(''),
   '<circle cx="32" cy="25" r="23" fill="#263e57"/><path fill="#ffdf9f" d="m19 9 2 4 4 1-4 2-2 4-1-4-5-2 5-1zM43 5l1 4 4 1-4 2-1 3-1-3-4-2 4-1zM51 22l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/><path stroke="#73422c" stroke-width="6" d="m15 50 33-11m-33 0 33 11"/><path fill="#ff7743" d="M31 43Q13 40 22 23l4 6q7-8 4-19 28 29 1 33"/><path fill="#ffde65" d="M32 43q-10-2-3-12l2 3 4-10q11 16-3 19"/>',
   '<path stroke="#8e582d" stroke-width="4" d="M6 9l6 36m45-36-8 35"/><path d="M6 12q27 23 51 0Q30 61 6 12" fill="#d66143" stroke="#873e36"/><path stroke="#ffd578" d="M13 20q19 17 37 0"/><rect x="32" y="34" width="26" height="17" rx="3" fill="#3c7768" stroke="#20493e"/><path stroke="#20493e" d="m53 34 8-15"/><circle cx="40" cy="42" r="5" fill="#eed09a"/><path stroke="#ffecd2" d="M48 40h6m-6 4h3"/><path stroke="#256750" d="M25 16V7l9-3v9"/><path fill="#256750" d="M25 13v5q-9 4-6-3zm9-3v5q-9 4-6-3z"/>',
   '<path stroke="#754729" stroke-width="4" d="m12 10 8 39m23-39-7 39M23 34l-1 17m25-17 2 17"/><path fill="#e9ae58" stroke="#8c512c" d="m11 10 31-3 1 12-30 4zM14 31l26-4 12 7-29 5z"/><path stroke="#8c512c" d="M23 39v3l29-5v-3"/><path stroke="#376b57" stroke-width="4" d="m46 18 2 14m-2-13 9 2M6 22l4 10"/><path stroke="#ffe9bb" d="m16 14 21-2m-17 19 17-2"/>',
   '<path fill="#62945a" stroke="#265e43" d="M13 42Q3 16 41 7q4 34-28 35"/><path fill="#afd273" stroke="#265e43" d="M29 40q6-20 27-15-6 25-27 15"/><path stroke="#295b44" d="M6 50q9-14 26-30M12 43q20 0 34-11M21 32V22m0 10 10-2"/><path stroke="#4389a2" d="M45 12q7 2 6 7M49 6q10 3 9 12"/>',
   '<circle cx="30" cy="26" r="21" fill="#c5ebde"/><path d="M6 29h34c20 0 18-21 6-21-8 0-9 10-3 10M14 22h11c12 0 7-14 1-10M17 36h19q13 0 10 9t-10 1" stroke="#297f87" stroke-width="3"/><path d="M12 38q6-4 17 6-13 7-17-6M53 39q-3-6 7-11-1 10-7 11" fill="#84af48" stroke="#3c703d"/>',
   '<circle cx="33" cy="26" r="21" fill="#ffdf92"/><path d="M7 48h48" stroke="#347e75" stroke-width="5"/><path d="M17 45 30 33l12 12" stroke="#274c57" stroke-width="7"/><path d="M10 14 23 21l11-1L48 6" stroke="#ae653a" stroke-width="6"/><path d="M10 14 23 21l11-1L48 6" stroke="#ffcc86" stroke-width="3"/><path d="m17 15 8 3h8l6-6 5 6-8 7v9H23l-1-8-8-5Z" stroke="#265e4d" fill="#4a9970"/><circle cx="29" cy="11" r="6.5" stroke="#90532f" fill="#ffd697"/><path d="M22 10q3-14 14-3l4 2-17 3Z" fill="#e36e34" stroke="#95452c"/><path d="m49 24 6-3m-6 8 8 1" stroke="#e18a30"/>',
   '<circle cx="32" cy="28" r="23" fill="#83c5d7"/><circle cx="42" cy="18" r="12" fill="#ffd460" stroke="#d8922d"/><path fill="#f9fffa" stroke="#33758c" d="M15 40a9 9 0 0 1 1-18q5-19 23-9 6 3 6 11a9 9 0 1 1 4 16Z"/><path d="M16 35h16m9-5h5" stroke="#96d1dc" stroke-width="3"/><path d="M6 14q3-2 7 1 1-4 5-5m17 38h13m3-4h6" stroke="#315c71"/>',
   '<circle cx="32" cy="27" r="22" fill="#763e32"/><path d="M32 46Q14 43 24 23l4 7q6-10 2-20 24 24 2 36" fill="#ff863f"/><path d="M33 45q-9-3-3-12l2 3 3-9q8 15-2 18" fill="#ffdf75"/>'+[0,1].map(k=>`<g transform="translate(${64*k} 0) scale(${1-k*2} 1)"><path d="M7 41q-2-10 7-20l3-5q5-1 3 4l-3 10 5-3q4 0 1 6l-8 11" fill="#ffcc8d" stroke="#914829"/><path d="m4 47 3-9 12 5-2 7z" fill="#377e74" stroke="#244c4b"/><path d="m13 27 2-5" stroke="#e5925a"/></g>`).join(''),
   '<rect x="6" y="7" width="48" height="41" rx="6" fill="#2f5456" stroke="#16363e"/><rect x="10" y="11" width="40" height="30" rx="2" fill="#fff8dc"/><circle cx="35" cy="18" r="4" fill="#f4ac54"/><path d="m12 35 12-15 8 9 5-4 11 10" stroke="#578675" fill="#bee1c3"/><path d="m16 32 7-8 5 6m-6 7h9" stroke="#6caa99"/><path d="M28 44h4" stroke="#d1ddcf"/><path d="m34 43 3-8 20-19 5 6-20 18Z" fill="#ffc058" stroke="#88592a"/><path d="m38 36 4 4m11-20 5 5" stroke="#88592a"/>',
   '<path d="M35 30Q28 7 57 6 55 28 35 30" stroke="#286647" fill="#73a752"/><path d="m31 30 17-15" stroke="#296343"/><path d="M7 33q-3-15 10-20 19 7 14 20M33 37q9-22 22-11 5 12-7 16" fill="#cd7842" stroke="#8f4728"/><path d="M12 27q1-6 5-8m27 11 4-2" stroke="#ffe1a7" stroke-width="3"/><path d="M17 35q-2-9 12-14 10 4 9 14" fill="#efbe70" stroke="#9c5e37"/><path d="M4 31h55q-4 19-27 19T4 31Z" stroke="#345e5f" fill="#47928b"/><path d="M10 36h43" stroke="#fff2c1"/>'
  ]
  if(i===5&&map===1)art[i]='<circle cx="29" cy="25" r="22" fill="#f7c779"/><path fill="#4eb8c1" stroke="#266e91" d="M4 42Q11 9 32 13q16 2 16 17-9-9-14 0t25 9Q30 60 4 42Z"/><path d="M11 33q20-35 35-10M13 45q14 2 18-2" stroke="#ebffff" stroke-width="4"/>'
  if(i===5&&map===2)art[i]='<circle cx="32" cy="27" r="22" fill="#7eb1ca"/><path d="M4 43 25 13l10 15 7-7 18 22Q36 53 4 43Z" fill="#f7fdff" stroke="#32607f"/><path d="m23 29 4-6 8 11 7-6 4 5" stroke="#9dcbe0" stroke-width="3"/><path d="M14 8v9m-4-4h8m24-5v8m-4-4h8" stroke="#338bb2"/>'
  if(rain&&i===5)art[i]='<path d="M14 24a8 8 0 010-16 14 14 0 0126 3 9 9 0 119 13Z" fill="#91bed2" stroke="#345e73"/><ellipse cx="31" cy="46" rx="22" ry="4" stroke="#52a3ac"/><path d="M15 30l-3 6m34-6-3 7m10-7-2 4M24 29l-2 4" stroke="#33778a"/><path d="M34 29q-9 9-7 12a5 5 0 0010 0q0-6-3-12Z" fill="#57b7ce" stroke="#265d74"/><path d="M30 41v-2" stroke="#fff"/>'
  return '<svg viewBox="0 0 64 56" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="32" cy="49" rx="24" ry="4" fill="#84603124"/>'+art[i]+'</svg>'
 }
 function open(prefer){
  if(!s||s.end||document.getElementById('memoryBook'))return
  closeMenu()
  const dialog=document.createElement('dialog')
  dialog.id='memoryBook'
  dialog.setAttribute('aria-label','ひととき')
  const prediction=s.queue?.length?Planner.simulate():{p:s,blocked:false}
  const future=jobs(prediction.p),now=jobs(s),rain=Game.rainSound(s),wet=Game.weather(s).rain>0
  const canQueue=i=>!future[i].err
  const notes=now.map((job,i)=>job.err&&!canQueue(i)?'':effect(job.err?prediction.p:s,i).note)
  let selected=rain&&!now[5].err?5:now.findIndex(job=>!job.err)
  if(selected<0)selected=Math.max(0,future.findIndex((_,i)=>canQueue(i)))
  if(Number.isInteger(prefer)&&prefer>=0&&prefer<12)selected=prefer
  function card(job,i){
   const later=job.err&&canQueue(i)
   const description=job.name+' ・ '+(later?'予約できます':job.err||job.description)+(notes[i]?' ・ '+notes[i]:'')
   const badge=later?'<b class="memory-later">'+icon('calendar',14)+'</b>':''
   const bonus=notes[i]||!(later?future[i]:job).err&&TrailDiary.match(later?prediction.p:s,'moment',i)?'<b class="memory-pair" aria-hidden="true">'+icon('ai',15)+'</b>':''
   const cut=({3:5,4:4,5:s.map===2?3:4,7:4,10:5})[i]
   const title=cut&&job.name.length>7&&document.documentElement.lang==='ja'?'<span>'+job.name.slice(0,cut)+'</span><span>'+job.name.slice(cut)+'</span>':job.name
   return `<button data-memory="${i}" class="${job.err&&!later?'locked':''}" aria-label="${description}" title="${description}" data-tip="${description}">
    <i>${picture(i,rain,s.map)}</i><span>${title}</span>${badge}${bonus}</button>`
  }
  dialog.innerHTML=`
   <div class="memory-header">${panorama(s.turn,wet,wet&&!rain)}
    <div><small>${Math.floor(s.turn/4)+1}日目 ・ ${Game.periods[s.turn%4]}</small><h2>ひととき</h2></div>
    <button class="circle" data-memory-sound></button>
    <button class="circle" aria-label="閉じる" title="閉じる" data-tip="閉じる" data-memory-close>${icon('x',19)}</button>
   </div>
   <div class="memory-body">
    <div class="memory-line"><span>各時間帯に1回</span><b title="満足度" aria-label="満足度 ${100-s.stress}">${icon(CampIcons.mood(100-s.stress),17)} ${100-s.stress}</b>
     <button data-memory-eyes aria-pressed="${firstPerson()}" title="本人の目線で始める">${icon('eye',19)}本人の目線</button>
    </div>
    <div class="memory-grid">${now.map((job,i)=>i<12||Hobby.watcher(i).k===Hobby.of(s)?card(job,i):'').join('')}</div>
    <div class="memory-detail" role="status"></div>
    <div class="memory-actions"><button data-memory-queue>${icon('calendar',19)} 予約する</button><button data-memory-now>${icon('play',18)} 今すぐ</button></div>
    <button type="button" class="memoryAlbum" data-diary>${icon('ai',15)} 憧れのひととき　${CampDreams.progress(s)} ${icon('right',14)}</button>
    <div class="memory-fish">${icon('fish',20)}釣りの自己ベスト <strong>${Number(s.bestFish)||'—'} cm</strong>${s.lastFish?'　前回 '+Number(s.lastFish)+' cm':''}</div>
   </div>`
  const el=selector=>dialog.querySelector(selector),play=el('[data-memory-now]'),queue=el('[data-memory-queue]')
  const eyes=el('[data-memory-eyes]'),toggle=el('[data-memory-sound]')
  eyes.onclick=()=>{
   setFirstPerson(!firstPerson())
   eyes.setAttribute('aria-pressed',firstPerson())
  }
  function showSound(){
   toggle.innerHTML=icon(muted?'mute':'sound',19)
   toggle.title=muted?'ゲーム音をオンにする':'ゲーム音をオフにする'
   toggle.setAttribute('aria-label',toggle.title)
   toggle.setAttribute('aria-pressed',!muted)
  }
  toggle.onclick=()=>setCampMuted(!muted)
  window.addEventListener('campsoundchange',showSound)
  showSound()
  function choose(i){
   selected=i
   const job=now[i],after=future[i]
   for(const b of dialog.querySelectorAll('[data-memory]'))b.setAttribute('aria-pressed',+b.dataset.memory===i)
   play.disabled=!!job.err;queue.disabled=!canQueue(i)
   const state=job.err&&!queue.disabled?prediction.p:s
   const water=i<=1&&state.hydration<100?' ・ 水分＋'+Math.min(26,100-state.hydration):''
   const food=i===11?' ・ 満腹＋'+Math.min(snack,100-state.full):''
   const description=state===s?job.description:'予約後 ・ '+after.description
   const detail=el('.memory-detail')
   if(job.err&&queue.disabled)detail.textContent=job.err
   else{
    const {time,hp,stress}=Game.estimate(state,'moment',i)
    const bonus=notes[i]?'<b class="memory-note">'+icon('ai',14)+' '+notes[i]+'</b>':''
    detail.innerHTML='<small>'+description+water+food+'</small>'+actionImpact({time,hp,stress})+bonus
   }
   const special=!jobs(state)[i].err&&TrailDiary.match(state,'moment',i)
   if(special)detail.insertAdjacentHTML('beforeend','<small class="momentHint">'+icon('ai',14)+' '+TrailDiary.scene(special,state.map)[1]+'</small>')
   const change=!queue.disabled&&job.name!==after.name
   queue.innerHTML=icon('calendar',19)+(change?(after.icon==='rain'?'雨音を予約':'自然音を予約'):'予約する')
   queue.title=after.err||after.name+' ・ 予約の最後に追加'
  }
  dialog.querySelectorAll('[data-memory]').forEach(b=>b.onclick=()=>choose(+b.dataset.memory))
  el('[data-diary]').onclick=()=>{dialog.close();show('dreamBook')}
  el('[data-memory-close]').onclick=()=>dialog.close()
  if(CampNav.busy())play.style.display='none'
  play.onclick=()=>{dialog.close();perform('moment',selected)}
  queue.onclick=()=>{
   s.queue??=[];if(CampNav.busy())Planner.reserve([['moment',selected]]);else Planner.change([['moment',selected]])
   dialog.close();notice('「'+future[selected].name+'」を予約しました')
  }
  dialog.onclose=()=>{
   window.removeEventListener('campsoundchange',showSound)
   dialog.remove()
  }
  choose(selected);document.body.append(dialog);dialog.showModal()
 }
 return {jobs,act,open,listen,firstPerson,pairing,fireView,fireReach,picture,panorama,dreamSeat}
})()
if(typeof module!=='undefined')module.exports=Memories
