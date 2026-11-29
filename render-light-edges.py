import json,numpy as np
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
r=Path(r'C:\Users\sgokmen\Desktop\VIBECODING\261128_GothicSpires');m=json.loads((r/'exports/render-sample.json').read_text());v=np.array(m['vertices']);f=np.array(m['after']);W,H=1600,2100
right=np.array([.707,-.707,0]);up=np.array([-.29,-.29,.912]);depth=np.cross(up,right);q=np.stack([v@right,-v@up,v@depth],axis=1);scale=min(1300/np.ptp(q[:,0]),1680/np.ptp(q[:,1]));q[:,:2]*=scale;q[:,0]+=800-(q[:,0].min()+q[:,0].max())/2;q[:,1]+=260-q[:,1].min()
n=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);n/=np.maximum(np.linalg.norm(n,axis=1)[:,None],1e-15)
z=np.full((H,W),-np.inf);owner=np.full((H,W),-1,dtype=int);edgeDistance=np.full((H,W),np.inf)
for i,tri in enumerate(f):
 p=q[tri];x0=max(0,int(p[:,0].min()));x1=min(W-1,int(np.ceil(p[:,0].max())));y0=max(0,int(p[:,1].min()));y1=min(H-1,int(np.ceil(p[:,1].max())))
 if x1<x0 or y1<y0:continue
 X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);a,b,c=p;den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
 if abs(den)<1e-10:continue
 u=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/den;w=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/den;t=1-u-w;d=u*a[2]+w*b[2]+t*c[2];zz=z[y0:y1+1,x0:x1+1];mask=(u>=-1e-7)&(w>=-1e-7)&(t>=-1e-7)&(d>zz);zz[mask]=d[mask];owner[y0:y1+1,x0:x1+1][mask]=i
 # Screen-space distance to all three edges of the winning visible triangle.
 area=abs(den);altitudes=np.array([area/max(np.linalg.norm(b[:2]-c[:2]),1e-12),area/max(np.linalg.norm(c[:2]-a[:2]),1e-12),area/max(np.linalg.norm(a[:2]-b[:2]),1e-12)])
 distance=np.minimum(np.minimum(u*altitudes[0],w*altitudes[1]),t*altitudes[2]);edgeDistance[y0:y1+1,x0:x1+1][mask]=distance[mask]
edges={}
for i,tri in enumerate(f):
 for a,b in zip(tri,np.roll(tri,-1)):edges.setdefault(tuple(sorted([int(a),int(b)])),[]).append(i)
font=ImageFont.truetype('C:/Windows/Fonts/georgia.ttf',48);small=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',36)
options=[('B  Black / all triangles','Thin light-grey edges; hidden triangles suppressed',1),('C  Shaded / all triangles','Thin pale edges; hidden triangles suppressed',2)]
images=[]
for title,subtitle,mode in options:
 pixels=np.full((H,W),255,dtype=np.uint8);mask=owner>=0
 if mode<2:pixels[mask]=0
 else:
  light=np.array([-.4,-.5,.76]);shade=np.abs(n@light);tones=np.clip((85+145*shade) if mode==2 else (222+30*shade),0,255).astype(np.uint8);pixels[mask]=tones[owner[mask]]
 # Wireframe is shaded within visible triangle fragments, never over other faces.
 coverage=np.clip(1.2-edgeDistance,0,1)*mask
 line=190 if mode==1 else 245
 pixels=np.clip(pixels*(1-coverage)+line*coverage,0,255).astype(np.uint8)
 im=Image.fromarray(pixels).convert('RGB');draw=ImageDraw.Draw(im);draw.text((64,44),title,font=font,fill='black');draw.text((64,120),subtitle,font=small,fill='#555555');im=im.resize((800,1050),Image.Resampling.LANCZOS);im.save(r/f'exports/render-light-{mode}.png');images.append(im)
plate=Image.new('RGB',(1600,1050),'white')
for i,im in enumerate(images):plate.paste(im,(800*i,0))
plate.save(r/'exports/render-light-b-c.png')
(r/'render-light.html').write_text('<!doctype html><meta charset="utf-8"><title>All triangle edges</title><style>body{font:18px Georgia;margin:30px}img{width:100%;max-width:1600px}a{color:black}</style><a href="render-options.html">Original alternatives</a><h1>All triangles / lighter lines</h1><p>Same variation 5 geometry and projection. Correct front-surface occlusion; thin light lines on every visible triangle.</p><img src="exports/render-light-b-c.png">',encoding='utf8')
print('Rendered light triangle comparison')
