const Journey=(()=>{
 const kinds={
  pitchTent:['テントの設営','設営する',''],packTent:['テントの撤去','撤去する',''],
  relocate:['基地間の移動','次の基地へ',''],
  study:['タブレット学習','技術を学ぶ',''],farm:['畑仕事','土を耕す',''],worms:['釣りエサ','ミミズを掘る',''],forage:['山の恵み','山の恵みを摘む','fruit'],
  moment:['ひととき','ひと息つく',''],spa:['ととのう','深呼吸する',''],
  process:['素材加工','素材を整える',''],
  wood:['木材集め','枝を集める','wood'],stone:['石拾い','自然石を拾う','stone'],mixed:['素材集め','木と石を拾う','wood'],
  bamboo:['素材集め','枝やつるを採る','bamboo'],berry:['木の実と香草','木の実を摘む','fruit'],
  roots:['森の恵み','食材を探す','fruit'],fish:['釣り','魚を釣る','fish'],hunt:['狩り','獲物を追う',''],
  fetch:['水くみ','水をくむ',''],cook:['料理・食事','鍋をかき混ぜる',''],boil:['煮沸','湯を沸かす',''],
  build:['基地づくり','木材を組む',''],pipe:['水路づくり','水路を組む',''],rest:['ひと休み','ひと息つく',''],drink:['水分補給','水を飲む',''],heat:['焚き火','薪をくべる','']
 }
 Object.assign(kinds,{
  device:['基地で過ごす','使う',''],pack:['携行食','携行食を作る',''],drift:['流木集め','流木を拾う','wood'],tidy:['片付け','食べ残しを片付ける',''],wash:['洗顔','顔を洗う',''],rinse:['水洗い','道具を洗う',''],
  sleep:['睡眠','体を休める',''],kindle:['薪割り','薪を割る',''],outFire:['消火','火を消す','']
 })
 const key=(a,i)=>a==='gear'||a==='ladder'?'build':a==='get'?['berry','roots','fish','hunt'][i]:a
 return {key,kinds}
})()

function watchAction(action,i,next,queued=false,target,why=''){
 const kind=Journey.key(action,i)
 if(!world||!Journey.kinds[kind]||!watchOn&&!((kind==='moment'||kind==='spa')&&Memories.firstPerson())||kind==='farm'&&(i==='heirloom'||i.startsWith('gift:')))return false
 if(!queued&&['wash','rinse','kindle','outFire'].includes(kind))return false
 const stage=world.watch(kind,i,next,queued,target)
 if(!stage)return false
 const restoreRain=kind==='moment'&&i===5?Memories.listen(next):null
 stage.onHarvest=()=>{
  if(s!==next)return
  FirstCamp.note(next,'forage')
  save()
 }
 const bar=document.createElement('section')
 bar.id='watchBar'
 if(stage.inWorld)bar.className='following'
 const site=action==='get'?Game.maps[s.map][4][i]:action==='fetch'?(i?'池':'川'):Game.maps[s.map][0]
 const title=kind==='spa'?['サウナ','水風呂','外気浴','ととのう','五右衛門風呂','ハンモック'][i]:Journey.kinds[kind][0]
 bar.innerHTML=`<header><div>${icon('pin',18)} ${why?'自律 ・ '+why:site}</div><b>${title}</b></header>
 <div class="watchDeck"><div><b id="phase"></b><div class="watchProgress"><i></i></div></div>
 ${stage.canHike||stage.moment?'<button id="hikeView" title="視点を切り替える（V）" aria-label="視点を切り替える">'+icon('eye',19)+'</button>':''}
  <button id="pauseWatch" aria-label="一時停止" title="一時停止"><span>Ⅱ</span></button><button id="speedWatch"></button><button id="skipWatch">スキップ</button></div>`
 document.body.classList.add('watching');document.body.append(bar)
 let last=0,t=0,paused=false,ended=false
 const pause=$('#pauseWatch'),speed=$('#speedWatch'),pov=$('#hikeView')
 if(pov){
  function change(value){
   stage.first=value;stage.dirty=true
   if(stage.moment)pov.setAttribute('aria-label',value?'追従に戻す':'本人の目線にする')
   pov.setAttribute('aria-pressed',value);pov.title=value?'一人称 ・ 追従に戻す（V）':'歩く人の目線にする（V）'
  }
  change(stage.first)
  pov.onclick=()=>change(!stage.first)
 }
 const refresh=()=>{
  const still=paused||Tempo.paused
  speed.textContent=Tempo.rate+'倍'
  speed.title='ゲーム速度'
  pause.textContent=still?'▶':'Ⅱ'
  pause.title=still?'再生':'演出を一時停止'
  pause.setAttribute('aria-label',pause.title)
 }
 const changed=()=>{paused=false;stage.dirty=true;last=0;refresh()}
 window.addEventListener('tempochange',changed)
 refresh()
 pause.onclick=()=>{if(Tempo.paused)Tempo.set(1);else{paused=!paused;refresh()}}
 speed.onclick=()=>Tempo.set(Tempo.rate===16||!Tempo.rate?1:Tempo.rate*2)
 function finish(){
  if(ended)return
  ended=true
  restoreRain?.()
  window.removeEventListener('tempochange',changed)
  document.removeEventListener('keydown',keys)
  world.endWatch();bar.remove();document.body.classList.remove('watching');hud()
 }
 function keys(e){
  if(document.querySelector('#observation[open]'))return
  if(e.key==='Escape')finish()
  if(e.code==='KeyV'&&!e.repeat&&pov)pov.click()
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)pause.click()}
 }
 document.addEventListener('keydown',keys)
 $('#skipWatch').onclick=finish
 stage.onFrame=ms=>{
  if(!paused&&!document.hidden&&last)t+=Math.min(.18*Tempo.rate,Math.max(0,(ms-last)/1000))*(stage.inWorld?stage.rate:1)
  last=ms
  if(t>=stage.duration){finish();return}
  if(!paused||stage.dirty){
   stage.render=true
   $('#phase').textContent=stage.frame(t);stage.dirty=false
   bar.querySelector('.watchProgress i').style.width=100*(stage.routeProgress??t/stage.duration)+'%'
  }
 }
 return true
}
