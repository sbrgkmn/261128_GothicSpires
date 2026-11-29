// Optional comparison-only simplifier. Never changes protected roof/spire faces.
export function simplifyLowerBody(model,roofSeed,{minimum=.035,heightRatio=.42,sides=4,maxPasses=150}={}){
 let vertices=model.vertices.map(p=>[...p]),faces=model.after.map(f=>[...f]);
 const point=p=>p.map(x=>x.toFixed(7)).join(','),face=(f,v)=>f.map(i=>point(v[i])).sort().join('|');
 const seedFaces=new Set(roofSeed.after.map(f=>face(f,roofSeed.vertices))),locked=new Set();
 for(const f of faces)if(!seedFaces.has(face(f,vertices)))for(const i of f)locked.add(i);
 const ceiling=model.height*heightRatio,limit=model.width*minimum;
 const transforms=Array.from({length:2*sides},(_,k)=>p=>{let[x,y,z]=p;if(k>=sides)y=-y;const a=2*Math.PI*(k%sides)/sides;return[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),z];});
 const orbit=(a,b)=>transforms.map(t=>[point(t(a)),point(t(b))].sort().join('|')).sort()[0];
 let collapsed=0;
 for(let pass=0;pass<maxPasses;pass++){
  const edges=new Map(),ns=new Map();for(const f of faces)for(let j=0;j<3;j++){const a=f[j],b=f[(j+1)%3],k=[a,b].sort((x,y)=>x-y).join(',');if(!edges.has(k))edges.set(k,{a,b,op:[]});edges.get(k).op.push(f[(j+2)%3]);if(!ns.has(a))ns.set(a,new Set());if(!ns.has(b))ns.set(b,new Set());ns.get(a).add(b);ns.get(b).add(a);}
  const groups=new Map();for(const e of edges.values()){const{a,b}=e,A=vertices[a],B=vertices[b];if(locked.has(a)||locked.has(b)||Math.max(A[2],B[2])>ceiling||Math.abs(A[2]-B[2])>1e-7)continue;const len=Math.hypot(A[0]-B[0],A[1]-B[1]);if(len<1e-8||len>=limit)continue;const common=[...ns.get(a)].filter(i=>ns.get(b).has(i));if(common.length!==e.op.length||common.some(i=>!e.op.includes(i)))continue;const k=orbit(A,B);if(!groups.has(k))groups.set(k,[]);groups.get(k).push({...e,len});}
  let changed=false;
  for(const group of [...groups.values()].sort((a,b)=>a[0].len-b[0].len)){
   const used=new Set();if(group.some(e=>{if(used.has(e.a)||used.has(e.b))return true;used.add(e.a);used.add(e.b);return false;}))continue;
   // Require the entire symmetry orbit, not just a subset of eligible edges.
   const expected=new Set(transforms.map(t=>[point(t(vertices[group[0].a])),point(t(vertices[group[0].b]))].sort().join('|')));
   const found=new Set(group.map(e=>[point(vertices[e.a]),point(vertices[e.b])].sort().join('|')));if(expected.size!==found.size||[...expected].some(k=>!found.has(k)))continue;
   const remap=new Map(),vv=vertices.map(p=>[...p]);for(const{a,b}of group){remap.set(b,a);vv[a]=vertices[a].map((x,k)=>(x+vertices[b][k])/2);}
   const ff=[];let valid=true;const counts=new Map(),keys=new Set();
   for(const f of faces){const g=f.map(i=>remap.get(i)??i);if(new Set(g).size<3)continue;const normal=(ids,v)=>{const[a,b,c]=ids.map(i=>v[i]),u=b.map((x,k)=>x-a[k]),w=c.map((x,k)=>x-a[k]);return[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];};const n=normal(f,vertices),q=normal(g,vv);if(Math.hypot(...q)<1e-10||n.reduce((s,x,k)=>s+x*q[k],0)<=0){valid=false;break;}const fk=[...g].sort((a,b)=>a-b).join(',');if(keys.has(fk)){valid=false;break;}keys.add(fk);for(let j=0;j<3;j++){const k=[g[j],g[(j+1)%3]].sort((a,b)=>a-b).join(',');counts.set(k,(counts.get(k)||0)+1);}ff.push(g);}
   if(!valid||[...counts.values()].some(n=>n>2))continue;
   vertices=vv;faces=ff;collapsed+=group.length;changed=true;break;
  }
  if(!changed)break;
 }
 return {...model,vertices,after:faces,kinds:faces.map(()=> 'body'),roofCount:faces.length,added:[],newAxes:[],simplification:{collapsed,minimum,heightRatio,protectedVertices:locked.size}};
}
