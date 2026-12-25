import pyarrow.dataset as ds,pyarrow.compute as pc,pyarrow.fs as fs,sys,json,shapely,time
s=fs.S3FileSystem(anonymous=True,region='us-west-2');t=time.time()
d=ds.dataset(f'overturemaps-us-west-2/release/{sys.argv[1]}/theme=divisions/type=division_area/',filesystem=s)
b=pc.field('bbox');f=(pc.field('country')=='KZ')&(pc.field('subtype')=='region')&(pc.field('bbox','xmin')<88)&(pc.field('bbox','xmax')>46)&(pc.field('bbox','ymin')<56)&(pc.field('bbox','ymax')>40)
T=d.to_table(columns=['id','names','class','region','geometry'],filter=f);print(T.num_rows,time.time()-t)
o=[]
for r in T.to_pylist():
    g=shapely.from_wkb(r['geometry']);n=dict(r['names']['common'] or []);print(r['region'],r['class'],r['names']['primary'],n.get('kk'),n.get('en'),g.geom_type,round(g.area,1));o.append(dict(region=r['region'],cls=r['class'],name=r['names']['primary'],kk=n.get('kk'),en=n.get('en'),g=shapely.to_geojson(g)))
json.dump(o,open('kz.json','w'))
