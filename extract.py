import osmium as o,json
class Extract(o.SimpleHandler):
 def __init__(self):super().__init__();self.n={};self.features=[];self.lines=[]
 def node(self,n):
  if 17.43<=n.location.lat<=18.05 and 82.89<=n.location.lon<=83.58:
   p=(round(n.location.lat,6),round(n.location.lon,6));self.n[n.id]=p
   if n.tags.get('name'): self.add(n,p)
 def add(self,n,p):
  names=list(dict.fromkeys(n.tags.get(k) for k in ['name:en','name','name:te','alt_name','short_name','official_name','loc_name'] if n.tags.get(k)))
  k=next((n.tags.get(a) for a in ['place','highway','amenity','tourism','railway','shop','natural','leisure','landuse','office','building'] if n.tags.get(a)), 'landmark')
  if k not in ['house','apartments','residential_building','detached','private']: self.features.append([names,k,*p])
 def way(self,w):
  ps=[self.n[n.ref] for n in w.nodes if n.ref in self.n]
  if not ps:return
  t=w.tags
  if t.get('name'):
   p=ps[len(ps)//2]
   if ps[0]==ps[-1]:p=tuple(round(sum(a)/len(a),6) for a in zip(*ps))
   self.add(w,p)
  if len(ps)<2:return
  k=t.get('highway')
  if k:cls=4 if k in ['motorway','trunk','primary','secondary'] else 3 if k in ['tertiary','primary_link','trunk_link','secondary_link'] else 2
  elif t.get('natural')=='coastline':cls=8
  elif t.get('railway')=='rail':cls=5
  elif t.get('natural')=='water' or t.get('waterway') in ['river','canal','stream']:cls=1
  elif t.get('leisure')=='park' or t.get('landuse') in ['forest','grass','recreation_ground'] or t.get('natural') in ['wood','scrub','grassland']:cls=0
  else:return
  self.lines.append([cls,ps])
e=Extract();e.apply_file('/tmp/ap.pbf');print(len(e.n),len(e.features),len(e.lines));json.dump(e.features,open('/tmp/names','w'),ensure_ascii=False);json.dump(e.lines,open('/tmp/lines','w'))
