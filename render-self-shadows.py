import json,numpy as np
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageFilter
r=Path(r'C:\Users\sgokmen\Desktop\VIBECODING\261128_GothicSpires');m=json.loads((r/'exports/render-sample.json').read_text());v=np.array(m['vertices']);f=np.array(m['after']);W,H=1600,2100
right=np.array([.707,-.707,0]);up=np.array([-.5,-.5,.70710678]);depth=np.cross(up,right);q=np.stack([v@right,-v@up,v@depth],axis=1);scale=min(1100/np.ptp(q[:,0]),1430/np.ptp(q[:,1]));q[:,:2]*=scale;q[:,0]+=800-(q[:,0].min()+q[:,0].max())/2;q[:,1]+=260-q[:,1].min()
n=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);n/=np.maximum(np.linalg.norm(n,axis=1)[:,None],1e-15)
z=np.full((H,W),-np.inf);owner=np.full((H,W),-1,dtype=int);edgeDistance=np.full((H,W),np.inf);majorDistance=np.full((H,W),np.inf)
edges={}
for i,tri in enumerate(f):
 for a,b in zip(tri,np.roll(tri,-1)):edges.setdefault(tuple(sorted([int(a),int(b)])),[]).append(i)
major={k for k,adj in edges.items() if len(adj)!=2 or (abs(np.dot(n[adj[0]],n[adj[1]]))<np.cos(np.deg2rad(45)) and np.linalg.norm(q[k[0],:2]-q[k[1],:2])>28)}
for i,tri in enumerate(f):
 p=q[tri];x0=max(0,int(p[:,0].min()));x1=min(W-1,int(np.ceil(p[:,0].max())));y0=max(0,int(p[:,1].min()));y1=min(H-1,int(np.ceil(p[:,1].max())))
 if x1<x0 or y1<y0:continue
 X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);a,b,c=p;den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
 if abs(den)<1e-10:continue
 u=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/den;w=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/den;t=1-u-w;d=u*a[2]+w*b[2]+t*c[2];zz=z[y0:y1+1,x0:x1+1];mask=(u>=-1e-7)&(w>=-1e-7)&(t>=-1e-7)&(d>zz);zz[mask]=d[mask];owner[y0:y1+1,x0:x1+1][mask]=i
 # Screen-space distance to all three edges of the winning visible triangle.
 area=abs(den);altitudes=np.array([area/max(np.linalg.norm(b[:2]-c[:2]),1e-12),area/max(np.linalg.norm(c[:2]-a[:2]),1e-12),area/max(np.linalg.norm(a[:2]-b[:2]),1e-12)])
 distance=np.minimum(np.minimum(u*altitudes[0],w*altitudes[1]),t*altitudes[2]);edgeDistance[y0:y1+1,x0:x1+1][mask]=distance[mask]
 distances=[u*altitudes[0],w*altitudes[1],t*altitudes[2]];md=np.full_like(u,np.inf)
 for j in range(3):
  if tuple(sorted([int(tri[(j+1)%3]),int(tri[(j+2)%3])])) in major:md=np.minimum(md,distances[j])
 majorDistance[y0:y1+1,x0:x1+1][mask]=md[mask]
edges={}
for i,tri in enumerate(f):
 for a,b in zip(tri,np.roll(tri,-1)):edges.setdefault(tuple(sorted([int(a),int(b)])),[]).append(i)
