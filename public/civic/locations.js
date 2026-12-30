// Optional aliases are attached to an existing map record only.
const nicknames={
'RK Beach':'R K beach|Ramakrishna mission beach|ఆర్కే బీచ్|ఆర్ కే బీచ్|ఆర్ కె బీచ్|ఆర్కె బీచ్|రామకృష్ణ బీచ్|ఆల్ కే బీచ్',
'Madhurawada':'మధురవాడ|madhura wada|madhuravada',
'Rushikonda Beach':'Rishikonda beach|రుషికొండ బీచ్|ఋషికొండ బీచ్',
'Bheemunipatnam ( Bheemili )':'Bheemili|Bhimili|Bheemunipatnam|భీమిలి|భీమునిపట్నం',
'Kailasagiri Park':'Kailasagiri|kailash giri|కైలాసగిరి',
'King George Hospital':'kgh|k g h|కేజీహెచ్|కింగ్ జార్జ్ హాస్పిటల్',
'INS Kursura Submarine Museum':'submarine museum|kursura|సబ్ మెరైన్ మ్యూజియం',
'Indira Gandhi Zoological Park':'vizag zoo|zoo park|జూ పార్క్',
'Andhra University':'Andhra university campus|ఆంధ్ర యూనివర్సిటీ|ఏయూ క్యాంపస్',
'APSRTC Dwaraka Bus Station , Visakhapatnam':'RTC complex|dwaraka bus station|ఆర్టీసీ కాంప్లెక్స్|RTC bus complex',
'Kurmannapalem':'Kurmanapalem|కూర్మన్నపాలెం',
'GITAM University':'gitam college|geetham|గీతం యూనివర్సిటీ',
'Visakhapatnam Junction':'railway station|vizag station|విశాఖపట్నం రైల్వే స్టేషన్',
'Beach Road':'బీచ్ రోడ్|బీచ్ రోడ్డు','Anakapalle':'anakapalli|అనకాపల్లి',
'Vignan\'s Institute of Information Technology':'viit duvvada|vignan college duvvada|v i i t|vignans institute|vignans college|vignans institute of information technology|విజ్ఞాన్ ఇన్స్టిట్యూట్',
'Gajuwaka':'gaju waka|గాజు వాక|గ్లాజు వాక|గ్రాజువాక',
'Yendada':'Endada|ఎండాడ','Siripuram':'సిరిపురం','Duvvada':'దువ్వాడ'
}
const areas=['city','town','suburb','neighbourhood','village','hamlet']
const pointName=p=>p[0][0]
const pos=p=>p.slice(2,4)
const norm=s=>clean(s).replace(/\brd\b/g,'road').replace(/\bst\b/g,'street').replace(/\s+/g,' ')
const geoIndex=new Map(),aliases=new Map(),priorityName=new Map()
function addAlias(t,p){
 let s=norm(t)
 if(!s)return
 if(!geoIndex.has(s))geoIndex.set(s,new Set())
 geoIndex.get(s).add(p)
}
for(const p of gazetteer){
 for(const n of p[0])addAlias(n,p)
 if(!aliases.has(norm(pointName(p))))aliases.set(norm(pointName(p)),p)
}
for(const [name,ns] of [...Object.entries(nicknames),...places]){
 const p=aliases.get(norm(name==='GITAM'?'GITAM University':name))
 if(!p)continue
 for(const t of [name,...ns.split('|')]){addAlias(t,p);priorityName.set(norm(t),p)}
}
const near=(a,b)=>Math.hypot(a[2]-b[2],(a[3]-b[3])*.953)
const districts=gazetteer.filter(p=>areas.includes(p[1]))
function nearestArea(p){
 let best=Infinity,result=''
 for(const q of districts){let d=near(p,q);if(d<best&&pointName(p)!==pointName(q)){best=d;result=pointName(q)}}
 return result
}
const detail=p=>p[1].replaceAll('_',' ')+' · '+nearestArea(p)+' · '+p[2].toFixed(4)+', '+p[3].toFixed(4)
function matches(t){
 const key=norm(t)
 if(key!=='beach road'&&key!=='బీచ్ రోడ్'&&key!=='బీచ్ రోడ్డు'&&priorityName.has(key))return [priorityName.get(key)]
 const group=[...geoIndex.get(key==='బీచ్ రోడ్'||key==='బీచ్ రోడ్డు'?'beach road':key)||[]]
 if(group.length<2)return group
 return group.filter((p,i)=>!group.slice(0,i).some(q=>near(p,q)<.003))
}
for(const p of gazetteer){
 if(pointName(p)==='Visakhapatnam International Airport Road')addAlias('airport road',p)
 if(['Airport bus stop','Alluri Sitarama Raju International Airport'].includes(pointName(p)))for(const t of ['airport','visakhapatnam airport','vizag airport','విమానాశ్రయం'])addAlias(t,p)
}
const ignored=new Set('at on in is the this there for and help road street park hospital beach bus station home near garbage drain drainage water pipeline pipe leak leakage problem issue complaint light school college police temple hotel bank junction vizag visakhapatnam city office colony main yes no stop new old market open mall university centre point'.split(' '))
function detect(raw){
 const words=norm(raw).split(' ').slice(0,70), found=[]
 for(let i=0;i<words.length;i++){
  for(let j=Math.min(words.length,i+11);j>i;j--){
   const word=words.slice(i,j).join(' ')
   if(word.length<3||ignored.has(word)||/^\d+$/.test(word))continue
   let candidates=matches(word)
   if(!candidates.length&&word.includes(" ")&&word.length>=6)candidates=[...compactIndex.get(placeKey(word))||[]]
   if(!candidates.length&&/[ఀ-౿]/.test(word))candidates=matches(word.replace(/(లో|దగ్గర|వద్ద|కి|కు|నుంచి|లోని)$/,''))
   if(candidates.length){found.push(candidates);i=j-1;break}
  }
 }
 if(found.length===2){
  const [a,b]=found
  if(a.length>1&&b.length===1||b.length>1&&a.length===1){
   const multi=a.length>1?a:b,q=a.length>1?b[0]:a[0]
   const closest=multi.slice().sort((p,r)=>near(p,q)-near(r,q))[0]
   if(near(closest,q)<.025)return [closest]
  }
 }
 return [...new Set(found.flat())]
}
function distance(a,b){
 let r=Array.from({length:b.length+1},(_,i)=>i)
 for(let i=1;i<=a.length;i++){
  let prev=r[0];r[0]=i
  for(let j=1;j<=b.length;j++){let tmp=r[j];r[j]=Math.min(tmp+1,r[j-1]+1,prev+(a[i-1]!==b[j-1]));prev=tmp}
 }
 return r[b.length]
}
function searchGeo(raw){
 let s=norm(raw)
 if(s.length<2)return []
 const normalized=spokenArea(s)
 if(normalized!==s){const known=resolveArea(s);if(known.length)return known}
 let list=matches(s),other=[]
 for(const [k,ps] of geoIndex){
  let score=k.startsWith(s)?1:k.includes(' '+s)?2:k.includes(s)?3:0
  if(!score&&s.length>=5&&k[0]===s[0]&&Math.abs(s.length-k.length)<=2&&distance(s,k)<=Math.min(2,Math.floor(s.length/4)))score=4
  if(score)other.push([score,k.length,ps])
 }
 other.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 for(const [, ,ps] of other)for(const p of ps)if(!list.includes(p))list.push(p)
 return list.length?list:suggestSpoken(s)
}
function coords(x){return x.unmapped?[]:x.pin||pos(aliases.get(norm(x.place||''))||[])}
// Secondary phonetic index. Similar names are suggestions, never auto-committed.
const letters=Object.fromEntries([...('కఖగఘఙచఛజఝఞటఠడఢణతథదధనపఫబభమయరఱలళవశషసహం')].map((c,i)=>[c,'kkggnccjjnttddnttddnppbbmyrrllvssshm'[i]]))
function soundKey(s){
 return [...norm(s)].map(c=>letters[c]||c).join('').replace(/ch/g,'c').replace(/ph/g,'p').replace(/w/g,'v').replace(/[aeiou\sఀ-౿]/g,'').replace(/(.)\1+/g,'$1')
}
const phonetic=new Map()
for(const [name,group] of geoIndex){
 const k=soundKey(name)
 if(k.length<4)continue
 if(!phonetic.has(k))phonetic.set(k,new Set())
 for(const p of group)phonetic.get(k).add(p)
}
function suggestSpoken(raw){
 const words=norm(raw).split(' ').slice(0,30),suggestions=[]
 for(let n=5;n>0;n--)for(let j=0;j+n<=words.length;j++){
  const s=words.slice(j,j+n).join(' ').replace(/(లో|దగ్గర|వద్ద|లోని)$/,'')
  if(ignored.has(s)||s.length<5)continue
  const result=phonetic.get(soundKey(s))
  if(result)for(const p of result)if(!suggestions.includes(p))suggestions.push(p)
 }
 return suggestions.slice(0,6)
}
// Reuse a resident's own pinned landmark on this device.
function rememberPin(label,pin){
 if(!label||!pin||pin.length!==2||matches(label).some(q=>near(q,[[label],'pin',...pin])<.0002))return
 addAlias(label,[[label],'saved pin',...pin])
}

