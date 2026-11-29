import json,numpy as np
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
r=Path(r'C:\Users\sgokmen\Desktop\VIBECODING\261128_GothicSpires');m=json.loads((r/'exports/render-sample.json').read_text());v=np.array(m['vertices']);f=np.array(m['after']);W,H=1600,2100
right=np.array([.707,-.707,0]);up=np.array([-.29,-.29,.912]);depth=np.cross(right,up);q=np.stack([v@right,-v@up,v@depth],axis=1);scale=min(1300/np.ptp(q[:,0]),1680/np.ptp(q[:,1]));q[:,:2]*=scale;q[:,0]+=800-(q[:,0].min()+q[:,0].max())/2;q[:,1]+=260-q[:,1].min()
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
font=ImageFont.truetype('C:/Windows/Fonts/georgia.ttf',48);small=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',36)
options=[('B  Black / stronger major edges','Opaque white folds; same geometry and camera',1),('C  Grey / stronger major edges','Charcoal folds over directional shading',2)]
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
  color=255 if mode==1 else 25
  # Wider visible strokes, with depth-tested samples; geometry is untouched.
  for dx,dy in [(0,0),(-1,0),(1,0),(0,-1),(0,1),(-1,-1),(-1,1),(1,-1),(1,1),(2,0),(-2,0),(0,2),(0,-2)]:
   xx=x+dx;yy=y+dy;inside=(xx>=0)&(xx<W)&(yy>=0)&(yy<H);xx=xx[inside];yy=yy[inside]
   ink=owner[yy,xx]>=0;pixels[yy[ink],xx[ink]]=color
 im=Image.fromarray(pixels).convert('RGB');draw=ImageDraw.Draw(im);draw.text((64,44),title,font=font,fill='black');draw.text((64,120),subtitle,font=small,fill='#555555');im=im.resize((800,1050),Image.Resampling.LANCZOS);im.save(r/f'exports/render-strong-{mode}.png');images.append(im)
plate=Image.new('RGB',(1600,1050),'white')
for i,im in enumerate(images):plate.paste(im,(800*i,0))
plate.save(r/'exports/render-strong-b-c.png')
(r/'render-strong.html').write_text('<!doctype html><meta charset="utf-8"><title>Stronger major edges</title><style>body{font:18px Georgia;margin:30px}img{width:100%;max-width:1600px}a{color:black}</style><a href="render-options.html">Original alternatives</a><h1>B and C / stronger major edges</h1><p>Same variation 5 geometry, camera, lighting and scale. Stronger white and charcoal folds; antialiased rendering.</p><img src="exports/render-strong-b-c.png">',encoding='utf8')
print('Rendered stronger B/C comparison')
