// CI only: a Japanese browser and patience for software rendering.
for(const name of ['playwright','playwright-core']){
 const {chromium}=require(name),launch=chromium.launch.bind(chromium)
 chromium.launch=async o=>{
  const b=await launch({...o,channel:'chrome',args:[...(o?.args||[]),'--ignore-gpu-blocklist','--use-angle=swiftshader']}),ja=x=>({locale:'ja-JP',timezoneId:'Asia/Tokyo',...x})
  const slow=p=>{const set=p.setDefaultTimeout.bind(p);set(60000);p.setDefaultTimeout=n=>set(Math.max(60000,n*2));return p}
  const page=b.newPage.bind(b),ctx=b.newContext.bind(b)
  b.newPage=async x=>slow(await page(ja(x)))
  b.newContext=async x=>{const c=await ctx(ja(x)),np=c.newPage.bind(c);c.newPage=async()=>slow(await np());return c}
  return b
 }
}
