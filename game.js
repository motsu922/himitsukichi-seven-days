const Game=(()=>{
const items=[
 ['コンロ','薪を使わず、雨でも温かい料理が作れる。'],
 ['寝袋','夜の体感温度を最大10℃上げ、睡眠時に体力をさらに8回復。'],
 ['防水シート','雨よけが50ポイント上がり、屋根の材料も節約できる。'],
 ['手斧','木材集めで手に入る木材が毎回3本増える。'],
 ['缶詰','保存食を4缶持ち込める。調理にも使える。'],
 ['ランタン','夜の暗さによるストレスを防ぎ、毎晩ストレスを6軽減。'],
 ['救急箱','時間を進めず体力を40回復。2回使える。'],
 ['釣り竿','釣りで手に入る魚が毎回2匹増える。'],
 ['麦わら帽子','暑い日の外作業で体感温度を最大8℃下げる。']
]
const maps=[
 ['渓流の森','初級','水と緑が豊かな、穏やかな森。',21, ['木の実の茂み','森の沢','渓流','獣道'],[0,0,1,1,1,2,2,1,0,0,3,1,2,2,4,2,1,0,0,1,3,4,2,1,0,1,0,0]],
 ['南の浜辺','中級','照りつける日差しと、突然のスコール。',32,['ヤシの林','海辺の畑跡','岩礁','島の草原'],[0,0,0,1,0,0,2,2,1,3,0,0,0,0,2,4,2,0,0,1,3,4,4,1,0,0,1,1]],
 ['雪の山麓','上級','厳しい冷え込みと、夜の吹雪。',3,['雪の低木林','湧き水のそば','氷の湖','雪原の獣道'],[0,1,1,1,0,0,3,2,2,1,0,1,1,3,2,4,2,0,1,1,3,2,4,2,1,0,0,1]]
]
const foods=['木の実','香草','いも','きのこ','魚','肉','缶詰']
const recipes=[ // name, ingredients, hunger gain, stress relief, heated
 ['木の実のサラダ',{0:1,1:1},30,7,0],
 ['焼きいも',{2:1},30,3,1],
 ['魚の塩焼き',{4:1},35,5,1],
 ['きのこスープ',{3:1,1:1},34,10,1],
 ['肉の串焼き',{5:1},39,4,1],
 ['魚といものスープ',{4:1,2:1},58,12,1],
 ['山の幸のシチュー',{5:1,2:1,3:1},78,20,1],
 ['ハーブ焼き',{5:1,1:1},56,12,1],
 ['木の実のいも団子',{0:2,2:1},55,15,1],
 ['魚のきのこ蒸し',{4:1,3:1},57,14,1],
 ['缶詰の煮込み',{6:1,2:1},62,12,1],
 ['そのまま缶詰',{6:1},36,1,0],
 ['木の実ひとつかみ',{0:1},16,0,0]
]
const builds=[
 ['防水屋根',4,'雨よけ＋65。荒天でも調理しやすくなる。'],
 ['丸太の防風壁',5,'風よけ＋70。冷たい風を遮る。'],
 ['断熱床',5,'寒い時の体感温度が最大9℃上がる。'],
 ['日よけ',4,'暑い時の体感温度が最大10℃下がる。'],
 ['ふかふかベッド',4,'睡眠時の体力回復＋10、ストレス−8。'],
 ['飾りライト',3,'基地で過ごすたびにストレス−5。']
]
const clamp=(n,l=0,h=100)=>Math.max(l,Math.min(n,h))
const periods=['朝','昼','夕方','夜']
const gear=[
 [3,1,1,'石の手斧','手頃な石を枝に固定。木材の採取量＋3本。'],
 [7,2,0,'手製の釣り竿','しなる枝と植物の繊維を使い、釣果＋2匹。'],
 [1,3,0,'樹皮と葉の寝具','夜の寒さを和らげ、睡眠時の回復＋8。'],
 [8,1,0,'樹皮のつば広帽','屋外の暑さを軽減。']
]
function start(map,site=null){
 return {map,bag:[],gearStones:[],site,bare:true,damp:0,embers:0,bamboo:0,pipe:null,water:0,raw:0,hydration:95,washed:false,fetched:false,turn:0,wood:0,stone:0,stones:[],serial:1,wet:0,fresh:{4:[],5:[]},food:[0,0,0,0,0,0,0],hp:100,full:78,stress:10,meds:0,built:[],meals:[],ate:false,heat:false,goal:null,log:['まずは素材集め。木と石を集め、食料と水を確保しよう。'],end:''}
}
function weather(s,t=s.turn){
 const m=maps[s.map],w=m[5][Math.min(t,27)],snow=s.map===2
 return {w,name:['晴れ','くもり',snow?'雪':'雨','強風',snow?'吹雪':'嵐'][w],temp:m[3]+(s.site?.temp||0)+[0,5,-2,-7][t%4]-[0,2,4,3,6][w],wind:Math.max(0,[1,3,5,11,14][w]+(s.site?.wind||0)),rain:w===4?100:w===2?70:0}
}
function protect(s){
 const home=s.layout?.find(p=>p.type==='shelter')||{x:s.site?.loft ? .75 : 0,z:-.75}
 const cover=new Set(),walls=new Set()
 for(const b of s.pieces||[]){
  const x=b.x-home.x,z=b.z-home.z
  if(Math.abs(x)>4||Math.abs(z)>4)continue
  if(b.k==='floor'&&b.y>1.9&&b.y<5.5)cover.add(Math.round(b.x)+','+Math.round(b.z))
  if(b.k==='bamboo'&&b.y>0&&b.y<3)walls.add(Math.round(b.x)+','+Math.round(b.z))
 }
 const roof=!s.bare||s.built.includes(0)
 return [Math.min(100,(roof?20:0)+65*s.built.includes(0)+50*(roof&&s.bag.includes(2))+Math.min(48,cover.size*4)),Math.min(100,(roof?15:0)+70*s.built.includes(1)+Math.min(48,walls.size*8))]
}
function climate(s,out=false){
 const a=weather(s),[r,v]=out?[0,0]:protect(s),rain=(a.rain?a.rain+(s.site?.wet||0):0)*(1-r/100),wind=a.wind*(1-v/100)
 let t=Math.round(a.temp-rain*.08-wind*.55-s.wet*.078)
 if(t<20)t=Math.min(20,t+(!out&&s.built.includes(2)?9:0)+(!out&&s.heat?12:0)+(!out&&s.turn%4===3&&s.bag.includes(1)?10:0))
 if(t>24)t=Math.max(24,t+(out?(s.bag.includes(8)?-8:0):(s.built.includes(3)?-10:0)))
 return {t,rain,wind,cold:clamp((14-t)*3),hot:clamp((t-27)*5)}
}
const near=(s,i)=>s.site?.dist[i]<=180?1:0
const far=(s,i)=>s.site?.dist[i]>450
function sources(s){
 let a=[{0:3,1:2},{2:3,3:2},{4:1+2*s.bag.includes(7)},{5:2}]
 if(s.map===1){a[0][0]++;a[2][4]++;a[1][3]--}
 if(s.map===2){a[0][0]--;a[1][2]--;a[3][5]++}
 a.forEach((src,i)=>src[Object.keys(src)[0]]+=near(s,i+2))
 return a
}
const cost=(s,i)=>builds[i][1]-(i===0&&s.bag.includes(2)?2:0)-(equipped(s,'work')?1:0)
const roles={
 desk:['机','食事のストレスを3軽減。椅子と一緒なら6軽減。'],
 chair:['椅子','休憩時の体力回復が8増える。'],
 kitchen:['キッチン','雨でも調理でき、温かい料理の満腹度が8増える。'],
 shelf:['棚','新しく採った魚と肉の保存期限が2行動延びる。'],
 bed:['寝台','眠ると体力をさらに8回復する。'],
 rack:['物干し','基地で過ごすたびに濡れがさらに25減る。'],
 heater:['暖炉','火を強めるための木材が2本から1本になる。'],
 work:['作業台','基地づくりの各設備に必要な木材が1本減る。'],
 wash:['洗面台','朝起きたときにストレスがさらに8減る。'],
 decor:['飾り','見た目を楽しむ自由な作品。']
}
const equipped=(s,role)=>!!s.layout?.some(p=>p.type==='custom'&&p.role===role)
function hazard(s,t=s.turn){
 const w=weather(s,t),prev=weather(s,Math.max(0,t-1))
 const river=s.map!==1&&(w.w===4||prev.w===4||w.rain&&prev.rain)
 const wetBank=river&&!s.site?.pond&&s.site?.d<62
 return {river:!!river,wetBank:!!wetBank,gale:w.w===3||w.w===4}
}
function hearth(s){
 const damp=s.damp||0,c=climate(s),wind=c.wind>7?1:0,wet=damp>=55?1:0
 const cost=(equipped(s,'heater')?1:2)+wet+wind-(s.embers?1:0)
 const reason=s.heat?'燃焼中':hazard(s).gale?'強風で火気休止':c.rain>65?'雨が強い':s.bare&&!s.pit&&s.stone<2?'自然石不足':s.wood<Math.max(1,cost)?'木材不足':''
 return {damp,wet,wind,cost:Math.max(1,cost),reason}
}
function firewood(s){return s.bag.includes(0)||s.heat?0:(s.damp||0)>=55?2:1}
function dish(s,i){
 const [,needs,,,hot]=recipes[i],fuel=hot?firewood(s):0
 const liquid=[3,5,6,10].includes(i)?1:0
 const missing=Object.keys(needs).filter(k=>s.food[k]<needs[k])
 const repeats=s.meals.slice(-3).filter(m=>m===i).length
 const stress=(repeats?repeats*13:-recipes[i][3])-(equipped(s,'desk')?(equipped(s,'chair')?6:3):0)
 const gain=recipes[i][2]+(hot&&equipped(s,'kitchen')?8:0)
 let err=missing.length?'食材不足':liquid>s.water?'飲み水不足':fuel&&hazard(s).gale?'強風で火気休止':fuel&&s.wood<fuel?'木材不足':fuel&&!equipped(s,'kitchen')&&climate(s).rain>65?'雨で火がつかない':s.ate?'食事済み':''
 return {liquid,fuel,missing,stress,err,gain}
}
function pipePlan(s,i,wind=false){
 const distance=waterDist(s,i),head=s.site?.h||5
 const stages=Math.max(1,Math.ceil(head/22))
 return {i,wind,distance,head,stages,bamboo:Math.ceil(distance/60),wood:2+stages+(wind?1:0),stone:1+stages}
}
function flow(s){
 if(!s.pipe||s.pipe.i===0&&hazard(s).river)return 0
 const w=weather(s)
 return s.pipe.wind?(w.wind<2?0:w.wind<6?1:2):(w.rain?3:2)
}
function waterDist(s,i){return i===0&&s.map===1?Infinity:s.site?.water?.[i]??(i?260:75)}
function say(s,msg){s.log.unshift(msg);s.log.length=Math.min(s.log.length,60)}
function act(s,op,i){
 if(s.end)return false
 const night=s.turn%4===3,beforeHydration=s.hydration
 const out=['wood','stone','mixed','get','fetch','bamboo'].includes(op)
 const trip=op==='bamboo'?far(s,0):op==='fetch'?waterDist(s,i)>450:op==='get'?far(s,i+2):op==='wood'?far(s,0):op==='stone'?far(s,1):op==='mixed'&&(far(s,0)||far(s,1))
 const c=climate(s,out),h=s.hp,f=s.full,b=s.stress,originalWood=s.wood
 let msg=''
 switch(op){
 case 'tidy':
   if(!s.scraps)return false
   s.scraps=0
   say(s,'食べ残しを密閉し、寝床から離れた保管場所に片付けた。')
   return true
 case 'gear':{
   const spec=gear.find(g=>g[0]===i)
   if(!spec||s.bag.includes(i)||s.wood<spec[1]||s.stone<spec[2])return false
   s.wood-=spec[1];s.gearStones??=[];s.gearStones.push(...s.stones.splice(0,spec[2]));s.stone=s.stones.length
   s.bag.push(i);say(s,spec[3]+'を作った。'+spec[4]);return true
 }
 case 'cook':{
   let d=dish(s,i),[name,needs]=recipes[i]
   if(d.err)return false
   for(let k in needs){s.food[k]-=needs[k];if(s.fresh[k])s.fresh[k].splice(0,needs[k])}
   if(recipes[i][4]&&s.bag.includes(0))s.usedStove=true
   s.water-=d.liquid;s.wood-=d.fuel;s.meals.push(i);s.ate=true;s.scraps=(s.scraps||0)+1
   s.full=clamp(f+d.gain);s.stress=clamp(b+d.stress)
   if(s.goal===i)s.goal=null
   say(s,name+'　満腹＋'+(s.full-f)+' / '+(d.stress>0?'食べ飽き！ ':'')+'ストレス'+sign(s.stress-b))
   return true
 }
 case 'bamboo':{
   if(night)return false
   const n=6+near(s,0)+(s.bag.includes(3)?3:0)
   s.bamboo+=n;s.stress+=4;msg='竹材＋'+n;break
 }
 case 'pipe':{
   if(night||s.pipe||![0,1,2].includes(i))return false
   const plan=pipePlan(s,i===2?1:0,i!==0)
   if(s.bamboo<plan.bamboo||s.wood<plan.wood||s.stone<plan.stone)return false
   s.bamboo-=plan.bamboo;s.wood-=plan.wood;s.stone-=plan.stone
   plan.stones=s.stones.splice(0,plan.stone)
   s.pipe=plan;s.stress+=4;msg=(plan.wind?'風車':'水車')+'と竹の水路が完成';break
 }
 case 'unpipe':
   if(!s.pipe)return false
   for(const k of ['bamboo','wood','stone'])s[k]+=s.pipe[k]
   s.stones.push(...s.pipe.stones);s.pipe=null;say(s,'水路を撤去し、材料を回収した。');return true
 case 'rinse':
   if(s.washed||!s.raw||!s.stress)return false
   s.raw--;s.washed=true;s.stress=clamp(s.stress-4)
   say(s,'道具を水洗いした。ストレス'+sign(s.stress-b));return true
 case 'fetch':{
   const d=waterDist(s,i)
   if(night||i===0&&hazard(s).river||!Number.isFinite(d)||s.fetched||s.raw>=10)return false
   const amount=Math.min(10-s.raw,d<=100?8:d<=300?7:6)
   s.raw+=amount;s.fetched=true;msg=(i?'池':'川')+'の水＋'+amount+'L'
   if(d<=100){if(s.heat||s.embers){s.heat=false;s.embers=0;s.putOut=true;msg+='・外出前に消火'}say(s,msg);return true}
   s.stress+=3;break
 }
 case 'boil':{
   const fuel=firewood(s)
   if(!s.raw||s.water>=10||s.wood<fuel||fuel&&hazard(s).gale||fuel&&!equipped(s,'kitchen')&&c.rain>65)return false
   const n=Math.min(s.raw,10-s.water,6)
   if(s.bag.includes(0))s.usedStove=true
   s.wood-=fuel;s.raw-=n;s.water+=n;say(s,'水を煮沸した。飲み水＋'+n+'L');return true
 }
 case 'drink':
   if(!s.water||s.hydration>=100)return false
   s.water--;s.hydration=clamp(s.hydration+38);say(s,'水を飲んだ。水分＋'+(s.hydration-beforeHydration));return true
 case 'wash':
   if(s.washed||!s.water||!s.stress)return false
   s.water--;s.washed=true;s.stress=clamp(s.stress-(equipped(s,'wash')?13:5))
   say(s,'顔を洗った。ストレス'+sign(s.stress-b));return true
 case 'med':
   if(!s.meds||s.hp===100)return false
   s.meds--;s.hp=clamp(h+40);say(s,'救急箱で体力＋'+(s.hp-h));return true
 case 'heat':{
   const pit=hearth(s)
   if(pit.reason)return false
   if(s.bare&&!s.pit){s.pit=s.stones.splice(0,2);s.stone=s.stones.length}
   s.wood-=pit.cost;s.heat=true;s.wet=clamp(s.wet-55);s.damp=clamp(pit.damp-25)
   say(s,'薪をくべた。衣類と薪が乾き、次の行動まで暖房・調理が可能。');return true
 }
 case 'kindle':
   if(!s.wood||s.split||!s.damp)return false
   s.split=true;s.damp=clamp(s.damp-(s.bag.includes(3)?45:25));say(s,'薪を割って乾いた芯を取り出した。湿り '+s.damp+'%');return true
 case 'outFire':
   if(!(s.heat||s.embers))return false
   s.heat=false;s.embers=0;s.putOut=true;say(s,'火を消した。');return true
 case 'ladder':
   if(!s.site?.loft||s.ladder||s.wood<2)return false
   s.ladder=true;s.wood-=2;say(s,'岩に登るはしごを掛けた。');return true
 case 'sleep':
   if(!night)return false
   if(s.bag.includes(1))s.usedBed=true
   msg='眠った';s.hp+=8+8*equipped(s,'bed')+8*s.bag.includes(1)+10*s.built.includes(4)
   s.stress+=s.bag.includes(5)?-6:5;s.stress-=8*s.built.includes(4)+8*equipped(s,'wash');break
 case 'rest':
   if(night)return false
   msg='基地で休憩';s.hp+=16+(equipped(s,'chair')?8:0);s.stress-=26;break
 case 'build':
   if(night||s.built.includes(i)||s.wood<cost(s,i)||s.bare&&i!==0&&!s.built.includes(0))return false
   s.wood-=cost(s,i);s.built.push(i);msg=builds[i][0]+'が完成';s.stress+=4;break
 case 'get':
   if(night||i===2&&hazard(s).river)return false
   const src=sources(s)[i]
   for(let k in src){
    s.food[k]+=src[k]
    if(s.fresh[k])for(let j=0;j<src[k];j++)s.fresh[k].push(s.turn+1+[5,3,8][s.map]+(equipped(s,'shelf')?2:0))
   }
   msg=maps[s.map][4][i]+'で'+Object.keys(src).map(k=>foods[k]+'＋'+src[k]).join('、')
   s.stress+=i===3?8:4;break
 case 'stone':case 'mixed':{
   if(night)return false
   const rock=(op==='stone'?5:3)+near(s,1),lumber=op==='mixed'?3+3*s.bag.includes(3)+near(s,0):0
   for(let j=0;j<rock;j++)s.stones.push(s.serial++);s.stone=s.stones.length;s.wood+=lumber
   msg=(lumber?'木材＋'+lumber+'、':'')+'石材＋'+rock;s.stress+=6;break
 }
 case 'wood':
   if(night)return false
   let n=5+near(s,0)+3*s.bag.includes(3);s.wood+=n;msg='木材＋'+n;s.stress+=6;break
 default:return false
 }
 if(night&&s.scraps){s.stress+=12;msg+='・食べ残しのにおいで動物が接近';s.scraps=0}
 if(hazard(s).wetBank){s.wet=clamp(s.wet+20);s.stress+=5;msg+='・増水で地面が濡れた'}
 const extinguish=out||night||hazard(s,s.turn+1).gale
 if(extinguish&&(s.heat||s.embers)){s.putOut=true;msg+='・消火済み'}
 const exposure=(c.cold+c.hot)/100
 s.hydration=clamp(s.hydration-(out?10:7)-Math.round(c.hot*.12))
 if(s.hydration<=45&&s.water>0){s.water--;s.hydration+=38;msg+='・給水−1L'}
 if(s.hydration<20){s.hp-=s.hydration===0?20:8;s.stress+=7}
 if(trip){s.stress+=4;msg+='（遠出）'}
 s.full=clamp(f-(trip?4:0)-(night?17:out?16:op==='rest'?9:13))
 s.stress=clamp(s.stress+Math.round(exposure*12+c.rain*.09+Math.max(0,c.wind-5)*.8)+(s.full<20?8:0)-(!out&&s.built.includes(5)?5:0))
 s.hp=clamp(s.hp-Math.round(exposure*16+c.rain*.055)-(s.full===0?26:s.full<15?9:0)-(s.stress>=85?14:s.stress>=65?6:0))
 s.wet=clamp(s.wet-(!out&&equipped(s,'rack')?25:0)+Math.round(c.rain*(s.map===2?.24:.48))-(s.heat&&!out?45:0)-(c.rain<18?(out?10:night?30:19):0))
 if(s.pipe){const n=Math.min(10-s.raw,flow(s));s.raw+=n;if(n)msg+='・取水＋'+n+'L'}
 if(s.bare){
  const shelter=climate(s),gain=Math.max(0,s.wood-originalWood)
  let damp=s.damp||0
  if(gain)damp=(originalWood*damp+gain*(weather(s).rain?82:18))/s.wood
  s.damp=s.wood?clamp(Math.round(damp+(shelter.rain>30?shelter.rain*.55:-12)-(s.heat?35:0)-(equipped(s,'rack')?15:0))):0
  if(s.heat&&!extinguish&&shelter.wind<8&&shelter.rain<40)s.embers=1
  else s.embers=0
  s.split=false
 }
 s.turn++;s.washed=s.fetched=false;s.ate=false;s.heat=false
 let spoil=[]
 for(const k in s.fresh){
   const q=s.fresh[k],l=q.length
   while(q.length&&q[0]<=s.turn)q.shift()
   if(l!==q.length){s.food[k]-=l-q.length;spoil.push(foods[k]+'×'+(l-q.length))}
 }
 if(spoil.length)msg+='（傷んだ'+spoil.join('・')+'を廃棄）'
 say(s,msg+'　体力'+sign(s.hp-h)+' / 満腹'+sign(s.full-f)+' / ストレス'+sign(s.stress-b))
 if(s.hp<=0)s.end='lost'
 else if(s.turn===28)s.end='won'
 return true
}
function sign(n){return (n>0?'＋':n<0?'−':'±')+Math.abs(n)}
return {hazard,gear,hearth,firewood,flow,pipePlan,waterDist,near,far,roles,equipped,items,maps,foods,recipes,builds,periods,start,weather,protect,climate,sources,cost,dish,act,sign}
})()
if(typeof module!=='undefined')module.exports=Game
