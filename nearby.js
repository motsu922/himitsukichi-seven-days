'use strict'
// What stands close enough to be used together. One judgement for the whole
// game: resting poses (lounge.js) and the small extras of a furniture pairing
// (combos.js) both read it, and anything new can too. Pure: a layout goes in,
// nothing is stored, so moving a piece shows at once.
const Nearby=(()=>{
 const G=()=>typeof Game!=='undefined'?Game:require('./game.js')
 const L=()=>typeof Layout!=='undefined'?Layout:require('./layout.js')
 // What a piece can be used as. To make a new piece join in, add its tags here.
 const words={
  stool:'seat perch footrest ledge',bench:'seat partner wide perch footrest ledge',campChair:'seat partner back',armchair:'seat partner back arms soft',
  vineChair:'seat partner back soft roomy',canvasSeat:'seat partner back soft',canopyBench:'seat partner back wide shade',
  RFsofa:'seat partner back wide soft roomy',RFegg:'seat partner back soft roomy cocoon',RFthrone:'seat partner back arms grand',RFrocker:'seat partner back arms rocking',RFswing:'seat partner swing',massager:'seat partner back soft',
  table:'table ledge',roundTable:'table ledge',longTable:'table ledge',campDiner:'table ledge',lowTable:'lowtable ledge footrest',spoolDesk:'sidetable ledge footrest',RFparasol:'table ledge shade',
  chest:'box ledge footrest',RFtrunk:'box ledge footrest treasure',RFcart:'ledge tea',RFtea:'tea',RFwine:'wine',
  fire:'fire',RFstove:'fire stove',woodStove:'fire stove',ironTable:'table ledge',ironGriddle:'grill',ironLantern:'light',heater:'warm',stump:'stump ledge footrest',logs:'logs',stove:'kitchen',slatCounter:'kitchen',
  light:'light',plant:'flower',RFbonsai:'bonsai',farm:'field',RFgreenhouse:'glasshouse',RFterrarium:'moss',growLamp:'light',
  tank:'water',RFfountain:'fountain',timberSink:'sink',coldBath:'bath',goemon:'bath',sauna:'bath sauna',RFtub:'bath',footBath:'footbath',
  tarp:'cover',roof:'cover',hexaTarp:'cover',rectaTarp:'cover',wingTarp:'cover',
  recliner:'seat partner back soft roomy recline',matCheck:'mat',matArrow:'mat',matWave:'mat',partition:'partition',RFbookcase:'books',RFdesk:'desk books',jarShelf:'jars',herbRail:'herbs',vineShelf:'shelf',
  radio:'music',boombox:'music',turntable:'music record',RFchimes:'chimes',RFpiano:'instrument',RFharp:'instrument',RFcello:'instrument',RFmarimba:'instrument',RFdrums:'instrument drums',synthesizer:'instrument',guitarAmp:'instrument',
  coffeeMaker:'coffee',kettle:'kettle',iceShaver:'ice',nutMill:'nuts',fridge:'fridge',toaster:'toast',fan:'breeze',
  tv:'screen',projector:'screen',planetarium:'planet',RFtelescope:'scope',RFglobe:'globe',RFsailboat:'ship',RFscreen:'folding',RFeasel:'easel',camera:'camera',phone:'phone',clock:'clock',
  RFloom:'yarn',RFwheel:'yarn',sewingMachine:'yarn sewing',RFpottery:'clay',RFvanity:'mirror',
  RFchess:'boardgame',RFshogi:'boardgame',RFdart:'play',RFfoosball:'play',RFbilliards:'play',pinball:'play',gameConsole:'videogame',computer:'computer',
  sawBench:'bench-work',gearBoard:'bench-work',clothesLine:'laundry',bootStand:'boots',washer:'washer',dehumidifier:'dryer',hairDryer:'dryer',iron:'iron',
  hammock:'hammock',RFhammock:'hammock',vineBed:'daybed bed',RFcanopy:'daybed bed',bed:'bed',wall:'wall',wormBin:'compost',sprinkler:'sprinkler',dehydrator:'driedfood',purifier:'purifier',
  shelter:'home',cottage:'house'}
 const byRole={desk:'table ledge',chair:'seat partner',kitchen:'kitchen',shelf:'box ledge',bed:'bed',rack:'laundry',heater:'fire',work:'bench-work',wash:'sink',decor:'ornament',grill:'grill',light:'light'}
 const cache={}
 function tags(p){
  const key=p.type==='custom'?'custom:'+p.role:p.type
  return cache[key]??=new Set((p.type==='custom'?byRole[p.role]||'ornament':words[p.type]||'').split(' ').filter(Boolean))
 }
 const is=(p,tag)=>tag[0]==='='?p.type===tag.slice(1):tags(p).has(tag)
 // How far apart two pieces may stand (metres, edge to edge). Warmth, sound,
 // light and views carry further than an arm.
 const reach={fire:1.6,warm:1.2,light:1.8,music:2.4,chimes:2.4,record:2.4,instrument:1.8,drums:1.8,fountain:2,flower:1.1,bonsai:1.2,field:1.6,glasshouse:1.4,
  screen:2.6,planet:2.2,scope:1.4,easel:1.6,globe:1.2,ship:1.4,folding:1.6,books:1.6,laundry:1.6,bath:1.6,sauna:1.6,breeze:2,swing:1.6,hammock:1.6,wall:.7,house:1,
  logs:1.4,water:1.4,'bench-work':1.4,kitchen:1.6,treasure:1.2,yarn:1.2,clay:1.2,mirror:1.2,wine:1.4,tea:1.3,coffee:1.3,seat:1.1,partner:1.1,play:1.8,boardgame:.7,box:1.2,bed:1.4,
  footrest:.5,footbath:.5,mat:.3,partition:.6,recline:1.2,ledge:.55,table:.75,lowtable:.6,sidetable:.6}
 const far=tag=>reach[tag]??1.2
 // Edge to edge, 0 when the outlines touch or overlap.
 function gap(a,b){
  const [w,d]=L().dimensions(a),[u,v]=L().dimensions(b)
  return Math.hypot(Math.max(0,Math.abs(a.x-b.x)-(w+u)/2),Math.max(0,Math.abs(a.z-b.z)-(d+v)/2))
 }
 function under(p,q){
  const [a,b]=L().dimensions(q)
  return Math.abs(p.x-q.x)<=a/2+.05&&Math.abs(p.z-q.z)<=b/2+.05
 }
 // A wall standing between two pieces keeps them apart, as does a cottage wall
 // or a step in the ground.
 function parted(plan,site,a,b){
  if(L().cabinAt(plan,a.x,a.z)!==L().cabinAt(plan,b.x,b.z))return true
  if(Math.abs(L().support(site,plan,a)-L().support(site,plan,b))>.5)return true
  return plan.some(q=>{
   // A woven screen hides one side from the other, as a wall does (Jan 1).
   if(q.type!=='wall'&&q.type!=='partition'||q===a||q===b)return false
   const [w,d]=L().dimensions(q),x0=q.x-w/2,x1=q.x+w/2,z0=q.z-d/2,z1=q.z+d/2
   let from=0,to=1
   for(const [s,e,lo,hi] of [[a.x,b.x,x0,x1],[a.z,b.z,z0,z1]]){
    const v=e-s
    if(Math.abs(v)<1e-6){if(s<lo||s>hi)return false;continue}
    const p=(lo-s)/v,r=(hi-s)/v
    from=Math.max(from,Math.min(p,r));to=Math.min(to,Math.max(p,r))
   }
   return from<to
  })
 }
 const plan=s=>L().initial(s).map((p,i,a)=>p.type==='bed'&&!p.detached?Object.assign({},p,L().absolute(a,p),{within:true}):p)
 // Everything near one piece (or a spot {x,z}), nearest first.
 function around(s,anchor,all=plan(s)){
  const from=anchor.type?anchor:{type:'stool',r:0,...anchor},out=[]
  for(const p of all){
   if(p===anchor||p.type===from.type&&p.x===from.x&&p.z===from.z)continue
   if(is(p,'cover')||p.type==='canopyBench'&&p!==anchor&&under(from,p)){if(under(from,p))out.push({p,gap:0,over:true});continue}
   if(p.type==='deck'){if(under(from,p))out.push({p,gap:0,deck:true});continue}
   if(p.type==='cottage'){if(under(from,p))out.push({p,gap:0,inside:true});continue}
   if(p.type==='shelter')continue
   const d=gap(from,p)
   if(d>2.7||parted(all,s.site,from,p))continue
   out.push({p,gap:d})
  }
  return out.sort((a,b)=>a.gap-b.gap)
 }
 const find=(near,tag,limit=far(tag))=>near.find(n=>is(n.p,tag)&&(n.over||n.gap<=limit+.001))
 // The pieces answering every tag in `need`, each piece used once; null when
 // one is missing. 'cover' is a roof overhead, 'deck' and 'inside' the floor.
 function match(near,need){
  const used=[]
  for(const word of need){
   const [tag,n]=word.split('*'),limit=n?+n:undefined
   const hit=near.find(q=>!used.includes(q)&&(tag==='deck'?q.deck:tag==='inside'?q.inside:is(q.p,tag)&&(q.over||q.gap<=(limit??far(tag))+.001)))
   if(!hit)return null
   used.push(hit)
  }
  return used
 }
 return {tags,is,words,reach,far,gap,under,parted,plan,around,find,match}
})()
if(typeof module!=='undefined')module.exports=Nearby
