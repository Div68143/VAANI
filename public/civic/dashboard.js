let role=0,candidates=[],gpsId=0
const results=$('#results'),query=$('#lookupText'),hint=$('#locationHint')
function statusOf(x){return x.crew===''?'Received':stages[x.state]}
function clearLocation(){
 gpsId++;delete draft.missed;delete draft.place;delete draft.pin;delete draft.custom;delete draft.unmapped;delete draft.request;delete draft.suggested;candidates=[]
 results.replaceChildren();markers.clearLayers();map.closePopup()
 hint.textContent='Search '+gazetteer.length.toLocaleString('en-IN')+' mapped locations or tap to drop a pin.'
}
function setSpot(p,focus=true){
 clearLocation()
 draft.place=pointName(p);draft.pin=pos(p);draft.custom=p[1]==='saved pin'
 hint.textContent=draft.place+' · '+draft.pin.join(', ')+' · Drag the pin to refine.'
 showPin(draft.pin,draft.place,focus)
}
function keepAddress(place){
 clearLocation()
 draft.place=place;draft.pin=null;draft.unmapped=true
 hint.textContent='Address only · '+place+' · Tap the map if you want to add a pin.'
}
function pick(p,focus=true){
 if(role)return
 messageVersion++;current=null;pending=false
 setSpot(p,focus)
 if(!$("#manual").hidden){manualPin();return}
 review()
}
function freePin(ll,drag=false){
 if(role||!bounds.contains(ll))return
 const pt=[[],null,+ll.lat.toFixed(6),+ll.lng.toFixed(6)]
 const name=nearestArea(pt)
 const custom=!drag&&draft.unmapped
 pt[0]=[drag&&draft.place?draft.place:custom?draft.place:'Map pin near '+name]
 const keep=drag&&draft.custom; pick(pt,false);draft.custom=custom||keep
 if(!drag)map.panTo(ll,{animate:false})
}
map.on('click',e=>freePin(e.latlng))
function listPlaces(list){
 results.replaceChildren()
 if(!list.length){
   const value=query.value.trim()
   if(value.length>=3)btn(results,'Keep address without a pin · '+value,()=>{pending=false;keepAddress(value);if($('#manual').hidden)review();else manualPin()})
   else el(results,'p','Type a longer area name or drop a pin.')
   return
  }
 for(const p of list.slice(0,60)){
  const b=btn(results,pointName(p),()=>pick(p))
  el(b,'small',detail(p))
 }
}
function askSpot(){
 pending=false
 const single=candidates.length===1
 const label=single?pointName(candidates[0]):''
 if(single){
  const p=candidates[0]
  const description=label+(p[1]==='bus_stop'?' (bus stop)':'')
  reply('Did you mean '+description+'? Say yes or tell me a different place.',description+' సరైన ప్రదేశమేనా? అవును అనండి లేదా వేరే ప్రదేశం చెప్పండి.')
  btn(actions,'Yes, use '+label,()=>pick(p),'primary')
 }else if(candidates.length){
  const first=candidates.slice(0,3).map(p=>pointName(p)+' near '+nearestArea(p)).join(', ')
  reply('Please choose a match. '+first+'. Say first, second or third.','సరైన ప్రదేశాన్ని ఎంచుకోండి. '+first)
  candidates.slice(0,6).forEach((p,i)=>btn(actions,(i+1)+'. '+pointName(p)+' · '+nearestArea(p),()=>pick(p)))
 }else{
  reply('I couldn’t verify “'+draft.suggested+'” on the map. Keep it as an address only?',draft.suggested+' మ్యాప్‌లో దొరకలేదు. చిరునామాగా మాత్రమే ఉంచాలా?')
 }
 if(draft.suggested){
  const value=draft.suggested
  btn(actions,'Use “'+value+'” without a pin',()=>{keepAddress(value);review()})
 }
 select('Different place','different place')
 select('Cancel')
}
query.oninput=()=>{
 const s=query.value.trim()
 if(!s)return results.replaceChildren()
 listPlaces(searchGeo(s));googleLookup(s)
}
query.onfocus=()=>{if(!query.value)listPlaces(['RK Beach','VIIT','MVP Colony','Andhra University','Gajuwaka','Madhurawada','Bheemili'].map(t=>matches(t)[0]).filter(Boolean))}
query.onkeydown=e=>{
 if(e.key==='Escape')results.replaceChildren()
 if(e.key==='Enter'){
  e.preventDefault()
  const exact=matches(query.value)
  if(exact.length===1)pick(exact[0]);else listPlaces(searchGeo(query.value))
 }
}
document.addEventListener('click',e=>{if(!e.target.closest('#lookup')&&!e.target.closest('form')&&!e.target.closest('#actions'))results.replaceChildren()})
$('#gps').onclick=()=>{
 const token=++gpsId
 if(!navigator.geolocation){hint.textContent='Location unavailable. Tap the map instead.';return}
 hint.textContent='Finding your position…'
 navigator.geolocation.getCurrentPosition(r=>{
  if(token!==gpsId||role)return
  const ll=L.latLng(r.coords.latitude,r.coords.longitude)
  if(!bounds.contains(ll)){hint.textContent='Outside the Vizag map. Search or pin a local place.';return}
  map.setView(ll,17);freePin(ll)
 },()=>{if(token===gpsId)hint.textContent='Could not access GPS. Tap the map instead.'},{timeout:9000,enableHighAccuracy:true})
}
$('#overview').onclick=()=>{map.closePopup();map.setView([17.735,83.315],12)}
function loadPins(){
 for(const [k,set] of geoIndex)for(const p of set)if(p[1]==='saved pin'){set.delete(p);if(!set.size)geoIndex.delete(k)}
 for(const x of orders)if(x.custom)rememberPin(x.place,x.pin)
}

