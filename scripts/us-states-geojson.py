"""
Builds public/geo/us-states.json (50 states + DC, longitude/latitude) for the
Mapbox maps from the us-atlas package (US Census cartographic boundaries,
ISC licence). Shared borders are simplified once so neighbours line up.

Usage: download https://registry.npmjs.org/us-atlas/-/us-atlas-3.0.1.tgz,
extract it, then run:
  python3 -I scripts/us-states-geojson.py package/states-10m.json public/geo/us-states.json
"""
import json,sys
src,dst=sys.argv[1],sys.argv[2]
t=json.load(open(src))
sx,sy=t['transform']['scale']; tx,ty=t['transform']['translate']
arcs=[]
for arc in t['arcs']:
    x=y=0; pts=[]
    for dx,dy in arc:
        x+=dx; y+=dy; pts.append((x*sx+tx, y*sy+ty))
    arcs.append(pts)
TOL=0.012
def arc_pts(i):
    return arcs[i] if i>=0 else arcs[~i][::-1]
def ring(idx):
    out=[]
    for k,i in enumerate(idx):
        p=arc_pts(i)
        out.extend(p if k==0 else p[1:])
    return out
def simplify(pts,tol):
    if len(pts)<5: return pts
    import math
    keep=[False]*len(pts); keep[0]=keep[-1]=True
    stack=[(0,len(pts)-1)]
    while stack:
        a,b=stack.pop(); ax,ay=pts[a]; bx,by=pts[b]; dx,dy=bx-ax,by-ay; L=math.hypot(dx,dy)
        best,bi=-1,-1
        for i in range(a+1,b):
            px,py=pts[i]
            d=abs(dy*px-dx*py+bx*ay-by*ax)/L if L else math.hypot(px-ax,py-ay)
            if d>best: best,bi=d,i
        if best>tol: keep[bi]=True; stack+=[(a,bi),(bi,b)]
    return [p for p,k in zip(pts,keep) if k]
FIPS={'01':'AL','02':'AK','04':'AZ','05':'AR','06':'CA','08':'CO','09':'CT','10':'DE','11':'DC','12':'FL','13':'GA','15':'HI','16':'ID','17':'IL','18':'IN','19':'IA','20':'KS','21':'KY','22':'LA','23':'ME','24':'MD','25':'MA','26':'MI','27':'MN','28':'MS','29':'MO','30':'MT','31':'NE','32':'NV','33':'NH','34':'NJ','35':'NM','36':'NY','37':'NC','38':'ND','39':'OH','40':'OK','41':'OR','42':'PA','44':'RI','45':'SC','46':'SD','47':'TN','48':'TX','49':'UT','50':'VT','51':'VA','53':'WA','54':'WV','55':'WI','56':'WY','60':'AS','66':'GU','69':'MP','72':'PR','78':'VI'}
arcs=[simplify(a,TOL) for a in arcs]
feats=[]
for g in t['objects']['states']['geometries']:
    code=FIPS.get(g['id'])
    if not code or code in ('AS','GU','MP','PR','VI'): continue
    polys=g['arcs'] if g['type']=='MultiPolygon' else [g['arcs']]
    out=[]
    for poly in polys:
        rings=[]
        for r in poly:
            pts=ring(r)
            if len(pts)>=4: rings.append([[round(x,3),round(y,3)] for x,y in pts])
        if rings: out.append(rings)
    feats.append({'type':'Feature','properties':{'code':code,'name':g['properties']['name']},'geometry':{'type':'MultiPolygon','coordinates':out}})
feats.sort(key=lambda f:f['properties']['code'])
json.dump({'type':'FeatureCollection','features':feats},open(dst,'w'),separators=(',',':'))
print(len(feats),'states')