# Directional shadow map: only tower triangles occlude the light; no ground plane.
L=np.array([.8,.25,1.4]);L/=np.linalg.norm(L)
R=np.cross(np.array([0.,0.,1.]),L);R/=np.linalg.norm(R);U=np.cross(L,R)
N=2048;lightcoords=np.stack([v@R,v@U,v@L],axis=1);lo=lightcoords[:,:2].min(axis=0);span=np.ptp(lightcoords[:,:2],axis=0);ls=(N-8)/max(span);lightcoords[:,:2]=(lightcoords[:,:2]-lo)*ls+4
sm=np.full((N,N),-np.inf);sid=np.full((N,N),-1,dtype=int)
for i,tri in enumerate(f):
 p=lightcoords[tri];a,b,c=p;x0=max(0,int(p[:,0].min()));x1=min(N-1,int(np.ceil(p[:,0].max())));y0=max(0,int(p[:,1].min()));y1=min(N-1,int(np.ceil(p[:,1].max())))
 if x1<x0 or y1<y0:continue
 X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
 if abs(den)<1e-12:continue
 aa=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/den;bb=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/den;cc=1-aa-bb;dd=aa*a[2]+bb*b[2]+cc*c[2];zz=sm[y0:y1+1,x0:x1+1];ok=(aa>=0)&(bb>=0)&(cc>=0)&(dd>zz);zz[ok]=dd[ok];sid[y0:y1+1,x0:x1+1][ok]=i
mask=owner>=0;yy,xx=np.where(mask)
ox=800-((v@right*scale).min()+(v@right*scale).max())/2;oy=260-(-v@up*scale).min()
camera=np.stack([(xx+.5-ox)/scale,(yy+.5-oy)/scale,z[mask]],axis=1)
world=camera@np.linalg.inv(np.stack([right,-up,depth],axis=0)).T
lp=np.stack([world@R,world@U,world@L],axis=1);lp[:,:2]=(lp[:,:2]-lo)*ls+4
ix=np.floor(lp[:,0]).astype(int);iy=np.floor(lp[:,1]).astype(int);occluded=np.zeros(len(xx));bias=np.ptp(v[:,2])*.0008
for dx,dy in [(0,0),(-1,0),(1,0),(0,-1),(0,1)]:
 x=np.clip(ix+dx,0,N-1);y=np.clip(iy+dy,0,N-1);occluded+=((sm[y,x]>lp[:,2]+bias)&(sid[y,x]!=owner[mask]))/5
print('Self-shadow coverage:',round(100*np.mean(occluded),1),'percent of visible surface')
font=ImageFont.truetype('C:/Windows/Fonts/georgia.ttf',48);small=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',36)
images=[]
for mode,title,subtitle in [(0,'Black / white self-shadows','Inverted cast-shadow mask on the tower'),(1,'Charcoal / dark self-shadows','Natural cast-shadow mask on the tower')]:
 pixels=np.full((H,W),255,dtype=np.float64)
 if mode==0:pixels[mask]=245*occluded
 else:
  shade=np.abs(n@L);base=48+68*shade[owner[mask]];pixels[mask]=base*(1-.78*occluded)
 # All visible triangles: fine lines only, no heavy crease overlay.
 coverage=np.clip(1.0-edgeDistance,0,1)*.65*mask
 line=np.full((H,W),180.)
 if mode==0:line[mask]=180*(1-occluded)+90*occluded
 pixels=pixels*(1-coverage)+line*coverage
 im=Image.fromarray(np.clip(pixels,0,255).astype(np.uint8)).convert('RGB');draw=ImageDraw.Draw(im);draw.text((64,44),title,font=font,fill='black');draw.text((64,120),subtitle,font=small,fill='#555555');im=im.resize((800,1050),Image.Resampling.LANCZOS);im.save(r/f'exports/render-self-shadow-{mode+1}.png');images.append(im)
plate=Image.new('RGB',(1600,1050),'white')
for i,im in enumerate(images):plate.paste(im,(i*800,0))
plate.save(r/'exports/render-self-shadows.png')
(r/'render-self-shadows.html').write_text('<!doctype html><meta charset="utf-8"><title>Self-shadow comparison</title><style>body{font:18px Georgia;margin:30px}img{width:100%;max-width:1600px}a{color:black}</style><a href="index.html">Gothic Spires</a><h1>White and dark self-shadows</h1><p>Same geometry and bird-eye camera. Shadows are calculated from tower occlusion of one directional light. No ground shadow; fine visible triangle edges.</p><img src="exports/render-self-shadows.png">',encoding='utf8')

