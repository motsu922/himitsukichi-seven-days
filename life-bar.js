// 生活レベル as one thin line across the top of the screen, apart from the
// camper's own meters (user's ask and pick, Dec 31: 「すごいシンプルなもの」).
const LifeBar=(()=>{
 function read(s){
  const {score,bonus}=Game.comfort(s),care=CarePanel.count(s)
  const hint='生活レベル '+score+(bonus?' ・ 満足度の回復 ＋'+bonus:'')+(care?' ・ 要手入れ '+care+'点':'')
  return {score,hint,fill:100*score/(100+score)}
 }
 function make(){
  const b=document.createElement('button')
  b.type='button';b.id='lifeBar';b.dataset.a='vitals'
  b.innerHTML='<b>生活レベル</b><span class="lifeMeter"><i></i></span><strong></strong>'
  document.body.append(b)
  return b
 }
 function update(s){
  const b=document.getElementById('lifeBar')||make(),v=read(s),find=q=>b.querySelector(q)
  b.dataset.score=v.score;b.title=v.hint;b.setAttribute('aria-label',v.hint+' ・ 内訳を見る')
  find('strong').textContent=v.score
  find('.lifeMeter i').style.width=Math.max(0,v.fill).toFixed(1)+'%'
 }
 return {read,update}
})()
if(typeof module!=='undefined')module.exports=LifeBar
