import './canvas-export-adapter.mjs';import {publicationImage} from './publication-render.js';
import fs from 'node:fs';import vm from 'node:vm';import {buildCascadeTower} from './test2-recursive.mjs';
const source=fs.readFileSync('test2-recursive-app.js','utf8');const context={publicationImage,buildCascadeTower,$:()=>({checked:false})};vm.runInNewContext(source.slice(source.indexOf('const key='),source.indexOf('let pending;'))+';globalThis.exportTable=tableSVG;globalThis.variants=presets;globalThis.defaultSettings=base;',context);
const data=JSON.parse(fs.readFileSync('test2-rules.json'));fs.mkdirSync('exports',{recursive:true});
for(let page=0;page<4;page++){const rows=context.variants.slice(page*3,page*3+3).map((p,j)=>({series:buildCascadeTower(data,p),index:page*3+j}));fs.writeFileSync(`exports/gothic-spires-table-${page+1}.svg`,context.exportTable(rows));console.log('Exported table',page+1)}

fs.writeFileSync('exports/gothic-spires-single-sequence.svg',context.exportTable([{series:buildCascadeTower(data,context.defaultSettings),index:0}]));
