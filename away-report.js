// This is a receipt for an already committed simulation. Never replay a job
// to get its label or reward, including when a return event fires twice.
const AwayReport=(()=>{
 const reasons={
  limit:'自律行動が上限の12回に達しました。',
  safety:'体調を優先し、行動を一時停止しました。',
  blocked:'次の行動に進めず、待機しました。'
 }
 function elapsed(ms){
  const minutes=Math.floor(ms/60000),days=Math.floor(minutes/1440),hours=Math.floor(minutes/60)%24
  if(!minutes)return '1分未満'
  return (days?days+'日':'')+(hours?hours+'時間':'')+(minutes%60?minutes%60+'分':'')
 }
 function part(tag,cls,text){
  const el=document.createElement(tag)
  el.className=cls
  if(text!=null)el.textContent=text
  return el
 }
 function pictogram(key,size=20){
  const el=part('span','awaySymbol')
  el.innerHTML=Pictos.art(key,size)
  return el
 }
 const round=n=>Math.round(n*100)/100
 function change(diff){
  return part('span','awayDelta'+(!diff?'':diff>0?' awayGood':' awayCost'),(diff>0?'＋':diff<0?'−':'±')+Math.abs(diff))
 }
 function status(before,state){
  const group=part('div','awayVitals')
  for(const [k,picture,name] of [['hp','heart','体力'],['full','food','満腹度'],['hydration','drop','水分'],['stress',CampIcons.mood(100-state.stress),'満足度']]){
   const item=part('div','awayVital'),shown=n=>round(k==='stress'?100-n:n),value=shown(state[k]),diff=round(value-shown(before[k]??state[k]))
   const label=part('div','awayLabel')
   label.append(pictogram(picture,15),name)
   item.append(label,part('strong','awayValue',value),change(diff))
   group.append(item)
  }
  return group
 }
 function inventory(before,state){
  const items=part('div','awayItems')
  function add(picture,name,n,unit=''){
   const diff=round(n)
   if(!diff)return
   const chip=part('span','awayItem')
   chip.append(pictogram(picture,21),name,change(diff))
   if(unit)chip.lastChild.append(unit)
   items.append(chip)
  }
  for(const [k,picture,name] of [
   ['wood','wood','丸太'],['lumber','lumber','板材'],['stone','stone','自然石'],['bamboo','bamboo',Game.countries[state.map].material],
   ['vine','vine','蔦'],['iron','iron','鉄板'],['water','water','飲み水'],['raw','raw','未処理の水'],['worms','worm','ミミズ']
  ]){
   const scrap=k==='wood'?((state.scrap||0)-(before.scrap||0))/4:0
   add(picture,name,(state[k]||0)-(before[k]||0)+scrap,k==='raw'||k==='water'?'L':'')
  }
  add('drop','清潔',Game.hygiene(state)-Game.hygiene(before))
  if(state.unwell||state.bruisedUntil>state.turn)items.append(part('span','awayItem',[state.unwell?'病気':'',state.bruisedUntil>state.turn?'ケガ':''].filter(Boolean).join('・')+'　要休養'))
  add('pack','携行食',Game.portions(state)-Game.portions(before))
  for(const [i,name] of Game.foods.entries())add(Pictos.foods[i],name,(state.food?.[i]||0)-(before.food?.[i]||0))
  for(const [key,total] of Object.entries(state.collection||{})){
   if(total>(before.collection?.[key]||0))add('bag',Salvage.names[key]||'発見品',total-(before.collection?.[key]||0))
  }
  return items
 }
 function history(jobs,state){
  const list=part('ol','awayJobs')
  for(let n=0;n<jobs.length;){
   const [op,i]=jobs[n]
   let next=n+1
   while(next<jobs.length&&jobs[next][0]===op&&jobs[next][1]===i)next++
   // The weather at the end can differ from the weather during this break.
   const special={packTent:'テントを撤去',pitchTent:'テントを設営',relocate:'拠点を移動',farm:'畑仕事',kindle:'薪割り'}
   const name=special[op]||(op==='device'?Appliances.name(i):op==='heat'?'火をおこす':
    op==='moment'&&i===5?'自然の音を聴く':Planner.label(op,i,state))
   const picture=part('span','awaySymbol');picture.innerHTML=op==='device'?Pictos.art('chair',20):op==='study'?Pictos.art('calendar',20):Pictos.job(op,i,20)
   const item=part('li','awayJob')
   item.append(picture,part('span','awayName',name))
   if(next-n>1)item.append(part('b','awayCount','×'+(next-n)))
   list.append(item)
   n=next
  }
  return list
 }
 function show(before,result,elapsedMs){
  const {state,jobs,reason}=result
  if(!jobs.length&&!reasons[reason])return null
  const current=document.getElementById('awayReport')
  if(current?.open)return current
  const dialog=document.createElement('dialog')
  dialog.id='awayReport'
  dialog.setAttribute('aria-labelledby','awayTitle')
  dialog.innerHTML=`
   <div class="awayHero">
    <svg class="awayLandscape" viewBox="0 0 180 94" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
     <circle cx="120" cy="42" r="31" fill="#ffe8a5" opacity=".13"/>
     <circle cx="120" cy="42" r="21" fill="#ffce73"/>
     <path d="M0 84 36 64 62 38 81 53 97 45 109 53 154 24 180 39V94H0Z" fill="#839888"/>
     <path d="m47 53 15-15 13 10-11-4-3 5-2-4Zm86-15 21-14 13 8-12-3-5 5-1-3Z" fill="#fce6ad"/>
     <path d="M0 93 49 68 77 63 127 47 180 62V94H0Z" fill="#537b67"/>
     <path d="M0 94Q79 66 99 69T180 54V94" fill="#345d4c"/>
     <path d="M23 94 64 86 88 89 123 80 146 76 180 57V94ZM50 91l8-13h-4l7-11-3 1 6-13 7 13-4-1 8 11h-5l8 13Zm75-9 11-16h-6l10-14-5 1 8-17 9 17-5-1 10 14h-6l10 16Zm22-6 13-22h-6l11-19-5 1 10-23 10 23-5-1 10 19h-6l10 22Z" fill="#173e34"/>
     <path d="M70 21q4 0 6 3 2-4 6-4m-26 7q3 0 5 2 2-3 5-3" fill="none" stroke="#fff4ce" stroke-width="1.6" stroke-linecap="round"/>
    </svg>
    <h2 id="awayTitle">おかえりなさい</h2>
    <div class="awayElapsed">${icon('moon',16)}留守にした時間　${elapsed(elapsedMs)}</div>
   </div>
   <div class="awayBody" tabindex="0" role="region" aria-label="留守中の記録"></div>
   <div class="awayFoot"><button type="button" data-away-close autofocus>${icon('check',18)}閉じる</button></div>`
  const body=dialog.querySelector('.awayBody')
  if(reasons[reason]){
   const note=part('div','awayNote'+(reason==='safety'?' awaySafety':''))
   note.append(pictogram(reason==='safety'?'heart':reason==='limit'?'calendar':'moon',17),reasons[reason])
   body.append(note)
  }
  const news=BuildGoal.report(before,state)
  if(news)body.append(news)
  body.append(status(before,state))
  if(typeof ScoreUI!=='undefined')for(const row of state.joys?.days||[]){
   if(row.closed&&row.d>=Game.calendarDay(before)&&row.d<Game.calendarDay(state))body.insertAdjacentHTML('beforeend',ScoreUI.panel(state,row,true))
  }
  const items=inventory(before,state)
  if(items.childElementCount)body.append(part('h3','awayHeading','持ち物の変化'),items)
  if(jobs.length)body.append(part('h3','awayHeading','留守中の行動　'+jobs.length+'回'),history(jobs,state))
  dialog.querySelector('[data-away-close]').onclick=()=>dialog.close()
  dialog.addEventListener('close',()=>dialog.remove(),{once:true})
  document.body.append(dialog)
  dialog.showModal()
  return dialog
 }
 return {show}
})()
