// Manual choices lock the response. Auto uses speech evidence and the current conversation.
let turnLanguage='en-IN', hindiVoice=false
function spokenLocale(){return turnLanguage==='hi-mix'?'hi-IN':turnLanguage}
function replyName(){return ({'te-IN':'తెలుగు','hi-IN':'हिन्दी','hi-mix':'Hinglish','en-IN':'English'})[turnLanguage]}
// Place names, mixed-in service names and short controls don't set the reply language.
// The ASR language token often describes just the name. Require a clause or request.
function englishSentence(s){
 const subject=/\b(?:there (?:is|are|was|were|s)|i (?:am|m|need|have|want|would|d like|saw|noticed|think|live|reported|can)|we (?:are|need|have|want|would|saw)|(?:can|could|will|would) you|(?:what|where|when|why|how) (?:is|s|are|can|do|did|will|was|long)|(?:it|this|that) (?:s|is|has|was|looks|needs)|(?:is|has) (?:my|the|there))\b/
 const predicate=/\b(?:is|are|was|were|has|have|isn t|aren t|doesn t|don t|won t|keeps|needs) (?:not |still |now |been |completely |badly |a |an |no )*[a-z]+\b/
 const request=/^(?:please )?(?:report|register|file|raise|submit|fix|repair|clean|clear|track|check|show|tell|help|change|send|give|open|reopen|cancel|remove|find|look into|pick up) (?:me|us|a|an|the|this|that|my|our|some|it|water|garbage|waste|broken|blocked|leaking|potholes?|drainage|streetlights?)\b/
 return s.split(' ').length>=3&&(subject.test(s)||predicate.test(s)||request.test(s)||/^(?:please )?(?:help me|tell me|thank you for|let me|i m) \w+/.test(s)||/\b(?:water|sewage|garbage|drain|pipe|road|streetlight) (?:leaks|flows|overflows|smells|floods|broke|burst|stopped|needs)\b/.test(s))
}
function followLanguage(input,signal){
 const s=clean(input)
 if(!s)return
 let next=lang.value
 if(next==='auto'){
  next=turnLanguage
  const place=canonicalPlace(/[ऀ-ॿ]/.test(s)?hiInput(s):s)
  if(matches(s).length||matches(place).length||/^(?:almost )?(?:the )?(?:entire street|whole street|just one|all the lights|only one|since yesterday|same place|same location)$/.test(s))return
  const telugu=/\b(avunu|avanu|avnu|vaddu|vaddhu|vaadu|ledu|ledhu|lidu|undi|undhi|unnadi|daggara|dagara|dagarah|degara|deggara|lo|chetta|neeru|kavali|kaavali|avutundi|avuthundi|pani cheyatledu|cheyaledu|cheyatledu|namaskaram|kaadu|sare|garu|cheyandi|chesi|cheyyandi|chestunnanu|chestondi|avutondi|jarigindi|naa daggara|cheppandi|pettali|chesanu|vastundi|vastondi|unnayi|naku|naaku|vundi|vaddhu|ayyindi|poyindi|poyindhi|vaddha|chestundi|emiti|enti|meeru)\b/.test(s)
  const hindiWords=/\b(haan|haa|han|ha|haanji|ji|na|nahi|nahin|nhi|namaste|namaskar|kya|mera|mere|meri|mujhe|hai|hain|ho raha|rahi|nala|naali|nali|kachra|kachda|paani|pani ka|chahiye|karni|karni hai|karna chahta|karna chahti|kar dijiye|paas mein|ke paas|ke pas|shikayat|theek|karo|kar do|band hai|gaddha|dhanyavad|shukriya|alag|jagah|pehla|dusra|mein|mujhko|karna|kijiye|batao|bolo|kaise|aap|hindi|hua|raha|hoga|karwa|hankar)\b/.test(s)
  if(/^(హా|హాన్|హాన్ జీ|హాంజీ|నహీ|నహీం|నా)$|కే పాస్|కే పాస|నాలీ జామ్|లీక్ హై|లీకేజ్ హై/.test(s))next='hi-IN'
  else if(/[ఀ-౿]/.test(s))next='te-IN'
  else if(/[ऀ-ॿ]/.test(s))next='hi-IN'
  else if(telugu&&!hindiWords)next='te-IN'
  else if(hindiWords&&!telugu)next='hi-IN'
  else if(!telugu&&!hindiWords&&englishSentence(s))next='en-IN'
 }
 if(next!==turnLanguage){turnLanguage=next;languageUI()}
}
function canonicalPlace(input){
 return clean(input.normalize('NFD').replace(/([a-zA-Z])[\u0300-\u036f]+/g,'$1').normalize('NFC'))
 .replace(/\b(?:our k|ark|orki|ar ki|r ki|r k|aar kay|rk) (?:beach|bich|bitch|beech|bech)\b/g,'rk beach')
 .replace(/\b(?:m v p|mvp|em vee pee|em vi pi|ymvp) (?:colony|coloni|kalani|koloni|kalony|kalanilu|colonylo)\b/g,'mvp colony')
 .replace(/\b(?:drainis|drain age|drainaj|drainij|drainages|naali|nali|murugu|muriki kaluva|kaaluva|kaluva)\b/g,'drain')
 .replace(/\b(?:streetlight|streetlights|veedhi deepam|veedhi deepalu|street lite|street lamp)\b/g,'street light')
 .replace(/\b(?:water leakage|pipe line leak|pipe leaking|pipe is leaking|paipu leak|pipe lo leak)\b/g,'pipe leak')
 .replace(/(?:^|\s)(?:r\s*k(?:ay|ey)?|ar\s*(?:k|kay|ke)|our kay|aarey k|aarkay|are k|are kay|r key|aar kay|ar key|अर्के|आरके|रार के|आर\s*(?:के|क़े|की|क)|ఆర్\s*(?:కే|కె)|ఆర్కే|ఆర్కె)\s*(?:beach|beech|bitch|reach|bech|peach|beechu|भीच|बीज|बीच|बिच|बीच्|బీచ్|బిచ్)(?:లో|వద్ద|దగ్గర|पर|पे)?(?=\s|$)/gu,' rk beach')
 .replace(/(?:^|\s)(?:rk|r k|ఆర్ కే|आर के)\s*(?:బీచ్|बीच|beach)(?=\s|$)/gu,' rk beach')
 .replace(/(?:रामकृष्ण मिशन बीच|ramakrishna mission beach|rama krishna beach)/g,'rk beach')
 .replace(/(?:एम\s*वी\s*पी|ఎం\s*వి\s*పి)\s*(?:कॉलोनी|कालोनी|కాలనీ|colony)/g,'mvp colony')
 .replace(/(?:वॉटर|वाटर|వాటర్)\s*(?:पाइप|पाईप|పైప్|పైపు)/g,'water pipe')
 .replace(/(?:प्लिकेज|लिकेज|लीकेज|लीकेज़|लीकेज्|లీకేజ్|లీకేజీ|లీకేజి|లీకవుతోంది)/g,'leakage').trim()
}
function normalTurn(input){
 const s=clean(input)
 if(/^(లేదు|లేదు ఇంకా|వద్దు|ledu|కాదు|నహీ|నహీం|నా|na|nahin)$/.test(s))return 'no'
 if(/^(హా|హాన్|హాన్ జీ|హాంజీ)$/.test(s))return 'yes'
 if(/^(vaadu|vadhu|vadu|వద్దు)$/.test(s)&&te())return 'no'
 if(/^(avanu|avunu|avnu|అవును)$/.test(s))return 'yes'
 const src=hindi()||/[ऀ-ॿ]/.test(input)||/\b(haan|nahi|naali|kachra|gaddha|hai|karo)\b/.test(s)?hiInput(input):input
 return canonicalPlace(src)
}
function promptKey(en){
 if(en.startsWith('Okay, I won’t'))return 'where'
 if(en.startsWith('Did you mean')||en.startsWith('I couldn’t verify')||en.startsWith('I didn’t recognize'))return 'which'
 if(en.startsWith('Your ticket')){
  const x=orders.find(x=>x.id===Number(en.match(/V(\d+)/)?.[1]))
  return x?.crew?'state'+x.state:'received'
 }
 if(en.includes('Open job V'))return 'link'
 if(en.startsWith('I did not catch'))return 'repeat'
 if(en.includes('I recommend')){
  const i=issues.findIndex(x=>en.startsWith(x[0]))
  if(i>=0)return (en.includes(' near RK Beach.')?'rk':en.includes(' near MVP Colony.')?'mvp':'pin')+i
 }
 for(const [prefix,k] of [['Where','where'],['Which','what'],['Please choose','which'],['No matching','missing'],['Draft','cancel'],['Cancelled','cancel'],['You’re','thanks'],['I’m','help'],['Vaani is ready','test']])if(en.startsWith(prefix))return k
 return 'intro'
}
function promptAudio(en,done,code=spokenLocale().slice(0,2)){
 const url='prompts/'+code+'-'+promptKey(en)+'.mp3'
 let live=true,node,clip
 const channel=ctx,ctrl=new AbortController()
 function end(failed){
  if(!live)return
  live=false
  if(failed)sayNote('Audio unavailable. Tap Replay or allow audio in this browser.')
  done()
 }
 function media(){
  if(!live)return
  clip=new Audio(url)
  clip.onended=()=>end(false);clip.onerror=()=>end(true)
  clip.play().catch(()=>end(true))
 }
 if(channel){
  Promise.all([channel.resume(),fetch(url,{signal:ctrl.signal}).then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()}).then(a=>channel.decodeAudioData(a))])
   .then(([,buffer])=>{
    if(!live)return
    node=channel.createBufferSource();node.buffer=buffer;node.connect(channel.destination)
    node.onended=()=>end(false);node.start()
   }).catch(media)
 }else media()
 return ()=>{live=false;ctrl.abort();if(clip){clip.onended=clip.onerror=null;clip.pause()}if(node){node.onended=null;try{node.stop()}catch{}node.disconnect()}}
}
