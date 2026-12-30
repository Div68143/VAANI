const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm')
const sandbox={lang:{value:'auto'},languageUI(){},draft:{},pending:false,assert}
for(const file of ['agent','vizag','locations','hindi','conversation'])vm.runInNewContext(fs.readFileSync(__dirname+'/public/civic/'+file+'.js','utf8'),sandbox)
vm.runInNewContext(`
for(const [sample,locale] of [['RK Beach water pipe leakage','en-IN'],['ఆర్ కే బీచ్ వాటర్ పైప్ లీకేజ్','te-IN'],['आर के बीच के पास पानी का पाइप लीक हो रहा है','hi-IN'],['आरके बीच वाटर पाइप लीकेज','hi-IN'],['RK Beach ke paas pipe phat gaya','hi-IN'],['R.K. Beach water leakage','hi-IN']]){
 followLanguage(sample)
 assert.equal(spokenLocale(),locale)
 const t=normalTurn(sample)
 assert.equal(parse(t).hits[0],4)
 assert.equal(detect(t).length,1)
 assert.equal(pointName(detect(t)[0]),'RK Beach')
}
for(const [opening,expected] of [['मुझे शिकायत दर्ज करनी है','hi-IN'],['naali jam hai','hi-IN'],['చెత్త సమస్య ఉంది','te-IN'],['drainage lo neeru undi','te-IN']]){
 for(const phrase of ['RK Beach','R. K. Beach','M V P Colony','Gajuwaka','Visakhapatnam Railway Station','Beach Road near the bus stop','at the main gate','near the beach road','in front of Andhra University','RK Beach water pipe leakage','Rishikonda beach road','yes','no','okay','streetlight not working','my complaint','King George Hospital','near an unknown English landmark']){
  followLanguage(opening)
  followLanguage(phrase,{inferred:'en',margin:14})
  assert.equal(spokenLocale(),expected,opening+' then '+phrase)
 }
 for(const phrase of ['There is a water leak at RK Beach','The pipe is leaking near MVP Colony','Please register my complaint','The streetlight is not working','Can you check my ticket?','I want to report a blocked drain','Water is leaking','Check my complaint status']){
  followLanguage(opening)
  followLanguage(phrase,{inferred:'hi',margin:2})
  assert.equal(spokenLocale(),'en-IN',phrase)
 }
}
lang.value='te-IN'
followLanguage('The drain is blocked')
assert.equal(spokenLocale(),'te-IN')
lang.value='auto'
for(const x of ['haan','हाँ','हाँ कर दो','हाँ, कर दो']){followLanguage(x);assert.equal(normalTurn(x),'yes');assert.equal(spokenLocale(),'hi-IN')}
for(const x of ['ना','na','नहीं','नही']){followLanguage(x);assert.equal(normalTurn(x),'no')}
assert.notEqual(normalTurn('पल'),'yes')
assert.equal(pointName(detect(normalTurn('अर्के भीच'))[0]),'RK Beach')
assert.equal(promptKey('Pipe leak near RK Beach. I recommend the Water supply team.'),'rk4')
`,sandbox)
console.log('Language changes, locations, confirmation and fallback prompts passed.')