function setupResident(){
 loadPins();start();plotJobs(orders);notice()
 setupModes()
 const first=profile.name.split(/[@ ]/)[0].slice(0,25)
 if(!te()&&!hindi())$('#greet').textContent='Hi, '+first+'!'
 const waiting=orders.filter(x=>x.state===2)
 if(waiting.length){
  const head=$('.trackhead')
  const button=btn(head,'Verify '+waiting.length+' repair'+(waiting.length===1?'':'s'),()=>receipt(waiting[0]),'primary')
  button.id='verifyNext'
 }
}
function manualPin(){
 $('#area').value=draft.place||''
 $('#areas').replaceChildren()
 $('#selectedSpot').textContent=draft.unmapped?'Address only · No map pin':draft.pin?draft.place+' · '+draft.pin.join(', '):'Choose a search result or tap the map.'
}
function modes(manual){
 if(manual===!$('#manual').hidden)return
 session.stop();messageVersion++;pending=false;candidates=[];delete draft.suggested;current=null
 document.body.classList.toggle('filing',manual)
 $('#manual').hidden=!manual
 $('.assistant').hidden=$('.tools').hidden=manual
 $('#chatMode').classList.toggle('primary',!manual)
 $('#fileMode').classList.toggle('primary',manual)
 if(manual){
  if(draft.i!=null)$('#category').value=draft.i
  if(draft.blocked)$('#blocked').checked=true
  manualPin()
 }else if(draft.pin||draft.unmapped){
  draft.i=Number($('#category').value);draft.blocked=$('#blocked').checked
  draft.report=$('#description').value.trim();review()
 }
 setTimeout(()=>map.invalidateSize(),50)
}
function setupModes(){
 const settings=$('#preferences'),area=$('#area'),description=$('#description'),category=$('#category'),blocked=$('#blocked')
 $('#settings').onclick=()=>{
  session.stop()
  $('#who').textContent='Demo resident · This tab only'
  $('#idState').textContent='Simulated OTP · No identity check'
  settings.showModal()
 }
 $('#dismiss').onclick=()=>settings.close()
 $('#myStatus').onclick=$('#trackMode').onclick=()=>{
  settings.close();refreshDesk(true);$('.trackhead').scrollIntoView({block:'start'})
 }
 $('#chatMode').onclick=()=>modes(false)
 $('#fileMode').onclick=()=>modes(true)
 issues.forEach(([name],i)=>category.add(new Option(name,i)))
 const showPlaces=()=>{
  const p=$('#areas');p.replaceChildren()
  const values=area.value.trim()?searchGeo(area.value.trim()):['RK Beach','MVP Colony','Gajuwaka','Madhurawada'].map(n=>matches(n)[0]).filter(Boolean)
  for(const point of values.slice(0,12))btn(p,pointName(point)+' · '+detail(point),()=>pick(point))
  if(area.value.trim().length>=3&&!matches(area.value).length)btn(p,'Keep this address without a pin',()=>{keepAddress(area.value.trim());manualPin()})
 }
 area.onfocus=showPlaces
 area.oninput=()=>{clearLocation();$('#selectedSpot').textContent='Select an area below.';showPlaces()}
 area.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();const exact=matches(area.value);if(exact.length===1)pick(exact[0]);else showPlaces()}if(e.key==='Escape')$('#areas').replaceChildren()}
 let key,last
 $('#submitManual').onclick=async e=>{
  const status=$('#manualStatus')
  if(!draft.pin&&!draft.unmapped){
   const text=area.value.trim()
   if(text.length<3)return status.textContent='Enter the area or tap the map.'
   const options=matches(text)
   if(options.length===1){pick(options[0]);return status.textContent='Check the selected location, then submit.'}
   if(options.length)return status.textContent='Choose one of the suggested locations.'
   return status.textContent='Select the address-only option or tap the map.'
  }
  if(!description.value.trim())return status.textContent='Add a short description of the issue.'
  const data={i:Number(category.value),report:description.value.trim(),blocked:blocked.checked,place:draft.place,pin:draft.pin,custom:!!draft.custom,unmapped:!!draft.unmapped}
  if(last!==JSON.stringify(data)){last=JSON.stringify(data);key=crypto.randomUUID()}
  e.target.disabled=true;status.textContent='Saving…'
  const saved=await change('create',{}, {...data,request:key})
  e.target.disabled=false
  if(!saved)return status.textContent=$('#banner').textContent
  last=null;description.value='';blocked.checked=false;status.textContent=''
  modes(false);$('.desk').scrollIntoView({block:'nearest'})
 }
}
