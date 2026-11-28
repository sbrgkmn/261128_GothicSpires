const edgeKey=(a,b)=>[a,b].sort((a,b)=>a-b).join(',');
const faceKey=f=>[...f].sort((a,b)=>a-b).join(',');
function edgesOf(faces){const edges=new Map();for(const f of faces)for(let i=0;i<3;i++){const a=f[i],b=f[(i+1)%3],key=edgeKey(a,b),e=edges.get(key)||{a,b,h:f[(i+2)%3],count:0};e.count++;edges.set(key,e);}return edges;}
function splitEdges(faces,splits,vertices){return faces.flatMap(f=>{
 const cuts=f.map((a,i)=>splits.get(edgeKey(a,f[(i+1)%3]))),count=cuts.filter(n=>n!==undefined).length;
 if(!count)return [f];
 if(count===1){const j=cuts.findIndex(n=>n!==undefined),n=cuts[j];return [[f[j],n,f[(j+2)%3]],[n,f[(j+1)%3],f[(j+2)%3]]];}
 const ring=[];f.forEach((a,i)=>{ring.push(a);if(cuts[i]!==undefined)ring.push(cuts[i]);});
 const center=vertices.push([0,1,2].map(k=>f.reduce((sum,i)=>sum+vertices[i][k],0)/3))-1;
 return ring.map((a,i)=>[a,ring[(i+1)%ring.length],center]);
});}
function finish(old,vertices,faces,label,metadata={}){const existing=new Set(old.after.map(faceKey));const newAxes=[...edgesOf(faces).values()].filter(e=>vertices[e.a][2]>1e-7&&vertices[e.b][2]>1e-7).map(e=>[e.a,e.b]);return {...old,vertices,after:faces,kinds:faces.map(()=> 'body'),added:faces.filter(f=>!existing.has(faceKey(f))),newAxes,label,...metadata};}
export function extendCascade(seed,{cycles=2,minimum=.035,descent=.72,reach=.18,ePosition=.5,eIntensity=1,eRotation=0,cPosition=.5,cIntensity=1,cRegional=0,startCycle=4,rhythm=0,shortCascade=0,verticalFold=0,advanceDownward=false}={}){
 const width=2*Math.max(...seed.vertices.flatMap(p=>[Math.abs(p[0]),Math.abs(p[1])])),limit=width*minimum,frames=[];let current=seed;let floor=0;
 const baseline={ePosition,eIntensity,eRotation,cPosition,cIntensity,descent};
 for(let cycle=startCycle;cycle<startCycle+cycles;cycle++){
  const generation=cycle-startCycle,wave=generation%2===0?1:-1,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  ePosition=clamp(baseline.ePosition+wave*rhythm*.18,.18,.82);
  eIntensity=clamp(baseline.eIntensity*(1+wave*rhythm*.6),.05,2.5);
  eRotation=clamp(baseline.eRotation+wave*rhythm*.4,-1,1);
  cPosition=clamp(baseline.cPosition-wave*rhythm*.18,.18,.82);
  cIntensity=clamp(baseline.cIntensity-wave*rhythm*.8,-.75,1.5);
  descent=clamp(baseline.descent-wave*rhythm*.12,.45,.88);
  const vertices=current.vertices.map(p=>[...p]),edges=edgesOf(current.after),splits=new Map(),ridges=[],active=new Map();
  for(const [key,e] of edges){const A=vertices[e.a],B=vertices[e.b],H=vertices[e.h],length=Math.hypot(A[0]-B[0],A[1]-B[1]);if(e.count===1&&Math.abs(A[2]-floor)<1e-7&&Math.abs(B[2]-floor)<1e-7&&H[2]>floor+.03&&(length>=limit||(shortCascade>0&&length>=width*.003&&H[2]/length>2)))active.set(key,{...e,descending:length<limit});}
  if(!active.size||current.after.length+active.size*5>5000)break;
  const midpoint=(h,a)=>{const key=edgeKey(h,a);if(!splits.has(key)){const H=vertices[h],A=vertices[a],id=vertices.push([H[0]+(A[0]-H[0])*ePosition,H[1]+(A[1]-H[1])*ePosition,floor+(Math.max(H[2],A[2])-floor)*descent])-1;splits.set(key,id);ridges.push([h,id]);}return splits.get(key);};
  let faces=[];
  for(const f of current.after){let e;for(let i=0;i<3;i++)if(active.has(edgeKey(f[i],f[(i+1)%3]))){e={a:f[i],b:f[(i+1)%3],h:f[(i+2)%3],descending:active.get(edgeKey(f[i],f[(i+1)%3])).descending};break;}if(!e){faces.push([...f]);continue;}
   let {a,b,h}=e;const A=vertices[a],B=vertices[b],H=vertices[h],dx=B[0]-A[0],dy=B[1]-A[1],da0=Math.hypot(H[0]-A[0],H[1]-A[1]),db0=Math.hypot(H[0]-B[0],H[1]-B[1]),sign=Math.abs(da0-db0)<1e-7?0:Math.sign(db0-da0),t=sign===0?.5:sign>0?ePosition:1-ePosition,angle=eRotation*Math.PI/6,normal=(e.descending?0:reach)*eIntensity*Math.cos(angle),tangent=(e.descending?0:reach)*eIntensity*Math.sin(angle)*sign,q=vertices.push([A[0]+dx*t+dy*normal+dx*tangent,A[1]+dy*t-dx*normal+dy*tangent,floor])-1;
   const da=Math.hypot(H[0]-A[0],H[1]-A[1]),db=Math.hypot(H[0]-B[0],H[1]-B[1]);
   if(Math.abs(da-db)<1e-7){const p=midpoint(h,a),r=midpoint(h,b);faces.push([h,p,r],[p,a,q],[p,q,r],[r,q,b]);}
   else if(da>db){const p=midpoint(h,a);faces.push([h,p,b],[p,a,q],[p,q,b]);}
   else{const p=midpoint(h,b);faces.push([h,a,p],[p,a,q],[p,q,b]);}
  }
  faces=splitEdges(faces,splits,vertices);
  // Shared interior edges receive the same fold on both incident panels.
  const verticalSplits=new Map();if(verticalFold>0)for(const [key,e]of edgesOf(faces)){const A=vertices[e.a],B=vertices[e.b],dz=Math.abs(A[2]-B[2]),span=Math.hypot(A[0]-B[0],A[1]-B[1]);if(e.count===2&&Math.min(A[2],B[2])>.02&&dz>Math.max(span*1.8,.35)){const hi=A[2]>B[2]?A:B,lo=A[2]>B[2]?B:A,t=.5,id=vertices.push([hi[0]+(lo[0]-hi[0])*t,hi[1]+(lo[1]-hi[1])*t,hi[2]+(lo[2]-hi[2])*(.5-.16*verticalFold)])-1;verticalSplits.set(key,id);ridges.push([A[2]>B[2]?e.a:e.b,id]);}}
  faces=splitEdges(faces,verticalSplits,vertices);const expanded=finish(current,vertices,faces,`E${cycle}`,{activeCount:active.size,descendingCount:[...active.values()].filter(e=>e.descending).length,verticalCount:verticalSplits.size,minimumEdge:limit,cycleSettings:{ePosition,eIntensity,eRotation,cPosition,cIntensity,descent}});if(advanceDownward){
   // Separate point-touching face fans before advancing their independent boundaries.
   const incident=new Map();expanded.after.forEach((f,j)=>f.forEach(id=>{if(!incident.has(id))incident.set(id,[]);incident.get(id).push(j);}));
   for(const [id,list]of incident){if(Math.abs(expanded.vertices[id][2]-floor)>1e-7)continue;const pending=new Set(list);let first=true;while(pending.size){const component=[],queue=[pending.values().next().value];pending.delete(queue[0]);while(queue.length){const j=queue.pop();component.push(j);const others=expanded.after[j].filter(i=>i!==id);for(const k of pending)if(expanded.after[k].some(i=>i!==id&&others.includes(i))){pending.delete(k);queue.push(k);}}if(!first){const n=expanded.vertices.push([...expanded.vertices[id]])-1;for(const j of component)expanded.after[j]=expanded.after[j].map(i=>i===id?n:i);}first=false;}}
   const boundary=[...edgesOf(expanded.after).values()].filter(e=>e.count===1&&Math.abs(expanded.vertices[e.a][2]-floor)<1e-7&&Math.abs(expanded.vertices[e.b][2]-floor)<1e-7);
   const offsets=new Map();for(const e of boundary){const A=expanded.vertices[e.a],B=expanded.vertices[e.b],length=Math.hypot(B[0]-A[0],B[1]-A[1]);for(const id of [e.a,e.b]){const o=offsets.get(id)||[0,0,0];o[0]+=(B[1]-A[1])*.035;o[1]-=(B[0]-A[0])*.035;o[2]++;offsets.set(id,o);}}
   const ids=new Map(),drop=width*.06;floor-=drop;
   for(const [id,o]of offsets){const P=expanded.vertices[id];ids.set(id,expanded.vertices.push([P[0]+o[0]/o[2],P[1]+o[1]/o[2],floor])-1);}
   for(const {a,b}of boundary){const u=ids.get(a),v=ids.get(b);const P=expanded.vertices,d1=Math.hypot(...P[b].map((x,k)=>x-P[u][k])),d2=Math.hypot(...P[a].map((x,k)=>x-P[v][k]));
    if(Math.abs(d1-d2)<1e-8){const c=P.push([0,1,2].map(k=>(P[a][k]+P[b][k]+P[u][k]+P[v][k])/4))-1;expanded.after.push([b,a,c],[a,u,c],[u,v,c],[v,b,c]);}
    else if(d1<d2)expanded.after.push([b,a,u],[b,u,v]);else expanded.after.push([b,a,v],[a,u,v]);}
   expanded.added=expanded.after.filter(f=>!new Set(current.after.map(faceKey)).has(faceKey(f)));expanded.kinds=expanded.after.map(()=> 'body');expanded.descendingCount=boundary.length;expanded.growthLevel=floor;
  }
  faces=expanded.after;frames.push(expanded);
  const contractedVertices=vertices.map(p=>[...p]),folds=new Map();
  for(const e of edgesOf(faces).values()){const A=vertices[e.a],B=vertices[e.b],H=vertices[e.h];if(e.count===1&&Math.abs(A[2]-floor)<1e-7&&Math.abs(B[2]-floor)<1e-7&&Math.hypot(A[0]-B[0],A[1]-B[1])>=limit){const da=Math.hypot(H[0]-A[0],H[1]-A[1]),db=Math.hypot(H[0]-B[0],H[1]-B[1]),t=Math.abs(da-db)<1e-7?.5:da<db?cPosition:1-cPosition,M=[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t],region=Math.min(1,Math.hypot(...M)/(width*.5)),intensity=.25*(cIntensity+cRegional*(2*region-1)),q=contractedVertices.push([M[0]+intensity*(H[0]-M[0]),M[1]+intensity*(H[1]-M[1]),floor])-1;folds.set(edgeKey(e.a,e.b),q);}}
  for(const [a,b] of ridges){const A=vertices[a],B=vertices[b],id=contractedVertices.push([(A[0]+B[0])/2,(A[1]+B[1])/2,floor+(Math.min(A[2],B[2])-floor)*.82])-1;folds.set(edgeKey(a,b),id);}
  const contracted=finish(expanded,contractedVertices,splitEdges(faces,folds,contractedVertices),`C${cycle}`,{activeCount:active.size,descendingCount:[...active.values()].filter(e=>e.descending).length,verticalCount:verticalSplits.size,minimumEdge:limit,cycleSettings:{ePosition,eIntensity,eRotation,cPosition,cIntensity,descent}});frames.push(contracted);current=contracted;
  if(current.after.length>5000)break;
 }return frames;
}
