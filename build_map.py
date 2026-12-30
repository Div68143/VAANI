import json,math,collections,re
from shapely.geometry import LineString
from shapely.ops import linemerge
rows=json.load(open('/tmp/names'))
types=['city','town','suburb','neighbourhood','village','hamlet','university','college','beach','hospital','museum','station','bus_station','park']
road={'primary','secondary','trunk','tertiary','residential','service','motorway','unclassified','footway','pedestrian','living_street','trunk_link','primary_link','secondary_link','tertiary_link'}
rows.sort(key=lambda a:types.index(a[1]) if a[1] in types else 20)
out=[];seen=collections.defaultdict(list)
for n,k,x,y in rows:
 name=n[0].strip()
 if len(name)<2 or name.isnumeric() or k=='rail' or name.lower() in ('unnamed road','yes','no name','unknown'):continue
 if k=='beach' and name=='RK beach':continue
 if k=='residential' and not re.search('road|street|marg|lane|rd |path|avenue',name,re.I):k='locality'
 if k in road:k='street'
 if k=='yes':k='building'
 if k=='bus_stop' and name=='Airport': n=['Airport bus stop','Vizag airport bus stop','విమానాశ్రయం బస్ స్టాప్']
 if name=='Visakhapatnam' and k=='station':n=['Visakhapatnam Junction','Vizag Railway Station','Vizag train station','విశాఖ రైల్వే స్టేషన్']
 if name=='Vignan' and k=='college': n=["Vignan's Institute of Information Technology","VIIT","Vignan","Vignan college","Vignan Vizag","విజ్ఞాన్","విజ్ఞాన్ కాలేజ్"]
 if name=='Ramakrishna Beach':n=['RK Beach','Ramakrishna Beach','Vizag beach']
 if name=='GITAM University':n.append('GITAM')
 if name=='RK Beach' and k!='beach':n=['RK Beach bus station']
 name=n[0]
 group=seen[name.lower()]
 if any((x-a)**2+(y-b)**2<(.0045 if k=='street' else .002)**2 for a,b in group):continue
 group.append((x,y))
 out.append([n,k,round(x,5),round(y,5)])
print(len(out),len(seen),len(set(n[0].lower() for n,k,*p in out if k=='street')))
l=json.load(open('/tmp/lines'))
coast=max(linemerge([LineString(ps) for k,ps in l if k==8]).geoms,key=lambda g:g.length)
sea=[*coast.coords,(18.018515,83.65),(17.37,83.65),(17.37,82.896792),coast.coords[0]]
def xy(p):
 lat,lon=p
 return [round((lon-83)*100000),round((lat-17)*100000)]
features=[]
for k,p in [[6,sea]]+l:
 if k==8: continue
 if len(p)>3:p=LineString(p).simplify(.000016,preserve_topology=False).coords
 coords=[i for a in p for i in xy(a)]
 features.append([k,*coords])
with open('dist/vizag.js','w') as f:
 f.write('// OpenStreetMap contributors, ODbL 1.0. See DATA.md\n')
 for name,d in [('gazetteer',out),('geometry',features)]:
  f.write('const '+name+'=')
  json.dump(d,f,ensure_ascii=False,separators=(',',':'));f.write(';\n')
