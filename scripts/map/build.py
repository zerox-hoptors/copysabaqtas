import json,math,shapely,numpy as np,io,sys,base64,urllib.request,concurrent.futures as cf,os
from shapely import from_geojson,ops
from PIL import Image
R=math.radians;p1,p2,p0,l0=R(43),R(53),R(48),R(67)
n=(math.sin(p1)+math.sin(p2))/2;C=math.cos(p1)**2+2*n*math.sin(p1);r0=math.sqrt(C-2*n*math.sin(p0))/n
def pr(lon,lat):
    lon,lat=np.radians(np.asarray(lon,float)),np.radians(np.asarray(lat,float));r=np.sqrt(C-2*n*np.sin(lat))/n;t=n*(lon-l0);return r*np.sin(t),r0-r*np.cos(t)
def inv(x,y):
    r=np.hypot(x,r0-y);t=np.arctan2(x,r0-y);return np.degrees(l0+t/n),np.degrees(np.arcsin((C-(r*n)**2)/(2*n)))
tr=lambda g:ops.transform(lambda x,y,z=None:pr(x,y),g)
K=[k for k in json.load(open('kz.json')) if k['cls']=='land']
G=[tr(from_geojson(k['g'])) for k in K]
al=shapely.union_all(G);x0,y0,x1,y1=al.bounds;S=46/(x1-x0);cx,cy=(x0+x1)/2,(y0+y1)/2
fit=lambda g:ops.transform(lambda x,y,z=None:((x-cx)*S,-(y-cy)*S),g)   # x east, z south
G=[fit(g) for g in G]
G=list(shapely.coverage_simplify(np.array(G,dtype=object),.075))
def rings(g,mn=.02):
    o=[]
    for p in(g.geoms if hasattr(g,'geoms') else[g]):
        if p.geom_type=='Polygon' and p.area>mn:o.append([p.exterior]+[h for h in p.interiors if h.area if False or shapely.Polygon(h).area>mn])
    return o
enc=lambda c:[round(v*100) for xy in list(c)[:-1] for v in xy]
def delta(a):
    o=a[:2]
    for i in range(2,len(a),2):o+=[a[i]-a[i-2],a[i+1]-a[i-1]]
    return o
reg={}
for k,g in zip(K,G):
    q=[delta(enc(r.coords)) for p in rings(g,.02 if g.area>1 else .005) for r in p]
    big=max((g.geoms if hasattr(g,'geoms') else[g]),key=lambda p:p.area);lp=shapely.maximum_inscribed_circle(big,.05);c=lp.coords[0]
    reg[k['region'][3:]]=dict(r=q,c=[round(c[0],2),round(c[1],2)],a=round(g.area,2));print(k['kk'],round(g.area,2),sum(len(x) for x in q)//2,reg[k['region'][3:]]['c'],round(lp.length,2))
land=shapely.union_all(G);b=land.bounds;print('bounds',b)
view=shapely.box(-34,-22,34,24)
wat={};
for f in json.load(open('ne_10m_lakes.geojson'))['features']:
    g=shapely.make_valid(shapely.geometry.shape(f['geometry']))
    if g.bounds[0]<92 and g.bounds[2]>44 and g.bounds[1]<58 and g.bounds[3]>35:
        g=fit(tr(g.intersection(shapely.box(40,34,95,60)))).intersection(view)
        nm=f['properties']['name'] or '?'
        if g.area>.12 or nm=='Caspian Sea':wat[nm]=wat.get(nm,[])+[delta(enc(r.coords)) for p in rings(g.simplify(.05),.06) for r in p];print('LAKE',nm,round(g.area,2))
riv={}
for f in json.load(open('ne_10m_rivers_lake_centerlines.geojson'))['features']:
    if not f['geometry']:continue
    g=shapely.geometry.shape(f['geometry'])
    if g.bounds[0]<88 and g.bounds[2]>46 and g.bounds[1]<56 and g.bounds[3]>40:
        g=fit(tr(g.intersection(shapely.box(44,38,90,58)))).intersection(land.buffer(.05)).simplify(.06)
        if g.length>1.2:
            nm=f['properties']['name'] or '?'
            for l in(g.geoms if hasattr(g,'geoms') else[g]):
                if l.length>.4:riv.setdefault(nm,[]).append(delta([round(v*100) for xy in l.coords for v in xy[:2]]))
print('RIV',{k:len(v) for k,v in riv.items()})
# relief
Z=6;N=2**Z
def tile(t):
    f=f't{t[0]}_{t[1]}.png'
    if not os.path.exists(f):open(f,'wb').write(urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{t[0]}/{t[1]}.png',timeout=30).read())
    a=np.asarray(Image.open(f).convert('RGB')).astype(float);return t,a[...,0]*256+a[...,1]+a[...,2]/256-32768
tx=lambda lon:(lon+180)/360*N;ty=lambda lat:(1-np.log(np.tan(np.radians(lat))+1/np.cos(np.radians(lat)))/math.pi)/2*N
X0,X1=int(tx(44)),int(tx(91));Y0,Y1=int(ty(57)),int(ty(39));M=np.zeros(((Y1-Y0+1)*256,(X1-X0+1)*256))
with cf.ThreadPoolExecutor(16) as ex:
    for (a,c),d in ex.map(tile,[(a,c) for a in range(X0,X1+1) for c in range(Y0,Y1+1)]):M[(c-Y0)*256:(c-Y0+1)*256,(a-X0)*256:(a-X0+1)*256]=d
W,H=300,170;bx=[-23.4,-23.4*H/W*1.0,23.4,0]
hz=max(abs(b[1]),abs(b[3]))+.4;gx=np.linspace(-23.4,23.4,W);gz=np.linspace(-hz,hz,H);XX,YY=np.meshgrid(gx,gz)
acc=0
for ox in(-.05,.05):
    for oz in(-.05,.05):
        lo,la=inv((XX+ox)/S+cx,-(YY+oz)/S+cy);px=(tx(lo)-X0)*256-.5;py=(ty(la)-Y0)*256-.5;i=np.floor(px).astype(int);j=np.floor(py).astype(int);u,v=px-i,py-j
        acc=acc+M[j,i]*(1-u)*(1-v)+M[j,i+1]*u*(1-v)+M[j+1,i]*(1-u)*v+M[j+1,i+1]*u*v
h=np.clip(acc/4,0,5200);q=np.round(np.sqrt(h/5200)*86).astype(int)   # 0..88
print('H',h.max(),hz)
al92=[chr(c) for c in range(35,127) if chr(c) not in '\\`$<'];s=''.join(al92[v] for v in q.ravel())
o=dict(regions=reg,lakes=wat,rivers=riv,hz=round(hz,3),w=W,h=H)
json.dump(o,open('map.json','w'),separators=(',',':'),ensure_ascii=False);open('relief.txt','w').write(s);print(len(json.dumps(o)),len(s),len(__import__('zlib').compress(s.encode(),9)));np.save('h.npy',h)
