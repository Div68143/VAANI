import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {handle} from '../lib/desk.mjs'
const database=new DatabaseSync(':memory:')
database.exec(readFileSync('drizzle/0000_flowery_spitfire.sql','utf8'))
database.exec(readFileSync('drizzle/0001_unusual_speed.sql','utf8'))
const db={prepare(query){
 const stmt=database.prepare(query)
 let params=[]
 return {bind(...args){params=args;return this},first(){return stmt.get(...params)},run(){return stmt.run(...params)},all(){return {results:stmt.all(...params)}}}
}}
async function call(id,staff,body,status=200){
 const url='https://example.org/api/desk?desk='+(staff?'municipal':'resident')
 const r=await handle(new Request(url,body?{method:'POST',headers:{'Content-Type':'application/json','X-Vaani':'1'},body:JSON.stringify(body)}:{}),db,id?{userId:id,email:id+'@example.org',displayName:id}:null,'owner@example.org')
 const result=await r.json()
 assert.equal(r.status,status,JSON.stringify(result))
 return result
}
await call(null,false,null,401)
const input={action:'create',i:0,pin:[17.74,83.33],place:'MVP Colony',report:'Drain blocked at MVP Colony',request:crypto.randomUUID()}
const verify={action:'verify',method:'Aadhaar QR',consent:true}
await call('a',false,input,403)
await call('a',false,{...verify,consent:false},400)
for(const id of ['a','b','owner']){
 await call(id,false,verify)
 const {verification,orders}=await call(id,false)
 assert.equal(orders,undefined)
 const review={action:'review',code:verification.code,decision:'approve',checked:true}
 await call(id,false,review,403)
 await call(id,true,review,id==='owner'?409:403)
 if(id!=='owner'){
  await call('owner',true,{...review,checked:false},400)
  await call('owner',true,review)
  await call('owner',true,review,409)
 }
}
let {order}=await call('a',false,input)
assert.equal(order.id,101)
await call('a',false,{...input,request:crypto.randomUUID()},429)
assert.equal((await call('a',false,input)).order.id,101)
assert.equal((await call('b',false)).orders.length,0)
await call('b',false,{action:'link',id:101,revision:1},404)
await call('a',false,{action:'assign',id:101,revision:1,crew:'Drainage · Crew A'},403)
await call('a',true,{action:'assign',id:101,revision:1},403)
await call('clerk',true,{action:'request'})
assert.equal((await call('clerk',true)).orders,undefined)
assert.equal((await call('owner',true)).people[0].email,'clerk@example.org')
await call('owner',true,{action:'approve',uid:'clerk'})
assert.equal((await call('clerk',true)).orders.length,1)
async function change(action,staff,extra={}){
 const result=await call(staff?'clerk':'a',staff,{action,id:101,revision:order.revision,...extra})
 order=result.order
 console.log(action,order.revision,order.state,order.crew)
}
await change('assign',true,{crew:'Drainage · Crew A'})
await call('clerk',true,{action:'begin',id:101,revision:1},409)
await change('begin',true)
await change('finish',true,{note:'Drain cleared'})
assert.equal((await call('a',false)).orders[0].note,'Drain cleared')
await change('reopen',false)
await change('finish',true)
await change('confirm',false)
assert.equal((await call('owner',true)).orders[0].state,3)
await call('owner',true,{action:'remove',uid:'clerk'})
assert.equal((await call('clerk',true)).allowed,false)
await call('a',false,{action:'settings',lang:'hi-IN',voice:'soft'})
assert.equal((await call('a',false)).prefs.lang,'hi-IN')
await call('a',false,{...input,pin:[0,0]},400)
for(let i=0;i<5;i++)await call('a',false,{...input,pin:[17.71+i/100,83.31],request:crypto.randomUUID()},i===4?429:200)
const {verification}=await call('a',false)
await call('owner',true,{action:'review',code:verification.code,decision:'revoke'})
assert.equal((await call('a',false)).orders,undefined)
await call('a',false,input,403)
console.log('PASS')
async function trial(token,office,body,expected=200,staff=null){
 const req=new Request('https://example.org/api/desk?queue=demo&desk='+(office?'municipal':'resident'),{method:body?'POST':'GET',headers:{'X-Vaani-Demo':token,'X-Vaani':'1','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined})
 const r=await handle(req,db,staff,'owner@example.org')
 assert.equal(r.status,expected)
 return r.json()
}
const demo=crypto.randomUUID(),other=crypto.randomUUID(),admin={userId:'owner',email:'owner@example.org',displayName:'Owner'}
await trial('',false,null,401)
await trial(demo,true,null,401)
const saved=(await trial(demo,false,input)).order
assert.equal((await trial(demo,false)).orders.length,1)
assert.equal((await trial(other,false)).orders.length,0)
assert.equal((await trial('',true,null,200,admin)).orders.length,1)
await trial(other,false,{action:'link',id:saved.id,revision:1},404)
await trial(demo,false,{action:'link',id:101,revision:1},404)
await trial(demo,false,{action:'assign',id:saved.id,revision:1,crew:'Drainage · Crew A'},403)
await trial('',true,{action:'assign',id:saved.id,revision:1,crew:'Drainage · Crew A'},200,admin)
assert.equal((await trial(demo,false)).orders[0].crew,'Drainage · Crew A')
assert.equal((await call('owner',true)).orders.some(x=>x.id===saved.id),false)
console.log('Demo isolation, municipal access and sync passed.')
const named={...input,request:crypto.randomUUID(),place:'Green Lotus Enclave',unmapped:true,pin:null}
const receipt=await trial(other,false,named)
assert.equal(receipt.order.pin,null)
assert.equal(receipt.order.unmapped,true)
await trial(other,false,{...named,request:crypto.randomUUID()},429)
await trial(other,false,{...named,pin:[0,0]},400)
console.log('Unpinned ticket and duplicate checks passed')
