export function buildRhinoSequence(data,{expansion=1,contraction=1,cascade=1,full=false}={}){
 const vertices=[],frames=[];const faceKey=f=>[...f].sort((a,b)=>a-b).join(',');let previous=new Set();
 for(const stage of data.stages){
  for(const id of stage.birth){const rule=data.recipes[id];if(!rule.edge){vertices[id]=[...rule.point];continue;}const [A,B]=rule.edge.map(i=>vertices[i]),d=B.map((v,k)=>v-A[k]),normal=rule.normal*(rule.phase==='E'?expansion:contraction),p=A.map((v,k)=>v+rule.t*d[k]);p[0]-=d[1]*normal;p[1]+=d[0]*normal;p[2]+=rule.lift;const referenceZ=rule.point[2];if(referenceZ>0)p[2]=referenceZ*Math.pow(cascade,Math.floor(rule.stage/2));vertices[id]=p;}
  const faces=stage.faces.map(f=>[...f]);const fresh=faces.filter(f=>!previous.has(faceKey(f)));const retained=faces.length-fresh.length;
  const model={label:stage.label,vertices:vertices.map(p=>p.map(v=>v/3)),after:faces,kinds:faces.map(()=> 'body'),newAxes:[],branches:[],centralPeak:vertices.findIndex(p=>p[2]===12),added:fresh,retained,sourceTriangles:faces.length,sourceVertices:stage.sourceVertices};
  // Trace actual raised mesh edges, not speculative branching lines.
  const seen=new Set();for(const f of faces)for(let j=0;j<3;j++){const a=f[j],b=f[(j+1)%3],k=[a,b].sort((a,b)=>a-b).join(',');if(!seen.has(k)&&vertices[a][2]>1e-6&&vertices[b][2]>1e-6){seen.add(k);model.newAxes.push([a,b]);}}
  if(full){const lookup=new Map(model.vertices.map((p,i)=>[p.map(v=>Math.round(v*1e6)).join(','),i]));const mirrored=model.vertices.map(p=>{const q=[-p[0],p[1],p[2]],k=q.map(v=>Math.round(v*1e6)).join(',');if(!lookup.has(k)){lookup.set(k,model.vertices.length);model.vertices.push(q);}return lookup.get(k);});model.after.push(...faces.map(f=>f.map(i=>mirrored[i]).reverse()));model.added.push(...fresh.map(f=>f.map(i=>mirrored[i]).reverse()));model.newAxes.push(...model.newAxes.map(e=>e.map(i=>mirrored[i])));model.kinds=model.after.map(()=> 'body');}
  model.maxError=Math.max(...vertices.map((p,i)=>Math.hypot(...p.map((v,k)=>v-data.recipes[i].point[k]))));frames.push(model);previous=new Set(stage.faces.map(faceKey));
 }return frames;
}
