const assert=require('node:assert/strict')
const Voice=require('./tests/browser-module.cjs')('session')
let seq=0,timers=new Map(),last,heard=[],finished,closed=0
global.setTimeout=(f,ms)=>{timers.set(++seq,[f,ms]);return seq}
global.clearTimeout=id=>timers.delete(id)
const tick=()=>{const [id,[fn]]=Array.from(timers).sort((a,b)=>a[1][1]-b[1][1])[0];timers.delete(id);fn()}
const v=new Voice({open:async()=>{},close:()=>closed++,welcome:()=>v.say('Welcome'),state:()=>{},note:()=>{},
 isStop:s=>s==='stop listening',listen:cb=>{last=cb;return ()=>{}},
 play:(s,t,cb)=>{finished=cb;return ()=>{}},accept:s=>{heard.push(s);v.say('OK')}})
async function test(){
 await v.start()
 assert(v.active)
 assert(!last)
 finished();tick()
 const stale=last
 last('')
 tick()
 assert.notEqual(last,stale)
 stale('discard this late event')
 assert.equal(heard.length,0)
 for(const message of ['drain','RK Beach','yes','check status']){
  const old=last;last(message);await new Promise(setImmediate)
  assert.equal(heard.at(-1),message);assert.equal(old,last)
  finished();tick();assert.notEqual(old,last)
 }
 last('',{message:'temporary'});const failed=last;tick();assert.notEqual(failed,last)
 last('stop listening')
 assert(!v.active);assert.equal(timers.size,0);assert.equal(closed,1)
 await v.start();finished();tick();last('',{message:'denied',fatal:true})
 assert(!v.active);assert.equal(timers.size,0)
 await v.start();const late=finished;v.stop();late()
 assert(!v.active);assert.equal(timers.size,0)
 console.log('Voice loop passed: silence, stale events, four turns, backoff, stop, permission error, late playback.')
}
test().catch(e=>{console.error(e);process.exitCode=1})
