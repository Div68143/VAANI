function statusOf(x){return x.crew===''?'Received':stages[x.state]}
function timeline(card,x){
 const index=x.crew===''?0:x.state+1
 const bar=el(card,'div','','tracker')
 ;['Received','Assigned','In progress','Verify','Resolved'].forEach((s,i)=>el(bar,'span',s,i===index&&index!==4?'now':i<=index?'passed':''))
}
function job(parent,x,official,info){
 const card=el(parent,'article','','order'),row=el(card,'div','','row')
 el(row,'b',priority(x),'pill '+priority(x));el(row,'h3','V'+x.id+' · '+issues[x.i][0]);el(row,'span',statusOf(x),'pill')
 el(card,'p',x.place+' · '+(x.crew===''?'Suggested team: '+issues[x.i][1]:x.crew||issues[x.i][1])+' · '+x.count+' report'+(x.count===1?'':'s'))
 if(x.unmapped)el(card,'b','Address only · No verified pin','pill')
 if(x.blocked)el(card,'b','Blocked access or flooding','pill P1')
 timeline(card,x)
 if(x.note)el(card,'p','Crew update · '+x.note)
 const logbox=el(card,'details','');el(logbox,'summary','Activity log')
 if(x.report)el(logbox,'p','Reported · '+x.report)
 for(const [time,msg] of x.events)el(logbox,'p',new Date(time).toLocaleString('en-IN')+' · '+msg)
 const controls=el(card,'div','','row')
 if(coords(x).length===2)btn(controls,'Locate',()=>focusJob(x))
 if(!official){
  if(x.state===2){
   for(const ok of [true,false])btn(controls,ok?'Confirm repair':'Still broken',()=>{change(ok?'confirm':'reopen',x)},ok?'primary':'')
  }else btn(controls,'Ask Vaani',()=>{receipt(x);$('.desk').scrollIntoView({block:'nearest'})})
  return
 }
 if(info){
  if(info.overdue)el(card,'b','Supervisor review due · '+info.target+'h demo target passed','pill P1')
  if(info.related.length)el(card,'p','Possible related reports · '+info.related.slice(0,5).map(y=>'V'+y.id).join(', ')+'. Check the exact location before dispatch.')
  if(!x.crew)el(card,'p','Suggested by current workload · '+info.crew)
 }
 if(x.state===0){
  const choice=el(controls,'select','')
  choice.setAttribute('aria-label','Crew for V'+x.id)
  for(const [,team] of issues)for(const shift of ['A','B'])choice.add(new Option(team+' · Crew '+shift))
  choice.value=x.crew||info?.crew||issues[x.i][1]+' · Crew A'
  btn(controls,x.crew===''?'Assign crew':'Reassign',()=>{
   if(x.crew===choice.value)return
   change('assign',x,{crew:choice.value})
  },x.crew===''?'primary':'')
  if(x.crew!=='')btn(controls,'Start work',()=>{change('begin',x)},'primary')
 }else if(x.state===1){
  const field=el(controls,'input','');field.placeholder='Repair note for resident';field.maxLength=180;field.setAttribute('aria-label',field.placeholder)
  btn(controls,'Mark work done',()=>{
   change('finish',x,{note:field.value.trim()})
   
  },'primary')
 }else if(x.state===2)el(card,'p','Waiting for the resident to confirm the repair.')
}
function render(){
 const open=orders.filter(x=>x.state!==3),list=$('#list'),stats=$('#stats'),mine=$('#mine')
 if(!municipal){
  $('#myCount').textContent=open.length+' open'
  mine.replaceChildren()
  for(const x of orders)job(mine,x,false)
  if(!orders.length)el(mine,'p','Your first ticket and its repair timeline will appear here.','empty')
  const waiting=orders.filter(x=>x.state===2)
  $('#verifyNext')?.remove()
  if(waiting.length)btn($('.trackhead'),'Verify repair',()=>receipt(waiting[0]),'primary').id='verifyNext'
  return
 }
 list.replaceChildren();stats.replaceChildren()
 ;[['Unassigned',open.filter(x=>x.crew==='').length],['Assigned',open.filter(x=>x.state===0&&x.crew!=='').length],['In progress',open.filter(x=>x.state===1).length],['To verify',open.filter(x=>x.state===2).length],['Resolved',orders.length-open.length]].forEach(([s,n])=>el(el(stats,'div',s),'b',n))
 all('#filters button').forEach((b,i)=>b.classList.toggle('active',i===filter))
 const triaged=triage(orders)
 const overdue=[...triaged.values()].filter(x=>x.overdue).length
 const areas=new Map()
 for(const x of open)if(x.state<2)areas.set(x.place,(areas.get(x.place)||0)+1)
 const hotspots=[...areas].filter(([,n])=>n>1).sort((a,b)=>b[1]-a[1]).slice(0,3)
 const q=clean($('#queueSearch').value)
 const shown=orders.filter(x=>(!filter||(filter===1?x.state!==3:x.state===3))&&clean('V'+x.id+' '+x.place+' '+issues[x.i][0]+' '+(x.crew||issues[x.i][1])).includes(q)).sort((a,b)=>Number(a.state===3)-Number(b.state===3)||priority(a).localeCompare(priority(b))||Number(!!triaged.get(b.id)?.overdue)-Number(!!triaged.get(a.id)?.overdue))
 if(!q&&filter!==2&&triaged.size){
  const panel=el(list,'section','','order')
  el(panel,'h3','Queue review · '+overdue+' overdue')
  el(panel,'p','Demo review targets · P1 within 1 hour, P2 within 6 hours, P3 within 24 hours.')
  if(hotspots.length)el(panel,'p','Repeated locations · '+hotspots.map(([name,n])=>name+' ('+n+')').join(' · '))
 }
 for(const x of shown)job(list,x,true,triaged.get(x.id))
 if(!shown.length)el(list,'p','No matching work orders. New reports appear automatically.','empty')
 if(municipal){plotJobs(shown);hint.textContent=shown.length+' work orders in this view. Choose a marker or Locate to inspect a site.'}
}
