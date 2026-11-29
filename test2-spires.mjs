import {buildTower,mapCell} from './tower-sequence.mjs';
const key=f=>[...f].sort((a,b)=>a-b).join(',');
// Each peak owns a fixed attachment polygon and its own copy of the source sequence.
export function developSpires(seed,{cycles=1,minPanelWidth=0,pairLimits=null,pinnacleNeck=0,minPeakHeight=.45}={}){
 if(!cycles)return [];
 const neighbors=new Map();for(const f of seed.after)for(const a of f){if(!neighbors.has(a))neighbors.set(a,new Set());for(const b of f)if(a!==b)neighbors.get(a).add(b);}
 const tips=new Set([...neighbors].filter(([i,ns])=>ns.size>=4&&seed.vertices[i][2]>seed.height*minPeakHeight&&[...ns].every(j=>seed.vertices[j][2]<seed.vertices[i][2]-1e-8)).map(([i])=>i));
 // Decide at whole-peak level, using an invariant measure shared by symmetry partners.
 // Do not apply a full source motif to a cap whose narrowest panel is too small.
 const candidateCount=tips.size;
 if(minPanelWidth>0)for(const tip of [...tips]){
  const widths=seed.after.filter(f=>f.includes(tip)).map(f=>{
   const [a,b,c]=f.map(i=>seed.vertices[i]),u=b.map((x,k)=>x-a[k]),v=c.map((x,k)=>x-a[k]);
   const twiceArea=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]);
   return twiceArea/Math.max(Math.hypot(...u),Math.hypot(...v),Math.hypot(...b.map((x,k)=>x-c[k])));
  });
  if(Math.min(...widths)<seed.width*minPanelWidth-1e-9)tips.delete(tip);
 }
 // Optional gallery treatment: a fixed-foot shoulder band supports a narrower cap.
 if(pinnacleNeck>0){
  const vertices=seed.vertices.map(p=>[...p]),rings=new Map(),faces=[];
  for(const tip of tips){const T=vertices[tip],ns=[...neighbors.get(tip)],radius=Math.max(...ns.map(id=>Math.hypot(vertices[id][0]-T[0],vertices[id][1]-T[1]))),rise=Math.max(...ns.map(id=>T[2]-vertices[id][2]));const strength=pinnacleNeck*Math.min(1,Math.max(.25,radius/Math.max(.0001,rise)*2));const ring=new Map();for(const id of ns){const A=vertices[id],retain=.72-.34*strength;ring.set(id,vertices.push([T[0]+(A[0]-T[0])*retain,T[1]+(A[1]-T[1])*retain,A[2]+(T[2]-A[2])*.22])-1);}rings.set(tip,ring);}
  for(const f of seed.after){const j=f.findIndex(id=>tips.has(id));if(j<0){faces.push([...f]);continue;}const tip=f[j],a=f[(j+1)%3],b=f[(j+2)%3],ring=rings.get(tip),u=ring.get(a),v=ring.get(b);const c=vertices.push([0,1,2].map(k=>(vertices[a][k]+vertices[b][k]+vertices[u][k]+vertices[v][k])/4))-1;faces.push([tip,u,v],[a,b,c],[b,v,c],[v,u,c],[u,a,c]);}
  return developSpires({...seed,vertices,after:faces},{cycles,minPanelWidth,pairLimits,pinnacleNeck:0,minPeakHeight});
 }
 const source=buildTower({cycles,smooth:0,pinnacle:0}).frames.filter(f=>f.phase==='E'||f.phase==='C');
 const original=buildTower({cycles:0,smooth:0}).frames[0].solid.vertices;
 const patches=[],retained=[];
 for(const f of seed.after){const tip=f.find(i=>tips.has(i));if(tip===undefined){retained.push(f);continue;}const [a,b]=f.filter(i=>i!==tip);patches.push({tip,a,b,face:f});}
 let previous=seed;const frames=[];
 for(const [stageIndex,globalStep] of source.entries()){
  const vertices=seed.vertices.map(p=>[...p]),faces=[],registry=new Map(),sums=new Map(),boundary=new Map();
  const put=(k,p)=>{if(!registry.has(k)){registry.set(k,vertices.length);vertices.push([0,0,0]);sums.set(k,[]);}sums.get(k).push(p);return registry.get(k);};
  for(const patch of patches){const step=source[Math.min(stageIndex,2*(pairLimits?.[patch.tip]??cycles)-1)];const {a,b,tip}=patch,M=vertices[a].map((v,i)=>(v+vertices[b][i])/2);
   for(const corner of [a,b]){const target=[M,vertices[corner],vertices[tip]],ids=step.solid.vertices.map((p,i)=>{
    if(i===1)return corner;if(i===2)return tip;
    const d=step.solid.domains[i],weights=new Map([[a,d[0]*.5+(corner===a?d[1]:0)],[b,d[0]*.5+(corner===b?d[1]:0)],[tip,d[2]]]);
    const k=[...weights].filter(([,w])=>Math.abs(w)>1e-9).sort((x,y)=>x[0]-y[0]).map(([id,w])=>`${id}:${w.toFixed(9)}`).join('|');
    // Orient relief away from the local peak axis, independent of face winding.
    const U=original[1].map((v,k)=>v-original[0][k]),V=original[2].map((v,k)=>v-original[0][k]),N=[U[1]*V[2]-U[2]*V[1],U[2]*V[0]-U[0]*V[2],U[0]*V[1]-U[1]*V[0]],nn=N.reduce((sum,v)=>sum+v*v,0),h=p.reduce((sum,v,k)=>sum+(v-original[0][k])*N[k],0)/nn;
    const u=target[1].map((v,k)=>v-target[0][k]),v=target[2].map((v,k)=>v-target[0][k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const outward=n[0]*(M[0]-vertices[tip][0])+n[1]*(M[1]-vertices[tip][1]);
    const orientation=Math.abs(outward)<1e-10?0:Math.sign(outward);
    const local=p.map((v,k)=>v+(orientation-1)*h*N[k]);
    let point=mapCell(local,original,target);
    // Attachment points stay on the original edge, including the source foot split.
    if(d[2]<1e-9){point=[0,1,2].map(j=>[...weights].reduce((s,[id,w])=>s+vertices[id][j]*w,0));}
    const id=put(k,point);
    if(d[2]<1e-9){const ek=key([a,b]);if(!boundary.has(ek))boundary.set(ek,new Map());boundary.get(ek).set(id,weights.get(b));}
    return id;
   });
   const reverse=corner===a;for(const f of step.solid.faces)faces.push((reverse?[...f].reverse():f).map(i=>ids[i]));
   }
  }
  for(const [k,points]of sums)vertices[registry.get(k)]=[0,1,2].map(j=>points.reduce((s,p)=>s+p[j],0)/points.length);
  // Split neighbouring faces along attachment edges so there are no T junctions.
  for(const originalFace of retained){let pieces=[[...originalFace]];for(let j=0;j<3;j++){const a=originalFace[j],b=originalFace[(j+1)%3],entries=boundary.get(key([a,b]));if(!entries)continue;const A=vertices[a],B=vertices[b],delta=B.map((v,k)=>v-A[k]),den=delta.reduce((s,v)=>s+v*v,0),ordered=[...entries.keys()].map(id=>({id,t:vertices[id].reduce((s,v,k)=>s+(v-A[k])*delta[k],0)/den})).filter(q=>q.t>1e-8&&q.t<1-1e-8).sort((x,y)=>x.t-y.t);let start=a;for(const {id}of ordered){pieces=pieces.flatMap(f=>{const k=f.findIndex((v,i)=>key([v,f[(i+1)%3]])===key([start,b]));return k<0?[f]:[[f[k],id,f[(k+2)%3]],[id,f[(k+1)%3],f[(k+2)%3]]];});start=id;}}
   faces.push(...pieces);
  }
  const old=new Set(previous.after.map(f=>f.map(i=>previous.vertices[i].join(',')).sort().join('|')));
  const m={...seed,vertices,after:faces,kinds:faces.map(()=> 'body'),roofCount:faces.length,added:faces.filter(f=>!old.has(f.map(i=>vertices[i].join(',')).sort().join('|'))),label:`Spire ${globalStep.phase}${Math.floor(frames.length/2)+1}`,isolatedSpireCount:tips.size,spireTipIds:[...tips],spirePairLimits:pairLimits,spireCandidates:candidateCount,minPanelWidth,newAxes:[]};frames.push(m);previous=m;
 }
 return frames;
}
