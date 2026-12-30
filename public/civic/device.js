;(()=>{
 const compact=matchMedia('(max-width:920px)')
 const samples=document.querySelector('.examples')
 const fit=()=>{samples.open=!compact.matches;requestAnimationFrame(()=>map.invalidateSize({animate:false}))}
 fit()
 if(compact.addEventListener)compact.addEventListener('change',fit)
 else compact.addListener(fit)
 if(window.ResizeObserver)new ResizeObserver(()=>map.invalidateSize({animate:false})).observe(document.querySelector('#map'))
 document.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>document.querySelector(b.dataset.jump).scrollIntoView({block:'start'}))
 let saved
 try{saved=sessionStorage.getItem('vaani-engine')}catch{}
 setEngine(SR&&saved!=='device'?'browser':'device')
 if(!SR)document.querySelector('#engine option[value=browser]').disabled=true
 if(!SR&&!navigator.mediaDevices?.getUserMedia){
  const mic=document.querySelector('#mic')
  mic.setAttribute('aria-label','Type or use keyboard dictation')
  mic.onclick=()=>document.querySelector('#message').focus()
  document.querySelector('#hint').textContent='Use keyboard'
  sayNote('Speech recognition unavailable here. Tap the message box to type or use keyboard dictation.')
 }
})()
