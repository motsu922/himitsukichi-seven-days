// A roadside find belongs to one committed excursion, never its preview,
// individual path segments, extra turns of the camera, or the playback speed.
const Vines=(()=>{
 const trips=new Set(['wood','stone','mixed','get','forage','worms','fetch','bamboo','drift'])
 function find(before,after,op,i,local=false,roll=Math.random){
  if(op==='quick')op=Game.shortJobs[i]?.[0]
  if(local||!trips.has(op)||!before.site||after.end||before.turn%4===3||Skills.raining(before))return 0
  if(roll()>=.08)return 0
  const n=1+Math.floor(roll()*3)
  after.vine=(after.vine||0)+n
  after.log.unshift('道ばたの蔦を採った　＋'+n+'束')
  after.log.length=Math.min(after.log.length,60)
  return n
 }
 // A short stop beside the path. No navigation to another map or second
 // resource grant. Returning to the original leg also restores its cargo.
 function stop(w,x,z,y,angle,n,hat){
  const T=THREE,group=new T.Group(),leaves=new T.SphereGeometry(1,7,5)
  const bark=new T.MeshStandardMaterial({color:0x857238,roughness:1})
  const greens=[0x588938,0x96b64d,0x789948].map(color=>new T.MeshStandardMaterial({color,roughness:.8}))
  const pts=[],line=new T.Group()
  for(let j=0;j<=80;j++){
   const t=j/80,a=t*16.3
   const p=new T.Vector3(.17*Math.sin(a),.04+.56*t,.09*Math.cos(a))
   pts.push(p)
   if(j%5)continue
   const leaf=new T.Mesh(leaves,greens[j%3]),side=j%2?1:-1
   leaf.position.copy(p);leaf.position.x+=.058*side
   leaf.scale.set(.10,.016,.054);leaf.rotation.set(.3,a,.5*side)
   line.add(leaf)
  }
  const stem=new T.TubeGeometry(new T.CatmullRomCurve3(pts),68,.014,6,false)
  line.add(new T.Mesh(stem,bark))
  group.position.set(x,y,z);group.rotation.y=angle;group.add(line);w.scene.add(group)
  const item={kind:'forage',x,z,y,angle,hat,fungus:{name:'蔦'}}
  const smooth=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)}
  item.activity={
   pose(t){
    const bend=smooth(t*3)*smooth((1-t)*3.6),lift=smooth((t-.47)*3.2)
    line.position.set(-.12,.45*lift,.54-.21*lift)
    line.scale.setScalar(1-lift*.45)
    line.visible=t<.87
    if(t>.58)item.receipt='蔦を発見　＋'+n+'束'
    return {hat,bendDown:.84*bend,lean:.28*bend,focus:.4*bend,
     rightHand:[-.12,.43+.35*lift,.55-.18*lift,bend],leftHand:[.15,.44+.28*lift,.46-.15*lift,bend]}
   },
   dispose(){
    group.removeFromParent()
    for(const m of [stem,leaves,bark,...greens])m.dispose()
   }
  }
  item.activity.pose(0)
  return item
 }
 return {find,stop}
})()
if(typeof module!=='undefined')module.exports=Vines
