const hint=$('#locationHint')
function setupOffice(){
 $('#refresh').onclick=()=>refreshDesk(true)
 $('#overview').onclick=()=>{map.closePopup();map.setView([17.735,83.315],12)}
 all('[data-jump]').forEach(b=>b.onclick=()=>$(b.dataset.jump).scrollIntoView())
 $('#list').addEventListener('input',e=>e.target.closest('.order').dataset.edited='true')
 all('#filters button').forEach((b,n)=>b.onclick=()=>{filter=n;render()})
$('#queueSearch').oninput=render
$('#export').onclick=()=>{
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(orders,null,2)],{type:'application/json'}))
 link.download='Vaani-orders.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
}

// Demo review targets, measured from receipt. Nothing here claims a city SLA.
function triage(queue,now=Date.now()){
 const active=queue.filter(x=>x.state<2)
 const summary=new Map(),groups=new Map(),load=new Map()
 for(const x of active){
  if(x.crew)load.set(x.crew,(load.get(x.crew)||0)+1)
  const group=x.i+'|'+clean(x.place)
  if(!groups.has(group))groups.set(group,[])
  groups.get(group).push(x)
 }
 for(const x of active){
  const related=groups.get(x.i+'|'+clean(x.place)).filter(y=>x.id!==y.id&&(!x.pin||!y.pin||Math.hypot(x.pin[0]-y.pin[0],x.pin[1]-y.pin[1])<.001))
  const target={P1:1,P2:6,P3:24}[priority(x)]
  const age=(now-x.events.at(-1)[0])/3600000
  const team=issues[x.i][1]+' · Crew '
  const crew=team+((load.get(team+'B')||0)<(load.get(team+'A')||0)?'B':'A')
  summary.set(x.id,{related,target,overdue:age>=target,crew})
 }
 return summary
}
