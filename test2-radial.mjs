// Map one quadrant to a polygon sector and weld adjoining radial seams.
export function radialAssembly(model,sides=4){
 if(sides===4)return model;
 const vertices=[],lookup=new Map(),faces=[],added=[],axes=[],fresh=new Set(model.added.map(f=>[...f].sort((a,b)=>a-b).join(',')));
 const sector=model.after.filter(f=>f.every(i=>model.vertices[i][0]>=-1e-7&&model.vertices[i][1]>=-1e-7));
 const vertex=(i,k)=>{const [x,y,z]=model.vertices[i],a=k*2*Math.PI/sides,b=(k+1)*2*Math.PI/sides,p=[x*Math.cos(a)+y*Math.cos(b),x*Math.sin(a)+y*Math.sin(b),z],key=p.map(v=>Math.round(v*1e7)).join(',');if(!lookup.has(key)){lookup.set(key,vertices.length);vertices.push(p);}return lookup.get(key);};
 for(let k=0;k<sides;k++)for(const f of sector){const g=f.map(i=>vertex(i,k));faces.push(g);if(fresh.has([...f].sort((a,b)=>a-b).join(',')))added.push(g);}
 const seen=new Set();for(const f of faces)for(let j=0;j<3;j++){const a=f[j],b=f[(j+1)%3],key=[a,b].sort((a,b)=>a-b).join(',');if(!seen.has(key)&&vertices[a][2]>1e-7&&vertices[b][2]>1e-7){seen.add(key);axes.push([a,b]);}}
 return {...model,vertices,after:faces,added,newAxes:axes,kinds:faces.map(()=> 'body'),centralPeak:vertices.reduce((best,p,i)=>p[2]>vertices[best][2]?i:best,0),sides};
}
