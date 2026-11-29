import fs from 'node:fs';
import {buildCascadeTower} from './test2-recursive.mjs';
import {simplifyLowerBody} from './lower-body-study.mjs';
const data=JSON.parse(fs.readFileSync('test2-rules.json'));
const rows=JSON.parse(fs.readFileSync('exports/budget-study/summary.json'));
fs.mkdirSync('exports/budget-steps/models',{recursive:true});
for(const r of rows){const saved=JSON.parse(fs.readFileSync(`exports/budget-study/model-${r.index+1}.json`));const all=buildCascadeTower(data,{...r.params,spireCycles:Math.max(...Object.values(r.limits)),spirePairLimits:r.limits});const seed=all.findLast(m=>!m.label.startsWith('Spire'));const stages=all.slice(0,12).map(m=>saved.model.simplification&&m.label.startsWith('Spire')?simplifyLowerBody(m,seed,{sides:r.params.sides,minimum:.05,heightRatio:.42,maxPasses:100}):m);fs.writeFileSync(`exports/budget-steps/models/${r.index+1}.json`,JSON.stringify(stages.map(m=>({...m,newAxes:[],growthEdges:null,highlight:false}))));console.log(r.index+1,stages.length);}
