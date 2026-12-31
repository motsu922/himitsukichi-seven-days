// The last moment runs in real time, independent of the simulation speed.
const Loss=(()=>{
 let ending=null,progress=0,skip=null
 const ease=u=>{u=Math.min(1,Math.max(0,u));return u*u*(3-2*u)}
 function scene(cam,actor){
  let current,eye,rotation,yaw
  return (state,t)=>{
   if(ending!==state)return
   const pos=actor.root.position
   if(current!==state){
    current=state;eye=cam.position.clone();rotation=cam.quaternion.clone()
    yaw=Math.atan2(eye.x-pos.x,eye.z-pos.z)
   }
   const u=progress,v=ease(u/.98),portrait=cam.aspect<1.06
   const facing=yaw-.86
   actor.root.rotation.y=facing
   actor.pose(t,{hat:state.bag.includes(8),collapse:u})
   const target=pos.clone(),down=ease((u-.15)/.74)
   target.x+=.62*down*Math.sin(facing);target.z+=.62*down*Math.cos(facing)
   target.y+=1.05-.75*down
   const distance=portrait?Math.max(2.42,1.85/cam.aspect):2.35
   cam.position.copy(target)
   cam.position.x+=distance*Math.sin(yaw)
   cam.position.z+=distance*Math.cos(yaw)
   cam.position.y+=distance*.48
   cam.lookAt(target)
   const span=distance*2.22*Math.tan(cam.fov*Math.PI/360)
   if(portrait)cam.translateY(-span*.223*down)
   else cam.translateX(span*cam.aspect*.224*down)
   cam.position.lerp(eye,1-v)
   cam.quaternion.slerp(rotation,1-v)
  }
 }
 function heartbeat(){
  if(muted||!forestContext||forestContext.state!=='running')return
  const ctx=forestContext,now=ctx.currentTime
  for(const [offset,pitch,volume] of [[0,78,.29],[.19,61,.16],[1.18,64,.23],[1.44,50,.09]]){
   const osc=ctx.createOscillator(),gain=ctx.createGain(),t=now+offset
   osc.frequency.setValueAtTime(pitch,t);osc.frequency.exponentialRampToValueAtTime(32,t+.21)
   gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.03)
   gain.gain.exponentialRampToValueAtTime(.0001,t+.32)
   osc.connect(gain).connect(CampBGM.output(ctx));osc.start(t);osc.stop(t+.33)
  }
 }
 function end(state){
  if(ending===state)return
  ending=state;progress=0
  Life.close();Echoes.stop()
  document.body.className='play fallen'
  const done=()=>{
   if(ending!==state||progress>=1)return
   progress=1;skip?.remove();skip=null
   show('end')
  }
  // Missing the winter quota is not a collapse: go straight to the result.
  if(state.loss?.quota||!world||matchMedia('(prefers-reduced-motion: reduce)').matches){done();return}
  heartbeat()
  skip=document.createElement('button');skip.id='skipLoss';skip.textContent='結果を見る'
  skip.onclick=done;document.body.append(skip)
  let then=performance.now()
  function frame(now){
   if(ending!==state||progress>=1)return
   if(!document.hidden)progress+=Math.min(.145,Math.max(0,now-then)/2300)
   then=now
   if(progress>=1){progress=1;skip?.remove();skip=null;show('end');return}
   requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
 }
 function keepLine(state){
  const n=Object.values(Game.heirlooms(state)).reduce((a,b)=>a+b,0)
  return (n?'発見品'+n+'個と、':'')+'発見図鑑・釣りの記録は次の冒険に引き継がれます。'
 }
 function result(state){
  if(state.loss?.quota){
   const {year,need,score}=state.loss
   return `<div class="lossCard">
    <h1 class="lossTitle">GAME OVER</h1>
    <div class="lossDay"><strong>${year}</strong>年目の冬の終わり、生活レベルがノルマに届かなかった</div>
    <div class="lossCauses"><span>${icon('home',19)}生活レベル ${score} / ノルマ ${need}</span></div>
    ${typeof ComfortUI!=='undefined'?ComfortUI.chart(state,{need}):''}
    <div class="lossRecord">${icon('pin',18)}${Game.countries[state.map].region} <i></i>${icon('food',18)}料理 ${new Set(state.meals).size} 種</div>
    <p class="lossKeep">${keepLine(state)}</p>
    <button data-a="home">出発準備に戻る ${icon('next',21)}</button>
   </div>`
  }
  const {day,period,causes}=state.loss||{day:Math.max(1,Math.ceil(state.turn/4)),period:(state.turn+3)%4,causes:[]}
  const symbols={'空腹':'food','水分不足':'drop','満足度の低下':'mood1','ストレス':'mood1','寒さ':'snow','暑さ':'sun','雨':'rain','濡れ':'drop','移動疲れ':'trail','転倒':'heart'}
  const reasons=causes.filter(c=>Object.hasOwn(symbols,c)).slice(0,3).map(c=>'<span>'+icon(symbols[c],19)+c+'</span>').join('')
  const place=Game.countries[state.map].region
  return `<div class="lossCard">
    <svg class="lastBeat" aria-hidden="true" viewBox="0 0 340 42"><path d="M1 21h24l5-5 6 5h8l5 11 8-30 9 38 7-19h9q6-11 12 0h239"/><circle cx="335" cy="21" r="3"/></svg>
    <h1 class="lossTitle">GAME OVER</h1>
    <div class="lossDay"><strong>${day}</strong>日目の${Game.periods[period]}、力尽きた</div>
    <div class="lossCauses" aria-label="体力が減った主な原因">${reasons}</div>
    <div class="lossRecord">${icon('pin',18)}${place} <i></i>${icon('food',18)}料理 ${new Set(state.meals).size} 種</div>
    <p class="lossKeep">${keepLine(state)}</p>
    <button data-a="home">出発準備に戻る ${icon('next',21)}</button>
   </div>`
 }
 function clear(){ending=null;skip?.remove();skip=null}
 return {end,result,scene,clear}
})()
