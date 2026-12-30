const fs=require('fs'),vm=require('vm')
const src=['vizag','agent','locations'].map(n=>fs.readFileSync('public/civic/'+n+'.js','utf8')).join('\n')
const fn=vm.runInNewContext(src+';({detect,searchGeo})')
for(const s of ['RK Beach lo drainage overflow, road blocked','MVP Colony lo street light pani cheyatledu','ఆర్ కే బీచ్ దగ్గర డ్రైనేజ్ పొంగుతోంది','Pothole near VIIT','drain near Gajuwaka','street light out at Madhurawada','garbage near Duvvada','no water in Rushikonda','garbage in Seethammadhara','Beach Road','garbage near GITAM','pipe leak near NAD junction','డ్రైనేజ్ పొంగుతోంది','garbage at Jagadamba Junction','there is a pothole near the submarine museum','street light at KGH','Bheemili','garbage at Vignan college','there is a blocked drain near R K Beach','drain at Maddilapalem','డ్రైనేజ్ గాజువాకలో'])console.log(s,fn.detect(s).slice(0,3).map(p=>p[0][0]))
const assert=require('node:assert/strict')
for(const [sentence,place] of [
 ['ఆర్ కే బీచ్ దగ్గర డ్రైనేజ్ పొంగుతోంది','RK Beach'],
 ['street light near KGH','King George Hospital'],
 ['GITAM lo chetta','GITAM University'],
 ['VIIT Duvvada',"Vignan's Institute of Information Technology"],
 ['MVP Colony lo streetlight','MVP Colony'],
 ['Beach Road near RK Beach','Beach Road'],['మధురవాడలో చెత్త ఉంది','Madhurawada']
]){const p=fn.detect(sentence);assert.equal(p.length,1);assert.equal(p[0][0][0],place)}
assert(fn.detect('Beach Road').length>1)
assert(fn.detect('Gandhi Park').length>1)
assert(fn.detect('airport').length>1)
assert.equal(fn.detect('drainage').length,0)
const {commit}=require('./tests/browser-module.cjs')('agent')
let list=[]
const d={i:1,place:'Beach Road',pin:[17.71,83.32]}
commit(d,list);commit({...d,pin:[17.75,83.34]},list);assert.equal(list.length,2)
commit(d,list);assert.equal(list.length,2);assert.equal(list[1].count,2)
console.log('Location, ambiguity and proximity assertions passed.')
