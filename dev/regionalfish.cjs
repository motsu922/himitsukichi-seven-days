const assert=require('node:assert/strict')
const FishBook=require('../fish.js')
const {catalog}=FishBook
const anchors=[
 ['白神山地','yamame','iwana','ayu','sakura'],
 ['ケアンズ','pikey','mangrove','barra','giant'],
 ['イナリ湖','perch','pohjasiika','grayling','arctic'],
 ['ネグロ川','jaraqui','piranha','pirarucu','blackAro']
]
assert.equal(catalog.length,60)
for(const field of ['name','id'])assert.equal(new Set(catalog.map(f=>f[field])).size,60)
for(const [map,[region,...ids]] of anchors.entries()){
 const local=catalog.filter(f=>f.map===map)
 assert.equal(local.length,15)
 for(const id of ids)assert(local.some(f=>f.id===id),region+' missing '+id)
 for(let r=0;r<5;r++){
  const tier=local.filter(f=>f.rarity===r)
  assert.equal(tier.length,3)
  assert.equal(tier.reduce((sum,f)=>sum+f.weight,0),100)
 }
 for(const f of local){
  assert(f.habitat&&f.weight>0&&f.max>f.min)
  const badge=FishBook.badge({lastFishId:f.id,lastFish:f.max})
  assert(badge.includes(f.name))
  assert(!/undefined|NaN|ry="-/.test(badge))
 }
}

// Every original ID remains readable, with historical lengths unaltered.
const old=('ugui ayu oikawa yamame satsuki iwashi aji kasago madai giant wakasagi rainbow amemasu dolly itou '+
 'kawamutsu ginbuna koi amago unagi kisu saba mebaru ishidai buri fukudojo ezougui himemasu karafuto sakura '+
 'tamoroko yoshinobori kamatsuka namazu gigi bora kamasu tachiuo hirame mahi motsugo kajika brown sake lake').split(' ')
const records=Object.fromEntries(old.map(id=>[id,{count:4,best:60}]))
const state={fishBook:records,bestFish:140,turn:0,map:3,lastFishId:'itou',lastFish:60,bag:[]}
for(const id of old)assert(FishBook.badge({...state,lastFishId:id}).includes('60 cm'))
assert(FishBook.badge(state).includes('イトウ'))
const before=structuredClone(records)
FishBook.catchFish(state,5)
for(const id of old)assert.deepEqual(records[id],before[id])
assert.equal(Object.values(records).reduce((n,r)=>n+r.count,0),185)
assert.equal(state.bestFish,Math.max(140,state.lastFish))

// Exercise the real guide navigation without loading the WebGL renderer.
const list={querySelectorAll:()=>[],querySelector:()=>({offsetTop:0,offsetHeight:1}),clientHeight:5}
const focus={}
const dialog={setAttribute(){},querySelectorAll:()=>[],showModal(){},querySelector:sel=>sel==='.fishList'?list:focus}
global.document={body:{append(){}},createElement:()=>dialog,getElementById:()=>null}
global.icon=()=>''
global.s=state
const click=dataset=>dialog.onclick({target:{closest:()=>({dataset})}})
const visible=()=>Array.from(list.innerHTML.matchAll(/data-species="([^"]+)"/g),match=>match[1])
const snapshot=JSON.stringify(state)
for(const [map,[region]] of anchors.entries()){
 state.map=map
 FishBook.open()
 assert.deepEqual(visible(),catalog.filter(f=>f.map===map).map(f=>f.id))
 assert(focus.innerHTML.includes(region))
 assert(!/NaN|undefined/.test(list.innerHTML+focus.innerHTML))
}
click({water:'0'})
assert.equal(new Set(visible()).size,60)
assert(!visible().includes('itou'))
click({water:'5'})
assert.deepEqual(visible().sort(),Object.keys(records).sort())
click({species:'itou'})
assert.match(focus.innerHTML,/以前の釣果.*イトウ/s)
assert.match(focus.innerHTML,/4 匹　最大 60 cm/)
assert(!focus.innerHTML.includes('%'))
assert.equal(JSON.stringify(state),snapshot)
console.log('Four local catch pools, 60 drawings, old records and guide filters passed')
