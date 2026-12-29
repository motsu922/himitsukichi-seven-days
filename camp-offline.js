// The portable single-file build needs neither a server nor a worker.
;(()=>{
 if(!window.isSecureContext||!navigator.serviceWorker||!document.currentScript?.src)return
 const url=new URL('sw.js',document.currentScript.src)
 if(!/^https?:$/.test(url.protocol))return
 const register=async()=>{
  try{
   const registration=await navigator.serviceWorker.register(url.href,{updateViaCache:'none'})
   // A new release may change the HTML and scripts without changing sw.js.
   registration.active?.postMessage('yaei-refresh')
  }catch{} // Registration can be disabled by the browser. Online play still works.
 }
 if(document.readyState==='complete')register()
 else window.addEventListener('load',register,{once:true})
})()
