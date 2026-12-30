import {assist,capabilities} from './assist.mjs'
const teams=['Drainage','Sanitation','Lighting','Road repairs','Water supply']
const crews=teams.flatMap(t=>['A','B'].map(s=>t+' · Crew '+s))
const str=(s,max)=>typeof s==='string'?s.trim().slice(0,max):''
const response=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}})
const fail=(error,status=400)=>response({error},status)
function unpack(r){return {...JSON.parse(r.record),id:r.id+100,revision:r.revision}}
export async function handle(req,db,user,adminEmail,keys={}){
 const url=new URL(req.url),office=url.searchParams.get('desk')==='municipal'
 const sandbox=url.searchParams.get('queue')==='demo'
 if(sandbox&&!office){
  const token=req.headers.get('X-Vaani-Demo')||''
  if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(token))return fail('Start a demo session.',401)
  const key=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))
  user={userId:'demo:'+Array.from(new Uint8Array(key),n=>n.toString(16).padStart(2,'0')).join(''),displayName:'Demo resident',email:''}
 }
 if(!user)return fail('Sign in to continue',401)
 if(!db)return fail('Service temporarily unavailable',503)
 const {userId:uid,email,displayName}=user
 const admin=!!adminEmail&&adminEmail.toLowerCase()===email.toLowerCase()

 const sql=(query,...v)=>db.prepare(query).bind(...v)
 const member=office&&!admin?await sql('SELECT approved FROM staff WHERE uid=?',uid).first():null
 const authorized=admin||member?.approved===1
 const verification=office?null:sandbox?{state:"approved",method:"Simulated OTP"}:await sql('SELECT method,state,requested,code FROM residents WHERE uid=?',uid).first()
 const identity={name:displayName,email,admin:office&&admin,verification,allowed:office?authorized:verification?.state==="approved",requested:!!member}
 if(req.method==='GET'){
  if(!identity.allowed)return response(identity)
  const prefs=await sql('SELECT lang,voice FROM preferences WHERE uid=?',uid).first()
  const rows=await (office?sql("SELECT id,revision,record FROM work WHERE (substr(owner,1,5)='demo:')=? ORDER BY id DESC",sandbox?1:0):sql('SELECT id,revision,record FROM work WHERE owner=? ORDER BY id DESC',uid)).all()
  const people=office&&admin?(await db.prepare('SELECT uid,email,approved FROM staff ORDER BY approved,email').all()).results:[]
  const reviews=office&&!sandbox?(await sql("SELECT email,method,state,requested,code FROM residents WHERE uid<>? AND state IN ('pending','approved') ORDER BY requested DESC",uid).all()).results:[]
  return response({...identity,cloud:capabilities(keys),prefs,people,reviews,orders:rows.results.map(unpack)})
 }
 if(req.method!=='POST'||req.headers.get('X-Vaani')!=='1'||!(req.headers.get('Content-Type')?.startsWith('application/json')||(url.searchParams.get('assist')==='listen'&&req.headers.get('Content-Type')==='audio/wav'))||req.headers.get('Sec-Fetch-Site')==='cross-site')return fail('Unsupported request',403)
 if(url.searchParams.has('assist')){
  if(office||!identity.allowed)return fail('Resident only',403)
  try{return await assist(req,db,uid,keys)}catch{return fail('Cloud unavailable',503)}
 }
 let body
 try{const raw=await req.text();if(raw.length>5000)return fail('Request too large');body=JSON.parse(raw)}catch{return fail('Invalid request')}
 if(!body||typeof body!=='object')return fail('Invalid request')
 const {action,id,revision}=body
 if(office&&action==='request'&&!authorized){
  await sql('INSERT OR IGNORE INTO staff (uid,email,approved) VALUES (?,?,0)',uid,email).run()
  return response({requested:true})
 }
 if(office&&!authorized)return fail('Staff approval required',403)
 if(office&&admin&&['approve','remove'].includes(action)){
  if(typeof body.uid!=='string'||body.uid===uid)return fail('Invalid staff account')
  await sql(action==='approve'?'UPDATE staff SET approved=1 WHERE uid=?':'DELETE FROM staff WHERE uid=?',body.uid).run()
  return response({ok:true})
 }
 if(!office&&!sandbox&&action==='verify'){
  if(!['Aadhaar QR','Alternate ID'].includes(body.method)||body.consent!==true)return fail('Choose an ID review and give consent.')
  if(verification&&verification.state!=='declined')return fail('Request already submitted.',409)
  await sql(`INSERT INTO residents (uid,email,method,code,requested,state) VALUES (?,?,?,?,?,'pending')
    ON CONFLICT(uid) DO UPDATE SET email=excluded.email,method=excluded.method,code=excluded.code,requested=excluded.requested,state='pending',reviewed=NULL,reviewer=NULL WHERE residents.state='declined'`,
    uid,email,body.method,crypto.randomUUID().replaceAll('-','').slice(0,12).toUpperCase(),Date.now()).run()
  return response({ok:true})
 }
 if(!office&&!identity.allowed)return fail('Resident verification required.',403)
 if(office&&!sandbox&&action==='review'){
  const {decision,code}=body
  if(!['approve','decline','revoke'].includes(decision)||typeof code!=='string'||(decision==='approve'&&body.checked!==true))return fail('Confirm the ID check.')
  const changed=await sql('UPDATE residents SET state=?,reviewer=?,reviewed=? WHERE code=? AND uid<>? AND state=? RETURNING code',
   decision==='approve'?'approved':'declined',uid,Date.now(),code,uid,decision==='revoke'?'approved':'pending').first()
  return changed?response({ok:true}):fail('Request unavailable or already reviewed.',409)
 }
 if([body.note,body.report,body.place].some(x=>typeof x==='string'&&/(?:[0-9][ -]*){12}/.test(x)))return fail('Remove personal ID numbers before sending.')
 if(!office&&action==='settings'){
  if(!['auto','en-IN','te-IN','hi-IN','hi-mix'].includes(body.lang)||!['soft','device'].includes(body.voice))return fail('Check language selection')
  await sql('INSERT OR REPLACE INTO preferences (uid,lang,voice) VALUES (?,?,?)',uid,body.lang,body.voice).run()
  return response({ok:true})
 }
 const now=Date.now()
 if(!office&&action==='create'){
  const {i,pin,request}=body
  const place=str(body.place,130)
  const unmapped=body.unmapped===true&&pin===null&&place.length>=3
  const mapped=Array.isArray(pin)&&pin.length===2&&pin.every(Number.isFinite)&&pin[0]>=17.43&&pin[0]<=18.05&&pin[1]>=82.89&&pin[1]<=83.58
  if(!Number.isInteger(i)||!teams[i]||!place||(!mapped&&!unmapped)||typeof request!=='string'||!/^[a-zA-Z0-9-]{16,64}$/.test(request))return fail('Check the problem and location before submitting.')
  const data={place,i,pin,unmapped,blocked:body.blocked===true,custom:mapped&&body.custom===true,report:str(body.report,300),crew:'',state:0,count:1,events:[[now,'Received · '+teams[i]+' suggested']]}
  await sql(`INSERT OR IGNORE INTO work (owner,request,record) SELECT ?,?,?
   WHERE (SELECT COUNT(*) FROM work WHERE owner=? AND json_extract(record,'$.events[#-1][0]')>?)<5
   AND NOT EXISTS (SELECT 1 FROM work WHERE owner=? AND json_extract(record,'$.state')<>3
     AND json_extract(record,'$.i')=? AND ((json_extract(record,'$.pin') IS NULL AND lower(json_extract(record,'$.place'))=lower(?)) OR (abs(json_extract(record,'$.pin[0]')-?)<0.0004
     AND abs(json_extract(record,'$.pin[1]')-?)<0.0004)))`,uid,request,JSON.stringify(data),uid,now-86400000,uid,i,place,...(pin||[null,null])).run()
  const saved=await sql('SELECT * FROM work WHERE owner=? AND request=?',uid,request).first()
  if(!saved){
   const count=await sql("SELECT COUNT(*) AS n FROM work WHERE owner=? AND json_extract(record,'$.events[#-1][0]')>?",uid,now-86400000).first()
   return fail(count.n>=5?'Limit reached. Five new complaints per 24 hours.':'You already have an open complaint for this issue here. Check My complaints.',429)
  }
  return response({order:unpack(saved)})
 }
 if(!Number.isSafeInteger(id)||!Number.isSafeInteger(revision))return fail('Invalid ticket')
 const row=await sql('SELECT * FROM work WHERE id=?',id-100).first()
 if(!row||row.owner.startsWith('demo:')!==sandbox||(!office&&row.owner!==uid))return fail('Ticket unavailable',404)
 const conflict=()=>fail('This ticket changed. Review the latest status and try again.',409)
 if(row.revision!==revision)return conflict()
 const x=JSON.parse(row.record)
 let event
 if(office&&action==='assign'&&x.state===0&&crews.includes(body.crew)){
  x.crew=body.crew;event='Assigned to '+x.crew
 }else if(office&&action==='begin'&&x.crew&&x.state===0){
  x.state=1;event='Crew started work'
 }else if(office&&action==='finish'&&x.state===1){
  x.state=2;x.note=str(body.note,180)||'Repair completed. Please verify.';event='Crew requested verification · '+x.note
 }else if(!office&&action==='link'&&x.state!==3){
  if(x.count>=3||now-x.events[0][0]<3600000)return fail("Only one update per hour and three reports per ticket.",429)
  x.count++;x.blocked||=body.blocked===true
  if(x.state===2)x.state=1
  event='Resident added another report'
 }else if(!office&&['confirm','reopen'].includes(action)&&x.state===2){
  x.state=action==='confirm'?3:1
  event=x.state===3?'Resident confirmed repair':'Resident reopened ticket'
 }else return fail('This action is not available for this account or status.',403)
 x.events.unshift([now,event])
 const changed=await sql('UPDATE work SET record=?,revision=revision+1 WHERE id=? AND revision=? RETURNING id,record,revision',JSON.stringify(x),row.id,revision).first()
 return changed?response({order:unpack(changed)}):conflict()
}
