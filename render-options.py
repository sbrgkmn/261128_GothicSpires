import json,numpy as np
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
r=Path(r'C:\Users\sgokmen\Desktop\VIBECODING\261128_GothicSpires');m=json.loads((r/'exports/render-sample.json').read_text());v=np.array(m['vertices']);f=np.array(m['after']);W,H=800,1050
right=np.array([.707,-.707,0]);up=np.array([-.29,-.29,.912]);depth=np.cross(right,up);q=np.stack([v@right,-v@up,v@depth],axis=1);scale=min(650/np.ptp(q[:,0]),840/np.ptp(q[:,1]));q[:,:2]*=scale;q[:,0]+=400-(q[:,0].min()+q[:,0].max())/2;q[:,1]+=130-q[:,1].min()
n=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);n/=np.maximum(np.linalg.norm(n,axis=1)[:,None],1e-15)
z=np.full((H,W),-np.inf);owner=np.full((H,W),-1,dtype=int)
for i,tri in enumerate(f):
 p=q[tri];x0=max(0,int(p[:,0].min()));x1=min(W-1,int(np.ceil(p[:,0].max())));y0=max(0,int(p[:,1].min()));y1=min(H-1,int(np.ceil(p[:,1].max())))
 if x1<x0 or y1<y0:continue
 X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);a,b,c=p;den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
 if abs(den)<1e-10:continue
 u=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/den;w=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/den;t=1-u-w;d=u*a[2]+w*b[2]+t*c[2];zz=z[y0:y1+1,x0:x1+1];mask=(u>=-1e-7)&(w>=-1e-7)&(t>=-1e-7)&(d>zz);zz[mask]=d[mask];owner[y0:y1+1,x0:x1+1][mask]=i
edges={}
for i,tri in enumerate(f):
 for a,b in zip(tri,np.roll(tri,-1)):edges.setdefault(tuple(sorted([int(a),int(b)])),[]).append(i)
font=ImageFont.truetype('C:/Windows/Fonts/georgia.ttf',24);small=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',18)
options=[('A  Black / all triangle edges','Current language; dense areas remain busy',0),('B  Black / stronger folds only','White lines only at folds above 28 degrees',1),('C  Grey / directional shading','Shaded facets and restrained crease lines',2),('D  White / architectural linework','Light facets with dark major folds',3)]
images=[]
for title,subtitle,mode in options:
 pixels=np.full((H,W),255,dtype=np.uint8);mask=owner>=0
 if mode<2:pixels[mask]=0
 else:
  light=np.array([-.4,-.5,.76]);shade=np.abs(n@light);tones=np.clip((85+145*shade) if mode==2 else (222+30*shade),0,255).astype(np.uint8);pixels[mask]=tones[owner[mask]]
 for (a,b),adj in edges.items():
  crease=len(adj)!=2 or abs(np.dot(n[adj[0]],n[adj[1]]))<np.cos(np.deg2rad(28))
  if mode and not crease:continue
  A,B=q[a],q[b];count=max(2,int(np.linalg.norm(B[:2]-A[:2])*2));t=np.linspace(0,1,count);P=A[None,:]*(1-t[:,None])+B[None,:]*t[:,None];x=np.rint(P[:,0]).astype(int);y=np.rint(P[:,1]).astype(int);valid=(x>=0)&(x<W)&(y>=0)&(y<H);x=x[valid];y=y[valid];d=P[valid,2];visible=d>=z[y,x]-np.ptp(q[:,2])*.002;x=x[visible];y=y[visible]
  color=100 if mode==0 else 220 if mode==1 else 65 if mode==2 else 45;pixels[y,x]=color
 im=Image.fromarray(pixels).convert('RGB');draw=ImageDraw.Draw(im);draw.text((32,22),title,font=font,fill='black');draw.text((32,60),subtitle,font=small,fill='#555555');im.save(r/f'exports/render-option-{mode+1}.png');images.append(im)
plate=Image.new('RGB',(W*2,H*2),'white')
for i,im in enumerate(images):plate.paste(im,((i%2)*W,(i//2)*H))
plate.save(r/'exports/render-comparison.png')
(r/'render-options.html').write_text('<!doctype html><meta charset="utf-8"><title>Rendering comparison</title><style>body{font:18px Georgia;margin:30px}img{max-width:100%;display:block}a{color:black}</style><a href="index.html">Back to Gothic Spires</a><h1>Variation 5 / one geometry, four renderings</h1><p>Central spire preserved; secondary peaks raised. Same camera and scale in every image.</p><img src="exports/render-comparison.png">',encoding='utf8')
print('Rendered four images and comparison plate')
