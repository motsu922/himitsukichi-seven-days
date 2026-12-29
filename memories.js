// These IDs are saved in the planner and shared with the camper's gestures.
const Memories=(()=>{
 const labels=['朝の香草茶','夕日に乾杯','焚き火で星見','ハンモックとラジオ','手作りの椅子で休む']
 const sounds=['森の音を聴く','波音を聴く','雪原の静けさに浸る','熱帯林の音を聴く']
 const gains=[10,8,16,20,9,4]
 const raining=state=>(typeof Skills!=='undefined'?Skills:require('./skills.js')).raining(state)
 function relief(state,i){
  const repeats=(state.pastimes||[]).slice(-3).filter(id=>id===i).length
  const gain=i===5&&raining(state)?12:gains[i]
  return Math.round(gain/(1+repeats*.85))
 }
 function jobs(state){
  const game=typeof Game!=='undefined'?Game:require('./game.js')
  const phase=state.turn%4,weather=game.weather(state)
  const has=type=>state.layout?.some(p=>p.type===type)
  const water=state.water>0?'':'飲み水が必要'
  const common=state.end?'旅が終了しました':state.momentTurn===state.turn?'この時間は休憩済み':''
  const rain=raining(state),names=[...labels,rain?'雨音を聴く':sounds[state.map]]
  const activities=[
   ['sun','朝 ・ 香草1、飲み水1 L',phase!==0?'朝のひととき':water||(!state.food[1]?'香草が必要':'')],
   ['wave','夕方 ・ 飲み水1 L',phase!==2?'夕方のひととき':water],
   ['moon','晴れた夜 ・ 焚き火',phase!==3?'夜のひととき':weather.w!==0?'晴れた夜を待とう':!state.heat&&!state.embers?'火を起こそう':''],
   ['sound','基地に配置 ・ 3 Wh',!has('RFhammock')?'ハンモックを配置':!has('radio')?'ラジオを配置':(state.wattHours||0)<3?'充電が必要':''],
   ['hammer','椅子またはベンチ',!game.equipped(state,'chair')?'椅子かベンチを配置':''],
   rain?['rain','雨の日 ・ 手ぶらで','']:[['tree','wave','mountain','tree'][state.map],'いつでも ・ 手ぶらで','']
  ]
  return activities.map(([icon,description,err],i)=>({name:names[i],icon,description,err:common||err}))
 }
 // Bring the existing weather loop forward, keeping mute and visibility
 // under the same controls as the rest of the camp soundscape.
 function listen(state){
  if(!raining(state)||muted||document.hidden)return
  const rain=sound[1],base=rain.volume
  if(rain.paused)audio()
  rain.volume=Math.min(1,base*1.6)
  return ()=>{rain.volume=base}
 }
 function act(state,i){
  if(!Number.isInteger(i)||i<0||i>=gains.length)return ''
  const job=jobs(state)[i]
  if(job.err)return ''
  const before=state.stress,hydration=state.hydration
  if(i===0)state.food[1]--
  if(i===3)state.wattHours-=3
  if(i<=1){state.water--;state.hydration=Math.min(100,hydration+26)}
  state.stress=Math.max(0,before-relief(state,i))
  state.pastimes=[...(state.pastimes||[]).slice(-2),i]
  state.momentTurn=state.turn
  const water=state.hydration>hydration?' ・ 水分＋'+(state.hydration-hydration):''
  return job.name+(before>0?'　ストレス−'+(before-state.stress):'')+water
 }
 // Draw a miniature view of the current hour in the same palette as the camp.
 function panorama(t,rain){
  const phase=t%4,night=phase===3
  const [top,bottom,hill,land]=rain?(night?['#17283e','#395574','#254656','#102a38']:['#3a607a','#adc9cc','#507781','#214750']):[
   ['#458ba0','#ffe4a2','#659b83','#295949'],['#2c819d','#a8d6be','#427765','#194b42'],
   ['#955276','#ffbe71','#805568','#3f3749'],['#102542','#345b79','#254155','#122e38']
  ][phase]
  const pine=(x,y,h)=>`<path transform="translate(${x} ${y}) scale(${h/60})" d="M0 0l-11 24h6l-11 16h8l-14 20h44L8 40h8L5 24h6Z"/>`
  const stars=night?Array.from({length:24},(_,j)=>`<circle cx="${(j*53)%480}" cy="${5+(j*37)%53}" r="${.6+j%3*.34}" fill="#ffecc1"/>`).join(''):''
  const line=Array.from({length:18},(_,j)=>`<path d="M${323+Math.sin(5*j)*15} ${69+j*1.7}h${7+j%7*3}" stroke="#ffe598" opacity=".6"/>`).join('')
  const drops=rain?'<path stroke="#d2f6ff" opacity=".44" d="'+Array.from({length:112},(_,j)=>'M'+(j*137%490)+' '+(j*83%117)+'l-3 7').join('')+'"/>':''
  return `<svg class="memory-scene" viewBox="0 0 480 110" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
   <defs><linearGradient id="memory-sky" x2="0" y2="1"><stop stop-color="${top}"/><stop offset=".7" stop-color="${bottom}"/></linearGradient></defs>
   <rect width="480" height="110" fill="url(#memory-sky)"/>
   ${rain?'':stars+'<circle cx="333" cy="'+[48,29,54,32][phase]+'" r="'+(night?12:19)+'" fill="#fff1bf"/>'}
   <path d="M0 57 70 22 100 39 133 20 207 47 249 35 312 61 365 53 442 25 480 41V68H0Z" fill="${hill}"/>
   <path d="M0 68H480V110H0Z" fill="${top}" opacity=".58"/>${rain?'<path d="M232 71h17m-8 3h11m68-2h31m-22 5h8m61-7h11m-37 9h9" stroke="#c3e6ed"/>':line}
   <g fill="${land}"><path d="M0 41Q125 57 219 78L318 97 405 92 480 62V110H0Z"/>
    ${pine(194,18,66)}${pine(229,45,45)}${pine(460,-13,109)}${pine(418,30,70)}
   </g>
   <path d="M236 91l28-32 26 32Z" fill="#fdaf56"/><path d="M264 59l26 32h21l-28-32Z" fill="#a95330"/>
   <path d="M264 67l-10 24h21Z" fill="${land}"/><path d="M370 94L390 95M372 97L389 92" stroke="#956037" stroke-width="4"/>
   ${rain?drops:'<path d="M381 94q-13-5-4-15l2 4 4-12q9 20-2 23" fill="#ff8745"/><path d="M381 94q-5-2 1-10q6 8-1 10" fill="#ffea8d"/>'}
   </svg>`
 }
 // Each small scene is drawn locally, including the mug, rattan hammock and field radio.
 function picture(i,rain){
  const art=[
   '<circle cx="47" cy="17" r="10" fill="#ffb740"/><path stroke="#c67925" d="M47 3v2M33 17h2m21 0h3m-3-9 2-2M37 7l2 2"/><path fill="#438377" stroke="#224e45" d="M12 26h32v14q0 10-10 10H22q-10 0-10-10zM44 29q15-3 11 7-2 6-11 6v-5q7 0 6-4l-6 1z"/><path stroke="#fff3c2" d="M14 30h27"/><path stroke="#417d73" d="M20 21C12 13 25 15 21 7M30 21c-8-6 5-7 0-13"/><path fill="#d7eba2" d="M26 43q-9-5-6-10 9 1 6 10m1-2q0-10 10-9-1 10-10 9"/>',
   '<circle cx="31" cy="27" r="19" fill="#ef8c59"/><path stroke="#b86738" d="M31 2v4m-8 0 2 4m15-4-2 4M7 37h49"/>'+[-1,1].map(s=>`<g transform="translate(${31+s*13} 28) rotate(${s*18})"><path d="M-9-12H9L7 13Q0 17-7 13Z" fill="#f4fbeb" stroke="#325c62"/><path fill="#66b5bc" d="M-7-3q8-5 14 0L5 12H-5Z"/><path stroke="#fffef1" d="M-3 0v6"/></g>`).join(''),
   '<circle cx="32" cy="25" r="23" fill="#263e57"/><path fill="#ffdf9f" d="m19 9 2 4 4 1-4 2-2 4-1-4-5-2 5-1zM43 5l1 4 4 1-4 2-1 3-1-3-4-2 4-1zM51 22l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/><path stroke="#73422c" stroke-width="6" d="m15 50 33-11m-33 0 33 11"/><path fill="#ff7743" d="M31 43Q13 40 22 23l4 6q7-8 4-19 28 29 1 33"/><path fill="#ffde65" d="M32 43q-10-2-3-12l2 3 4-10q11 16-3 19"/>',
   '<path stroke="#8e582d" stroke-width="4" d="M6 9l6 36m45-36-8 35"/><path d="M6 12q27 23 51 0Q30 61 6 12" fill="#d66143" stroke="#873e36"/><path stroke="#ffd578" d="M13 20q19 17 37 0"/><rect x="32" y="34" width="26" height="17" rx="3" fill="#3c7768" stroke="#20493e"/><path stroke="#20493e" d="m53 34 8-15"/><circle cx="40" cy="42" r="5" fill="#eed09a"/><path stroke="#ffecd2" d="M48 40h6m-6 4h3"/><path stroke="#256750" d="M25 16V7l9-3v9"/><path fill="#256750" d="M25 13v5q-9 4-6-3zm9-3v5q-9 4-6-3z"/>',
   '<path stroke="#754729" stroke-width="4" d="m12 10 8 39m23-39-7 39M23 34l-1 17m25-17 2 17"/><path fill="#e9ae58" stroke="#8c512c" d="m11 10 31-3 1 12-30 4zM14 31l26-4 12 7-29 5z"/><path stroke="#8c512c" d="M23 39v3l29-5v-3"/><path stroke="#376b57" stroke-width="4" d="m46 18 2 14m-2-13 9 2M6 22l4 10"/><path stroke="#ffe9bb" d="m16 14 21-2m-17 19 17-2"/>',
   '<path fill="#62945a" stroke="#265e43" d="M13 42Q3 16 41 7q4 34-28 35"/><path fill="#afd273" stroke="#265e43" d="M29 40q6-20 27-15-6 25-27 15"/><path stroke="#295b44" d="M6 50q9-14 26-30M12 43q20 0 34-11M21 32V22m0 10 10-2"/><path stroke="#4389a2" d="M45 12q7 2 6 7M49 6q10 3 9 12"/>'
  ]
  if(rain&&i===5)art[i]='<path d="M14 24a8 8 0 010-16 14 14 0 0126 3 9 9 0 119 13Z" fill="#91bed2" stroke="#345e73"/><ellipse cx="31" cy="46" rx="22" ry="4" stroke="#52a3ac"/><path d="M15 30l-3 6m34-6-3 7m10-7-2 4M24 29l-2 4" stroke="#33778a"/><path d="M34 29q-9 9-7 12a5 5 0 0010 0q0-6-3-12Z" fill="#57b7ce" stroke="#265d74"/><path d="M30 41v-2" stroke="#fff"/>'
  return '<svg viewBox="0 0 64 56" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="32" cy="49" rx="24" ry="4" fill="#84603124"/>'+art[i]+'</svg>'
 }
 function open(){
  if(!s||s.end||Planner.running||document.getElementById('memoryBook'))return
  closeMenu()
  const dialog=document.createElement('dialog')
  dialog.id='memoryBook'
  dialog.setAttribute('aria-label','ひととき')
  const prediction=s.queue?.length?Planner.simulate():{p:s,blocked:false}
  const future=jobs(prediction.p),now=jobs(s),rain=raining(s)
  let selected=rain?5:Math.max(0,now.findIndex(job=>!job.err))
  dialog.innerHTML=`
   <div class="memory-header">${panorama(s.turn,rain)}
    <div><small>${Math.floor(s.turn/4)+1}日目 ・ ${Game.periods[s.turn%4]}</small><h2>ひととき</h2></div>
    ${rain?'<button class="circle" data-memory-sound></button>':''}
    <button class="circle" aria-label="閉じる" title="閉じる" data-tip="閉じる" data-memory-close>${icon('x',19)}</button>
   </div>
   <div class="memory-body">
    <div class="memory-line"><span>各時間帯に1回</span><b>${icon('stress',17)} ${s.stress}</b></div>
    <div class="memory-grid">${now.map((job,i)=>`<button data-memory="${i}" class="${job.err?'locked':''}" aria-label="${job.name}、${job.err||job.description}" title="${job.name} ・ ${job.err||job.description}" data-tip="${job.name} ・ ${job.err||job.description}">
     <i>${picture(i,rain)}</i><span>${job.name}</span>
    </button>`).join('')}</div>
    <div class="memory-detail" role="status"></div>
    <div class="memory-actions"><button data-memory-queue>${icon('calendar',19)} 予約する</button><button data-memory-now>${icon('play',18)} 今すぐ</button></div>
    <div class="memory-fish"><svg viewBox="0 0 32 20" width="26" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 10q10-14 22-2l6-4v12l-6-4Q12 24 2 10Z"/><circle cx="10" cy="9" r="1"/></svg>釣りの自己ベスト <strong>${Number(s.bestFish)||'—'} cm</strong>${s.lastFish?'　前回 '+Number(s.lastFish)+' cm':''}</div>
   </div>`
  const el=selector=>dialog.querySelector(selector),play=el('[data-memory-now]'),queue=el('[data-memory-queue]')
  if(rain){
   const toggle=el('[data-memory-sound]')
   function showSound(){
    toggle.innerHTML=icon(muted?'mute':'sound',19)
    toggle.title=muted?'環境音をオン':'環境音をオフ'
    toggle.setAttribute('aria-label',toggle.title)
    toggle.setAttribute('aria-pressed',!muted)
   }
   toggle.onclick=()=>{muted=!muted;audio();Echoes.mute();tools();showSound()}
   showSound()
  }
  function choose(i){
   selected=i
   const job=now[i],after=future[i]
   for(const b of dialog.querySelectorAll('[data-memory]'))b.setAttribute('aria-pressed',+b.dataset.memory===i)
   play.disabled=!!job.err;queue.disabled=!!after.err||prediction.blocked
   const state=job.err&&!queue.disabled?prediction.p:s
   const water=i<=1&&state.hydration<100?' ・ 水分＋'+Math.min(26,100-state.hydration):''
   const description=state===s?job.description:'予約後 ・ '+after.name
   const detail=el('.memory-detail')
   if(job.err&&queue.disabled)detail.textContent=job.err
   else detail.innerHTML='<small>'+description+water+'</small>'+actionImpact({
    time:Game.timeLabel(state,'moment',i),hp:0,stress:-Math.min(state.stress,relief(state,i))
   })
   const change=!queue.disabled&&job.name!==after.name
   queue.innerHTML=icon('calendar',19)+(change?(after.icon==='rain'?'雨音を予約':'自然音を予約'):'予約する')
   queue.title=prediction.blocked?'先に予約内容を確認してください':after.err||after.name+' ・ 予約の最後に追加'
  }
  dialog.querySelectorAll('[data-memory]').forEach(b=>b.onclick=()=>choose(+b.dataset.memory))
  el('[data-memory-close]').onclick=()=>dialog.close()
  play.onclick=()=>{dialog.close();perform('moment',selected)}
  queue.onclick=()=>{
   s.queue??=[];Planner.change([['moment',selected]])
   dialog.close();notice('「'+future[selected].name+'」を予約しました')
  }
  dialog.onclose=()=>dialog.remove()
  choose(selected);document.body.append(dialog);dialog.showModal()
 }
 return {jobs,act,open,listen}
})()
if(typeof module!=='undefined')module.exports=Memories
