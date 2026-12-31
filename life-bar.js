// 生活レベル as one thin line across the top of the screen, apart from the
// camper's own meters (user's ask and pick, Dec 31: 「すごいシンプルなもの」).
// Only its name, the line, a tick at this winter's goal and the number. The goal, the
// days left and the breakdown open on a tap. It stays put while hud() rebuilds
// the panel below it, so a gain is seen as the line filling up.
const LifeBar=(()=>{
 function read(s){
  const {score,bonus}=Game.comfort(s),q=Game.quotaInfo?.(s),need=q&&!q.grace?q.need:0,care=CarePanel.count(s)
  const met=!!need&&score>=need,soon=!!need&&!met&&q.left<=5
  // The goal sits near the end until the score has gone past it.
  const scale=need?Math.max(need/.88,score*1.04):Math.max(100,score)
  const hint='生活レベル '+score+(need?' / ノルマ '+need:'')+(q?' ・ 冬の終わりの判定まであと'+q.left+'日':'')+(q?.grace?'（今年はノルマなし）':'')+(bonus?' ・ 満足度の回復 ＋'+bonus:'')+(care?' ・ 要手入れ '+care+'点':'')
  return {score,need,met,soon,hint,fill:100*score/scale,mark:need?100*need/scale:0}
 }
 function make(){
  const b=document.createElement('button')
  b.type='button';b.id='lifeBar';b.dataset.a='vitals'
  b.innerHTML='<b>生活レベル</b><span class="lifeMeter"><i></i><u></u></span><strong></strong>'
  document.body.append(b)
  return b
 }
 function update(s){
  const b=document.getElementById('lifeBar')||make(),v=read(s),find=q=>b.querySelector(q)
  b.className=[v.met?'met':v.need?'short':'',v.soon?'soon':''].filter(Boolean).join(' ')
  b.dataset.score=v.score;b.title=v.hint;b.setAttribute('aria-label',v.hint+' ・ 内訳を見る')
  find('strong').textContent=v.score
  find('.lifeMeter i').style.width=Math.max(0,v.fill).toFixed(1)+'%'
  const u=find('u');u.hidden=!v.need
  if(v.need)u.style.left=v.mark.toFixed(1)+'%'
 }
 return {read,update}
})()
if(typeof module!=='undefined')module.exports=LifeBar
