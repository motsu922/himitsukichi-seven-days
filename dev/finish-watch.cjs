// Drive the normal in-world clock up to the end of ONE journey. This runs
// every gameplay callback, including completion, disposal and queue scheduling.
function advance(optional=false){
 if(optional==='install'){window.finishWatch=advance;return}
 const stage=Journey.current?.stage
 if(!stage){
  if(optional)return false
  throw Error('Expected a playing journey')
 }
 const previous=Tempo.rate
 try{
  Tempo.set(3)
  const pause=document.querySelector('#pauseWatch')
  if(pause?.getAttribute('aria-label')==='再生')pause.click()
  const origin=CampTime.now()
  for(let n=0;n<12000&&Journey.current?.stage===stage;n++)stage.onFrame(origin+540*n)
  if(Journey.current?.stage===stage)throw Error('Journey did not finish: '+document.querySelector('#phase')?.textContent)
  return true
 }finally{Tempo.set(previous)}
}
module.exports=async function finishWatch(page,optional=false){
 if(!optional)await page.locator('#watchBar').waitFor()
 return page.evaluate(advance,optional)
}
module.exports.install=page=>page.evaluate(advance,'install')
