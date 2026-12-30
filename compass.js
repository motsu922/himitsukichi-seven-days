// Positions are in campsite metres. Negative Z is north, positive X is east.
function TrailCompass(root,position,props,plantAt,read,onSelect){
 const launch=root.querySelector('#compass')
 launch.innerHTML='<span class="dial"><i id="bearing"></i><b>N</b></span><span id="trailLabel"></span><span id="meters"></span>'
 const heading=launch.querySelector('#bearing'),north=launch.querySelector('.dial b')
 const label=launch.querySelector('#trailLabel'),meters=launch.querySelector('#meters')
 const home={id:'home',name:'基地',art:'home',x:0,z:0}
 const distance=p=>Math.hypot(p.x-position.x,p.z-position.z)
 let target=home,panel=null,yaw=0,caption=''
 const west=(m,x,z)=>x<Field.channel(m,z)
 function friendSites(){
  if(typeof world==='undefined'||!world?.friend)return []
  const {state,guest}=read()
  return guest?[]:world.friend.sites().map(p=>({
   id:'friend'+p.id,color:p.color,name:PlayerName.label(p.name),x:p.x-state.site.x,z:p.z-state.site.z
  }))
 }
 function needsBoat(p){
  const {state:s}=read(),{map:m,site:a}=s
  return m!==1&&!s.bag.includes(9)&&west(m,a.x+position.x,a.z+position.z)!==west(m,a.x+p.x,a.z+p.z)
 }
 function options(){
  const {state:s,guest}=read(),{map:m,site:a}=s,season=Game.season(s)
  const choices=new Map(),bait=!guest&&Game.baitSpot(s)
  function offer(id,name,art,point){
   const d=distance(point)
   if(choices.has(id)&&choices.get(id).distance<=d)return
   choices.set(id,{id,name,art,x:point.x,z:point.z,key:point.key,distance:d})
  }
  offer('home',guest?'入口':'基地','home',home)
  const friends=friendSites()
  for(const p of friends)choices.set(p.id,{...p,art:'tent',distance:distance(p)})
  // Keep each target fixed when the walker crosses a bank or changes tile.
  const destinations=[]
  for(const p of Field.landmarks(m)){
   if(!Resources.allowed(a,p))continue
   const {x,z,kind}=p,second=m===1?z>0:west(m,x,z)
   const id=kind+(second?'2':'')
   const side=m===1?(second?'南':'北'):second?'西':'東'
   offer(id,side+(kind==='cave'?'の洞窟':'の滝'),kind,{x:x-a.x,z:z-a.z+(kind==='falls'?10:0)})
   destinations.push(id)
  }
  destinations.sort((u,v)=>{
   const p=choices.get(u),q=choices.get(v)
   return Number(needsBoat(p))-Number(needsBoat(q))||p.distance-q.distance
  })
  for(const p of props.values()){
   if(p.foodId!=null||Math.abs(p.x+a.x)>499||Math.abs(p.z+a.z)>499)continue
   offer(p.k,({wood:'木材',stone:'自然石',bamboo:Game.countries[m].material})[p.k],p.k,p)
  }
  // Only scan the regional grid when choosing a destination. A cached mark
  // remains fixed while walking, even when its tile is temporarily unloaded.
  const from=n=>Math.floor((-499-n)/20)
  for(let cx=from(a.x);cx*20+a.x<500;cx++)for(let cz=from(a.z);cz*20+a.z<500;cz++){
   for(const plant of Field.foraging(m,cx*20+a.x,cz*20+a.z,season)){
    const p=plantAt(plant,cx,cz)
    if(!p||s.picked?.[p.key]>s.turn)continue
    const i=p.foodId
    offer('food'+i,i===2&&m?Game.maps[m][4][1]:Game.foods[i],i===2&&m?Pictos.foods[Object.keys(Game.sources(s)[1])[0]]:Pictos.foods[i],p)
    if(i===2&&bait)offer('worms','湿った土','worm',p)
   }
  }
  // Walkable shoreline just inland, not a waypoint in deep water.
  function shore(x,z,i){
   if(Math.abs(x)>499||Math.abs(z)>499)return
   const banks=Field.waterInfo(m,x,z)
   if(Math.min(...banks)<.4||banks[i]>=3.5||banks[i]>banks[1-i])return
   const spot={x:x-a.x,z:z-a.z}
   if(i||m!==1)offer(i?'pond':'water',i?'池':'川','raw',spot)
   if(!guest&&!(m===1&&i))offer('fish','釣り場','fish',spot)
   if(!i&&m===1)offer('sea','海辺','wave',spot)
  }
  const [px,pz]=Field.pond(m)
  for(let j=0;j<360;j++)shore(px+74.5*Math.cos(j*Math.PI/180),pz+74.5*Math.sin(j*Math.PI/180),1)
  for(let z=-499;z<=499;z++){
   const x=Field.channel(m,z),w=1.5-Field.waterInfo(m,x,z)[0]
   shore(x+w,z,0)
   if(m!==1)shore(x-w,z,0)
  }
  const order=['home',...friends.map(p=>p.id),'water','pond','sea','fish','worms','wood','stone','bamboo',...destinations,'food0','food2',...Game.inSeason(s).map(i=>'food'+i)]
  return order.map(id=>choices.get(id)).filter(Boolean)
 }
 function update(angle){
  yaw=angle
  if(target.color)target=friendSites().find(p=>p.id===target.id)||home
  const dx=target.x-position.x,dz=target.z-position.z,d=Math.round(distance(target))
  heading.style.transform='rotate('+(Math.atan2(dx,-dz)+angle)+'rad)'
  north.style.transform='translate('+(Math.sin(angle)*14)+'px,'+(-Math.cos(angle)*14)+'px)'
  launch.classList.toggle('arrived',d<2)
  const boat=needsBoat(target),name=target.id==='home'&&read().guest?'入口':target.name
  const text=name+' '+d+'m'+(boat?' ・ 要ボート':'')
  if(caption===text)return
  caption=text
  launch.dataset.destination=target.id
  if(target.color)launch.style.setProperty('--seat',target.color)
  else launch.style.removeProperty('--seat')
  launch.classList.toggle('needsBoat',boat)
  label.innerHTML=(boat?Pictos.art('boat',14):'')+name
  meters.textContent=d+'m'
  launch.title='行き先を選ぶ ・ '+text
  launch.setAttribute('aria-label',launch.title)
 }
 function refresh(){
  if(target!==home)target=options().find(p=>p.id===target.id)||home
  update(yaw)
 }
 function open(){
  if(panel||!root.querySelector('#walkGuide').hidden||document.querySelector('dialog[open]'))return
  const list=options(),{state:s,guest}=read()
  panel=document.createElement('dialog')
  panel.id='compassPanel'
  panel.setAttribute('aria-labelledby','destinationHeading')
  const note=guest?'見学中':s.turn%4===3?'採集は朝から':Game.hazard(s).river?'増水中 ・ 釣り休止':''
  panel.innerHTML='<header><b id="destinationHeading">'+icon('pin',20)+'行き先</b><span>'+Game.countries[s.map].periods[Game.season(s)]+'</span><button class="circle" aria-label="閉じる">'+icon('x',19)+'</button></header>'+
   '<section>'+list.map(p=>{
    const hint=needsBoat(p)?'要ボート':p.id==='fish'&&!s.worms?'エサ不足':''
    const symbol=p.art==='cave'||p.art==='falls'?landmarkIcon(p.art,27):Pictos.art(p.art,27)
    return '<button data-destination="'+p.id+'" aria-pressed="'+(p.id===target.id)+'">'+symbol+'<b>'+p.name+'</b><small>'+Math.round(p.distance)+'m</small>'+(hint?'<em>'+hint+'</em>':'')+'</button>'
   }).join('')+'</section><footer>'+(note||'矢印の方向へ ・ 直線距離')+'</footer>'
  for(const p of list)if(p.color)panel.querySelector('[data-destination="'+p.id+'"]').style.setProperty('--seat',p.color)
  document.body.append(panel)
  panel.onclose=()=>{panel.remove();panel=null}
  panel.onkeydown=e=>e.stopPropagation()
  panel.onclick=e=>{
   const button=e.target.closest('button')
   if(!button)return
   const next=list.find(p=>p.id===button.dataset.destination)
   if(next){
    target=next.id==='home'?home:next
    onSelect();update(yaw)
    if(needsBoat(target))notice('対岸へは木のボートが必要です')
   }
   panel.close()
  }
  panel.showModal()
 }
 launch.onclick=e=>{e.stopPropagation();open()}
 return {update,refresh,get target(){return target},dispose(){panel?.close()}}
}
