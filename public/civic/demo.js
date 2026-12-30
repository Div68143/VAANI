// The inputs only advance the local demo. A separate random session scopes tickets.
let demoSession=''
try{demoSession=sessionStorage.getItem('vaani-trial')||''}catch{}
function demoError(text){
 const next=document.querySelector('#nextStep')
 next.disabled=false
 next.textContent='Retry connection'
 document.querySelector('#feedback').textContent=text
}
;(()=>{
 const get=id=>document.getElementById(id)
 const input=get('testDigits'),next=get('nextStep'),prev=get('previous'),note=get('feedback')
 let otp=false
 function step(second){
  otp=second
  input.value='';note.textContent=''
  get('sign').classList.toggle('second',otp)
  get('stepTitle').textContent=otp?'Enter demo OTP':'Aadhaar verification'
  get('stepHelp').textContent=otp?'Make up any six digits. There’s no SMS to wait for.':'Use a made-up number to try Vaani. Never enter a real Aadhaar number or OTP.'
  get('stepLabel').textContent=otp?'Demo OTP':'Demo Aadhaar number'
  input.maxLength=otp?6:14;input.placeholder=otp?'000000':'0000 0000 0000'
  next.textContent=otp?'Sign in to Vaani':'Continue to demo OTP'
  prev.hidden=!otp;input.focus()
 }
 prev.onclick=()=>step(false)
 input.oninput=()=>{note.textContent='';input.value=input.value.replace(/[^0-9]/g,'').slice(0,otp?6:12)}
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.repeat)next.click()}
 next.onclick=()=>{
  if(demoSession)return boot()
  if(!new RegExp('^[0-9]{'+(otp?6:12)+'}$').test(input.value)){
   note.textContent=otp?'Enter six made-up digits.':'Enter 12 made-up digits.';input.focus();return
  }
  if(!otp)return step(true)
  input.value='';next.disabled=true;prev.hidden=true;next.textContent='Opening Vaani…'
  demoSession=crypto.randomUUID()
  try{sessionStorage.setItem('vaani-trial',demoSession)}catch{}
  boot()
 }
 document.querySelectorAll('[data-exit]').forEach(a=>a.onclick=e=>{
  e.preventDefault()
  try{sessionStorage.removeItem('vaani-trial')}catch{}
  location.replace(location.pathname)
 })
 window.addEventListener('pagehide',()=>{input.value=''})
})()
