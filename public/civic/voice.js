const nodeFor=s=>document.querySelector(s)
let stream,ctx,source,meter,frame,openId=0,testing=false,englishVoice=false,teluguVoice=false,brain=false,voiceMode='device'
const sayNote=t=>nodeFor('#voiceNote').textContent=t
const permissionMessage=e=>({
 NotAllowedError:'Mic blocked. Open this page directly in Safari or Chrome, allow Microphone in site settings and try again.',
 NotFoundError:'No microphone found. Connect one and try again.',
 NotReadableError:'Mic busy. Close other recording apps and try again.',
 AbortError:'Microphone connection interrupted. Try again.'
}[e.name]||e.message||'Unable to open microphone.')
function closeMic(){
 openId++;cancelAnimationFrame(frame)
 source?.disconnect();stream?.getTracks().forEach(t=>t.stop());ctx?.close().catch(()=>{})
 source=ctx=stream=meter=null
 nodeFor('#level').value=0;nodeFor('#partial').textContent=''
}
async function openMic(){
 closeMic()
 const id=openId
 if(!navigator.mediaDevices?.getUserMedia)throw Error('Open in a full browser tab on HTTPS or localhost to use the mic.')
 sayNote('Allow microphone access when prompted.')
 try{
  const ac=ctx=new (window.AudioContext || window.webkitAudioContext)()
  await ac.resume()
  if(id!==openId)return
  const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
  if(id!==openId){st.getTracks().forEach(t=>t.stop());return}
  stream=st;source=ac.createMediaStreamSource(st);meter=ac.createAnalyser()
  source.connect(meter)
  const data=new Float32Array(meter.fftSize)
  function draw(){
   if(id!==openId)return
   meter.getFloatTimeDomainData(data)
   const v=Math.min(1,rms(data)*9)
   nodeFor('#level').value=v
   nodeFor('#wave').style.transform='scaleY('+(.23+v*1.6)+')'
   if(testing&&v>.07&&!session.cancel)sayNote('Mic signal detected. Check that you hear the test sentence too.')
   frame=requestAnimationFrame(draw)
  }
  draw()
  st.getAudioTracks()[0].onended=()=>{if(id===openId){endTest();session.stop('Microphone disconnected. Reconnect, then start again.')}}
  sayNote(testing?'Speak now and watch the input meter.':'Mic connected. Wait for Listening, then speak. Tap again to finish.')
 }catch(e){if(id===openId)throw Error(permissionMessage(e))}
}
function rms(a){let n=0;for(const v of a)n+=v*v;return Math.sqrt(n/a.length)}
let hintsDisabled=false
function expectingPlace(){
 return typeof draft!=='undefined'&&draft.i!=null&&!draft.place&&!pending&&typeof candidates!=='undefined'&&!candidates.length&&!draft.suggested
}
function browserTurn(done,status){
 const r=new SR(),partial=nodeFor('#partial'),finishBtn=nodeFor('#finish')
 r.lang=spokenLocale();r.continuous=false;r.interimResults=true;r.maxAlternatives=3
 const placeTurn=expectingPlace()
 // Optional browser vocabulary support. Never bias confirmation or cancellation.
 if(!hintsDisabled&&'phrases' in r&&typeof SpeechRecognitionPhrase==='function'&&
    typeof pending!=='undefined'&&!pending&&!candidates.length&&!draft.suggested){
  try{
   const names=['Visakhapatnam','Gajuwaka','Duvvada','RK Beach','MVP Colony','Madhurawada','Akkayyapalem','Meghadripeta','Defence Colony','104 Area','NAD Junction','Rushikonda','Kurmannapalem','Dwaraka Nagar','Maddilapalem','Seethammadhara','VIIT']
   const clues=placeTurn?names:['streetlight','garbage','pothole','water pipe','drainage',...names]
   r.phrases=clues.map(t=>new SpeechRecognitionPhrase(t,placeTurn?2:1.25))
  }catch{hintsDisabled=true}
 }
 let finished=false,timer,firstSound=false,started=false,interim=''
 function cleanup(){
  finished=true;clearTimeout(timer)
  r.onend=r.onerror=r.onresult=r.onstart=r.onspeechstart=r.onspeechend=null
  finishBtn.hidden=true;finishBtn.onclick=null;partial.textContent=''
  try{r.abort()}catch{}
 }
 function end(text='',error,info){
  if(finished)return
  cleanup();done(text,error,info)
 }
 function unavailable(){
  if(interim){
   sayNote('Incomplete speech. No changes made.')
   if(typeof showIncomplete==='function')showIncomplete(interim)
   return end()
  }
  end('',{message:'Browser speech unavailable. Switching to Whisper.'})
 }
 function expiry(ms,fn){clearTimeout(timer);timer=setTimeout(fn,ms)}
 function waitForFinal(){
  if(finished)return
  status('Finishing…')
  expiry(1350,unavailable)
 }
 r.onstart=()=>{
  if(finished)return
  started=true;status('Listening · tap to stop')
  sayNote('Listening · '+replyName()+' · Speak now.')
  expiry(24000,()=>end())
 }
 r.onspeechstart=()=>{firstSound=true;status('Hearing you…');expiry(25000,()=>end())}
 r.onspeechend=waitForFinal
 r.onresult=e=>{
  if(finished||!e.results.length)return
  firstSound=true
  const parts=Array.from(e.results)
  const line=parts.map(x=>x[0].transcript).join(' ').trim()
  interim=line
  if(typeof previewSpeech==='function')previewSpeech(line);else partial.textContent=line;sayNote('Hearing “'+line+'”')
  // Only final transcripts can issue commands.
  if(parts.every(x=>x.isFinal)){
   const final=line
   sayNote('Heard “'+final+'”')
   const alternatives=parts.length===1&&placeTurn?Array.from(parts[0]).slice(1,3).map(x=>x.transcript.trim()):[]
   end(final,null,{alternatives})
  }else{
   // Ask for a final result sooner only for an isolated, stable short answer.
   const brief=/^(?:yes|no|okay|cancel|confirm|haan|nahi|हाँ|हां|नहीं|అవును|వద్దు|avunu|vaddu)[.!?]?$/i.test(line)
   if(brief&&typeof pending!=='undefined'&&(pending||typeof candidates!=='undefined'&&candidates.length)){
    expiry(430,()=>{waitForFinal();try{r.stop()}catch{unavailable()}})
   }else expiry(5500,unavailable)
  }
 }
 r.onerror=e=>{
  if(finished)return
  if(e.error==='phrases-not-supported'&&!hintsDisabled){hintsDisabled=true;return end()}
  if(e.error==='not-allowed'||e.error==='audio-capture')return end('',{fatal:true,message:'Check microphone access in browser settings, then try again.'})
  if(e.error==='no-speech')return interim?unavailable():end()
  unavailable()
 }
 r.onend=()=>{
  if(finished)return
  if(firstSound||!started)return unavailable()
  end()
 }
 finishBtn.hidden=false
 finishBtn.onclick=()=>{waitForFinal();try{r.stop()}catch{end()}}
 status('Connecting…')
 expiry(6500,unavailable)
 try{r.start()}catch{unavailable()}
 return cleanup
}
function wav(chunks,rate){
 const len=chunks.reduce((n,x)=>n+x.length,0)
 const data=new DataView(new ArrayBuffer(44+len*2))
 const str=(i,s)=>[...s].forEach((c,j)=>data.setUint8(i+j,c.charCodeAt(0)))
 const u32=(i,x)=>data.setUint32(i,x,true),u16=(i,x)=>data.setUint16(i,x,true)
 str(0,'RIFF');u32(4,36+len*2);str(8,'WAVEfmt ');u32(16,16);u16(20,1);u16(22,1);u32(24,rate);u32(28,rate*2);u16(32,2);u16(34,16);str(36,'data');u32(40,len*2)
 let i=44;for(const chunk of chunks)for(const v of chunk){data.setInt16(i,Math.max(-1,Math.min(1,v))*32767,true);i+=2}
 return data.buffer
}
function whisperTurn(done,status){
 const ac=ctx,input=source,processor=ac.createScriptProcessor(2048,1,1),ctrl=new AbortController()
 let chunks=[],time=0,started=0,last=0,above=0,noise=.003,timeout,disconnected=false
 function detach(){
  if(disconnected)return
  disconnected=true;processor.onaudioprocess=null;input.disconnect(processor);processor.disconnect()
 }
 processor.onaudioprocess=e=>{
  const a=e.inputBuffer.getChannelData(0).slice(),dt=a.length/ac.sampleRate
  time+=dt;chunks.push(a)
  const power=rms(a)
  if(power>Math.max(.009,noise*3)){
   last=time;above+=dt
   if(!started&&above>.075){started=time;status('Hearing you…')}
  }else if(!started){noise=.95*noise+.05*power;above=0}
  if(!started&&chunks.length>Math.ceil(.42/dt))chunks.shift()
  if(!started||(time-last<.88&&time-started<16))return
  detach()
  if(above<.15){done('');return}
  status('Transcribing locally…')
  timeout=setTimeout(()=>ctrl.abort(),35000)
  fetch('/api/stt?lang='+(lang.value==='auto'?'auto':spokenLocale().slice(0,2))+'&hint='+spokenLocale().slice(0,2),{method:'POST',headers:{'Content-Type':'audio/wav','X-Vaani':'1'},body:wav(chunks,ac.sampleRate),signal:ctrl.signal})
   .then(async r=>{if(!r.ok)throw Error();return r.json()}).then(x=>done(x.text))
   .catch(()=>done('',{message:'Local transcription failed. Check the launcher window.'}))
 }
 source.connect(processor);processor.connect(ac.destination)
 return ()=>{detach();ctrl.abort();clearTimeout(timeout)}
}
function playback(en,tel,done,locale=turnLanguage){
 if(voiceMode==='sarvam'&&audio&&ctx&&nodeFor('#tone').value==='soft')return cloudVoice(en,tel,done,locale)
 if(voiceMode!=='local')return systemPlayback(en,tel,done,locale)
 const localHi=hindi()&&hindiVoice
 if(hindi()&&!localHi||te()&&!teluguVoice)return systemPlayback(en,tel,done)
 
 const localTe=te()&&tel&&teluguVoice
 if(!audio||nodeFor('#tone').value==='device'||(!localTe&&!localHi&&!englishVoice))return systemPlayback(en,tel,done)
 const spoken=localHi?(tel&&/[ऀ-ॿ]/.test(tel)?tel:localLine(en)):localTe?tel:en
 const ctrl=new AbortController()
 let alive=true,node,fallback
 const ac=ctx||new (window.AudioContext || window.webkitAudioContext)()
 ac.resume().catch(()=>{})
 fetch('/api/tts',{method:'POST',headers:{'Content-Type':'application/json','X-Vaani':'1'},body:JSON.stringify({text:spoken,lang:localHi?'hi':localTe?'te':'en'}),signal:ctrl.signal})
 .then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()})
 .then(b=>ac.decodeAudioData(b)).then(buffer=>{
   if(!alive)return
   node=ac.createBufferSource();node.buffer=buffer;node.playbackRate.value=1.025;node.connect(ac.destination)
   node.onended=done;node.start()
 }).catch(()=>{if(alive)fallback=systemPlayback(en,tel,done)})
 return ()=>{
  alive=false;ctrl.abort();fallback?.()
  if(node){node.onended=null;try{node.stop()}catch{}}
  if(ac!==ctx)ac.close().catch(()=>{})
 }
}
function systemPlayback(en,translated,done,locale=turnLanguage){
 if(!audio){queueMicrotask(done);return}
 const code=locale.slice(0,2),clipCode=locale==='hi-mix'?'mix':code
 let text=code==='en'?en:translated
 // Keep the full dispatch details in the transcript while speaking a short question.
 if(code==='en'&&en.includes('I recommend')){
  const ticket=en.match(/Open job (V[0-9]+)/)?.[1]
  text=en.split('. I recommend')[0]+'. '+(ticket?'Same spot as '+ticket+'?':'Shall I file this complaint?')
 }
 if(code==='en'&&en.startsWith('Did you mean '))text=en.split('?')[0]+'?'
 if(code==='en'&&en.startsWith('Where is it?'))text='Which area or landmark?'
 const chosen=preferredVoice(code)
 const useClip=()=>promptAudio(en,done,clipCode)
 // Never let the system silently substitute an English voice for an Indic reply.
 if(!synth||!chosen||!text||code==='hi'&&!/[ऀ-ॿ]/.test(text)||code==='te'&&!/[ఀ-౿]/.test(text))return useClip()
 let live=true,timer,backup,u,started=false
 const reset=()=>{clearTimeout(timer);if(u)u.onstart=u.onend=u.onerror=null}
 const fallback=()=>{
  if(!live||backup)return
  reset();try{synth.cancel()}catch{}
  backup=useClip()
 }
 try{
  u=new SpeechSynthesisUtterance(text)
  u.voice=chosen;u.lang=chosen.lang
  const soft=nodeFor('#tone').value==='soft'
  u.rate=soft?1.03:1.06;u.pitch=soft?1.07:1;u.volume=soft?.94:1
  u.onstart=()=>{started=true;clearTimeout(timer)}
  u.onend=()=>{if(live){reset();done()}}
  u.onerror=fallback
  timer=setTimeout(()=>{if(!started)fallback()},1100)
  synth.resume();synth.speak(u)
 }catch{fallback()}
 return ()=>{live=false;reset();backup?.();try{synth.cancel()}catch{}}
}
const session=new VoiceSession({
 open:()=>voiceMode==='browser'?undefined:openMic(),close:closeMic,note:sayNote,
 state:(s,on)=>{
  nodeFor('#hint').textContent=s;nodeFor('#mic').setAttribute('aria-pressed',String(on))
  nodeFor('.sky').classList.toggle('live',on)
  nodeFor('#engine').disabled=on;nodeFor('#check').disabled=on
  const interrupt=nodeFor('#interrupt')
  interrupt.hidden=!on||!s.startsWith('Speaking')
  if(!on)nodeFor('#wave').style.transform=''
 },
 play:playback,
 // The greeting is already visible. Start listening on the first tap.
 welcome:()=>{},
 listen:speechTurn,
 isStop:s=>hindi()&&/^(माइक बंद करो|सुनना बंद करो|mic band karo|sunna band karo)$/.test(clean(s))||clean(s).endsWith(' ఆపు')||/^(stop listening|stop|goodbye|end call|end conversation|మాట్లాడటం ఆపు|ఆపు|స్టాప్)$/.test(clean(s)),
 accept:(text,valid,signal)=>respond(text,valid,signal,true)
})
const interruptButton=document.createElement('button')
interruptButton.id='interrupt';interruptButton.className='primary';interruptButton.hidden=true
interruptButton.textContent='Skip reply and listen'
interruptButton.onclick=()=>{if(session.active)session.next(100)}
nodeFor('#finish').after(interruptButton)
let testTimer
function endTest(){
 if(!testing)return
 testing=false;nodeFor('#level').hidden=voiceMode==='browser';clearTimeout(testTimer);session.stop();nodeFor('#check').textContent='Test mic & audio'
}
nodeFor('#check').onclick=async()=>{
 if(testing){endTest();return}
 testing=true;nodeFor('#level').hidden=false;nodeFor('#check').textContent='End test'
 try{
  await openMic()
  if(!testing)return
  audio=true;nodeFor('#sound').textContent='Audio on'
  session.say('Vaani is ready. Say hello to check the microphone.','వాణి సిద్ధంగా ఉంది. మైక్ పరీక్షించడానికి మాట్లాడండి.')
  testTimer=setTimeout(endTest,9000)
 }catch(e){endTest();sayNote(e.message)}
}
nodeFor('#mic').onclick=()=>{
 endTest()
 if(session.active)session.stop('Conversation stopped. Microphone released.')
 else {session.start();if(voiceMode==='device')try{getRecognizer()}catch{session.stop('On-device speech could not start. Select Browser speech.')}}
}
function setEngine(mode){
 voiceMode=mode
 nodeFor('#engine').value=mode
 nodeFor('#model').hidden=mode!=='device'
 nodeFor('#level').hidden=mode==='browser'&&!testing
 nodeFor('#model').textContent=recognizer?.ready?'Whisper ready':'Load Whisper · 65 MB'
 sayNote(mode==='sarvam'?'Sarvam online · Speech is sent for transcription.':mode==='device'?'On-device speech · First use downloads about 65 MB.':'Fast speech may use your browser’s online service. Choose Whisper for on-device audio.')
 notice()
}
nodeFor('#engine').onchange=e=>{
 setEngine(e.target.value)
 try{sessionStorage.setItem('vaani-engine',voiceMode)}catch{}
 if(voiceMode==='device')try{getRecognizer()}catch{sayNote('Whisper unavailable. Try browser speech.')}
}
window.addEventListener('pagehide',()=>{endTest();session.stop()})