// Spoken and written variants refer to existing map records only.
for(const [name,variants] of Object.entries({
 '104 Area':'104|104 area|104area|one naught four area|1 0 4|one zero four|one oh four|one o four|one not four|one nought four|one hundred four|one hundred and four|hundred and four|hundred four|one zero four area|one oh four area|one o four area|one not four area|one hundred four area|one hundred and four area|104 aria|వన్ జీరో ఫోర్ ఏరియా|నూట నాలుగు ఏరియా|104 ఏరియా|१०४ एरिया|104 एरिया|वन जीरो फोर एरिया|एक सौ चार एरिया',
 'Meghadripeta Defence Colony':'defense colony|defence colony|defence coloney|defense coloni|defence kaloni|the fence colony|meghadri patty|meghadri patti|meghadri pati|meghadri pet|meghadri peta|meghadri petta|meghadripeta|meghadripet|megadri peta|megadri pet|meghadri pet defence colony|meghadripeta defense colony|meghadri patty defense colony|మేఘాద్రిపేట|మేఘాద్రి పేట|డిఫెన్స్ కాలనీ|డిఫెన్సు కాలనీ|मेघाद्रिपेटा|मेघाद्री पेटा|डिफेंस कॉलोनी|डिफेन्स कॉलोनी|डिफेंस कालोनी',
 'RK Beach':'r k beech|r k bitch|arc beach|arkay beach|our key beach|r k beaches|ar kay beach|aar ke beach|aar k beach|are k beach|ar ke bich|rkbeach|rk beach road|रामकृष्ण बीच|आर के बीच|आरके बीच|ఆర్ కే బీచ్',
 'MVP Colony':'mv p colony|mvpcolony|yam vee pee colony|m v p|एमवीपी कॉलोनी|एम वी पी कॉलोनी|ఎంవిపి కాలనీ',
 'Akkayyapalem':'akkayapalem|akkaya palem|akkayya palem|akayapalem|అక్కయ్యపాలెం|अक्कय्यापालेम',
 'Seethammadara':'seethammadhara|seethamadhara|seethamdhara|seethamma dhara|sitamadhara|sitammadhara|సీతమ్మధార|सीतम्मधारा',
 'Madhurawada':'madhura vada|madhur vada|madhur wada|madhurawada area|madhura vaada|మధురవాడ|मधुरवाड़ा|मधुरवाडा',
 'NAD Junction':'nad|n a d|nad x road|एन ए डी|ఎన్ ఏ డి',
 'P. M. Palem Road':'pm palem|p m palem|pmpalem|pothinamallayya palem|pothinamallaya palem|పీఎం పాలెం|पी एम पालेम',
 'Gajuwaka':'gaju vaka|gaju vada|gajuvaka|gajuwaka area|gaju waka|గాజువాక|गाजूवाका',
 'Maddilapalem':'madilapalem|madila palem|maddila palem|మద్దిలపాలెం|मद्दिलापालेम',
 'Gopalapatnam':'gopala patnam|gopala patanam|gopalapatnam|గోపాలపట్నం|गोपालपट्नम',
 'Dwaraka Nagar':'dwarakanagar|dwarkanagar|dwarka nagar|ద్వారకా నగర్|द्वारका नगर',
 'Rushikonda':'rushi konda|rishi konda|rushikonda|రిషికొండ|రుషికొండ',
 'Pendurti':'pendurthi|pendurti|పెందుర్తి|पेंदुर्थी',
 'Kurmannapalem':'kurma palem|kurmana palem|kurmanna palem|kurmanapalem|కూర్మన్నపాలెం|कुर्मन्नापालेम',
 "Vignan's Institute of Information Technology":'viit|v i i t|vignan college|vignans college|vignan institute|vignan s institute of information technology|vignan duvvada|విజ్ఞాన్ కాలేజ్|विज्ञान कॉलेज'
})){
 const p=aliases.get(norm(name))
 if(p)for(const t of variants.split('|')){addAlias(t,p);priorityName.set(norm(t),p)}
}
const placeKey=t=>norm(t).replace(/\s/g,'').replace(/w/g,'v').replace(/([a-z])\1+/g,'$1')
const compactIndex=new Map(),districtKeys=[]
for(const [name,points] of geoIndex){
 const key=placeKey(name)
 if(key.length<4)continue
 if(!compactIndex.has(key))compactIndex.set(key,new Set())
 for(const p of points)compactIndex.get(key).add(p)
 if(key.length>=5&&[...points].some(p=>areas.includes(p[1])))districtKeys.push([key,name])
}
function preferAreas(list){
 const local=list.filter(p=>areas.includes(p[1]))
 const city=local.filter(p=>['town','suburb','neighbourhood'].includes(p[1]))
 // Keep genuinely different landmarks. A bus stop is not a competing area.
 const uniqueNames=new Set(list.map(p=>placeKey(pointName(p))))
 if(uniqueNames.size>1)return list
 return city.length?city:local.length?local:list
}
function closeAreas(text){
 const key=placeKey(text)
 if(key.length<5||key.length>38)return []
 let best=key.length>=9?2:1,choices=[]
 for(const [k,name] of districtKeys){
  if(Math.abs(k.length-key.length)>best||k[0]!==key[0])continue
  const d=distance(k,key)
  if(d>best)continue
  if(d<best){best=d;choices=[]}
  choices.push(...matches(name))
 }
 return preferAreas([...new Set(choices)]).slice(0,5)
}
function placePhrase(raw){
 return norm(raw).replace(/^(?:actually |no |instead |i said |i told you |it s |it is |the |my |here in |i am |i m |near |at |in |around |from |location is |area is |place is |address is |area |location |place |nearby |mera area |mera location |నా ఏరియా |मेरी लोकेशन |मेरा एरिया )+/u,'')
 .replace(/(?: (?:area|location|in vizag|in visakhapatnam|vizag|visakhapatnam|please|lo|daggara|degara|ke paas|mein|hai|में|है|के पास|దగ్గర|లో|వద్ద))+$/u,'').replace(/(దగ్గర|వద్ద|లో)$/u,'').trim()
}
function spokenArea(raw){
 return clean(raw).replace(/[०-९]/g,d=>d.charCodeAt(0)-2406).replace(/[౦-౯]/g,d=>d.charCodeAt(0)-3174)
 .replace(/\b(?:1\s*0\s*4|one (?:o|oh|zero|nought|naught|not|knot) (?:four|for)|(?:one )?hundred (?:and )?four|104)(?:\s*(?:area|aria|eriya))?\b/g,'104 area')
 .replace(/\b(?:megh?a?d(?:ri|ry|ree)|mega dri|megha dri|megha dhri|megha tree)\s*(?:patt?y|patt?i|pett?a?|petty|pete|paid|pita|pati|peta)\b/g,'meghadripeta')
 .replace(/\b(?:defen[cs]e|defen[cs]|the fence|defends|defensive)\s*(?:colony|coloni|coloney|kaloni|koloni|colonie)\b/g,'defence colony')
 .replace(/\b(?:meghadripeta )?defence colony\b/g,'meghadripeta defence colony')
 .replace(/(?:మేఘాద్రి ?పేట|मेघाद्री? पेटा|मेघाद्रिपेटा|డిఫెన్స్ కాలనీ|डिफेन्स कॉलोनी|डिफेंस कॉलोनी)/gu,'meghadripeta')
 .replace(/(?:వన్ జీరో ఫోర్ ఏరియా|నూట నాలుగు ఏరియా|वन जीरो फोर एरिया|एक सौ चार एरिया)/gu,'104 area')
}
function resolveArea(raw){
 raw=spokenArea(raw)
 const label=placePhrase(raw)
 const numbered=/(?:^| )104 area(?: |$)/.test(raw)
 if(numbered&&/meghadripeta/.test(raw)&&!/(?:^| )(?:or|instead|not 104|not meghadripeta)(?: |$)/.test(raw)){
  const colony=aliases.get('meghadripeta defence colony')
  if(colony)return [[['104 Area, Meghadripeta Defence Colony'],'neighbourhood',...pos(colony)]]
 }
 if(numbered&&/^(?:104(?: area)?|104 area (?:ఏరియా|एरिया|area))$/.test(label))return matches('104 area')

 const exact=matches(label)
 if(exact.length&&!ignored.has(label))return preferAreas(exact)
 const compact=compactIndex.get(placeKey(label))
 if(compact&&!ignored.has(label))return preferAreas([...compact])
 const found=detect(raw)
 if(found.length)return preferAreas(found)
 return []
}
function addressPart(raw,standalone=false){
 let phrase=placePhrase(raw)
 const after=raw.match(/(?:^| )(?:near|at|in|opposite|beside|behind|next to|area is|location is|पास में|के पास में) (.+)$/u)
 if(after)phrase=placePhrase(after[1])
 else if(!standalone&&!/(?:\b(?:colony|palem|nagar|road|street|lane|junction|apartment|apartments|enclave|residency|towers|layout|market|school|college|park|complex|temple|hospital|beach)\b| దగ్గర| వద్ద| లో | lo | ke paas | में | के पास )/u.test(raw))return ''
 phrase=phrase.split(/ (?:there is|there are|i have|we have|has a|is facing|road is blocked|water pipe|water leak|pipe leak|drainage|garbage|street light|pothole|lo |daggara |ke paas |के पास|में |దగ్గర|వద్ద|లో )/u)[0]
 if(!after&&!standalone&&/^(?:water|drain|pipe|leak|street light|broken|blocked|garbage|pothole|there |i |we |my complaint)/.test(phrase))return ''
 if(/^(?:i |we |can |please |there |is |the problem|complaint|problem|house$|home$|location$|ना |मुझे |నాకు )|\b(?:complaint|report|issue|problem)\b/.test(phrase))return ''
 if(phrase.length<3||phrase.length>110||!/[\p{L}]/u.test(phrase)||ignored.has(phrase)||/^(?:yes|okay|ok|correct|again|please|hello|confirm|cancel|thank you|my house|my home|my place|my area|this area|here|there|i don t know|unknown|somewhere|what|my location|same|help|repeat|change|no|same place|area|location|place|a complaint|a report|the road|front of my house|my street|my colony)$/i.test(phrase))return ''
 return phrase
}

