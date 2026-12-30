// All partial speech is read-only. Cache likely intents for the final turn.
const inference=new Map()
function infer(text){
 if(inference.has(text))return inference.get(text)
 const data=parse(text)
 if(inference.size>=8)inference.delete(inference.keys().next().value)
 inference.set(text,data)
 return data
}
let previewTimer
function previewSpeech(text){
 clearTimeout(previewTimer)
 const box=nodeFor('#partial')
 box.textContent=text
 previewTimer=setTimeout(()=>{
  if(box.textContent!==text||!text)return
  const s=normalTurn(text),{hits}=infer(s)
  const p=locationEvidence(s,hits.length>0,expectingPlace())
  const summary=[hits.length===1?issues[hits[0]][0]:'',p.strong&&p.points.length===1?pointName(p.points[0]):''].filter(Boolean)
  if(summary.length)box.textContent=text+' · '+summary.join(' · ')+'?'
 },130)
}
let cloudOn=false
async function cloudCall(task,body,signal){
 const wavInput=task==='listen'
 const res=await fetch(endpoint+'&assist='+task,{method:'POST',signal,
 headers:{'X-Vaani':'1','X-Vaani-Demo':demoSession,'X-Vaani-Cloud':'opt-in','X-Vaani-Language':lang.value==='auto'?'auto':spokenLocale(),'Content-Type':wavInput?'audio/wav':'application/json'},
 body:wavInput?body:JSON.stringify(body)})
 if(!res.ok)throw Error('Cloud unavailable')
 return res.json()
}
async function enrich(text){
 if(!cloudOn||!profile.cloud.understand||voiceMode==='device'||text.length>500)return
 const raw=normalTurn(text)
 if(raw.split(' ').length<3||/^(yes|no|ok|cancel|confirm|submit|status|track|stop|help|change|thanks|new report)\b/.test(raw))return
 const {hits}=infer(raw)
 if(hits.length||locationEvidence(raw,false,true).strong)return
 try{return await cloudCall('understand',{text,topic:draft.i},AbortSignal.timeout(2200))}
 catch{sayNote('Using local interpretation.')}
}
function cloudVoice(en,tel,done,locale){
 const ctrl=new AbortController()
 let playing,backup,live=true
 const timeout=setTimeout(()=>ctrl.abort(),2800)
 cloudCall('speak',{lang:spokenLocale(),text:locale==='en-IN'?en:tel},ctrl.signal).then(async data=>{
  clearTimeout(timeout)
  if(!live)return
  if(!data.audio)throw Error()
  const bytes=Uint8Array.from(atob(data.audio),v=>v.charCodeAt(0))
  const ac=ctx
  const buffer=await ac.decodeAudioData(bytes.buffer)
  if(!live)return
  playing=ac.createBufferSource();playing.buffer=buffer;playing.connect(ac.destination)
  playing.onended=()=>{if(live)done()};playing.start()
 }).catch(()=>{if(live)backup=systemPlayback(en,tel,done,locale)})
 return ()=>{live=false;clearTimeout(timeout);ctrl.abort();backup?.();if(playing){playing.onended=null;playing.stop()}}
}
function setupCloud(){
 const services=profile.cloud
 if(!services||!Object.values(services).some(Boolean))return
 if(services.understand)setupPhoto()
 const row=document.createElement('div')
 nodeFor('#voiceNote').after(row)
 const toggle=el(row,'input','')
 toggle.type='checkbox';toggle.id='cloudOpt'
 const names=[services.speech?'Sarvam for voice':'',services.understand?'Gemini for unclear messages':'',services.places?'Google Maps for searches':''].filter(Boolean)
 el(row,'label',' Allow '+names.join(', ')+'. Use fictional details only.').htmlFor=toggle.id
 toggle.onchange=()=>{
  session.stop();messageVersion++;cloudOn=toggle.checked
  if(services.speech){
   if(cloudOn){nodeFor('#engine').add(new Option('Sarvam · Online','sarvam'));setEngine('sarvam')}
   else{nodeFor('#engine option[value=sarvam]')?.remove();setEngine(SR?'browser':'device')}
  }
  if(!cloudOn)results.replaceChildren()
 }
}
function googleLookup(value){
 if(value.length<3||/(?:\d[ -]*){10}|@/.test(value))return
 if(!cloudOn||!profile.cloud.places){
  const link=el(results,'a','Check this search in Google Maps')
  link.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(value+', Visakhapatnam')
  link.target='_blank';link.rel='noopener noreferrer'
  return
 }
 const b=btn(results,'Check Google Maps',async()=>{
  b.disabled=true
  try{
   const data=await cloudCall('places',{text:value},AbortSignal.timeout(4000))
   if(!cloudOn||!b.isConnected||query.value.trim()!==value)return
   b.textContent='Google Maps'
   if(!data.places.length)el(results,'p','No matching places.')
   for(const item of data.places){
    const link=el(results,'a',item.label)
    link.rel='noopener noreferrer';link.target='_blank';link.href=item.url;link.style.display='block'
   }
  }catch{b.textContent='Maps unavailable. Try again';b.disabled=false}
 })
}
function setupPhoto(){
 const panel=document.createElement('details')
 nodeFor('#description').closest('label').after(panel)
 el(panel,'summary','Suggest a category from a photo')
 el(panel,'p','Use a fictional scene without people, IDs or private details. Analyse sends a resized photo to Gemini. The photo is not attached to the ticket.')
 const file=el(panel,'input','')
 file.type='file';file.accept='image/jpeg,image/png,image/webp';file.setAttribute('aria-label','Issue photo')
 const feedback=el(panel,'p','')
 let version=0
 file.onchange=()=>{version++;feedback.replaceChildren()}
 const check=btn(panel,'Analyse with Gemini',async()=>{
  const input=file.files[0],stamp=++version
  if(!input||input.size>8000000){feedback.textContent='Choose an image under 8 MB.';return}
  check.disabled=true;feedback.textContent='Checking photo…'
  try{
   const bmp=await createImageBitmap(input)
   const canvas=document.createElement('canvas'),scale=Math.min(1,720/Math.max(bmp.width,bmp.height))
   canvas.width=bmp.width*scale;canvas.height=bmp.height*scale
   canvas.getContext('2d').drawImage(bmp,0,0,canvas.width,canvas.height);bmp.close()
   if(stamp!==version)return
   const {issue}=await cloudCall('photo',{text:canvas.toDataURL('image/jpeg',.76).split(',')[1]},AbortSignal.timeout(6500))
   if(stamp!==version)return
   feedback.textContent=issues[issue]?'Suggested category · ':'No clear match. Choose the category yourself.'
   if(issues[issue])btn(feedback,'Use '+issues[issue][0],()=>{nodeFor('#category').value=String(issue);feedback.textContent='Review the category before submitting.'})
  }catch{feedback.textContent='Photo analysis unavailable. Select a category manually.'}
  finally{check.disabled=false}
 })
}
