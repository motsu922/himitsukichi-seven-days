const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const Game=require('../game.js'),Field=require('../field.js'),THREE=require('../assets/three.min.js')
const files=['layout','encounters','wonder','wildlife-audio','activity']
const loaded=[],started=[],stopped=[]
const sandbox={
 Game,Field,THREE,document:{hidden:false},muted:false,
 Math:Object.assign(Object.create(Math),{random:()=>0}),
 fetch:async path=>{loaded.push(path);return {arrayBuffer:async()=>path}}
}
const {Encounter,Wonders,WildlifeAudio,FieldActivity}=vm.runInNewContext(
 files.map(f=>fs.readFileSync(require.resolve('../'+f+'.js'),'utf8')).join('\n')+
 ';({Encounter,Wonders,WildlifeAudio,FieldActivity})',sandbox)
const animals=[['japaneseHare','serow'],['wallaby','cassowary'],['mountainHare','reindeer'],['agouti','tapir']]
const birds=['japaneseTit','rainbowLorikeet','siberianJay','blueYellowMacaw']
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(55,1.5,.1,100)
cam.position.set(4,3,5);cam.lookAt(0,1,0)
const w={scene,cam,ground:()=>0,actor:{root:new THREE.Group()},roots:()=>({})}
for(let map=0;map<4;map++){
 const s=Game.start(map,Field.survey(map,210,0)),before=JSON.stringify(s)
 for(const [index,id] of ['rabbit','deer'].entries()){
  const visitor=Encounter(w,s,id,w.ground),root=scene.getObjectByName('encounter-'+id)
  assert.equal(root.userData.species,animals[map][index])
  for(const u of [.13,.27,.5,.82]){
   assert(Number.isFinite(visitor.frame(0,0,.2,u)))
   assert(root.visible)
   assert(Field.shore(map,s.site.x+root.position.x,s.site.z+root.position.z)>0)
   if(root.userData.species==='cassowary')assert(root.position.length()>4)
   const box=new THREE.Box3().setFromObject(root,true),h=box.max.y-box.min.y
   assert(h>.2&&h<2.4&&box.min.y>-.1,root.userData.species+' '+JSON.stringify(box))
  }
  visitor.dispose();visitor.dispose()
  assert.equal(scene.children.length,0)
 }
 const wonders=Wonders(w)
 wonders.frame(s,0,true)
 assert.equal(wonders.frame(s,11,true),'birds')
 wonders.frame(s,14,true)
 const mesh=scene.getObjectByName('wonder-birds')
 assert.equal(mesh.userData.species,birds[map])
 assert(mesh.geometry.drawRange.count>0)
 assert(mesh.geometry.drawRange.count<=mesh.geometry.attributes.position.count)
 assert(mesh.geometry.attributes.position.array.every(Number.isFinite))
 assert.equal(JSON.stringify(s),before)
 s.turn=3;wonders.frame(s,15,true)
 assert.equal(scene.children.length,0)
 assert(!['birds','butterflies'].includes(wonders.frame(s,26,true)))
 wonders.reset()
 const tropical=map===1||map===3
 let shrubs=0,bodyParts=0
 const env={scene,geo:{},blob(){bodyParts++},quad(){shrubs++},rod(){},
  flush(id){const mesh=this.geo[id]=new THREE.Mesh();mesh.name=id;return mesh}}
 const hunt=FieldActivity(env,'hunt',s,{x:0,y:0,z:0,angle:0,faceX:0,faceY:0,faceZ:2.5})
 assert.equal(shrubs>0,tropical)
 assert.equal(bodyParts>0,!tropical)
 const first=Object.values(env.geo)[0]
 if(!tropical)assert.equal(first.userData.species,animals[map][0])
 for(const u of [0,.25,.54,.78,1])assert.equal(hunt.pose(u,u*5).tool,'bow')
 if(!tropical)assert(!first.visible)
 hunt.dispose()
 assert.deepEqual(env.geo,{})
 assert.equal(scene.children.length,0)
}
for(const [x,turn,glow] of [[97,103,true],[97,3,false],[210,103,false]]){
 const s=Game.start(0,Field.survey(0,x,0)),wonders=Wonders(w)
 s.turn=turn
 wonders.frame(s,0,true)
 assert.equal(wonders.frame(s,11,true)==='fireflies',glow)
 wonders.reset()
}

// Record exactly which sound files and synthesized buffers reach the mixer.
const ctx={
 currentTime:0,createGain:()=>({gain:{setTargetAtTime(){}},connect(){},disconnect(){}}),
 decodeAudioData:async path=>path,
 createBuffer:(_,n)=>{const samples=new Float32Array(n);return {getChannelData:()=>samples}},
 createBufferSource:()=>({playbackRate:{},connect(){},disconnect(){},
  start(){started.push(this.buffer)},stop(){stopped.push(this.buffer);this.onended()}})
}
async function audio(){
 const sound=WildlifeAudio(ctx),calls=new Set()
 for(const map of [0,1,2,3]){
  const s=Game.start(map)
  loaded.length=started.length=0
  sound(s,40);await new Promise(setImmediate)
  ctx.currentTime+=5;sound(s,40)
  assert.equal(started.length,1)
  if(!map)assert.equal(started[0],'assets/uguisu.wav')
  else{
   assert.deepEqual(loaded,[])
   const samples=started[0].getChannelData(0)
   assert(samples.every(v=>Number.isFinite(v)&&Math.abs(v)<1))
   assert(samples.some(v=>Math.abs(v)>.1))
   calls.add(samples.find(v=>Math.abs(v)>.1))
  }
  s.turn=3;sound(s,40);await new Promise(setImmediate)
  ctx.currentTime+=8;sound(s,40)
  assert(stopped.includes(started[0]))
  assert.equal(started.length,map===1||map===3?2:1)
  if(map)assert.deepEqual(loaded,[])
 }
 assert.equal(calls.size,3)
 const rainy=Game.start(0);rainy.turn=5
 assert(Game.weather(rainy).rain)
 started.length=0;sound(rainy,0);ctx.currentTime+=10;sound(rainy,0)
 assert.deepEqual(started,[])
 sandbox.muted=true;sound(Game.start(0),40)
 assert.equal(stopped.length,6)
 console.log('Eight animals, four flocks, hunting trails, weather and audio by region passed')
}
audio().catch(e=>{console.error(e);process.exitCode=1})
