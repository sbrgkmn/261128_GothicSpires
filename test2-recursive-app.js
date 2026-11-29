import {publicationImage} from './publication-render.js?v=7';
import {buildCascadeTower} from './test2-recursive.mjs?v=18';
import {junctionViewer} from './test2-viewer.js?v=3';
const $=id=>document.getElementById(id),data=await fetch('./test2-rules.json').then(r=>r.json()),viewer=junctionViewer($('orbit'));let frames=[];
const key=f=>[...f].sort((a,b)=>a-b).join(',');
function drawing(m,plan=false,clean=false){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 230 ${plan?200:380}"><image width="230" height="${plan?200:380}" href="${publicationImage(m,plan)}"/></svg>`;}
function show(){const m=frames[+$('stage').value];viewer.update({...m,newAxes:$('axes').checked?m.newAxes:[],highlight:$('highlight').checked});$('current').textContent=`${m.label} / ${m.roofCount} roof triangles / ${m.descendingCount??0} descending edges / ${m.verticalCount??0} vertical folds${m.supportCount?` + ${m.supportCount} lower-tier triangles`:``}`;} 
const controls=['proportion','balance','cycles','minimum','descent','ePosition','eIntensity','eRotation','cPosition','cIntensity','cRegional','growthStart','rhythm','sides','shortCascade','verticalFold','spireCycles','secondaryRise'];
const base={proportion:3,balance:.58,cycles:2,minimum:.02,descent:.72,ePosition:.5,eIntensity:1,eRotation:0,cPosition:.5,cIntensity:1,cRegional:0,growthStart:3,rhythm:0,sides:4,shortCascade:0,verticalFold:0,spireCycles:2,secondaryRise:0};
const presets=[
 {...base,name:'Measured crown / alternating tips',rhythm:.8},
 {...base,name:'Early broad branching',growthStart:1,cycles:3,eIntensity:1.8,cIntensity:.1,rhythm:.65,minimum:.025,balance:.5},
 {...base,name:'Deep alternating necks',growthStart:1,cycles:3,ePosition:.3,cIntensity:1.3,rhythm:.8,descent:.6},
 {...base,name:'Sparse outward shoots',growthStart:1,cycles:3,ePosition:.2,eIntensity:1.6,cIntensity:-.5,minimum:.07,rhythm:.5},
 {...base,name:'Dense staggered crown',growthStart:2,cycles:3,minimum:.012,eIntensity:1.7,cIntensity:.5,rhythm:1},
 {...base,name:'Full shoulders / cut tips',growthStart:1,cycles:3,eIntensity:1.2,cIntensity:.1,cRegional:1,rhythm:.4,balance:.42},
 {...base,name:'Narrow split pinnacles',growthStart:2,cycles:2,ePosition:.7,eIntensity:.4,cIntensity:1.4,rhythm:.7,proportion:3.5},
 {...base,name:'Reversed contraction rhythm',growthStart:2,cycles:3,eIntensity:1.5,cIntensity:-.25,rhythm:-.8,minimum:.03},
 {...base,name:'Long terminal branches',growthStart:1,cycles:3,ePosition:.25,eIntensity:2,eRotation:.6,cPosition:.7,cIntensity:.6,minimum:.045,rhythm:.6},
 {...base,name:'Compact branching tiers',growthStart:1,cycles:3,eIntensity:.5,cIntensity:.2,cPosition:.25,rhythm:-.7,descent:.8,proportion:2.4},
 {...base,name:'Open deeply cut crown',growthStart:2,cycles:2,eIntensity:2,cIntensity:1.3,cRegional:.2,rhythm:.7,proportion:2.6},
 {...base,name:'Slender alternating spire',growthStart:1,cycles:3,eIntensity:.8,ePosition:.65,cIntensity:.8,rhythm:1,proportion:4,balance:.7}
];
presets.forEach((p,i)=>{p.sides=[3,4,5,6][i%4];p.secondaryRise=[0,.7,.4,0,.8,.55,0,.7,.3,0,.6,.85][i];});
const settings=()=>Object.fromEntries(controls.map(id=>[id,+$(id).value]));
function update(){for(const id of controls){const out=$(id+'Value');if(out)out.textContent=$(id).value;}const old=+$('stage').value,wasFinal=!frames.length||old===frames.length-1;frames=buildCascadeTower(data,settings());$('stage').innerHTML=frames.map((m,i)=>`<option value="${i}">${m.label}</option>`).join('');$('stage').value=wasFinal?frames.length-1:Math.min(old,frames.length-1);$('chart').innerHTML=frames.map((m,i)=>`<section class="plate"><h2>${m.label} / ${m.roofCount} roof triangles${m.supportCount?` + ${m.supportCount} lower-tier triangles`:``}</h2>${drawing(m)}${drawing(m,true)}<button data-stage="${i}">Inspect ${m.label}</button></section>`).join('');document.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>{$('stage').value=b.dataset.stage;show();$('model').scrollIntoView({behavior:'smooth'});});$('match').textContent=`Height : width ${$('proportion').value} : 1. Peak distribution ${$('balance').value}. Minimum edge ${(+$('minimum').value*100).toFixed(1)}% of original width. ${Math.max(0,(frames.filter(m=>!m.label.startsWith('B')&&!m.label.startsWith('Spire')).length-2*$('growthStart').value)/2)} added pairs generated of ${$('cycles').value} requested (short edges and the mesh-size limit stop further growth).`;$('singleSequence').innerHTML=tableSVG([{series:frames,index:0}]);show();}
let variationSeries=[];
function selectPairs(series){const pairs=[];for(let i=0;i<series.length-1;i++)if(/(?:^| )E\d/.test(series[i].label)&&/(?:^| )C\d/.test(series[i+1].label))pairs.push([i,i+1]);const count=Math.min(6,pairs.length);return Array.from({length:count},(_,i)=>pairs[Math.round(i*(pairs.length-1)/Math.max(1,count-1))]).flat();}
function tableSVG(rows){
 const cell=230,left=65,rowHeight=630,width=left+12*cell+25,height=60+rows.length*rowHeight;
 const inner=(m,plan)=>drawing(m,plan,true).replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="white"/><g font-family="Georgia,serif" fill="black" text-anchor="middle">${Array.from({length:12},(_,i)=>`<text x="${left+cell*(i+.5)}" y="30" font-size="22">${i%2?'C':'E'}</text>`).join('')}${rows.map(({series,index},r)=>`<text x="28" y="${60+r*rowHeight+190}" font-size="18">${index+1}</text>${selectPairs(series).map((id,c)=>`<g transform="translate(${left+c*cell},${50+r*rowHeight})">${inner(series[id],false)}<g transform="translate(0,380)">${inner(series[id],true)}</g><text x="115" y="604" font-size="17">${id+1}</text></g>`).join('')}`).join('')}</g></svg>`;
}
function downloadSVG(svg,name){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function variations(){variationSeries=presets.map(p=>buildCascadeTower(data,p));$('variations').innerHTML=presets.map((p,i)=>{const m=variationSeries[i].at(-1);return `<section class="plate"><h2>${String(i+1).padStart(2,'0')} / ${p.sides} folds</h2>${drawing(m,false,true)}${drawing(m,true,true)}<p class="small">Secondary rise ${Math.round(p.secondaryRise*100)}%</p><button data-preset="${i}">Study ${i+1}</button></section>`;}).join('');
 $('comparison').innerHTML=Array.from({length:4},(_,page)=>`<section class="comparison-page"><button data-export="${page}">Export table ${page+1} · SVG</button><div class="table-scroll">${tableSVG(variationSeries.slice(page*3,page*3+3).map((series,j)=>({series,index:page*3+j})))}</div></section>`).join('');
 document.querySelectorAll('[data-export]').forEach(b=>b.onclick=()=>{const page=+b.dataset.export;downloadSVG(tableSVG(variationSeries.slice(page*3,page*3+3).map((series,j)=>({series,index:page*3+j}))),`gothic-spires-table-${page+1}.svg`);});
 document.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{const p=presets[+b.dataset.preset];for(const id of controls)$(id).value=p[id]??base[id];update();viewer.fit();$('model').scrollIntoView({behavior:'smooth'});});
}
$('exportSingle').onclick=()=>downloadSVG(tableSVG([{series:frames,index:0}]),'gothic-spires-single-sequence.svg');
let pending;for(const id of controls)$(id).oninput=()=>{clearTimeout(pending);pending=setTimeout(update,100);};for(const id of ['highlight','axes'])$(id).onchange=update;$('stage').onchange=show;$('fit').onclick=viewer.fit;$('reset').onclick=()=>{const p={proportion:3,balance:.58,cycles:2,minimum:.035,descent:.72,tiers:1,fill:.4};for(const id of controls)$(id).value=p[id]??base[id];update();};update();variations();
