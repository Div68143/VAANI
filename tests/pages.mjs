import vm from 'node:vm'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const files=new Map()
const localStorage={getItem:k=>files.get(k),setItem:(k,v)=>files.set(k,v)}
function view(municipal,demoSession){
 return vm.runInNewContext(['agent','pages'].map(f=>readFileSync('public/civic/'+f+'.js','utf8')).join('\n')+';pagesDesk',{window:{addEventListener(){}},localStorage,municipal,demoSession,navigator:{}})
}
const resident=view(false,'sample'),office=view(true,''),other=view(false,'other')
const input={action:'create',i:2,request:'test',place:'104 Area',pin:[17.74,83.26]}
let {order:x}=await resident(input)
await resident(input)
assert.equal((await office()).orders.length,1)
assert.equal((await other()).orders.length,0)
for(const action of ['assign','begin','finish','reopen','finish','confirm']){
 const call=['reopen','confirm'].includes(action)?resident:office
 const result=await call({action,crew:'Lighting · Crew A',revision:x.revision,id:x.id})
 x=result.order
}
assert.equal((await resident()).orders[0].state,3)
console.log('Pages demo passed • two residents, one crew, reopen and verify')
