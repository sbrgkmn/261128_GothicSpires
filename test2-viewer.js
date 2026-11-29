import {LineSegments2} from 'three/addons/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/addons/lines/LineSegmentsGeometry.js';
import {LineMaterial} from 'three/addons/lines/LineMaterial.js';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
export function junctionViewer(element){
 const scene=new THREE.Scene();scene.background=new THREE.Color('white');
 const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));element.append(renderer.domElement);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 const camera=new THREE.PerspectiveCamera(35,1,.01,200);camera.up.set(0,0,1);
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;
 scene.add(new THREE.AmbientLight(0xffffff,1.1));const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(16,5,28);light.castShadow=true;light.shadow.mapSize.set(2048,2048);light.shadow.bias=-.0001;light.shadow.normalBias=.012;scene.add(light);scene.add(light.target);
 const group=new THREE.Group();scene.add(group);let first=true;let contour=null,edgeData=[],model=null;
 function fit(){const box=new THREE.Box3().setFromObject(group);if(box.isEmpty())return;const center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());const distance=Math.max(size.z,size.x,size.y)/ (2*Math.tan(THREE.MathUtils.degToRad(17.5))) *1.5;controls.target.copy(center);camera.position.copy(center).add(new THREE.Vector3(1,1,1.4).normalize().multiplyScalar(distance));controls.update();}
 function update(m){
  for(const child of [...group.children]){child.geometry.dispose();child.material.dispose();group.remove(child);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(m.after.flatMap(f=>f.flatMap(i=>m.vertices[i])),3));g.computeVertexNormals();const added=new Set((m.added||[]).map(f=>[...f].sort((a,b)=>a-b).join(",")));const colors=m.after.flatMap((f,i)=>{const c=new THREE.Color(m.highlight&&added.has([...f].sort((a,b)=>a-b).join(','))?0xbc3029:0xffffff);return f.flatMap(()=>[c.r,c.g,c.b]);});g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
  group.add(new THREE.LineSegments(new THREE.WireframeGeometry(g),new THREE.LineBasicMaterial({color:0x222222,transparent:true,opacity:.48})));
  for(const [a,b] of m.newAxes){const A=new THREE.Vector3(...m.vertices[a]),B=new THREE.Vector3(...m.vertices[b]),d=B.clone().sub(A);const edge=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,d.length(),6),new THREE.MeshBasicMaterial({color:0x20984b}));edge.position.copy(A).add(B).multiplyScalar(.5);edge.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());group.add(edge);}
  if(m.growthEdges){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(m.growthEdges.flatMap(e=>e.flatMap(i=>m.vertices[i])),3));group.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x8848b0})));}
  model=m;const ed=new Map();for(const f of m.after){const p=f.map(i=>new THREE.Vector3(...m.vertices[i])),normal=p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize();for(let j=0;j<3;j++){const a=f[j],b=f[(j+1)%3],k=[a,b].sort((a,b)=>a-b).join(',');if(!ed.has(k))ed.set(k,{a,b,n:[]});ed.get(k).n.push(normal);}}edgeData=[...ed.values()];
  const cg=new LineSegmentsGeometry();cg.setPositions([0,0,0,0,0,0]);contour=new LineSegments2(cg,new LineMaterial({color:0x000000,linewidth:1.25,resolution:new THREE.Vector2(element.clientWidth,element.clientHeight)}));group.add(contour);
  light.target.position.set(0,0,m.height*.5);light.position.set(m.height*.8,m.height*.25,m.height*1.4);const sc=light.shadow.camera;sc.left=sc.bottom=-m.height;sc.right=sc.top=m.height;sc.near=.1;sc.far=m.height*5;sc.updateProjectionMatrix();
  if(first){fit();first=false;}updateContours();
 }
 function updateContours(){if(!contour||!model)return;const pos=[];for(const e of edgeData){const a=new THREE.Vector3(...model.vertices[e.a]),b=new THREE.Vector3(...model.vertices[e.b]),view=camera.position.clone().sub(a.clone().add(b).multiplyScalar(.5));if(e.n.length===1||e.n.some(n=>n.dot(view)>0)&&e.n.some(n=>n.dot(view)<0))pos.push(...a.toArray(),...b.toArray());}contour.geometry.dispose();contour.geometry=new LineSegmentsGeometry();contour.geometry.setPositions(pos.length?pos:[0,0,0,0,0,0]);contour.material.resolution.set(element.clientWidth,element.clientHeight);}
 controls.addEventListener('change',updateContours);
 new ResizeObserver(()=>{const {width,height}=element.getBoundingClientRect();renderer.setSize(width,height);camera.aspect=width/height;camera.updateProjectionMatrix();}).observe(element);
 renderer.setAnimationLoop(()=>{controls.update();renderer.render(scene,camera);});fit();return {update,fit};
}
