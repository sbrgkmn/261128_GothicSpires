import {developSpires} from './test2-spires.mjs';
import {radialAssembly} from './test2-radial.mjs';
import {buildRhinoSequence} from './seq-engine.mjs';
import {extendCascade} from './test2-parametric-growth.mjs';

export function buildCascadeTower(data,{proportion=3,cascade=.95,balance=.58,cycles=2,minimum=.035,descent=.72,tiers=2,fill=.55,closed=false,ePosition=.5,eIntensity=1,eRotation=0,cPosition=.5,cIntensity=1,cRegional=0,growthStart=3,rhythm=0,sides=4,shortCascade=0,verticalFold=0,shoulderSupport=0,buttressLevels=0,buttressDrop=1.5,spireCycles=0,spirePairLimits=null,minSpirePanel=0,pinnacleNeck=0,spireMinHeight=.45,secondaryRise=0}={}){
 let frames=buildRhinoSequence(data,{full:true,cascade}).slice(0,Math.round(growthStart)*2);
 frames.push(...extendCascade(frames.at(-1),{cycles,minimum,descent,ePosition,eIntensity,eRotation,cPosition,cIntensity,cRegional,startCycle:Math.round(growthStart)+1,rhythm,shortCascade,verticalFold,advanceDownward:true}));
 frames=frames.map(m=>radialAssembly(m,Math.max(3,Math.min(6,Math.round(sides)))));
 const lower={depth:0};
 const final=frames.at(-1),xs=final.vertices.map(p=>p[0]),ys=final.vertices.map(p=>p[1]);
 const width=Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)),height=width*proportion,foot=Math.min(0,...final.vertices.map(p=>p[2]));
 const roofFrames=frames.map(m=>{
  const vertices=m.vertices.map(([x,y,z])=>[x,y,((z<0?z:Math.pow(Math.max(0,z/4),balance)*4)-foot)/(4-foot)*height]),after=m.after.map(f=>[...f]),kinds=[...m.kinds],roofCount=m.roofCount??after.length;
  return {...m,vertices,after,kinds,roofCount,width,height,proportion,closed};
 });
 roofFrames.push(...developSpires(roofFrames.at(-1),{cycles:spireCycles,minPanelWidth:minSpirePanel,pairLimits:spirePairLimits,pinnacleNeck,minPeakHeight:spireMinHeight}));
 // Preserve the central spire; lift the surrounding raised roof regions instead.
 if(secondaryRise>0)for(const m of roofFrames.slice(2))m.vertices=m.vertices.map(([x,y,z])=>{
  const radial=1-Math.exp(-(x*x+y*y)/(width*.16)**2);
  const lift=secondaryRise*height*.4*radial*Math.pow(Math.max(0,z/height),2);
  return [x,y,z+lift];
 });
 // Uniform height adjustment after all E/C operations; preserve every XY coordinate.
 for(const m of roofFrames){m.renderHeight=m.height;m.vertices=m.vertices.map(([x,y,z])=>[x,y,z*1.2]);m.height*=1.2;m.proportion*=1.2;}
 return roofFrames;
}
