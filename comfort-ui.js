// The camp still affects real recovery. Its furnishings are not daily YP.
const ComfortUI=(()=>{
 function detail(s){
  const {bonus,factors}=Game.comfort(s)
  const rows=factors.map(f=>'<p>'+icon(f.points===f.max?'check':'right',15)+' <b>'+f.label+'</b>　'+f.tip+'</p>').join('')
  return '<section id="comfortDetails"><div>'+CampIcons.icon('comfort',18)+'居心地</div>'+
   (bonus?'<p>休憩・食事で満足度 ＋'+bonus+'</p>':'')+rows+CarePanel.link(s)+'</section>'
 }
 return {detail}
})()