// A word in the map index is not by itself evidence of a location.
// Require an exact name, explicit location cue or recognisable locality.
function locationEvidence(input,hasIssue,awaiting){
 const raw=spokenArea(input)
 const blank={points:[],strong:false,address:''}
 if(!raw||/^(?:no|yes|thanks?|hello|hey|ok|okay|sorry|repeat|again|listen|stop|what|where|why|now|there|here|nothing|something|testing|test|please|tell me|i don t know|my area|my location|my place|this area|my house|my home|near me|nearby|somewhere|same place|same location|can you hear me|are you listening|i already told you|thank you for watching)$/.test(raw))return blank
 const corrected=raw.replace(/^(?:no |no actually |actually |i meant |i mean |instead |change (?:it |the location |the place )?to |move it to |the correct location is )/,'')
 if(/^(?:not |don t |do not |wrong |no |incorrect |avoid |except )|\b(?:not near|not at|not in|is wrong|is incorrect|is not correct|is not right|is not my|isn t my|not that|don t use|do not use)\b/.test(corrected))return blank
 const label=placePhrase(corrected)
 if(/\b(?:house|flat|ticket|bus|room|ward|building|door|plot|complaint|route|phone|serial|reference|registration)(?: (?:number|no))?(?: is)? 104\b/.test(input)&&!/104 area/.test(input))return blank
 const directed=/(?:^| )(?:in|near|at|around|beside|opposite|behind|from|next to|address is|area is|location is|place is|lo|daggara|degara|ke paas|mein|में|के पास|దగ్గర|వద్ద|లో)(?: |$)/u.test(corrected)
 const structured=/(?:\b(?:colony|nagar|street|lane|road|junction|sector|apartment|apartments|residency|layout|enclave|towers|cross|extension|block|avenue|palem)\b|కాలనీ|వీధి|నగర్|कॉलोनी|नगर|गली)/u.test(label)
 const exact=matches(label)
 const known=resolveArea(corrected).filter(p=>{
  const name=norm(pointName(p))
  if(ignored.has(name)||/^(?:area|office|road|work|service|please|here|there|time|water|power|home|nearby|right|left|help|address|problem|light|test|house|public|school|new|yes|no|more|good|better|fine|hello|today|tomorrow|right now|number|unknown)$/.test(name))return false
  if(name==='104 area'&&!awaiting&&!directed&&!/\b104\s*(?:area|aria)\b/.test(input)&&!/^104 area$/.test(raw)&&!/(?:one (?:zero|oh|o) four)/.test(input))return false
  const local=areas.includes(p[1])||p[1]==='saved pin'||p[1]==='beach'||name==='104 area'
  const proper=name.includes(' ')&&name.length>=6
  if(exact.includes(p))return local||proper||priorityName.has(label)||awaiting||directed
  if(!hasIssue&&!directed&&!awaiting&&!structured&&corrected===raw&&label===raw)return false
  if(!local&&!proper&&!priorityName.has(name))return false
  if(!local&&!directed&&!priorityName.has(name)&&!structured)return false
  return true
 })
 const phrase=addressPart(corrected,awaiting||directed||structured)
 const address=phrase&&phrase.split(' ').length>=2&&structured&&!/\b(?:work|working|problem|lights?|leaks?|bad|water|broken|damaged|complaint|need|something|please|help|want|report|there|issue|repair|fix|blocked|streetlight|potholes?|garbage|not|is|are|my|your|our|just|said|told)\b/.test(phrase)?phrase:''
 if(known.length){
  const point=known[0]
  const precise=(exact.includes(point)&&(areas.includes(point[1])||priorityName.has(label)||label.includes(' ')||point[1]==='saved pin'))||
    (pointName(point)==='104 Area, Meghadripeta Defence Colony')||
    (hasIssue&&(directed||areas.includes(point[1])||priorityName.has(norm(pointName(point)))))
  return {points:known,strong:known.length===1&&precise,address:''}
 }
 if(!phrase||(!awaiting&&!structured&&!directed))return blank
 const nearMatch=closeAreas(phrase)
 return {points:nearMatch,strong:false,address}
}
