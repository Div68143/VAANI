// Small multilingual retrieval classifier. Each example is a labelled vector.
// Use cosine similarity over character trigrams, then apply dispatch policy.
const issues=[
 ['Blocked drain','Drainage','కాలువ సమస్య','drain|drainage|sewer|sewage|gutter|manhole|muriki neeru|kalava|kaaluva|డ్రైన్|డ్రైనేజ్|మురుగు|కాలువ|డ్రైనేజి|మ్యాన్ హోల్|డ్రైనేజీ|మురికి నీరు|మ్యాన్హోల్'],
 ['Waste collection','Sanitation','చెత్త సమస్య','garbage|trash|bins overflowing|bins are full|rubbish piling up|dumpster|rubbish|waste|dumping|dustbin|chetta|chetha|చెత్త|చెత్తను|గార్బేజ్|వ్యర్థాలు|కుప్పలు'],
 ['Streetlight fault','Lighting','వీధి దీపం సమస్య','street light|streetlight|lamppost|lamp post|street lamp|street lamps|streetlite|street lite|street lights are out|veedhi deepalu|వీధి దీపాలు|बत्तियां|बत्तियाँ|लाइटें|street lights|streetlights|broken light|light|lights|light pole|lights off|veedhi deepam|వీధి దీపం|వీధిలైట్లు|లైట్లు|లైట్|లైటు|దీపాలు'],
 ['Pothole','Road repairs','రోడ్డుపై గుంత','pothole|hole in the road|holes in the road|pot hole|road damage|broken road|guntha|gunta|guntalu|గుంత|గుంట|రోడ్డు పాడైంది|పోత్ హోల్'],
 ['Pipe leak','Water supply','పైపు లీక్','pipe burst|pipe broke|water gushing|leak|leakage|leaking|burst pipe|water pipe|pipeline|పైప్|పైపు|లీక్|లీకేజీ|లీకవుతోంది']
]
const places=[
 ['RK Beach','rk beach|r k beach|rk beach lo|ramakrishna beach|ఆర్కే బీచ్|ఆర్ కే బీచ్|ఆర్ కె బీచ్|ఆర్కె బీచ్|ఆర్ కె బీచు|రామకృష్ణ బీచ్'],
 ['MVP Colony','mvp colony|m v p colony|mvp|ఎంవీపీ|ఎం వి పి|ఎంవిపి|ఎం వీ పీ'],
 ['Maddilapalem','maddilapalem|madilapalem|మద్దిలపాలెం'],
 ['Gajuwaka','gajuwaka|gajuvaka|గాజువాక|గాజు వాక|గ్లాజు వాక|గాజువాకలో'],
 ['Dwaraka Nagar','dwaraka nagar|dwarka nagar|ద్వారకా నగర్|ద్వారకానగర్'],
 ['Rushikonda','rushikonda|rishikonda|రుషికొండ|ఋషికొండ'],
 ['Jagadamba Junction','jagadamba|jagadhamba|జగదాంబ'],
 ['GITAM','gitam|గీతం'],
 ['Seethammadhara','seethammadhara|seethammadara|సీతమ్మధార'],
 ['NAD Junction','nad junction|n a d junction|ఎన్ ఏ డి|ఎన్ఏడి']
]
function clean(s){return s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\d]+/gu,' ').trim()}
function vector(s){
 let v=new Map()
 s=' '+s+' '
 for(let i=0;i<s.length-2;i++){
 let k=s.slice(i,i+3);v.set(k,(v.get(k)||0)+1)
 }
 v.norm=Math.hypot(...v.values());return v
}
function cosine(a,b){
 let dot=0;for(const [k,n] of a)dot+=n*(b.get(k)||0)
 return dot/(a.norm*b.norm||1)
}
const examples=issues.flatMap((row,i)=>row[3].split('|').map(label=>({i,label,v:vector(label)})))
function parse(raw){
 const s=clean(raw),words=s.split(' ').slice(0,70),scores=issues.map(()=>0)
 for(let start=0;start<words.length;start++)for(let len=1;len<=3&&start+len<=words.length;len++){
 const fragment=words.slice(start,start+len).join(' '),v=vector(fragment)
 if(/^(?:street|streets|colony|house|road|area|water|issue|night|right|place|whole street|entire street)$/.test(fragment))continue
 for(const {i,label,v:ref} of examples){
 const score=fragment===label?1:fragment.length>=5?cosine(ref,v):0
 scores[i]=Math.max(scores[i],score)
 }}
 if(/(?:entire|whole|our|my|the) (?:street|lane|road|colony) (?:is |has been |went )?(?:pitch |completely )?dark\b|poori gali (?:mein |me )?andhera|पूरी गली में अंधेरा|వీధి అంతా చీకటి/.test(s))scores[2]=1
 const best=Math.max(...scores)
 const hits=scores.flatMap((n,i)=>n>=Math.max(.65,best-.07)?[i]:[])
 const spots=places.filter(([p,a])=>a.split('|').some(t=>(' '+s+' ').includes(' '+t+' ')||/^[ఀ-౿]/.test(t)&&s.includes(t))).map(r=>r[0])
 const clear=/not blocked|no flooding|road is clear|road clear|బ్లాక్ కాలేదు|అడ్డంకి లేదు/.test(s)
 const blocked=!clear&&/road (is |fully |completely )?(blocked|block|closed|band)|traffic jam|impassable|cannot pass|flood(ed|ing)?\b|నీరు నిలిచ|రోడ్.{0,8}(బ్లాక్|మూసు)|ట్రాఫిక్ జామ్|వరద/.test(s)
 return {hits,spots,blocked,clear,best}
}
function matching(d,orders){
 return orders.find(x=>x.state!==3&&x.i===d.i&&x.place===d.place&&(!d.pin||!x.pin||Math.hypot(x.pin[0]-d.pin[0],x.pin[1]-d.pin[1])<.00085))
}
const stages=['Assigned','In progress','Awaiting resident','Resolved']
function priority(x){return x.blocked?'P1':x.count>=2?'P2':'P3'}
function log(x,msg){x.events.unshift([Date.now(),msg])}
function commit(d,list,separate=false){
 let x=!separate&&matching(d,list)
 if(x){
 x.count++; x.blocked||=d.blocked
 if(x.state===2)x.state=1
 log(x,'Report linked · '+priority(x)+(d.blocked?' · access blocked':''))
 }else{
 x={id:101+list.length,i:d.i,place:d.place,blocked:!!d.blocked,pin:d.pin,custom:!!d.custom,report:d.report||"",state:0,crew:"",count:1,events:[]}
 log(x,'Received · '+issues[x.i][1]+' suggested · '+priority(x))
 list.unshift(x)
 }
 return x
}
function advance(x,ok=true){
 if(x.state===3)return
 x.state=ok?x.state+1:1
 log(x,ok?['','Crew started work','Crew requested verification','Resident confirmed repair'][x.state]:'Resident reopened case')
}
if(typeof module!=='undefined')module.exports={parse,commit,advance,priority,issues,places}
