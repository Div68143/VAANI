const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=file=>fs.readFileSync('public/civic/'+file+'.js','utf8')
const ctx=vm.createContext({assert,crypto,console})
vm.runInContext(['agent','vizag','locations','hindi','conversation','assist'].map(read).join('\n'),ctx)
const ui=read('ui'),desk=read('dashboard')
vm.runInContext(`
let orders=[],draft={},pending=false,current=null,candidates=[],writing=false,historyBox=[],actions=[],lang={value:'auto'},out='',saved,query={},hint={},markers={clearLayers(){}},results={replaceChildren(){}},map={closePopup(){}},gpsId=0
function languageUI(){} function reply(a,b){out=turnLanguage==='te-IN'?b:localLine(a)} function el(){} function btn(){} function showPin(){} function askSpot(){out='Options'} function change(action,x,d){saved=d} function pick(p){pending=false;setSpot(p);review()}
`+desk.slice(desk.indexOf('function clearLocation'),desk.indexOf('function pick('))+ui.slice(ui.indexOf('function select('),ui.indexOf('function start('))+ui.slice(ui.indexOf('function choosePlace'),ui.indexOf('function receipt'))+ui.slice(ui.indexOf('function showIncomplete('),ui.indexOf("$('#fresh').onclick"))+`
function turn(s,voice=false){followLanguage(s);send(s,voice)}
const target='Meghadripeta Defence Colony'
for(const [spoken,name] of [['104','104 Area'],['104 area','104 Area'],['one naught four area','104 Area'],['1:04 area','104 Area'],['one zero four area','104 Area'],['one oh four','104 Area'],['Meghadri Patty',target],['Meghadri Peta',target],['Defense Colony',target],['defence colony',target],['104 area, Meghadri Patty, Defense Colony','104 Area, '+target],['NAD','NAD Junction'],['Madhura Vada','Madhurawada'],['Akkayapalem','Akkayyapalem'],['RK Beach','RK Beach'],['MVP colony','MVP Colony']]){
 turn('cancel');turn('I have issue of light and this')
 assert.equal(draft.i,2);assert(!pending)
 turn(spoken)
 assert(pending,spoken+' '+out);assert.equal(draft.place,name)
 assert(draft.pin?.length===2)
}
turn('cancel');turn('light is not working in 104 area Meghadri Patty defense colony')
assert(pending);assert.equal(draft.place,'104 Area, '+target)
turn('cancel');turn('street light');turn('104');turn('Meghadri Patty');turn('Defense Colony')
assert.equal(draft.place,'104 Area, '+target)
turn('cancel');turn('water leak');turn('Green Lotus Enclave lane 78')
assert(!pending);assert(!draft.place);turn('yes');assert(pending);assert(draft.unmapped);assert.equal(draft.pin,null)
turn('yes');assert(saved.unmapped)
turn('cancel');turn('garbage');turn('airport');assert(candidates.length>1);turn('2');assert(pending)
turn('cancel');turn('पानी का पाइप लीक हो रहा है');turn('Defense Colony');assert.equal(spokenLocale(),'hi-IN');assert(pending)
turn('cancel');turn('డ్రైనేజ్ పొంగుతోంది');turn('104 area');assert.equal(spokenLocale(),'te-IN');assert(pending)
query.value='my manual search'
turn('cancel'); saved=undefined
turn('I have issue of light',true)
for(const noise of ['something','hello','random','tell me','the','I cannot hear you','I already told you','what are you doing','please listen','what','my house number is 104','RK Beach is not correct','uh','repeat','not RK Beach','no not RK Beach','work','office','more','I am talking to you']){
 turn(noise,true)
 assert(!draft.place&&!draft.pin&&!draft.unmapped,noise);assert.equal(draft.i,2,noise)
 assert.equal(query.value,'my manual search')
}
turn('104 Area Meghadri Patty Defense Colony',true)
assert.equal(candidates.length,1);assert(!draft.pin);assert(!pending)
turn('no',true);assert(!draft.pin);assert.equal(draft.i,2)
turn('one zero four area',true);turn('Meghadri Patty',true)
assert(!draft.pin);assert(!pending)
turn('yes',true)
assert.equal(draft.place,'104 Area, '+target);assert(pending);assert(!saved)
const oldPin=draft.pin
turn('actually RK Beach',true)
assert.equal(draft.pin,oldPin);assert(!pending)
turn('yes',true);assert.equal(draft.place,'RK Beach');assert(!saved)
turn('yes',true);assert(saved);assert.equal(saved.i,2)
assert.equal(query.value,'my manual search')
turn('cancel');turn('MVP Colony lo streetlight',true)
assert.equal(candidates.length,1);assert(!draft.place)
turn('avunu',true);assert.equal(draft.place,'MVP Colony')
turn('cancel');turn('पानी का पाइप लीक हो रहा है',true);turn('Defense Colony',true)
assert(!draft.pin);turn('haan',true);assert.equal(draft.place,target)
turn('cancel');turn('water leak');turn('unidentified')
assert(!draft.place);assert(!draft.pin);assert(!draft.unmapped)
turn('cancel');turn('I have issue of light',true);send('unrecognized syllables',true,['Meghadri Patty','yes']);assert.equal(candidates.length,1);assert(!draft.pin);assert.equal(pointName(candidates[0]),target);turn('no',true);assert(!draft.pin)
turn('cancel');saved=null;turn('The entire street is dark',true);assert.equal(draft.i,2)
turn('104 area',true);turn('almost the entire street',true);assert.equal(candidates.length,1)
turn('yes',true);assert.equal(draft.place,'104 Area');assert(pending);assert(!saved)
turn('since last night',true);assert(draft.report.includes('since last night'));assert(!saved)
turn('not 104 area I meant RK Beach',true);assert.equal(pointName(candidates[0]),'RK Beach');assert.equal(draft.place,'104 Area')
turn('yes',true);assert.equal(draft.place,'RK Beach');assert(!saved)
turn('cancel');turn('kal raat se hamare colony ki lights kaam nahi kar rahi hain',true);assert.equal(draft.i,2)
turn('104 Area, Defence Colony, near the temple',true);assert.equal(turnLanguage,'hi-IN');assert.equal(candidates.length,1)
turn('haan',true);assert(pending);assert(draft.report.includes('temple'));assert(!saved)
console.log('Area turn tests passed')
`,ctx)
