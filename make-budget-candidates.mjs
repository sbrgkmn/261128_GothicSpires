import fs from 'node:fs';import vm from 'node:vm';import{buildCascadeTower}from'./test2-recursive.mjs';import{simplifyLowerBody}from'./lower-body-study.mjs';
const t=fs.readFileSync('test2-recursive-app.js','utf8'),scope={};vm.runInNewContext(t.slice(t.indexOf('const base='),t.indexOf('const settings='))+';globalThis.ps=presets;',scope);const data=JSON.parse(fs.readFileSync('test2-rules.json'));
const records=[];fs.mkdirSync('exports/budget-study',{recursive:true});
for(const [index,p]of scope.ps.entries()){
 const original=buildCascadeTower(data,p).at(-1),seed=buildCascadeTower(data,{...p,spireCycles:0}).at(-1),tips=original.spireTipIds;
 const score=tip=>Math.min(...seed.after.filter(f=>f.includes(tip)).map(f=>{const[a,b,c]=f.map(i=>seed.vertices[i]),u=b.map((x,k)=>x-a[k]),v=c.map((x,k)=>x-a[k]);return Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/Math.max(Math.hypot(...u),Math.hypot(...v),Math.hypot(...b.map((x,k)=>x-c[k])))/seed.width;}));
 const groups=new Map();for(const id of tips){const key=score(id).toFixed(6);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(id);}const ranked=[...groups].sort((a,b)=>+b[0]-a[0]);
 const limits=Object.fromEntries(tips.map(i=>[i,1]));let current=buildCascadeTower(data,{...p,spireCycles:1,spirePairLimits:limits}).at(-1);
 if(current.after.length>5000)current=simplifyLowerBody(current,seed,{sides:p.sides,minimum:.05,heightRatio:.42,maxPasses:100});
 for(let round=2;round<=8&&current.after.length<4000;round++)for(const [width,ids]of ranked){if(current.after.length>=4000)break;if(+width<.008)continue;const trial={...limits};for(const id of ids)trial[id]=round;let candidate=buildCascadeTower(data,{...p,spireCycles:round,spirePairLimits:trial}).at(-1);if(candidate.after.length>5000)continue;Object.assign(limits,trial);current=candidate;}
 const record={index,params:p,original,model:current,limits,eligible:tips.length,range:[Math.min(...Object.values(limits)),Math.max(...Object.values(limits))]};records.push(record);fs.writeFileSync(`exports/budget-study/model-${index+1}.json`,JSON.stringify(record));console.log(index+1,original.after.length,'=>',current.after.length,'peaks',tips.length,'pairs',record.range);
}
fs.writeFileSync('exports/budget-study/summary.json',JSON.stringify(records.map(({original,model,...r})=>({...r,before:original.after.length,after:model.after.length})),null,2));
