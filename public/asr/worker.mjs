// Quantized Xenova/whisper-tiny via Transformers.js 3.7.2 and ONNX Runtime Web.
// Only same-origin static model assets are fetched. Speech stays in the worker.
const get=self.fetch.bind(self)
let loaded=0
async function bytes(path){
 const url=new URL(path,self.location.href)
 url.search='?model=tiny-q8-1'
 const r=await get(url,{cache:'force-cache'})
 if(!r.ok)throw Error('Missing speech asset '+path)
 const b=await r.arrayBuffer()
 loaded+=b.byteLength
 postMessage({progress:Math.min(99,Math.round(100*loaded/62444694))})
 return new Uint8Array(b)
}
async function parts(prefix){
 const chunks=await Promise.all(['00','01','02'].map(k=>bytes(prefix+k)))
 const buffer=new Uint8Array(chunks.reduce((n,c)=>n+c.length,0))
 let offset=0
 for(const part of chunks){buffer.set(part,offset);offset+=part.length}
 return buffer
}
self.fetch=async (url,...args)=>{
 const path=new URL(url.url||url,self.location.href).pathname
 if(path.endsWith('/decoder_model_merged_quantized.onnx'))return new Response(await parts('onnx/decoder-'))
 if(path.endsWith('/encoder_model_quantized.onnx'))return new Response(await bytes('onnx/encoder_model_quantized.onnx'))
 return get(url,...args)
}
async function load(){
 const [{env,pipeline},runtime]=await Promise.all([import('./transformers.mjs'),parts('runtime-')])
 env.allowRemoteModels=false
 env.allowLocalModels=true
 env.localModelPath=new URL('../',self.location.href).href
 env.useBrowserCache=false
 const wasm=env.backends.onnx.wasm
 wasm.numThreads=1
 wasm.wasmPaths=undefined
 wasm.wasmBinary=runtime
 const model=await pipeline('automatic-speech-recognition','asr',{device:'wasm',dtype:'q8'})
 postMessage({ready:true})
 return model
}
// Select the best of the three supported language tokens, then transcribe.
let inferred, margin, prefixSize=0
function multilingual(ids,scores){
 const n=ids[0].length-prefixSize
 if(n<=3){
  const d=scores.data
  const token=n===1?[50259,50276,50299].reduce((a,b)=>d[a]>d[b]?a:b):n===2?50359:50363
  if(n===1){
   inferred=({50259:'en',50276:'hi',50299:'te'})[token]
   margin=d[token]-Math.max(...[50259,50276,50299].filter(t=>t!==token).map(t=>d[t]))
  }
  d.fill(-Infinity);d[token]=0
 }
 return scores
}
const ready=load().catch(e=>{postMessage({error:String(e)});return null})
let queue=ready
// Transcribe the current utterance only. Decoder context is removed before
// displaying any text. Never include commands or confirmations in the prompt.
const localTerms=' Visakhapatnam. RK Beach, MVP Colony, 104 Area, Meghadripeta Defence Colony.'
const languages={en:50259,hi:50276,te:50299}
let latest=0
self.onmessage=({data:{id,pcm,language,placeTurn}})=>{
 latest=id
 queue=queue.then(async()=>{
  try{
   const model=await ready
   if(!model||id!==latest)return
   inferred=language; margin=0
   const prefix=placeTurn?[50361,...model.tokenizer.encode(localTerms,{add_special_tokens:false})]:[]
   prefixSize=prefix.length
   const seed=[...prefix,50258]
   const auto=language==='auto'
   if(!auto)seed.push(languages[language],50359,50363)
   const {input_features}=await model.processor(pcm)
   if(id!==latest)return
   let last='',time=0
   const tokens=[]
   const streamer={
    put(batch){
     if(latest!==id)return
     tokens.push(...batch[0])
     if(tokens.length<=seed.length||performance.now()-time<85)return
     const fragment=model.tokenizer.decode(tokens.slice(seed.length),{skip_special_tokens:true}).replace(/�+$/,'').trim()
     if(fragment&&fragment!==last){last=fragment;time=performance.now();postMessage({id,partial:fragment})}
    },end(){}
   }
   const output=await model.model.generate({inputs:input_features,decoder_input_ids:seed,
     ...(auto?{logits_processor:[multilingual]}:{}),streamer,
     max_new_tokens:Math.min(100,Math.max(22,Math.ceil(pcm.length/16000*10)+12)),no_repeat_ngram_size:4})
   if(latest!==id)return
   const text=model.tokenizer.decode(output.tolist()[0].slice(seed.length),{skip_special_tokens:true})
   const line=text.trim().replace(/^\s*\[.*?\]\s*$/,'')
   const echo=placeTurn&&(/rk beach.*mvp colony|mvp colony.*104 area|visakhapatnam.*rk beach.*104/i.test(line)||localTerms.trim()===line)
   postMessage({id,text:echo?'':line,inferred,margin})
  }catch(e){postMessage({id,error:String(e)})}
 })
}
