let recognizer=null,jobId=0
function getRecognizer(){
 if(recognizer)return recognizer
 const worker=new Worker(new URL('../asr/worker.mjs?v=pages1',document.baseURI),{type:'module'})
 const engine=recognizer={worker,ready:false,progress:0}
 const fail=()=>{
  if(recognizer!==engine)return
  worker.terminate();recognizer=null;nodeFor('#model').textContent='Retry Whisper'
  engine.fail?.()
  if(!engine.fail&&session.active&&voiceMode==='device')session.stop('Could not load on-device speech. Check internet and retry, or select Browser speech.')
 }
 const limit=setTimeout(fail,120000)
 worker.onerror=fail
 worker.onmessage=({data})=>{
  if(engine!==recognizer)return
  if(data.error){fail();return}
  if(data.ready){clearTimeout(limit);engine.ready=true}
  if(data.progress)engine.progress=data.progress
  if(voiceMode==='device')nodeFor('#model').textContent=engine.ready?'Whisper ready':'Loading Whisper · '+engine.progress+'%'
  if(data.id&&data.id===engine.id&&engine.receive){
   if(data.partial){if(typeof previewSpeech==='function')previewSpeech(data.partial);else nodeFor('#partial').textContent=data.partial;sayNote('Transcribing “'+data.partial+'”');return}
   nodeFor('#partial').textContent=''
   engine.receive(data.text,data)
  }
 }
 return engine
}
function audio16k(chunks,rate){
 const length=chunks.reduce((s,c)=>s+c.length,0)
 const samples=new Float32Array(length)
 let offset=0
 for(const chunk of chunks){samples.set(chunk,offset);offset+=chunk.length}
 const ratio=rate/16000,pcm=new Float32Array(Math.floor(length/ratio))
 let peak=0
 for(let i=0;i<pcm.length;i++){
  const a=Math.floor(i*ratio),b=Math.max(a+1,Math.floor((i+1)*ratio))
  let sum=0
  for(let j=a;j<b;j++)sum+=samples[j]
  pcm[i]=sum/(b-a);peak=Math.max(peak,Math.abs(pcm[i]))
 }
 const gain=Math.min(8,.85/Math.max(.01,peak))
 for(let i=0;i<pcm.length;i++)pcm[i]*=gain
 return pcm
}
function deviceTurn(done,status){
 const online=typeof voiceMode!=='undefined'&&voiceMode==='sarvam',ctrl=online?new AbortController():null
 const engine=online?{ready:true}:getRecognizer(),id=++jobId,ac=ctx,input=source
 const processor=ac.createScriptProcessor(1024,1,1),finish=nodeFor('#finish')
 const samples=[]
 let elapsed=0,start=0,last=0,loud=0,noise=.0015,closed=false,alive=true
 const placeTurn=typeof expectingPlace==='function'&&expectingPlace()
 const shortAnswer=pending||typeof candidates!=='undefined'&&candidates.length>0
 const background=[]
 let floor=.0015
 engine.id=id
 engine.fail=()=>done('',{fatal:true,message:'On-device speech failed. Check your connection and retry, or select Browser speech.'})
 function detach(){
  if(closed)return
  closed=true;processor.onaudioprocess=null
  try{input.disconnect(processor)}catch{}
  processor.disconnect();finish.hidden=true;finish.onclick=null
 }
 function decode(){
  if(closed)return
  detach()
  if(loud<.09){sayNote('Too quiet. Move closer to the microphone and try again.');done('');return}
  const pcm=audio16k(samples,ac.sampleRate)
  status('Transcribing…')
  sayNote(engine.ready?'Transcribing on this device…':'Speech captured. Preparing Whisper for first use. Keep this tab open.')
  engine.receive=(text,signal)=>{
   if(!alive)return
   if(!text||/^(thanks for watching|thank you for watching|music|silence|applause)$/i.test(clean(text))){
    sayNote('I missed that. Please repeat the issue and place.');done('');return
   }
   sayNote('Heard “'+text+'”')
   done(text,null,signal)
  }
  if(online){
   sayNote('Transcribing with Sarvam…')
   cloudCall('listen',wav([pcm],16000),ctrl.signal).then(x=>engine.receive(x.text,{})).catch(()=>{
    if(!alive)return
    setEngine('device');sayNote('Sarvam unavailable. Retrying the same audio on this device.')
    try{
     const local=getRecognizer();local.id=id;local.fail=engine.fail;local.receive=engine.receive
     local.worker.postMessage({id,pcm,placeTurn,language:lang.value==='auto'?'auto':spokenLocale().slice(0,2)},[pcm.buffer])
    }catch{engine.fail()}
   })
   return
  }
  engine.worker.postMessage({id,pcm,placeTurn,language:lang.value==='auto'?'auto':spokenLocale().slice(0,2)},[pcm.buffer])
 }
 sayNote(pending?'Listening · '+replyName()+' · Confirm, correct the details or cancel.':'Listening · '+replyName()+' · Pause when finished.')
 status('Listening · tap to stop')
 finish.hidden=false;finish.onclick=decode
 processor.onaudioprocess=e=>{
  if(closed)return
  const a=e.inputBuffer.getChannelData(0).slice(),dt=a.length/ac.sampleRate
  samples.push(a);elapsed+=dt
  const power=rms(a)
  // Estimate the room level from quieter frames, so steady fan noise doesn't
  // keep extending a turn. Keep the original beginning of the utterance.
  background.push(power)
  if(background.length>Math.ceil(.8/dt))background.shift()
  if(!start&&background.length>8){
   const sorted=background.slice().sort((a,b)=>a-b)
   floor=Math.min(.045,sorted[Math.floor(sorted.length*.2)])
  }
  const threshold=start?Math.max(.0035,noise*1.85,floor*1.55):Math.max(.0035,noise*2.35,floor*1.95)
  if(power>threshold){
   last=elapsed;loud+=dt
   if(!start&&loud>=.065){
    // A steady loud background at mic opening needs a short calibration.
    start=elapsed;status('Hearing you…')
   }
  }else if(!start){noise=.94*noise+.06*power;loud=0}
  if(!start&&samples.length>Math.ceil(.48/dt))samples.shift()
  if(start&&elapsed-start>.9&&background.length>=12){
   const sorted=background.slice().sort((a,b)=>a-b)
   const bottom=sorted[Math.floor(sorted.length*.15)],top=sorted[Math.floor(sorted.length*.85)]
   if(bottom>.004&&top<bottom*1.45){
    if(elapsed-start<1.12&&loud>elapsed-start*.92){start=0;loud=0;noise=bottom;floor=bottom;status('Listening · tap to stop')}
    else floor=Math.min(.045,bottom)
   }
  }
  const pause=shortAnswer&&elapsed-start<1.25 ? .35 : placeTurn ? .54 : .58
  if(start&&(elapsed-last>=pause||elapsed-start>=20))decode()
 }
 input.connect(processor);processor.connect(ac.destination)
 return ()=>{alive=false;ctrl?.abort();detach();if(engine.id===id){engine.fail=engine.receive=null;nodeFor('#partial').textContent=''}}
}
function speechTurn(done,status){
 if(voiceMode==='local')return whisperTurn(done,status)
 if(voiceMode==='device'||voiceMode==='sarvam'){
  if(source)return deviceTurn(done,status)
  let live=true,cancel
  status('Preparing microphone…')
  openMic().then(()=>{
   if(live)cancel=deviceTurn(done,status)
  }).catch(e=>{if(live)done('',{fatal:true,message:e.message})})
  return ()=>{live=false;cancel?.()}
 }
 const fallback=(text,error,signal)=>{
  if(!text&&error&&!error.fatal){
   setEngine('device')
   sayNote('Browser speech unavailable. Loading Whisper. Repeat when listening.')
   try{getRecognizer()}catch{return done('',{fatal:true,message:'Speech unavailable. Type your report instead.'})}
   done('');return
  }
  done(text,error,signal)
 }
 try{return browserTurn(fallback,status)}catch{fallback('',{message:'Speech unavailable'})}
}
document.querySelector('#model').onclick=()=>{
 if(voiceMode!=='device')return
 try{
  const engine=getRecognizer()
  nodeFor('#model').textContent=engine.ready?'Whisper ready':'Loading Whisper · '+engine.progress+'%'
  if(!session.active)sayNote('Wait for Whisper ready, then tap the microphone.')
 }catch{sayNote('Choose Browser speech or use keyboard dictation.')}
}
