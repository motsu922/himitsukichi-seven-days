'use strict'
// Swap saves on one actor, including after props have already been cached.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const T=require('../assets/three.min.js'),Game=require('../game.js'),Field=require('../field.js')
const Layout=require('../layout.js'),Nearby=require('../nearby.js')
const files=['camper','hiking','moment-view','lounge-props','lounge','cellar-action','sleep','activity']
const source=files.map(f=>fs.readFileSync(require.resolve('../'+f+'.js'),'utf8')).join('\n')
const canvas={beginPath(){},lineTo(){},moveTo(){},stroke(){},fillRect(){},
 createRadialGradient:()=>({addColorStop(){}})}
const context={THREE:T,Game,Layout,Nearby,CampScore:require('../camp-score.js'),
 Stones:require('../stones.js'),Combos:require('../combos.js'),Hobby:require('../hobby.js'),
 Math:Object.assign(Object.create(Math),{random:()=>.42}),Memories:{jobs:()=>[{name:'Tea'}]},
 Cellar:{name:k=>k},CampMealFinish:()=>({vapour:()=>new T.Texture()}),
 document:{body:{classList:{contains:()=>false}},createElement:()=>({getContext:()=>canvas})}}
const {Camper,Hiking,CampMoment,LoungeProps,Lounge,CellarAction,CampSleep,FieldActivity}=vm.runInNewContext(
 source+'\n;({Camper,Hiking,CampMoment,LoungeProps,Lounge,CellarAction,CampSleep,FieldActivity})',context)
const actor=Camper(),scene=new T.Scene(),w={actor,scene,geo:{},roots:()=>({}),
 box(){},rod(){},blob(){},quad(){},flush(id){return this.geo[id]=new T.Mesh(new T.BufferGeometry())}}
scene.add(actor.root)
const equipped={wallet:{gear:['poles','mug','mat','down']},bag:[]},empty={bag:[]}
const props=w.lounge=LoungeProps(actor)
for(const s of [empty,equipped,empty,equipped]){
 const owns=s===equipped,pose={step:1.7,walk:1}
 Hiking.fit(pose,(x,z)=>.54*z,Layout.radius+4,0,0,s)
 actor.pose(1,pose)
 const stick=actor.root.getObjectByName('WalkingStick')
 assert(stick.visible)
 assert.equal(!!stick.getObjectByName('CarbonPole')?.visible,owns)
 assert.equal(stick.children.some(c=>c.visible&&c.name!=='CarbonPole'),!owns)
 assert.deepEqual(stick.position.toArray(),Array.from(pose.hike.pole.tip))
 const q=CampMoment(0,{},s).pose(.21,1)
 assert.equal(q.tool,owns?'titaniumMug':'cup')
 actor.pose(1,q)
 assert(!stick.visible)
 actor.pose(1,{})
 props.frame([{name:'mug',hand:1,steam:1}],1,1,{color:'#01aaff',hot:true,titanium:owns},{})
 assert.equal(!!props.group.getObjectByName('lounge-titaniumMug')?.visible,owns)
 props.hide()
 for(const dining of [false,true]){
  const act=CellarAction(w,s,{i:'coffeeBrew',dining})
  actor.pose(1,act.pose(.64,1))
  const root=actor.root.getObjectByName('Cellar-coffeeBrew')
  const mug=root.getObjectByName('TitaniumMug')
  assert.equal(!!mug,owns)
  if(mug){
   const geometry=mug.children[0].geometry
   assert.equal(geometry,props.group.getObjectByName('TitaniumMug').children[0].geometry)
   assert(geometry.attributes.position.array.every(Number.isFinite))
   geometry.addEventListener('dispose',()=>assert.fail('disposed shared mug'))
  }
  act.dispose()
  assert(!actor.root.getObjectByName('Cellar-coffeeBrew'))
 }
 const wine=CellarAction(w,s,{i:'wineDrink',dining:true})
 assert(!actor.root.getObjectByName('Cellar-wineDrink').getObjectByName('TitaniumMug'))
 wine.dispose()
}
// Check the rim against the coffee filter and the handle against the grip.
const bounds=new T.Box3().setFromObject(actor.titaniumMug())
assert(bounds.max.x>.10&&bounds.max.y>=.12&&bounds.max.y<=.121&&bounds.min.y===0)
for(const gear of [[],['mat'],['down'],['mat','down']]){
 const act=CampSleep(w,{wallet:{gear},bag:[]},{bed:{x:1,z:2,type:'ground',r:0},
  x:0,y:0,z:0,angle:0,ground:(x,z)=>.1*z})
 const q=act.pose(.4,21),lift=gear.includes('mat')?.087:0
 actor.pose(1,q)
 assert(Math.abs(q.slumber.y-.21-lift*Math.cos(q.slumber.slope))<1e-6)
 assert(Math.abs(q.slumber.z-2-lift*Math.sin(q.slumber.slope))<1e-6)
 assert.equal(!!w.geo.bedCover?.visible,gear.includes('down'))
 assert.equal(!!w.geo.sleepMat?.visible,gear.includes('mat'))
 if(w.geo.bedCover)assert(Math.abs(w.geo.bedCover.rotation.x-q.slumber.breath*.011)<.0001)
 act.pose(1,1)
 assert(!w.geo.bedCover?.visible&&!w.geo.sleepMat?.visible)
 act.dispose()
 assert(!w.geo.bedCover&&!w.geo.sleepMat&&!scene.getObjectByName('nightRest'))
}
// Morning tea must not roll a cold drink from the ordinary rest menu.
const s=Game.start(0,Field.survey(0,210,0))
s.pit=null;s.wallet={gear:['mug']}
for(const seat of [null,{type:'campChair',x:0,z:4,r:0}]){
 s.layout=seat?[seat]:[]
 const ground=(x,z)=>Layout.support(s.site,Nearby.plan(s),{type:'stool',x,z,r:0})
 const game=Lounge.activity(w,s,{x:0,z:4,y:0,angle:0,seat,ground},'moment',0)
 assert(game.stay.drink.titanium&&game.stay.drink.kind==='herb')
 const mug=props.group.getObjectByName('lounge-titaniumMug')
 for(const u of [.22,.37,.67,.85]){
  actor.pose(5,game.pose(u,5))
  assert(mug.visible)
 }
 game.dispose()
 assert(!mug.visible)
}
// The kettle sits on the grate and steam escapes the spout, not the lid.
for(const owns of [false,true,false]){
 const s=Game.start(0)
 if(owns)s.wallet={gear:['bottle','kettle']}
 const stop={x:0,y:1,z:0,angle:0,faceX:0,faceY:1,faceZ:1,hearth:true,hearthY:1}
 const drink=FieldActivity(w,'drink',s,stop)
 actor.pose(1,drink.pose(.44,1))
 assert.equal(!!actor.root.getObjectByName('VacuumFlask')?.visible,owns)
 drink.dispose()
 const boil=FieldActivity(w,'boil',s,stop)
 const pose=boil.pose(.7,1)
 assert.equal(pose.tool==='spoon',!owns)
 let steam
 scene.traverse(o=>{if(o.isPoints&&o.visible)steam=o})
 assert(steam)
 assert.equal(steam.position.x,owns?.331:0)
 boil.dispose()
 assert(!scene.children.includes(steam.parent))
}
console.log('YP gear: pole contact, tea, coffee, wine, slope sleep and cleanup passed')
