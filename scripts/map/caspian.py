import re,json
src=open('build.py').read();exec(src[:src.index("reg={}")])
g=shapely.union_all([shapely.make_valid(shapely.geometry.shape(f['geometry'])) for f in json.load(open('ocean.geojson'))['features']]).intersection(shapely.box(46,36,55.5,48))
g=fit(tr(g)).simplify(.06);r=[delta(enc(r.coords)) for p in rings(g,.3) for r in p[:1]];print(g.area,[len(x) for x in r])
p='/home/user/elanplair.ao/src/kz/map.ts';s=open(p).read()
s=re.sub(r'"Каспий теңізі":\[\[.*?\]\],','',s)
s=s.replace('export const LAKES: Record<string, number[][]> = {','export const LAKES: Record<string, number[][]> = {"Каспий теңізі":'+json.dumps(r,separators=(',',':'))+',');open(p,'w').write(s)
