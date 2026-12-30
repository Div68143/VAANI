const municipal=location.pathname.includes('municipal')
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const demoQueue=!municipal||new URLSearchParams(location.search).get('queue')!=='previous'
const endpoint='/api/desk?desk='+(municipal?'municipal':'resident')+(demoQueue?'&queue=demo':'')
let lastReview=Math.floor(Date.now()/60000),orders=[],filter=0,profile,writing=false,syncing=false,epoch=0,flashTimer
function el(parent,tag,txt,cls=''){
 const node=document.createElement(tag);node.textContent=txt;node.className=cls;parent.append(node);return node
}
function btn(parent,text,fn,cls=''){const b=el(parent,'button',text,cls);b.onclick=fn;return b}
function flash(message){
 const target=$('#banner')
 target.textContent=message;target.hidden=false;clearTimeout(flashTimer)
 flashTimer=setTimeout(()=>target.hidden=true,6500)
}
async function api(body){
 if(typeof pagesDesk==="function")return pagesDesk(body)
 const opts={cache:'no-store',signal:AbortSignal.timeout(18000)}
 if(body)Object.assign(opts,{method:'POST',headers:{'Content-Type':'application/json','X-Vaani':'1'},body:JSON.stringify(body)})
 if(!municipal)opts.headers={...opts.headers,'X-Vaani-Demo':demoSession}
 const r=await fetch(endpoint,opts)
 if(r.status===401){if(profile)location.reload();return null}
 if(!r.ok)throw Error((await r.json().catch(()=>({}))).error||'Service unavailable. Please retry.')
 return r.json()
}
function loadScript(src){
 return new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.async=false;s.src=src+'.js?v=agent7';s.onload=resolve;s.onerror=()=>reject(Error('Could not load '+src+'. Refresh the page.'));document.body.append(s)
 })
}
async function enter(){
 const data=await api()
 if(!data){if(!municipal)demoError('Session unavailable. Please retry.');return}
 profile=data

 if(!data.allowed){
  const p=$('#sign');p.replaceChildren()
  el(p,'p','Signed in as '+data.email,'fine')
  el(p,'p',data.requested?'Your staff request is awaiting approval.':'Request staff access to share your account email with the portal administrator.','fine')
  btn(p,data.requested?'Check approval':'Request staff access',async e=>{
   e.target.disabled=true
   try{if(!data.requested)await api({action:'request'});location.reload()}catch{e.target.disabled=false;el(p,'p','Please retry.')}
  },'enter')
  el(p,'a','Sign out').href='/signout-with-chatgpt?return_to=%2Fmunicipal'
  return
 }
 orders=data.orders
 $('#name').textContent=data.name
 $('#entry').hidden=true;$('#app').hidden=false;$('#app').inert=true
 const common=['agent','lib/leaflet','vizag','locations','map']
 const extras=municipal?['work']:['session','recognizer','voice','hindi','conversation','assist','ui','dashboard','device']
 await Promise.all([...common,...extras,'tickets'].map(loadScript))
 if(!municipal){setupResident();setupCloud()}
 else {setupOffice();$(demoQueue?'#sandboxQueue':'#previousQueue').setAttribute('aria-current','page')}
 $('#app').inert=false;render();accessList(data)
 $('#barStatus').textContent='Synced just now'
 setInterval(()=>{if(!document.hidden)refreshDesk()},8000)
 window.addEventListener('focus',()=>refreshDesk())
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
}
function accessList(data){

 if(!municipal||!data.admin)return
 $('#staff').hidden=false
 const p=$('#people')
 if(p.dataset.key===JSON.stringify(data.people))return
 p.dataset.key=JSON.stringify(data.people);p.replaceChildren()
 if(!data.people.length)el(p,'p','No staff requests. Share the municipal sign-in link with your team.')
 for(const person of data.people){
  const row=el(p,'div','','row');el(row,'span',person.email)
  el(row,'b',person.approved?'Approved':'Requested','pill')
  if(!person.approved)btn(row,'Approve',()=>staffAction('approve',person.uid),'primary')
  btn(row,person.approved?'Revoke':'Decline',()=>{if(confirm('Remove staff access request or permission for '+person.email+'?'))staffAction('remove',person.uid)})
 }
}
async function staffAction(action,uid){
 try{await api({action,uid});await refreshDesk(true)}catch(e){flash(e.message)}
}
async function refreshDesk(manual=false){
 if(writing||syncing)return
 const stamp=epoch
 syncing=true
 try{
  const data=await api()
  if(!data||!data.allowed||data.email!==profile.email){location.reload();return}
  if(stamp!==epoch)return
  accessList(data)
  if(municipal&&!manual&&document.querySelector('.order input:focus,.order select:focus,.order[data-edited]'))return
  const changed=orders.length!==data.orders.length||orders.some((x,i)=>data.orders[i]?.id!==x.id||data.orders[i]?.revision!==x.revision)
  if(municipal&&!changed&&!manual&&Math.floor(Date.now()/60000)!==lastReview){lastReview=Math.floor(Date.now()/60000);render()}
  if(changed||manual){
   const recent=data.orders.find(x=>orders.find(y=>y.id===x.id)?.revision!==x.revision)
   orders=data.orders;render()
   if(recent)flash('V'+recent.id+' · '+recent.place+' · '+statusOf(recent))
   if(!municipal&&!draft.pin&&!pending&&!candidates.length&&!draft.suggested&&draft.i==null)plotJobs(orders)
  }
  $('#barStatus').textContent='Synced '+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'})
 }catch{$('#barStatus').textContent='Offline · retrying';if(manual)flash('Check your connection and retry.')}
 finally{syncing=false}
}
async function change(action,x={},extra={}){
 if(writing)return
 writing=true;epoch++
 $('#barStatus').textContent='Saving…'
 try{
  const data=await api({action,id:x.id,revision:x.revision,...extra})
  if(!data)return
  const item=data.order
  orders=[item,...orders.filter(a=>a.id!==item.id)].sort((a,b)=>b.id-a.id)
  render();$('#barStatus').textContent='Saved'
  flash('V'+item.id+' · '+item.place+' · '+statusOf(item))
  if(!municipal){
   if(item.custom)rememberPin(item.place,item.pin)
   receipt(item)
   return item
  }
 }catch(e){
  $('#barStatus').textContent='Check status'
  flash(e.message+' Check the ticket list before retrying.')
  setTimeout(()=>refreshDesk(true),500)
 }finally{writing=false;epoch++}
}
function boot(){return enter().catch(e=>{
 if(!$('#app').hidden){$('#app').inert=false;flash(e.message)}
 else if(municipal)el($('#sign'),'p','Connection interrupted. Refresh to try again.','fine')
 else demoError('Connection interrupted. Try again.')
})}
if(municipal||demoSession)boot()
