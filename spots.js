// Spot zero is always the first campsite. Keep a flat list of inactive plots
// so that switching locations never nests a previous copy of the whole game.
const Spots=(()=>{
 const plotKeys=['site','mown','lastPitch','layout','brokenFurniture','built','pieces','partSerial','dug','sandbox','picked','roads','traffic','queue',
  'spa','woodVersion','ladder','pit','putOut','tank','raw','wattHours','usedBed','usedStove','scraps','dishes','flyMinutes','buzzMinutes','dustMinutes','prepared','seedOffer','cellar']
 const name=id=>id?'サブスポット '+id:'メインスポット'
 const current=state=>state.spotId||0
 const all=state=>Array.from({length:(state.spots?.length||1)},(_,id)=>({
  id,name:name(id),current:id===current(state),plot:id===current(state)?state:state.spots[id]
 }))
 const distance=(s,site)=>Math.round(Math.hypot(s.site.x-site.x,s.site.z-site.z))
 const across=(s,site)=>s.map!==1&&s.site.west!==site.west
 function error(s,site,creating){
  if(!s.site||!site||site.err||(site.seed||0)!==(s.site.seed||0))return 'この地形には設営できません'
  if(creating){
   const blocked=Field.campError(s.map,site)
   if(blocked)return blocked
  }
  if(creating&&all(s).some(({plot})=>distance(plot,site)<30))return 'ほかの拠点から30m以上離してください'
  if(across(s,site)&&!s.bag.includes(9))return '対岸へは木のボートが必要です'
  if(s.end)return '冒険終了'
  if(s.turn%4===3)return '夜明けを待ちましょう'
  if(Skills.raining(s))return '雨が上がるまで基地で過ごしましょう'
  return ''
 }
 function move(state,id,site){
  const creating=id==null
  if(!creating){
   if(current(state)===id||!state.spots?.[id])return
   site=state.spots[id].site
  }
  if(error(state,site,creating))return
  const next=structuredClone(state)
  const metres=distance(next,site)
  if(!Game.act(next,'relocate',metres,true))return
  next.spots??=[null]
  if(creating)id=next.spots.length
  const dest=creating?{site:structuredClone(site),built:[],raw:0,queue:[],putOut:true}:next.spots[id]
  const origin={}
  for(const k of plotKeys){
   if(Object.hasOwn(next,k))origin[k]=next[k]
   delete next[k]
  }
  next.spots[current(state)]=origin
  next.spots[id]=null
  next.spotId=id
  Object.assign(next,dest)
  next.embers=0;next.heat=false;next.putOut=true
  next.log[0]=name(id)+(creating?' を開設':' に到着')+' ・ '+next.log[0]
  return next
 }
 function travel(id,site){
  if(!s||Planner.running||document.body.matches('.watching,.editing,.visiting,.roaming'))return
  const next=move(s,id,site)
  if(!next){notice('今は移動できません');return}
  // Do not replace an existing multi-plot save if the browser is out of space.
  try{localStorage.setItem(key,JSON.stringify(next))}catch{notice('保存容量が足りないため出発を見送りました');return}
  closeMenu();Life.close()
  const target={base:next,destination:next.site,arrival:Trail.idle(next),title:name(next.spotId)}
  const before=s
  s=next;save()
  CampBGM.action()
  if(!watchAction('relocate',0,next,false,target,'',before,null,Game.timing(before,'relocate',distance(before,next.site),true)))hud()
 }
 function open(){
  if(!s||!world||!s.site||Planner.running)return
  closeMenu();Life.close()
  const d=document.createElement('dialog'),spots=all(s)
  d.id='spotBook';d.setAttribute('aria-label','拠点管理')
  d.innerHTML='<header><b>'+icon('pin',22)+'拠点管理</b><button class="circle" aria-label="閉じる" data-spots-close>'+icon('x',18)+'</button></header>'+
   '<div class="spotRows">'+spots.map(({id,name,current,plot})=>{
    const site=plot.site,problem=error(s,site,false),metres=distance(s,site)
    const line=site.title+'　'+site.x+' / '+site.z+' m'
    const n=Layout.initial(plot===s?s:{...s,...plot,layout:plot.layout,tank:plot.tank,pit:plot.pit,usedBed:plot.usedBed,usedStove:plot.usedStove}).length
    return '<section class="spotRow"'+(current?' aria-current="location"':'')+'>'+icon(id?'pin':'home',24)+
     '<div><b>'+name+'</b><small>'+line+'</small><small>配置 '+n+'点'+(current?'':' ・ '+metres+' m'+(across(s,site)?' ・ 渡河':''))+'</small>'+
     (current||problem?'':actionEstimate(s,'relocate',metres,true))+'</div>'+
     (current?'<strong>現在地</strong>':'<button data-travel="'+id+'" '+(problem?'disabled':'')+'>'+icon('next',18)+'移動</button>')+'</section>'+
     (!current&&problem?'<p>'+problem+'</p>':'')
   }).join('')+'</div><button class="go" data-add-spot>'+icon('pin',19)+'サブスポットを追加</button>'+
   '<p>持ち物は一緒に運び、建物・畑・行動予約は各拠点に残します。</p>'
  document.body.append(d)
  d.onclose=()=>d.remove()
  d.querySelector('[data-spots-close]').onclick=()=>d.close()
  for(const b of d.querySelectorAll('[data-travel]'))b.onclick=()=>{d.close();travel(+b.dataset.travel)}
  d.querySelector('[data-add-spot]').onclick=()=>{
   d.close()
   const seed=s.site.seed||0
   surveyMap(s.map,site=>travel(null,site),()=>{view();open()},null,seed,seed,all(s))
  }
  d.showModal()
 }
 return {all,name,current,error,move,open,distance}
})()
