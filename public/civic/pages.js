// GitHub Pages runs a single-browser simulation. The Node and Worker editions
// use the original API instead. No network sync or staff identity is implied.
async function pagesDesk(body){
 const key='vaani-pages-2'
 const transact=()=>{
  const state=JSON.parse(localStorage.getItem(key)||'{"next":101,"items":[],"prefs":{}}')
  const owner=municipal?'office':demoSession
  const save=()=>localStorage.setItem(key,JSON.stringify(state))
  if(!body)return {name:municipal?'Demo officer':'Demo resident',allowed:true,admin:false,email:'',prefs:state.prefs[owner],people:[],orders:state.items.filter(x=>municipal||x.owner===owner)}
  const {action,id,revision}=body
  if(!municipal&&action==='settings'){
   state.prefs[owner]={lang:body.lang,voice:body.voice};save();return {ok:true}
  }
  const now=Date.now()
  let x=state.items.find(t=>t.id===id)
  if(!municipal&&action==='create'){
   const prior=state.items.find(t=>t.owner===owner&&t.request===body.request)
   if(prior)return {order:prior}
   if(!issues[body.i]||!body.place||(!body.pin&&!body.unmapped))throw Error('Check issue and address.')
   x={owner,id:state.next++,request:body.request,i:body.i,place:body.place,pin:body.pin,custom:body.custom,unmapped:body.unmapped,report:body.report||'',blocked:!!body.blocked,state:0,crew:'',count:1,revision:1,events:[[now,'Received · '+issues[body.i][1]+' suggested']]}
   state.items.unshift(x)
  }else{
   if(!x||x.revision!==revision||(!municipal&&x.owner!==owner))throw Error('Refresh the ticket list.')
   let msg
   if(municipal&&action==='assign'&&x.state===0){x.crew=body.crew;msg='Assigned to '+x.crew}
   else if(municipal&&action==='begin'&&x.crew&&x.state===0){x.state=1;msg='Crew started work'}
   else if(municipal&&action==='finish'&&x.state===1){x.state=2;x.note=body.note||'Repair completed. Please verify.';msg=x.note}
   else if(!municipal&&action==='link'&&x.state!==3){x.count++;x.blocked||=body.blocked;if(x.state===2)x.state=1;msg='Resident added a report'}
   else if(!municipal&&x.state===2&&['confirm','reopen'].includes(action)){x.state=action==='confirm'?3:1;msg=x.state===3?'Resident confirmed repair':'Resident reopened ticket'}
   else throw Error('Check ticket status.')
   x.events.unshift([now,msg]);x.revision++
  }
  save();return {order:x}
 }
 return navigator.locks?navigator.locks.request(key,transact):transact()
}
window.addEventListener('storage',e=>{if(e.key==='vaani-pages-2'&&profile?.allowed)refreshDesk()})
