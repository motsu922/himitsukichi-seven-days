// Stream the same landmarks when seen from camp, from a hike or a visit.
function Landscape(w){
 let key,sites=[],walls=[],cave=null,state=null,vein=null,shown='',veiled=false,spot=null
 const {abs,max,hypot}=Math
 function reset(s){
  const site=s?.site
  state=s
  const id=site?[s.map,site.seed||0,site.x,site.z,site.cave,site.falls].join('/'):''
  if(key===id)return
  key=id;spot=null
  for(const place of sites)place.view?.dispose()
  vein?.dispose();vein=null;shown=''
  cave=null
  sites=site?Field.landmarks(s.map).filter(p=>Resources.allowed(site,p)).map(p=>({
    kind:p.kind,x:p.x-site.x,z:p.z-site.z,map:s.map
  })):[]
  walls=site?Trail.terrainObstacles(s.map,site).map(p=>({x:p.x-site.x,z:p.z-site.z,w:p.w*.5,d:p.d*.5})):[]
 }
 function blocked(x,z,pad=.18){
  return walls.some(p=>abs(x-p.x)<p.w+pad&&abs(z-p.z)<p.d+pad)
 }
 // The rock with the gem stands in the nearest cave, as far opened as the
 // digging has gone. A camp set up inside the cave keeps its floor clear.
 function gem(t,place,flat){
  const v=!state?.site?.cave&&typeof Game!=='undefined'&&Game.vein?.(state),at=v&&Game.caveSpot(state)
  const here=v&&at&&hypot(at.x-state.site.x-place.x,at.z-state.site.z-place.z)<1
  if(!here)return
  const tag=[v.key,v.k,v.n,v.m].join()
  if(shown!==tag){
   if(!vein||vein.m!==v.m){vein?.dispose();vein=GemVein.rock(THREE,v.m+1);vein.m=v.m;w.scene.add(vein.root)}
   shown=tag;vein.set(v.k,GemVein.grown(v.n,v.need))
   // It stays where the last digging was, turned the same way.
   const [x,z,turn]=spot||[place.x,place.z,Math.atan2(-place.x,-place.z)]
   vein.root.position.set(x,w.ground(x,z)-.02,z);vein.root.rotation.y=turn
  }
  vein.root.visible=!flat&&!veiled
  vein.material.emissiveIntensity=1+.35*Math.sin(t*3)
 }
 function frame(t,at,flat){
  cave=null
  for(const p of sites){
   const d=hypot(p.x-at.x,p.z-at.z)
   const grotto=p.kind==='cave'
   if(d>58){if(grotto&&p.view&&vein){vein.dispose();vein=null;shown=''}p.view?.dispose();p.view=null;continue}
   if(grotto)gem(t,p,flat)
   if(!p.view){
    const make=grotto?CampCave:Waterfall
    p.view=make(w,p.x,w.ground(p.x,p.z),p.z,p.map)
    w.renderer.shadowMap.needsUpdate=true
   }
   p.view.root.visible=!flat
   const within=max(abs(at.x-p.x),abs(at.z-p.z))<12
   if(grotto&&within)cave=p
   p.view.frame(t,within)
  }
 }
 return {reset,frame,blocked,veil(on,at){veiled=on;if(at){spot=at;shown=''}},get cave(){return cave}}
}
