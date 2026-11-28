export const defaults={folds:4,strategy:'ascending',finishSteps:2,finishMode:'soft',finishStrength:.6,pinnacle:0,cycles:3,height:21,width:1,depth:1,expansion:1,contraction:1,eEvaluation:0,cEvaluation:0,eRotation:0,cRotation:0,verticalLock:false,smooth:.12,tierSpacing:0,pinnacleHierarchy:0,recessDepth:1};
const seed=[[0,0,0],[5,-4,0],[4.941996981815,4.941996981815,21]];
// Boundary edge, reference-space new vertex, phase. Coordinates measured from tower.3dm.
const operations=[
 {label:'E1 · lower shoot',phase:'E',splits:[[0,2,[-.529001509093,1.470998490907,8.5]]]},
 {label:'C1 · lower notch + foot',phase:'C',splits:[[3,2,[1.449019386002,1.449019386002,6.157309933213]],[0,1,[2.5,0,.130376321642]]]},
 {label:'E2 · opposite shoulder',phase:'E',splits:[[1,2,[4.981786703953,-1.192159246552,9.594126115489]]]},
 {label:'C2 · opposite notches',phase:'C',splits:[[1,6,[4.989713164702,-1.414136831749,5.418744357001]],[6,2,[4.970998490907,1.470998490907,7.5]]]},
 {label:'E3 · upper shoot',phase:'E',splits:[[4,2,[2.514729284115,2.514729284115,13.685825013801]]]},
 {label:'C3 · upper notch',phase:'C',splits:[[9,2,[2.984782089038,2.984782089038,12.683217755987]]]}
];
const copy=m=>({vertices:m.vertices.map(v=>v.slice()),faces:m.faces.map(f=>f.slice()),domains:m.domains?.map(d=>d.slice())});
function split(m,a,b,p){const A=m.vertices[a],B=m.vertices[b],d=B.map((v,i)=>v-A[i]),t=Math.max(.02,Math.min(.98,p.reduce((sum,v,i)=>sum+(v-A[i])*d[i],0)/d.reduce((sum,v)=>sum+v*v,0)));if(m.domains)m.domains.push(m.domains[a].map((v,i)=>v+t*(m.domains[b][i]-v)));const n=m.vertices.push(p)-1; m.faces=m.faces.flatMap(f=>{for(let j=0;j<3;j++){const x=f[j],y=f[(j+1)%3],z=f[(j+2)%3];if(x===a&&y===b||x===b&&y===a)return [[x,n,z],[n,y,z]];}return [f];});}
export function displace(A,B,target,t,phase,p){
 const prefix=phase==='E'?'e':'c',evaluation=p[prefix+'Evaluation']||0,angle=Math.max(-1,Math.min(1,p[prefix+'Rotation']||0))*Math.PI/9;
 const anchor=A.map((v,i)=>v+t*(B[i]-v)),delta=target.map((v,i)=>v-anchor[i]);
 const axis=B.map((v,i)=>v-A[i]),length=Math.hypot(...axis),u=axis.map(v=>v/length),dot=u.reduce((sum,v,i)=>sum+v*delta[i],0),cross=[u[1]*delta[2]-u[2]*delta[1],u[2]*delta[0]-u[0]*delta[2],u[0]*delta[1]-u[1]*delta[0]];
 const rotated=p.verticalLock?[0,0,(phase==='E'?1:-1)*Math.hypot(...delta)]:delta.map((v,i)=>v*Math.cos(angle)+cross[i]*Math.sin(angle)+u[i]*dot*(1-Math.cos(angle)));
 const q=Math.max(.02,Math.min(.98,t+evaluation));return A.map((v,i)=>v+(evaluation===0?t:q)*(B[i]-v)+rotated[i]);
}
// Affine triangle coordinates plus a signed normal offset scaled by cell area.
export function mapCell(point,from,to){
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const u=sub(from[1],from[0]),v=sub(from[2],from[0]),w=sub(point,from[0]),n=cross(u,v),area=Math.hypot(...n),uu=dot(u,u),uv=dot(u,v),vv=dot(v,v),den=uu*vv-uv*uv;
 const a=(dot(w,u)*vv-dot(w,v)*uv)/den,b=(dot(w,v)*uu-dot(w,u)*uv)/den,h=dot(w,n)/area;
 const U=sub(to[1],to[0]),V=sub(to[2],to[0]),N=cross(U,V),newArea=Math.hypot(...N);
 return to[0].map((x,i)=>x+a*U[i]+b*V[i]+h*N[i]/newArea*Math.sqrt(newArea/area));
}
export function buildTower(input={}){
 const p={...defaults,...input},m={vertices:seed.map(v=>v.slice()),faces:[[0,1,2]],domains:[[1,0,0],[0,1,0],[0,0,1]]},reference=copy(m),frames=[],lifts=new Map();
 const registerPeak=(a,b)=>{const face=reference.faces.find(f=>f.includes(a)&&f.includes(b)),other=face.find(i=>i!==a&&i!==b),A=reference.vertices[a],O=reference.vertices[other],units=[p.width,p.depth,p.height/21],baseLength=Math.hypot(...A.map((v,i)=>(v-O[i])*units[i]));return Math.max(0,p.pinnacle)*baseLength*21/p.height*Math.pow(Math.max(.15,(A[2]+reference.vertices[b][2])/42),p.pinnacleHierarchy);};
 const scaled=m=>({vertices:m.vertices.map(([x,y,z],i)=>[x*p.width,y*p.depth,(z+(lifts.get(i)||0))*p.height/21]),faces:m.faces.map(f=>f.slice()),domains:m.domains.map(d=>d.slice())});
 const save=(label,phase)=>frames.push({label,phase,solid:scaled(m)});save('Seed · one face','seed');
 const ops=operations.slice(0,2*Math.min(3,p.cycles));
 for(const op of ops){for(const [a,b,target] of op.splits){const A=reference.vertices[a],B=reference.vertices[b],d=B.map((v,i)=>v-A[i]),t=target.reduce((s,v,i)=>s+(v-A[i])*d[i],0)/d.reduce((s,v)=>s+v*v,0),base=A.map((v,i)=>v+t*d[i]);const amount=op.phase==='E'?p.expansion:p.contraction*p.recessDepth;const actual=m.vertices[a].map((v,i)=>v+t*(m.vertices[b][i]-v)+amount*(target[i]-base[i]));if(op.phase==='E')lifts.set(m.vertices.length,registerPeak(a,b));split(m,a,b,displace(m.vertices[a],m.vertices[b],actual,t,op.phase,p));split(reference,a,b,target);}save(op.label,op.phase);}
 // Repeat the two DISTINCT Rhino upper-cell constructions, not a generic notch.
 if(p.cycles>3){const fronts=[10,8],source=copy(reference);
  for(let cycle=4;cycle<=Math.min(16,p.cycles);cycle++){
   const side=(cycle-3)%2;let other=fronts[1-side],lower=fronts[side],tip=2;
   if(p.strategy!=='ascending'){
    const candidates=reference.faces.map(f=>{const points=f.map(i=>reference.vertices[i]),u=points[1].map((v,i)=>v-points[0][i]),v=points[2].map((x,i)=>x-points[0][i]),area=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]),z=points.reduce((sum,p)=>sum+p[2],0)/3;return {f,score:area*(p.strategy==='cascade'?Math.max(.15,1-z/24):1)};}).sort((a,b)=>b.score-a.score);
    const f=[...candidates[0].f].sort((a,b)=>reference.vertices[a][2]-reference.vertices[b][2]);tip=f[2];lower=f[side];other=f[1-side];
   }
   const sourceIds=side===1?[4,1,2]:[8,4,2],destination=[other,lower,tip];
   const map=q=>mapCell(q,sourceIds.map(i=>source.vertices[i]),destination.map(i=>reference.vertices[i]));
   const peak=map(source.vertices[side===1?6:9]);
   const recesses=side===1?[map(source.vertices[7]),map(source.vertices[8])]:[map(source.vertices[10])];
   const apply=(a,b,target,phase)=>{const A=reference.vertices[a],B=reference.vertices[b],edge=B.map((v,i)=>v-A[i]),t=target.reduce((sum,v,i)=>sum+(v-A[i])*edge[i],0)/edge.reduce((sum,v)=>sum+v*v,0),amount=phase==='E'?p.expansion:p.contraction*p.recessDepth;
    const actual=m.vertices[a].map((v,i)=>v+t*(m.vertices[b][i]-v)+amount*(target[i]-A[i]-t*edge[i]));if(phase==='E')lifts.set(m.vertices.length,registerPeak(a,b));split(m,a,b,displace(m.vertices[a],m.vertices[b],actual,t,phase,p));split(reference,a,b,target);return m.vertices.length-1;};
   const shoot=apply(lower,tip,peak,'E');fronts[side]=shoot;save(`E${cycle} / ${side===1?'shoulder':'shoot'} division`,'E');frames.at(-1).ascending={side,edge:[lower,tip],fronts:[...fronts],motif:side===1?'shoulder':'shoot'};
   if(side===1)apply(lower,shoot,recesses[0],'C');
   const notch=apply(shoot,tip,recesses.at(-1),'C');fronts[side]=notch;save(`C${cycle} / ${side===1?'double':'single'} recess`,'C');frames.at(-1).ascending={side,edge:[shoot,tip],fronts:[...fronts],motif:side===1?'shoulder':'shoot'};
  }
 }
 // Bake vertical peak offsets before the all-face finishing pass.
 for(const [i,lift] of lifts)m.vertices[i][2]+=lift;lifts.clear();
 const primary=copy(m);const offsets=[];m.faces=primary.faces.flatMap(f=>{const [a,b,c]=f.map(i=>m.vertices[i]),u=b.map((v,i)=>v-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n),size=Math.min(Math.hypot(...u),Math.hypot(...v),Math.hypot(...b.map((x,i)=>x-c[i])));const center=a.map((x,i)=>(x+b[i]+c[i])/3),delta=n.map(x=>x/l*size*p.smooth),idx=m.vertices.push(center.map((x,i)=>x+delta[i]))-1;m.domains.push([0,1,2].map(k=>f.reduce((sum,i)=>sum+primary.domains[i][k],0)/3));offsets.push([idx,center,delta]);return [[f[0],f[1],idx],[f[1],f[2],idx],[f[2],f[0],idx]];});save('Finish E · all faces','finish');
 for(const [i,c,d] of offsets)m.vertices[i]=c.map((x,k)=>x+d[k]*.35);save('Finish C · soften new folds','finish');
 return {frames,solid:frames.at(-1).solid,primary:scaled(primary)};
}
export function drawing(solid){const pts=solid.vertices.map(([x,y,z])=>[45+10*(x+.45*y),250-10*(z-.2*y)]);return `<svg viewBox="0 0 150 270" xmlns="http://www.w3.org/2000/svg">${solid.faces.map((f,i)=>`<polygon points="${f.map(j=>pts[j].join(',')).join(' ')}" fill="${['#ddd','#eee','#c4ccc9'][i%3]}" stroke="#26352f" stroke-width=".65"/>`).join('')}</svg>`;}
// Fourfold arrangement: each sector is a mirrored pair of source half-panels.
// The barycentric domain fixes seam membership; paired seams share vertex IDs.
export function closeFourfold(panel,folds=4){
 if(![3,4,5,6,8].includes(folds))throw new Error('Choose 3, 4, 5, 6 or 8 folds');
 const vertices=[],faces=[],lookup=new Map();const vertex=p=>{const key=p.map(v=>v.toFixed(10)).join(',');if(!lookup.has(key)){lookup.set(key,vertices.length);vertices.push(p);}return lookup.get(key);};
 const apex=panel.vertices[2];
 for(let sector=0;sector<folds;sector++)for(const sign of [-1,1]){
  const ids=panel.vertices.map((p,i)=>{const d=panel.domains[i],sum=d[0]+d[1],t=sum>1e-12?d[1]/sum:0,theta=sector*2*Math.PI/folds+sign*t*Math.PI/folds,r=i===2?0:Math.hypot(p[0]-apex[0],p[1]-apex[1]);return vertex([r*Math.cos(theta),r*Math.sin(theta),p[2]]);});
  for(const f of panel.faces)faces.push((sign===1?f:[...f].reverse()).map(i=>ids[i]));
 }
 const edges=new Map();for(const f of faces)for(let j=0;j<3;j++){const a=f[j],b=f[(j+1)%3],k=[a,b].sort((a,b)=>a-b).join(',');if(!edges.has(k))edges.set(k,[]);edges.get(k).push([a,b]);}
 const ground=Math.min(0,...vertices.map(v=>v[2]));const center=vertex([0,0,ground]);
 for(const list of edges.values())if(list.length===1){const [a,b]=list[0],aa=vertex([vertices[a][0],vertices[a][1],ground]),bb=vertex([vertices[b][0],vertices[b][1],ground]);if(a!==aa&&b!==bb){faces.push([a,aa,bb],[a,bb,b]);}else if(a!==aa)faces.push([a,aa,b]);else if(b!==bb)faces.push([a,bb,b]);faces.push([aa,center,bb]);}
 // Orient connected faces consistently, then choose outward signed volume.
 const adjacency=new Map();faces.forEach((f,i)=>f.forEach((a,j)=>{const b=f[(j+1)%3],k=[a,b].sort((a,b)=>a-b).join(',');if(!adjacency.has(k))adjacency.set(k,[]);adjacency.get(k).push({i,a,b});}));
 const seen=new Set([0]),queue=[0];while(queue.length){const i=queue.pop();for(let j=0;j<3;j++){const a=faces[i][j],b=faces[i][(j+1)%3],list=adjacency.get([a,b].sort((a,b)=>a-b).join(','));for(const item of list){if(seen.has(item.i))continue;const f=faces[item.i],same=f.some((x,k)=>x===a&&f[(k+1)%3]===b);if(same)f.reverse();seen.add(item.i);queue.push(item.i);}}}
 const volume=faces.reduce((s,f)=>{const [a,b,c]=f.map(i=>vertices[i]);return s+(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;},0);if(volume<0)faces.forEach(f=>f.reverse());
 return {vertices,faces};
}
export function meshStatus(m){const edges=new Map();let degenerate=0;for(const f of m.faces){const [a,b,c]=f.map(i=>m.vertices[i]),u=b.map((v,i)=>v-a[i]),v=c.map((x,i)=>x-a[i]);if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])<1e-14)degenerate++;for(let i=0;i<3;i++){const k=[f[i],f[(i+1)%3]].sort((a,b)=>a-b).join(',');edges.set(k,(edges.get(k)||0)+1);}}return {closed:[...edges.values()].every(v=>v===2)&&!degenerate,degenerate,boundary:[...edges.values()].filter(v=>v!==2).length};}
