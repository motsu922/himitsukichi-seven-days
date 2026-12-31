// Keep the same safe-area anchor when menus and the clock move.
const LifeBar=(()=>{
 function read(s,row=CampScore.today(s)){
  const {score}=row,best=s.joys?.best||0
  const hint=score+' YP  /  '+best+' YP'
  return {score,best,hint,fill:Math.min(100,100*score/(best||CampScore.maxReward))}
 }
 function update(s,row){
  let b=document.getElementById('lifeBar')
  if(!b){
   b=document.createElement('button')
   b.type='button';b.id='lifeBar';b.dataset.a='scoreBook'
   b.innerHTML='<b>今日のYP</b><strong></strong><span class="lifeMeter"><i></i></span><b class="ypRecord"><span>自己ベスト</span> <span></span></b>'
   document.body.append(b)
  }
  const v=read(s,row)
  b.dataset.score=v.score
  b.querySelector('strong').textContent=v.score
  b.querySelector('.ypRecord span:last-child').textContent=v.best||'—'
  b.title=YaeiLocale.translate('今日のYP')+' '+v.score+' · '+YaeiLocale.translate('自己ベスト')+' '+(v.best||'—')
  b.setAttribute('aria-label',b.title)
  b.querySelector('.lifeMeter i').style.width=v.fill.toFixed(1)+'%'
 }
 return {read,update}
})()
if(typeof module!=='undefined')module.exports=LifeBar
