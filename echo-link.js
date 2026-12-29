// Optional, public prototype relay. The only application message is one fixed
// signal with a new nonce. No account, microphone, coordinates or free text.
function EchoLink(onReceive,onStatus){
 const topic='himitsukichi-seven-days/echo/v1'
 const cooldown=6000
 let active=false,status='off',socket=null,channel=null
 let retry=0,retryDelay=15000,heartbeat=0,deadline=0
 let lastSent=-Infinity,lastReceived=-Infinity
 const seen=new Set()
 const nonce=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),n=>n.toString(16).padStart(2,'0')).join('')
 function report(next){
  if(status===next)return
  status=next;onStatus(next)
 }
 function remember(signal){
  seen.add(signal)
  if(seen.size>64)seen.delete(seen.values().next().value)
 }
 function receive(signal){
  if(!active||typeof signal!=='string'||signal.length!==23||!/^Y1\.[0-9a-f]{20}$/.test(signal)||seen.has(signal))return
  const now=performance.now()
  if(now-lastReceived<cooldown)return
  remember(signal);lastReceived=now
  onReceive()
 }

 // Fixed MQTT 3.1.1 subset: clean session, one exact subscription, QoS 0,
 // no retained publications. All outgoing frames have one-byte lengths.
 const ascii=str=>Array.from(str,c=>c.charCodeAt(0))
 const field=str=>[0,str.length,...ascii(str)]
 const topicField=field(topic)
 function packet(code,body=[]){
  return new Uint8Array([code,body.length,...body])
 }
 function disconnect(){
  clearTimeout(deadline);clearInterval(heartbeat)
  const ws=socket;socket=null
  if(!ws)return
  ws.onopen=ws.onclose=ws.onerror=ws.onmessage=null
  if(ws.readyState===1)ws.send(packet(0xe0))
  ws.close()
 }
 function offline(){
  disconnect()
  if(!active)return
  clearTimeout(retry)
  retry=setTimeout(connect,retryDelay)
  retryDelay=Math.min(120000,retryDelay*2)
  report('local')
 }
 function connect(){
  if(!active)return
  let ws
  try{ws=socket=new WebSocket('wss://demo.tbmq.io/mqtt','mqtt')}
  catch{offline();return}
  ws.binaryType='arraybuffer'
  let phase='connecting',pending=new Uint8Array()
  deadline=setTimeout(offline,11000)
  ws.onclose=ws.onerror=offline
  ws.onopen=()=>{
   // The public broker requires the literal username "demo".
   ws.send(packet(0x10,[...field('MQTT'),4,0x82,0,60,...field('hk'+nonce()),...field('demo')]))
  }
  function dispatch(code,body){
   if(phase==='connecting'){
    if(code!==0x20||body.length!==2||body[0]||body[1])return offline()
    phase='subscribing'
    ws.send(packet(0x82,[0,1,...topicField,0]))
   }else if(phase==='subscribing'){
    if(code!==0x90||body.length!==3||body[0]!==0||body[1]!==1||body[2]!==0)return offline()
    phase='ready';clearTimeout(deadline);retryDelay=15000
    heartbeat=setInterval(()=>{
     if(ws.readyState!==1)return offline()
     ws.send(packet(0xc0))
     deadline=setTimeout(offline,15000)
    },30000)
    report('online')
   }else if(code===0xd0&&!body.length){
    clearTimeout(deadline)
   }else if(code===0x30&&body.length===topicField.length+23&&topicField.every((byte,k)=>body[k]===byte)){
    receive(String.fromCharCode(...body.subarray(topicField.length)))
   }
  }
  ws.onmessage=event=>{
   if(!(event.data instanceof ArrayBuffer)||event.data.byteLength>2048){pending=new Uint8Array();return}
   // WebSocket chunks can split or combine MQTT packets. Reject oversized
   // packets instead of buffering unbounded input from the public topic.
   const chunk=new Uint8Array(pending.length+event.data.byteLength)
   chunk.set(pending);chunk.set(new Uint8Array(event.data),pending.length)
   let offset=0
   while(offset+2<=chunk.length&&socket===ws){
    const length=chunk[offset+1]
    if(length>=128){pending=new Uint8Array();return}
    const end=offset+2+length
    if(end>chunk.length)break
    dispatch(chunk[offset],chunk.subarray(offset+2,end))
    offset=end
   }
   pending=chunk.slice(offset)
  }
 }
 function start(){
  if(active)return
  active=true
  try{
   channel=new BroadcastChannel(topic)
   channel.onmessage=event=>receive(event.data)
  }catch{channel=null}
  window.addEventListener('pagehide',stop)
  report('connecting')
  connect()
 }
 function stop(){
  if(!active)return
  active=false
  clearTimeout(retry);disconnect()
  channel?.close();channel=null
  window.removeEventListener('pagehide',stop)
  report('off')
 }
 function send(){
  const now=performance.now()
  if(!active||now-lastSent<cooldown)return false
  const online=status==='online'&&socket?.readyState===1
  if(!online&&!channel)return false
  const signal='Y1.'+nonce()
  remember(signal);lastSent=now
  channel?.postMessage(signal)
  if(online)socket.send(packet(0x30,[...topicField,...ascii(signal)]))
  return true
 }
 return {start,stop,send}
}
