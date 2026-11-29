import './canvas-export-adapter.mjs';import fs from 'node:fs';import{buildCascadeTower}from './test2-recursive.mjs';import{publicationImage}from './publication-render.js';
const data=JSON.parse(fs.readFileSync('test2-rules.json'));const rows=JSON.parse(fs.readFileSync('exports/diverse-gallery/manifest.json'));
const changes={
0:{cIntensity:.7,cPosition:.65,ePosition:.4,eIntensity:1.9,pinnacleNeck:1.35},
2:{cIntensity:1.2,cPosition:.65,ePosition:.35,pinnacleNeck:1.5},
3:{growthStart:2,cycles:3,eIntensity:1.3,cIntensity:1.15,minimum:.035,pinnacleNeck:1.4},
4:{ePosition:.32,cPosition:.65,cIntensity:1.4,eRotation:.35,minimum:.025,pinnacleNeck:1.4},
6:{growthStart:2,cycles:2,eIntensity:1.8,cIntensity:1.35,minimum:.025,pinnacleNeck:1.3},
7:{cIntensity:.95,cPosition:.7,ePosition:.35,minimum:.02,pinnacleNeck:1.45},
8:{growthStart:3,cycles:1,spireMinHeight:.12,minSpirePanel:.006,pinnacleNeck:1.7,cIntensity:1.35,cPosition:.7,ePosition:.35,eIntensity:1.8,descent:.7,secondaryRise:.4,minimum:.035},
9:{pinnacleNeck:1.3,cPosition:.65,ePosition:.3},
10:{growthStart:2,cycles:2,cIntensity:1.2,eIntensity:1.6,minimum:.025,pinnacleNeck:1.4},
11:{pinnacleNeck:1.4,ePosition:.4,cIntensity:1.3,cPosition:.65},
12:{pinnacleNeck:1.4,eIntensity:1,cIntensity:1.15,cPosition:.65,minimum:.02},
13:{growthStart:2,cycles:3,eIntensity:1.35,eRotation:.2,ePosition:.4,cIntensity:1.4,cPosition:.65,rhythm:.45,descent:.65,minimum:.035,pinnacleNeck:1.6},
15:{pinnacleNeck:1.4,growthStart:2,cycles:2,cIntensity:1.35,eIntensity:1.6,minimum:.025}
};
for(const [i,r]of rows.entries()){if(i!==8)continue;Object.assign(r.params,changes[i]);const m=buildCascadeTower(data,r.params).at(-1);let bad=0;const edges=new Map();for(const f of m.after){const[a,b,c]=f.map(id=>m.vertices[id]),u=b.map((x,k)=>x-a[k]),v=c.map((x,k)=>x-a[k]);if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])<1e-10)bad++;for(let j=0;j<3;j++){const key=[f[j],f[(j+1)%3]].sort((a,b)=>a-b).join(',');edges.set(key,(edges.get(key)||0)+1);}}if(bad||m.vertices.flat().some(x=>!Number.isFinite(x))||[...edges.values()].some(n=>n>2))throw Error('Invalid mesh '+r.label);const up=m.vertices.map(([x,y,z])=>-.5*x-.5*y+.70710678*z),right=m.vertices.map(([x,y])=>.70710678*(x-y));m.renderHeight=Math.max(Math.max(...up),-Math.min(...up)*570/110,Math.max(...right.map(Math.abs))*570/205);m.newAxes=[];m.growthEdges=null;m.highlight=false;fs.writeFileSync(r.model,JSON.stringify([m]));for(const plan of[false,true])fs.writeFileSync(plan?r.items[0].plan:r.items[0].image,Buffer.from(publicationImage(m,plan).split(',')[1],'base64'));r.items[0].triangles=m.after.length;console.log(r.label,m.after.length,'validated');}fs.writeFileSync('exports/diverse-gallery/manifest.json',JSON.stringify(rows,null,2));

