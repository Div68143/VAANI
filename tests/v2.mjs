import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {assist} from '../lib/assist.mjs'
const d=new DatabaseSync(':memory:')
const db={prepare(sql){return {run:()=>d.exec(sql),bind:(...args)=>({first:()=>d.prepare(sql).get(...args)})}}}
const keys={GEMINI_API_KEY:'mock',SARVAM_API_KEY:'mock',GOOGLE_PLACES_API_KEY:'mock'}
const request=(task,text,auth=true)=>new Request('https://local.test/api/desk?assist='+task,{method:'POST',headers:auth?{'X-Vaani-Cloud':'opt-in'}:{},body:typeof text==='string'?JSON.stringify({text}):text})
const mock=async url=>Response.json(url.includes('googleapis.com/v1beta')?{candidates:[{content:{parts:[{text:'{"issue":2,"place":"Invented Town"}'}]}}]}:url.includes('places.')?{places:[{googleMapsUri:'https://maps.google.com/?q=test',displayName:{text:'Test'}}]}:url.endsWith('speech-to-text')?{transcript:'RK Beach'}:{audios:['YQ==']})
const call=async(task,body)=>await (await assist(request(task,body),db,'demo',keys,mock)).json()
assert.equal((await assist(request('understand','text',false),db,'demo',keys,mock)).status,403)
assert.equal((await assist(request('speak','hello'),db,'demo',{},mock)).status,404)
assert.deepEqual(await call('understand','the street went dark'),{issue:2,place:''})
assert.equal((await call('photo','/9j/abcd')).issue,2)
assert.equal((await call('places','RK Beach')).places.length,1)
assert.equal((await call('speak','hello')).audio,'YQ==')
const buf=Buffer.alloc(2200);buf.write('RIFF0000WAVEfmt ')
assert.equal((await call('listen',buf)).text,'RK Beach')
for(let n=5;n<60;n++)await call('speak','hello')
assert.equal((await assist(request('speak','hello'),db,'demo',keys,mock)).status,429)
const js=name=>readFileSync('public/civic/'+name+'.js','utf8')
const triage=vm.runInNewContext(js('agent')+'\n'+js('work').slice(js('work').indexOf('function triage'))+';triage')
const one={id:1,state:0,i:2,place:'104 Area',crew:'Lighting · Crew A',blocked:true,events:[[1]]}
const map=triage([one,{...one,id:2,crew:''},{...one,id:3,state:3}],4200000)
assert.equal(map.size,2);assert(map.get(2).overdue);assert.equal(map.get(2).crew,'Lighting · Crew B');assert.equal(map.get(2).related.length,1)
console.log('Provider mocks, limits, invented address rejection and queue review passed')
