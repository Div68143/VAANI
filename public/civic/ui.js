const historyBox=$('#history'),actions=$('#actions'),lang=$('#lang'),synth=window.speechSynthesis,SR=window.SpeechRecognition||window.webkitSpeechRecognition
let draft={},pending=false,current=null,audio=true,storage=true
if(profile.prefs){lang.value=profile.prefs.lang;$('#tone').value=profile.prefs.voice}
function te(){return turnLanguage==='te-IN'}
function tr(a,b){return te()?b:localLine(a)}
function preferredVoice(code){
 const choices=(synth?.getVoices()||[]).filter(v=>v.lang.toLowerCase().startsWith(code))
 if($('#tone').value==='device')return choices.find(v=>v.default)||choices[0]
 const rank=v=>(/swara|kalpana|shruti|heera|neerja|pallavi|samantha|zira|female|aria|jenny|susan|karen|sonia|siri|priya|veena/i.test(v.name)?5:0)+(/[-_]in$/i.test(v.lang)?2:0)
 return choices.sort((a,b)=>rank(b)-rank(a))[0]
}
function voice(){return preferredVoice(hindi()?'hi':te()?'te':'en')}
function notice(msg=''){
 $('#notice').textContent=(!storage?'Memory only. ':'')+(msg||(voiceMode!=='browser'?'Local speech recognition. Use fictional reports. ':!SR?'Voice input unavailable. Use keyboard dictation or type below. ': 'Speech may use your browser’s online service. Use fictional reports. ')+ (hindi()&&!voice()?'Using built-in Hindi prompts. ':'')+(te()&&!teluguVoice&&!voice()?'Using built-in Telugu prompts.':''))
}
if(synth)synth.onvoiceschanged=()=>notice()
function speak(en,tel,translated,locale=turnLanguage){
 const text=locale==='te-IN'?tel:locale.startsWith('hi')?translated:en
 session.say(en,text,locale)
}
function reply(en,tel,play=true){
 const translated=localLine(en),locale=turnLanguage
 actions.replaceChildren()
 const title=el(historyBox,'div','VAANI','label')
 btn(title,'Replay',()=>{audio=true;$('#sound').textContent='Audio on';speak(en,tel,translated,locale)})
 const box=el(historyBox,'div',tr(en,tel||en),'bubble')
 box.lang=spokenLocale();title.firstChild.textContent='VAANI · '+replyName()+' '
 historyBox.scrollTop=historyBox.scrollHeight;requestAnimationFrame(()=>historyBox.scrollTop=historyBox.scrollHeight)
 if(play)speak(en,tel,translated)
}
function select(text,value=text,primary=false){btn(actions,text,()=>send(value),primary?'primary':'')}
function start(){
 messageVersion++;
 clearLocation();
 if(session.active)session.next();else session.clear();draft={};current=null;pending=false;historyBox.replaceChildren()
 reply('Tell me the issue and a nearby landmark. I’ll check for an open job before assigning a crew.','మీ సమస్య ఏమిటి? దగ్గరలో ఉన్న ప్రదేశం పేరు చెప్పండి.',false)
 select('Choose issue','report');select('Supported places','places');select('Track latest','status')
}
function choosePlace(){
 clearLocation()
 reply('Where is it? Just say the street or a nearby landmark.','ఏ ప్రదేశం దగ్గర? పేరు చెప్పండి లేదా కింద ఎంచుకోండి.')
 for(const n of ['104 Area','Defence Colony','RK Beach','MVP Colony'])select(n);select('Cancel')
}
function chooseIssue(){
 reply('Which issue should I handle first?'+(draft.place?' Location · '+draft.place:' Please choose one.'),(draft.place?draft.place+' · ':'')+'ఏ సమస్యను పరిష్కరించాలి?')
 issues.forEach(([name,,,labels])=>select(name,labels.split('|')[0]));select('Cancel')
}
function review(){
 if(candidates.length||draft.suggested)return askSpot()
 if(draft.i==null)return chooseIssue()
 if(!draft.place)return choosePlace()
 pending=true
 const x=matching(draft,orders),[name,team,t]=issues[draft.i],p=priority({count:(x?.count||0)+1,blocked:x?.blocked||draft.blocked})
 const detail=name+(draft.scope?' ('+draft.scope+')':'')+' near '+draft.place+(draft.unmapped?' (address only, no map pin)':'')+'. I recommend the '+team+' team'
 if(x){
 reply(detail+'. Open job V'+x.id+' matches. Same exact spot? Linking gives '+p+'. Say yes to link, change place to move the pin, or cancel.',draft.place+' దగ్గర '+t+'. ఇదే చోటా? కలపడానికి అవును నమోదు చేయండి, లేదా ప్రదేశం మార్చండి.')
 select('Link V'+x.id,'yes',true)
 }else{
 reply(detail+'. '+(draft.blocked?'Access is blocked, so this is urgent. ':'')+'Priority '+p+'. Shall I send it to the municipal desk? Say yes or cancel.',draft.place+' దగ్గర '+t+(draft.unmapped?' (మ్యాప్ పిన్ లేదు)':'')+'. నమోదు చేయాలా? అవును నమోదు చేయండి లేదా వద్దు అనండి.')
 select('Confirm','yes',true)
 }
 select('Change place');select('Cancel')
}
function receipt(x){
 if(!$("#manual").hidden){draft={};modes(false)}
 current=x.id;pending=false;draft={};clearLocation();plotJobs([x]);focusJob(x,false)
 const [name,team]=issues[x.i]
 reply('Your ticket is V'+x.id+' for '+name.toLowerCase()+' near '+x.place+'. '+(x.crew||team)+' · '+priority(x)+' · '+statusOf(x)+' · '+x.count+' report'+(x.count===1?'':'s')+'.'+(x.state===2?' Is it fixed? Say fixed or still broken.':''),'ఫిర్యాదు నంబర్ '+x.id+'. '+(x.crew===''?'ఫిర్యాదు అందింది.':['పని కేటాయించబడింది','పని జరుగుతోంది','సమస్య పరిష్కారమైందా?','పరిష్కారమైంది'][x.state]))
 if(x.state===2){select('Yes, fixed','fixed',true);select('Still broken','reopen')}
 btn(actions,'Track V'+x.id,()=>$('#mine').scrollIntoView({behavior:'smooth'}));btn(actions,'New report',start)
}
function showIncomplete(text){
 const last=el(historyBox,'div','Incomplete · '+text,'bubble mine')
 btn(last,'Edit transcript',()=>{session.stop();$('#message').value=text;$('#message').focus()})
 historyBox.scrollTop=historyBox.scrollHeight
}
function missedPlace(rejected=false){
 const first=!draft.missed
 draft.missed=true
 if(rejected)reply('Okay, I won’t use that suggestion. Which place should I use?','సరే, ఆ ప్రదేశాన్ని ఎంచుకోలేదు. ఏ ప్రదేశమో చెప్పండి.')
 else reply('I didn’t recognize a place. The map is unchanged. Say the area name or choose a location below.','ప్రదేశం అర్థం కాలేదు. మ్యాప్ మార్చలేదు. ప్రాంతం చెప్పండి లేదా కింద ఎంచుకోండి.',first)
 for(const name of ['104 Area','Defence Colony','RK Beach','MVP Colony'])select(name)
 btn(actions,'Search map',()=>{$('#lookupText').focus()})
 select('Cancel')
}
function send(raw,spoken=false,alternatives=[],suggestion){
 if(writing)return
 messageVersion++;
 raw=raw.trim();if(!raw)return
 
 const transcript=el(historyBox,'div',raw,'bubble mine')
 if(spoken&&transcript)btn(transcript,'Edit',()=>{
  session.stop()
  const field=$('#message')
  field.value=original;field.focus();field.select()
 },'fixSpeech')
 const original=raw;raw=normalTurn(raw)
 if(/^(?:what happened to my complaint|any update|any updates|has it been fixed|is it fixed yet|meri complaint ka kya hua|मेरी शिकायत का क्या हुआ|నా ఫిర్యాదు ఏమైంది)$/.test(raw))raw='status'
 const s=clean(raw).replace(/^స్టేటస్ చెక్/,'status')
 if(/^(hi|hey|hello|hi vaani|hello vaani|hello vani|hi vani|నమస్కారం|హలో|హాయ్)$/.test(s))return reply('Hello! I’m listening. What issue would you like to report in Vizag?','నమస్కారం! చెప్పండి, మీ ప్రాంతంలో ఏ సమస్య ఉంది?')
 if(/^(help|what can you do|who are you|how can you help me|మీరు ఎవరు|హెల్ప్)$/.test(s))return reply('I’m Vaani. I handle drains, rubbish, streetlights, potholes and leaking pipes. Tell me what happened and where, or say check status.','నేను వాణిని. కాలువలు, చెత్త, వీధి దీపాలు, గుంతలు, పైపు లీకుల గురించి చెప్పండి.')
 if(/^(thanks|thank you|thank you so much|thank you vaani|ధన్యవాదాలు|థాంక్యూ)$/.test(s))return reply('You’re welcome. I’m here if you need anything else.','సంతోషం. ఇంకా ఏమైనా సహాయం కావాలా?')
 if(/^(new report|new complaint|start over|కొత్త ఫిర్యాదు)$/.test(s)){clearLocation();draft={};current=null;pending=false;return reply('Sure. What happened, and where?','సరే. ఏ ప్రదేశంలో ఏ సమస్య ఉంది?')}
 if(/^(cancel|stop|వద్దు రద్దు చేయండి|రద్దు చేయండి|వద్దు|కాదు|vaddu|రద్దు|క్యాన్సిల్|కాన్సిల్|vaddhu|no thanks|new report)$/.test(s)){
 clearLocation();draft={};pending=false;current=null;return reply('Draft cleared. No job changed.','రద్దు చేశాను. ఏ మార్పూ చేయలేదు.')
 }
 if(/^(what is next|what happens next|what can i do|what should i do|next step|what now)$/.test(s)){
  if(draft.i!=null||draft.place||pending)return review()
  const next=orders.find(x=>x.state===2)||orders.find(x=>x.state!==3)
  if(next)return receipt(next)
  return reply('Tell me the issue and a nearby landmark.','సమస్య, ప్రదేశం చెప్పండి.')
 }
 if(/^(?:repeat|say that again|repeat that|what did you hear|what have you got|दोहराओ|फिर से बोलो|malli cheppu|మళ్ళీ చెప్పండి)$/.test(s)){
  if(current&&orders.find(x=>x.id===current))return receipt(orders.find(x=>x.id===current))
  return review()
 }
 if(/^(?:same place|same location|same area|previous location|wahi jagah|वही जगह|అదే చోటు)$/.test(s)&&draft.i!=null&&orders.length){
  const last=orders[0]
  pending=false;candidates=[];delete draft.suggested
  if(last.pin)candidates=[[[last.place],'saved pin',...last.pin]]
  else draft.suggested=last.place
  return askSpot()
 }
 const checking=candidates.length>0||!!draft.suggested
 if(checking&&/^(?:no|nope|wrong|different place|change place|wrong place|incorrect|not there|not that one|not that location|not that place|that s wrong|that is wrong|not correct|not right|not this one|neither|none of these)$/.test(s)){
  candidates=[];delete draft.suggested;pending=false
  return missedPlace(true)
 }
 if(checking){
  const choice=clean(s).replace(/^(?:the |number |option |choice )/,'').replace(/ one$/,'')
  const n=['one','two','three','four','five','six'].indexOf(choice)
  const ix=/^[1-6]$/.test(choice)?Number(choice)-1:n
  if(candidates[ix])return pick(candidates[ix])
  if(draft.suggested&&/^(?:use address|use this address|address only|without pin|as spoken)$/.test(s)){keepAddress(draft.suggested);return review()}
 }
 if(/\bstatus\b|\btrack\b|^my (?:complaints?|tickets?|reports?)$|check (?:my )?report|స్థితి|స్టేటస్|^v\d+$/.test(s)||(/^\d+$/.test(s)&&s!=='104'&&draft.i==null&&!candidates.length)){
 const id=Number(s.match(/\d+/)?.[0]||current||orders[0]?.id)
 const x=orders.find(o=>o.id===id)
 if(x)return receipt(x)
 return reply('No matching job. Try a ticket number or start a report.','ఫిర్యాదు కనబడలేదు.')
 }
 const yes=/^(yes that s right|that s right|yes that s the one|use this location|yes use it|yes that one|yes|yes please|yes go ahead|yes please do|yes confirm|yes submit|yes that is correct|yes it is|confirm it|go ahead|please confirm|do it|that s correct|that is correct|అవును చేయండి|అవును నమోదు చేయండి|ఫిర్యాదు నమోదు చేయండి|అవును ఒకటే ప్రదేశం|confirm|submit|ok|okay|avunu|avnu|అవును|సరే|ఓకే|యెస్|కన్ఫర్మ్|link)$/.test(s)
 if(checking&&yes){
  if(candidates.length===1)return pick(candidates[0])
  if(!candidates.length&&draft.suggested){keepAddress(draft.suggested);return review()}
  return askSpot()
 }
 const separate=/^(separate|separate job|వేరు|వేరే|veru|different spot)$/.test(s)
 const selected=orders.find(x=>x.id===current)
 if(!pending&&selected?.state===2&&/^(fixed|yes fixed|resolved|reopen|still broken|అయింది|కాలేదు|అవును|లేదు|yes|లేదు ఇంకా)$/.test(s)){
 return change(/reopen|broken|కాలేదు|లేదు/.test(s)?'reopen':'confirm',selected)
 }
 if(pending&&draft.place&&draft.i!=null&&(yes||(separate&&matching(draft,orders)))){
 const old=!separate&&matching(draft,orders)
 if(old)return change('link',old,{blocked:!!draft.blocked})
 draft.request??=crypto.randomUUID()
 return change('create',{},draft)
 }
 if(s==='no'){
 if(selected?.state===2&&!pending){return change('reopen',selected)}
 clearLocation();pending=false;draft={};return reply('Cancelled. No changes.','రద్దు చేశాను.')
 }
 current=null
 if(s==='change place'||s==='places'){pending=false;delete draft.place;return choosePlace()}
 if(/^(report|change issue)$/.test(s)){pending=false;delete draft.i;return chooseIssue()}
 const classified=typeof infer==='function'?infer(raw):parse(raw)
 const {blocked,clear}=classified
 let hits=classified.hits
 if(!hits.length&&suggestion?.issue>=0&&issues[suggestion.issue])hits=[suggestion.issue]
 const extent=/^(?:almost |yes |it s |its |it is |the )*(?:the )?(?:entire street|whole (?:street|lane|road|colony)|all (?:the )?(?:lights|streetlights)|just one|only one|one pole|poori gali|puri gali|पूरी गली|सिर्फ एक|వీధి మొత్తం|ఒక్కటి)(?: is dark| is affected| are out| hai)?$/.test(s)
 const detailOnly=draft.i!=null&&(/^(?:since |for the last |from yesterday|kal raat se|कल रात से|నిన్నటి నుంచి)/.test(s)||extent||/^(?:near|beside|opposite|behind) (?:the )?(?:temple|school|bus stop|hospital|park|gate|church|market)$/.test(s))
 if(detailOnly&&(extent||!hits.length)&&!locationEvidence(raw,false,true).strong){
  draft.report=[draft.report,original].filter(Boolean).join(' · ').slice(0,300)
  if(extent)draft.scope=original.slice(0,60)
  return review()
 }
 const option=['first','second','third','fourth','fifth','sixth'].indexOf(s.replace(/^(the |option )/,'').replace(/ one$/,''))
 if(candidates[option])return pick(candidates[option])
 const awaiting=draft.i!=null&&!draft.place
 const correction=raw.match(/^(?:not |no not |it s not |it is not ).+? (?:but |i meant |i mean |it s |it is |use |instead use )(.+)$/)
 const evidence=locationEvidence(correction?correction[1]:raw,hits.length>0,awaiting||checking)
 if(correction)evidence.strong=false
 let spots=evidence.points
 if(!spots.length&&!correction&&suggestion?.place&&original.includes(suggestion.place)){
  const alt=locationEvidence(normalTurn(suggestion.place),false,true)
  if(alt.strong&&alt.points.length===1)spots=alt.points
 }
 // Secondary speech hypotheses can offer a choice only while waiting for an
 // area. They never rewrite the transcript or perform a command.
 if(spoken&&awaiting&&!checking&&!hits.length&&!spots.length&&!evidence.address&&!yes&&
   !/\b(no|not|wrong|cancel|stop|instead|nothing|never)\b|నో|వద్దు|नहीं/.test(s)){
  const suggestions=new Map()
  for(const suggestion of alternatives.slice(0,2)){
   const alt=normalTurn(suggestion)
   const found=locationEvidence(alt,false,true)
   if(found.strong&&found.points.length===1){
    const point=found.points[0]
    suggestions.set(pointName(point),point)
   }
  }
  spots=[...suggestions.values()]
 }
 if(hits.length||blocked||clear||spots.length&&draft.i!=null){
  if(hits.length===1&&draft.i!==hits[0]){delete draft.scope;draft.report=''}
  draft.report=[draft.report,original].filter(Boolean).join(' · ').slice(0,300)
 }
 if(hits.length)draft.i=hits.length===1?hits[0]:null
 if(blocked||clear)draft.blocked=blocked
 if(spots.length===1&&pointName(spots[0])==='Meghadripeta Defence Colony'&&
   (draft.place?.includes('104 Area')||candidates.some(p=>pointName(p).includes('104 Area')))&&
   !/^(?:no|actually|instead|change|not) /.test(s)){
  spots=resolveArea('104 area defence colony')
 }
 if(spots.length||evidence.address){
  pending=false
  // Voice, approximate names, ambiguous matches and corrections stay off the map until confirmed.
  const changing=draft.place&&(!spots.length||pointName(spots[0])!==draft.place)
  const refinement=draft.place==='104 Area'&&spots.length===1&&pointName(spots[0])==='104 Area, Meghadripeta Defence Colony'
  if(spoken||suggestion||!evidence.strong||(changing&&!refinement)||spots.length!==1){
   candidates=spots;draft.suggested=evidence.address||undefined
   return askSpot()
  }
  setSpot(spots[0])
  return review()
 }
 if(checking){
  if(!hits.length&&!blocked&&!clear&&!yes){
   candidates=[];delete draft.suggested
   return missedPlace()
  }
  return askSpot()
 }
 if(!hits.length&&!blocked&&!clear){
  if(pending&&draft.place){
   if(/^(?:wrong|incorrect|no |not |change |actually |instead |move )/.test(s)){
    pending=false
    return missedPlace()
   }
   reply('I did not catch that. Say yes or no.','అర్థం కాలేదు. అవును లేదా వద్దు అని చెప్పండి.')
   select('Confirm','yes',true);select('Change place');select('Cancel');return
  }
  if(awaiting)return missedPlace()
 }
 pending=false
 return review()
}
let messageVersion=0
async function respond(text,valid=()=>true,signal,spoken=false){
 const version=++messageVersion
 const request=clean(text)
 const switchTo=/^(?:please |can you |could you )?(?:(?:talk|speak|respond|reply|switch|continue)(?: to me)? (?:in |to )?)?(english|hindi|telugu|hinglish|tenglish|हिंदी|हिन्दी|अंग्रेजी|तेलुगु|తెలుగు|హిందీ|ఇంగ్లీష్)(?: please| mein| me| lo|లో| में)?(?: bolo| boliye| baat karo| बात करो| बोलो| बोलिए| cheppu| matladu| మాట్లాడండి| చెప్పండి)?$/.exec(request)
 if(switchTo){
  const word=switchTo[1]
  const target=word==='hinglish'?'hi-mix':/^(hindi|हिंदी|हिन्दी|హిందీ)$/.test(word)?'hi-IN':/^(english|अंग्रेजी|ఇంగ్లీష్)$/.test(word)?'en-IN':'te-IN'
  el(historyBox,'div',text,'bubble mine')
  lang.value=target;lang.onchange();return
 }
 followLanguage(text,signal)
 const extra=typeof enrich==='function'?await enrich(text):undefined
 if(valid()&&version===messageVersion)return send(text,spoken,signal?.alternatives,extra)
}
$('#fresh').onclick=start
$('form').onsubmit=e=>{e.preventDefault();if($('#message').value.trim()){const token=session.clear();if(session.active)session.state('Thinking…');respond($('#message').value,()=>token===session.g).finally(()=>{if(session.active&&token===session.g)session.next()})};$('#message').value=''}
all('.examples button').forEach(b=>b.onclick=()=>{const text=b.textContent;start();followLanguage(text);send(text);if(innerWidth<=800)$('.desk').scrollIntoView({behavior:'smooth'})})
$('#sound').onclick=()=>{audio=!audio;if(session.active)session.next();else session.clear();$('#sound').textContent=audio?'Audio on':'Audio off'}
const samples=all('.examples button'),defaults=samples.map(b=>b.textContent),placeholder=$('#message').placeholder
function languageUI(){
 const options=!hindi()?defaults:mix()?['RK Beach ke paas naali jam hai, road band hai','MVP Colony mein street light band hai','Gajuwaka mein kachra nahi utha']:['आर के बीच के पास नाली जाम है, सड़क बंद है','एमवीपी कॉलोनी में लाइट खराब है','गाजुवाका में कचरा नहीं उठा']
 samples.forEach((b,i)=>b.textContent=options[i])
 $('#message').placeholder=!hindi()?placeholder:mix()?'Hindi aur English mix mein type karein…':'अपनी शिकायत यहाँ लिखें…'
 $('#intro').textContent=te()?'నేను వాణిని. మీ సమస్య ఏమిటి?':!hindi()?'I’m Vaani. What’s happening near you?':mix()?'Main Vaani hoon. Kya problem hai?':'मैं वाणी हूँ। क्या समस्या है?'
 $('#greet').textContent=tr('Hello, Vizag!','నమస్కారం!');notice()
 $('#lang option[value="auto"]').textContent=lang.value==='auto'?'Auto · '+replyName():'Auto · Follow my language'
 let label=$('#replyLanguage')
 if(!label&&$('#voiceNote')){
  label=document.createElement('span')
  label.id='replyLanguage'
  $('#voiceNote').before(label)
 }
 if(label)label.textContent='Replies · '+replyName()
 $('#message').placeholder=te()?'మీ ఫిర్యాదు రాయండి…':$('#message').placeholder
}
function preferences(){
 api({action:'settings',lang:lang.value,voice:$('#tone').value}).catch(()=>flash('Could not save your speech settings.'))
}
$('#tone').onchange=preferences
lang.onchange=()=>{
 preferences()
 messageVersion++
 if(session.active)session.next();else session.clear()
 if(lang.value!=='auto')turnLanguage=lang.value
 languageUI()
 if(pending||draft.i!=null||draft.place||candidates.length||draft.suggested)review()
 else if(current!=null&&orders.some(x=>x.id===current))receipt(orders.find(x=>x.id===current))
 else if(!historyBox.querySelector('.mine'))start()
 else reply('Sure. What happened, and where?','సరే. సమస్య, ప్రదేశం చెప్పండి.')
}
if(lang.value!=='auto')turnLanguage=lang.value
languageUI()
for(let i=0;i<55;i++){
 const bar=el($('#wave'),'span','')
 bar.style.cssText='height:'+(6+Math.pow(Math.sin(i*.67),2)*52*Math.sin(i/54*Math.PI))+'px;animation-delay:-'+(i%8)/10+'s'
}
