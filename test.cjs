const {parse,commit,advance,priority,places}=require('./tests/browser-module.cjs')('agent')
const assert=require('node:assert/strict')
let tests=0
function check(value,expected){assert.deepEqual(value,expected);tests++}
for(const [name] of places)check(parse(name).spots,[name])
for(const [s,i] of [
 ['డ్రైనేజ్ పొంగుతోంది',0],['ఆర్ కే బీచ్ దగ్గర డ్రైనేజీ పొంగుతోంది',0],
 ['RK Beach lo drainage overflow, road blocked',0],['garbage near GITAM',1],
 ['చెత్త తీసుకెళ్లలేదు',1],['ఎంవీపీ కాలనీలో వీధి దీపాలు వెలగడం లేదు',2],
 ['MVP Colony lo street light pani cheyatledu',2],['streetlights',2],
 ['రోడ్డుపై గుంత ఉంది',3],['potholes',3],['pipe leakage',4],['పైపు లీక్',4]
])check(parse(s).hits,[i])
check(parse('ఆర్ కే బీచ్').spots,['RK Beach'])
check(parse('garbage and sewage').hits,[0,1])
check(parse('RK Beach lo drainage overflow, road blocked').blocked,true)
check(parse('రోడ్ బ్లాక్').blocked,true)
check(parse('road is not blocked').blocked,false)
check(parse('hello there').hits,[])
const jobs=[],d={i:0,place:'RK Beach'}
const x=commit(d,jobs)
check(priority(x),'P3')
commit(d,jobs);check(priority(x),'P2')
commit({...d,blocked:true},jobs);check(priority(x),'P1')
check(jobs.length,1);check(x.count,3)
advance(x);advance(x);check(x.state,2)
advance(x,false);check(x.state,1)
advance(x);advance(x);check(x.state,3)
commit(d,jobs);check(jobs.length,2)
commit(d,jobs,true);check(jobs.length,3)
console.log(tests+' assertions passed')
assert.deepEqual(parse('ఆర్కే బీచ్ దగ్గర డ్రైనేజీ పంపుతోంది').hits,[0])
assert.deepEqual(parse('గాజు వాక దగ్గర చెత్త తీసుకెళ్లలేదు').spots,['Gajuwaka'])
assert.deepEqual(parse('ఎంవీపీ కాలనీలో వీధి దీపాలు వెలరగం లేదు').hits,[2])
console.log('Three additional voice transcript checks passed.')
