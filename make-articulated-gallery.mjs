import './canvas-export-adapter.mjs';import fs from 'node:fs';import{buildCascadeTower}from './test2-recursive.mjs';import{publicationImage}from './publication-render.js';
const data=JSON.parse(fs.readFileSync('test2-rules.json'));const base={sides:4,proportion:2.5,balance:.58,cycles:3,growthStart:1,minimum:.04,descent:.7,ePosition:.5,eIntensity:1,eRotation:0,cPosition:.5,cIntensity:.8,rhythm:0,spireCycles:2};
const presets=[
['Broad stepped crown',{proportion:1.5,eIntensity:2.3,cIntensity:-.35,ePosition:.7,cPosition:.25,balance:.9,descent:.84}],
['Needle and deep necks',{proportion:4,eIntensity:.55,cIntensity:1.5,ePosition:.25,cPosition:.75,balance:.42,minimum:.065}],
['High satellite crown',{proportion:2.1,eIntensity:1.9,cIntensity:.3,secondaryRise:1.4,balance:.4,descent:.85}],
['Compact tiered lantern',{proportion:1.9,eIntensity:.35,cIntensity:-.6,ePosition:.75,balance:.95,cycles:2,spireCycles:1}],
['Long forked shoulders',{proportion:2.7,ePosition:.22,eIntensity:2.4,cPosition:.72,cIntensity:1.25,eRotation:.8,descent:.83}],
['Dense descending buttresses',{growthStart:3,cycles:1,minimum:.065,proportion:2.2,balance:.85,spireCycles:1,cIntensity:1.2}],
['Open branching needles',{proportion:3,eIntensity:2.2,cIntensity:1.45,ePosition:.65,cPosition:.2,rhythm:.75,minimum:.055}],
['Full tapering shoulders',{proportion:2.8,eIntensity:1.2,cIntensity:-.7,cRegional:-.4,ePosition:.3,cycles:2,descent:.5}],
['Low mountain cluster',{sides:3,proportion:1.15,eIntensity:2.4,cIntensity:.55,ePosition:.7,secondaryRise:.8,balance:.85,cycles:3}],
['Terminal branching spire',{proportion:3.5,ePosition:.2,cPosition:.8,minimum:.085,eIntensity:1.8,cIntensity:.8,descent:.48,rhythm:-.4}],
['Alternating broad tiers',{proportion:2.4,eIntensity:1.5,cIntensity:.25,rhythm:1,eRotation:-.75,ePosition:.65,cPosition:.3,balance:.8}],
['Five pointed crown',{sides:5,proportion:1.6,cycles:2,eIntensity:1.9,cIntensity:1.4,secondaryRise:1.25,descent:.82,balance:.45}],
['Narrow clustered pinnacle',{sides:6,proportion:3.8,cycles:2,eIntensity:.4,cIntensity:.2,ePosition:.7,balance:.7,minimum:.07,secondaryRise:.65}],
['Swept branching tiers',{proportion:1.8,eRotation:-1,eIntensity:2.4,cIntensity:1.3,ePosition:.3,cPosition:.65,rhythm:-.8,descent:.6}],
['Broad base slender crown',{growthStart:2,proportion:3.3,cycles:2,eIntensity:2.3,ePosition:.8,cIntensity:-.3,cPosition:.2,balance:.4,descent:.5}],
['Staggered split crown',{proportion:2.6,ePosition:.35,cPosition:.75,eIntensity:1.8,cIntensity:1.3,rhythm:.9,secondaryRise:1,balance:.65,minimum:.07}]
];fs.mkdirSync('exports/diverse-gallery',{recursive:true});const manifest=JSON.parse(fs.readFileSync('exports/diverse-gallery/manifest.json')); for(const [i,[name,over]]of presets.entries()){if(![2,11,12,14].includes(i))continue;const params={...base,...over};params.cycles=Math.max(3,params.cycles+1);params.minimum=[.025,.015,.015,.008,.02,.025,.02,.012,.025,.015,.025,.015,.015,.025,.045,.018][i];params.spireCycles=2;const m=buildCascadeTower(data,params).at(-1);if(m.vertices.flat().some(x=>!Number.isFinite(x)))throw Error(name);const up=m.vertices.map(([x,y,z])=>-.5*x-.5*y+.70710678*z),right=m.vertices.map(([x,y])=>.70710678*(x-y));m.renderHeight=Math.max(Math.max(...up),-Math.min(...up)*570/110,Math.max(...right.map(Math.abs))*570/205);m.newAxes=[];m.growthEdges=null;m.highlight=false;const path=`exports/diverse-gallery/${i+1}`;fs.writeFileSync(path+'.json',JSON.stringify([m]));for(const plan of[false,true])fs.writeFileSync(path+(plan?'-plan':'')+'.png',Buffer.from(publicationImage(m,plan).split(',')[1],'base64'));manifest[i]=({label:String(i+1).padStart(2,'0'),name,params,model:path+'.json',items:[{image:path+'.png',plan:path+'-plan.png',label:'Gallery form',triangles:m.after.length}]});console.log(i+1,name,m.after.length);}fs.writeFileSync('exports/diverse-gallery/manifest.json',JSON.stringify(manifest,null,2));
