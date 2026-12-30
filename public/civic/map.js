// Leaflet base layer rendered from the bundled OSM geometry. No tile server required.
const bounds=L.latLngBounds([17.43,82.89],[18.05,83.58])
const map=L.map('map',{fadeAnimation:false,minZoom:10,maxZoom:19,maxBounds:bounds,maxBoundsViscosity:1,zoomAnimation:false,attributionControl:false}).setView([17.735,83.315],12)
L.control.attribution({prefix:false}).addTo(map).addAttribution('<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a> · ODbL')
const bins=new Map(),zBase=13
const tileKey=(x,y)=>x*10000+y
for(const [k,...xy] of geometry){
 const a=[];let left=Infinity,top=Infinity,right=-Infinity,bot=-Infinity
 for(let i=0;i<xy.length;i+=2){
  const {x,y}=map.project([17+xy[i+1]/1e5,83+xy[i]/1e5],zBase)
  a.push(x,y);left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bot=Math.max(bot,y)
 }
 const item={k,a,left,right,top,bot}
 for(let x=Math.floor(left/256);x<=Math.floor(right/256);x++)for(let y=Math.floor(top/256);y<=Math.floor(bot/256);y++){
  const key=tileKey(x,y)
  if(!bins.has(key))bins.set(key,[])
  bins.get(key).push(item)
 }
}
geometry.length=0
const Base=L.GridLayer.extend({createTile(t){
 const tile=document.createElement('canvas');tile.width=tile.height=512
 const c=tile.getContext('2d'),scale=2**(t.z-zBase),w=256/scale,l=t.x*w,top=t.y*w
 c.scale(2,2);c.fillStyle='#e1e8eb';c.fillRect(0,0,256,256)
 const set=new Set()
 for(let x=Math.floor(l/256);x<=Math.floor((l+w)/256);x++)for(let y=Math.floor(top/256);y<=Math.floor((top+w)/256);y++){
  for(const e of bins.get(tileKey(x,y))||[])if(e.left<=l+w&&e.top<=top+w&&e.right>=l&&e.bot>=top)set.add(e)
 }
 const road=Math.max(1,Math.min(6,scale**.53))
 for(const k of [6,0,1,2,5,3,4]){
  if(k===2&&t.z<12)continue
  c.lineWidth=[1,1,1.1,2.1,3,1,1][k]*road
  c.strokeStyle=c.fillStyle=['#c6e4cf','#acdcef','#ffffff','#fffdf9','#f4be72','#adb5bf','#abd9f1'][k]
  c.setLineDash(k===5?[3,3]:[]);c.beginPath()
  for(const e of set)if(e.k===k){
   const a=e.a
   c.moveTo((a[0]-l)*scale,(a[1]-top)*scale)
   for(let i=2;i<a.length;i+=2)c.lineTo((a[i]-l)*scale,(a[i+1]-top)*scale)
   if(k===6||k===0||k===1&&a[0]===a.at(-2)&&a[1]===a.at(-1)){c.fill();c.beginPath()}
  }
  c.stroke()
 }
 return tile
}})
new Base().addTo(map)
const labels=L.layerGroup().addTo(map),markers=L.layerGroup().addTo(map)
function labelMap(){
 labels.clearLayers()
 const z=map.getZoom(),b=map.getBounds(),used=[]
 for(const p of gazetteer){
  if(!b.contains(pos(p))||pointName(p).length>34)continue
  const big=areas.includes(p[1])
  if(!big&&z<14||z<=11&&!areas.slice(0,3).includes(p[1]))continue
  if(z<16&&!big&&!['street','beach','university','park','hospital','museum','station'].includes(p[1]))continue
  const {x,y}=map.latLngToContainerPoint(pos(p)),width=pointName(p).length*6.6+12
  if(x<width/2||x>map.getSize().x-width/2||y<12||y>map.getSize().y-12)continue
  if(used.some(([a,b,w])=>Math.abs(x-a)<(w+width)/2&&Math.abs(y-b)<25))continue
  used.push([x,y,width])
  const label=document.createElement('span');label.textContent=pointName(p)
  L.marker(pos(p),{interactive:false,keyboard:false,icon:L.divIcon({html:label,className:big?'district':'minor',iconSize:[width,16]})}).addTo(labels)
 }
}
map.on('moveend resize',labelMap);labelMap()
function pinIcon(n='•',col='#354fd4'){
 const node=document.createElement('b');node.textContent=n;node.style.backgroundColor=col
 return L.divIcon({html:node,className:'mapPin',iconSize:[38,38],iconAnchor:[19,36]})
}
function showPin(p,title,focus=true){
 markers.clearLayers()
 if(!p||p.length!==2)return
 if(focus)map.setView(p,16,{animate:false})
 const marker=L.marker(p,{draggable:true,icon:pinIcon('●'),zIndexOffset:2000,title}).addTo(markers)
 marker.on('dragend',()=>freePin(marker.getLatLng(),true))
}
function plotJobs(jobs){
 markers.clearLayers()
 const pts=[]
 for(const x of jobs){
  const p=coords(x)
  if(p.length!==2)continue
  pts.push(p)
  const m=L.marker(p,{icon:pinIcon('V'+x.id,x.state===3?'#0f806a':priority(x)==='P1'?'#c14132':'#354fd4'),title:x.place,zIndexOffset:2000}).addTo(markers)
  m.on('click',()=>focusJob(x))
 }
 if(pts.length)map.fitBounds(pts,{padding:[40,40],maxZoom:15,animate:false})
}
function focusJob(x,scroll=true){
 const p=coords(x)
 if(p.length!==2)return
 map.setView(p,16,{animate:false})
 const div=document.createElement('div');div.textContent='V'+x.id+' · '+x.place+' · '+statusOf(x)
 L.popup({offset:[0,-26]}).setLatLng(p).setContent(div).openOn(map)
 if(scroll)document.getElementById('mapPanel').scrollIntoView({block:'nearest'})
}
