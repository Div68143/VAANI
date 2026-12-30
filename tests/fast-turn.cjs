const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=f=>fs.readFileSync(__dirname+'/../public/civic/'+f+'.js','utf8')
let sr,answers=[],timers=new Set(),nodes={}
const ctx={SR:class {constructor(){sr=this} start(){this.onstart()} abort(){} stop(){this.onspeechend()}},
 nodeFor:key=>nodes[key]??={},spokenLocale:()=>'hi-IN',replyName:()=>'Hindi',sayNote(){},
 setTimeout:f=>{timers.add(f);return f},clearTimeout:f=>timers.delete(f),bestHearing:x=>x[0]}
const browserTurn=vm.runInNewContext(read('voice').split('function wav(')[0].slice(read('voice').indexOf('let hintsDisabled'))+';browserTurn',ctx)
const active=()=>browserTurn((text,e)=>answers.push([text,e]),()=>{})
const event=(text,final)=>({results:[Object.assign([{transcript:text}],{isFinal:final})]})
active()
assert.equal(sr.lang,'hi-IN')
sr.onresult(event('yes',false))
assert.equal(answers.length,0)
assert.equal(nodes['#partial'].textContent,'yes')
const late=sr.onend
sr.onresult(event('RK Beach',true))
assert.equal(answers[0][0],'RK Beach')
late()
assert.equal(answers.length,1)
assert.equal(timers.size,0)
active();sr.onresult(event('yes',false));sr.onend()
assert(!answers[1][0])
active();sr.onerror({error:'not-allowed'});assert(answers[2][1].fatal)
active();sr.onerror({error:'network'});assert(!answers[3][1].fatal)
assert.equal(timers.size,0)
console.log('Browser ASR passed: live interim, immediate final, no interim submission, permissions, fallback and stale callbacks.')
for(const pending of [true,false]){
 const processor={connect(){},disconnect(){}}
 let sent=0
 const context={source:{connect(){},disconnect(){}},ctx:{createScriptProcessor(){return processor},sampleRate:48000},
 pending,rms:arr=>arr[0],sayNote(){},replyName:()=>'',nodeFor:()=>({}),lang:{value:'auto'},document:{querySelector:()=>({})},engine:{ready:true,worker:{postMessage(){sent++}}}}
 const turn=vm.runInNewContext(read('recognizer')+';recognizer=engine;deviceTurn',context)
 const cancel=turn(()=>{},()=>{})
 const push=value=>processor.onaudioprocess({inputBuffer:{getChannelData:()=>new Float32Array(1024).fill(value)}})
 if(pending){for(let i=0;i<80;i++)push(.009);assert.equal(sent,0)}
 for(let i=0;i<14;i++)push(.05)
 let frames=0
 while(!sent&&frames++<70)push(pending?.009:0)
 const ms=Math.round(frames*1024/48)
 assert.equal(sent,1)
 assert(ms>=(pending?350:580)&&ms<(pending?380:605))
 cancel()
 console.log('Synthetic 48 kHz, pause before transcription in ms',pending?'confirmation':'regular',ms)
}
Object.assign(ctx,{draft:{i:2},pending:false,normalTurn:s=>s,clean:s=>s,pointName:p=>p[0][0],resolveArea:s=>s==='Meghadri Patty'?[[['Meghadripeta Defence Colony']]]:[]})
active();sr.onresult(event('Meghadri Patty',false));sr.onend()
assert(!answers.at(-1)[0])
active();sr.onresult(event('yes',false));sr.onend()
assert(!answers.at(-1)[0])
active();sr.onresult({results:[Object.assign([{transcript:'some words'},{transcript:'RK Beach'}],{isFinal:true})]})
assert.equal(answers.at(-1)[0],'some words')
console.log('Ignored dropped speech and never substituted the runner-up transcript.')
ctx.candidates=[]
ctx.SpeechRecognitionPhrase=class{constructor(phrase){this.phrase=phrase}}
ctx.SR.prototype.phrases=[]
active();assert(sr.phrases.some(p=>p.phrase==='104 Area'))
sr.onerror({error:'phrases-not-supported'})
active();assert.equal(sr.phrases.length,0);sr.onend()
