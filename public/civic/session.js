// One conversation owns the mic. Generation numbers invalidate late callbacks.
class VoiceSession {
 constructor(io){this.io=io;this.active=false;this.g=0;this.failures=0}
 clear(){
  this.g++; clearTimeout(this.timer);clearTimeout(this.watch)
  const cancel=this.cancel;this.cancel=null;cancel?.()
  return this.g
 }
 state(label){this.io.state(label,this.active)}
 async start(){
  if(this.active)return
  this.active=true;this.failures=0
  const g=this.clear();this.state('Connecting…')
  try{
   await this.io.open()
   if(g!==this.g)return
   this.io.welcome()
   if(g===this.g)this.listen()
  }catch(err){if(g===this.g)this.stop(err.message)}
 }
 stop(reason=''){
  this.active=false;this.clear();this.io.close();this.state('Start conversation')
  if(reason)this.io.note(reason)
 }
 next(delay=140){
  const g=this.clear()
  if(!this.active)return
  this.state(delay>700?'Reconnecting…':'Mic on · getting ready')
  this.timer=setTimeout(()=>{if(g===this.g)this.listen()},delay)
 }
 listen(){
  if(!this.active)return
  const g=this.clear(),valid=()=>g===this.g&&this.active
  this.state('Listening · tap to stop')
  const result=(text,error,signal)=>{
   if(!valid())return
   this.clear()
   if(error?.fatal)return this.stop(error.message)
   if(error){
    if(++this.failures>=2)return this.stop(error.message)
    this.io.note(error.message+' Trying once more.')
    return this.next(Math.min(8000,800*2**Math.min(this.failures,4)))
   }
   this.failures=0
   if(!text?.trim())return this.next(250)
   if(this.io.isStop(text))return this.stop('Voice session ended.')
   this.state('Thinking…')
   const token=this.g
   Promise.resolve().then(()=>token===this.g&&this.io.accept(text,()=>token===this.g,signal)).catch(()=>{
    if(token===this.g)this.io.note('Please repeat that.')
   }).finally(()=>{if(token===this.g)this.next()})
  }
  try{
   this.watch=setTimeout(()=>{if(valid())this.next()},145000)
   const dispose=this.io.listen(result,s=>{if(valid())this.state(s)})
   if(valid())this.cancel=dispose;else dispose?.()
  }catch(err){result('',{message:err.message})}
 }
 say(en,tel,locale){
  const g=this.clear()
  const done=()=>{if(g!==this.g)return;if(this.active)this.next(175);else this.clear()}
  if(this.active)this.state('Speaking · tap to stop')
  this.watch=setTimeout(done,24000)
  try{
   const cancel=this.io.play(en,tel,done,locale)
   if(g===this.g)this.cancel=cancel
  }catch{done()}
 }
}
if(typeof module!=='undefined')module.exports=VoiceSession
