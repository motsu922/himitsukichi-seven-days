// Stream the same landmarks when seen from camp, from a hike or a visit.
function Landscape(w){
 let key,sites=[],walls=[],cave=null
 const {abs,max,hypot}=Math
 function reset(s){
  const site=s?.site
  const id=site?[s.map,site.seed||0,site.x,site.z,site.cave,site.falls].join('/'):''
  if(key===id)return
  key=id
  for(const place of sites)place.view?.dispose()
  cave=null
  sites=site?Field.landmarks(s.map).filter(p=>Resources.allowed(site,p)).map(p=>({
    kind:p.kind,x:p.x-site.x,z:p.z-site.z,map:s.map
  })):[]
  walls=site?Trail.terrainObstacles(s.map,site).map(p=>({x:p.x-site.x,z:p.z-site.z,w:p.w*.5,d:p.d*.5})):[]
 }
 function blocked(x,z,pad=.18){
  return walls.some(p=>abs(x-p.x)<p.w+pad&&abs(z-p.z)<p.d+pad)
 }
 function frame(t,at,flat){
  cave=null
  for(const p of sites){
   const d=hypot(p.x-at.x,p.z-at.z)
   if(d>58){p.view?.dispose();p.view=null;continue}
   const grotto=p.kind==='cave'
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
 return {reset,frame,blocked,get cave(){return cave}}
}
