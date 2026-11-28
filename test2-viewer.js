import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
export function junctionViewer(element){
 const scene=new THREE.Scene();scene.background=new THREE.Color('white');
 const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));element.append(renderer.domElement);
 const camera=new THREE.PerspectiveCamera(35,1,.01,200);camera.up.set(0,0,1);
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;
 scene.add(new THREE.HemisphereLight(0xffffff,0x687567,2));const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(-3,-6,10);scene.add(light);
 const group=new THREE.Group();scene.add(group);let first=true;
 function fit(){const box=new THREE.Box3().setFromObject(group);if(box.isEmpty())return;const center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());const distance=Math.max(size.z,size.x,size.y)/ (2*Math.tan(THREE.MathUtils.degToRad(17.5))) *1.5;controls.target.copy(center);camera.position.copy(center).add(new THREE.Vector3(1,-1,.65).normalize().multiplyScalar(distance));controls.update();}
 function update(m){
  for(const child of [...group.children]){child.geometry.dispose();child.material.dispose();group.remove(child);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(m.after.flatMap(f=>f.flatMap(i=>m.vertices[i])),3));g.computeVertexNormals();const added=new Set((m.added||[]).map(f=>[...f].sort((a,b)=>a-b).join(",")));const colors=m.after.flatMap((f,i)=>{const c=new THREE.Color(m.highlight&&added.has([...f].sort((a,b)=>a-b).join(','))?0xbc3029:m.kinds?.[i]==='neck'?0x88bccc:m.kinds?.[i]==='peak'?0xc0cabe:0xe0e4dc);return f.flatMap(()=>[c.r,c.g,c.b]);});g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  group.add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})));
  group.add(new THREE.LineSegments(new THREE.WireframeGeometry(g),new THREE.LineBasicMaterial({color:0x465249})));
  for(const [a,b] of m.newAxes){const A=new THREE.Vector3(...m.vertices[a]),B=new THREE.Vector3(...m.vertices[b]),d=B.clone().sub(A);const edge=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,d.length(),6),new THREE.MeshBasicMaterial({color:0x20984b}));edge.position.copy(A).add(B).multiplyScalar(.5);edge.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());group.add(edge);}
  if(m.growthEdges){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(m.growthEdges.flatMap(e=>e.flatMap(i=>m.vertices[i])),3));group.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x8848b0})));}
  const marker=new THREE.Mesh(new THREE.SphereGeometry(.075,16,12),new THREE.MeshBasicMaterial({color:0x167d3c}));marker.position.set(...m.vertices[m.centralPeak??9]);group.add(marker);if(first){fit();first=false;}
 }
 new ResizeObserver(()=>{const {width,height}=element.getBoundingClientRect();renderer.setSize(width,height);camera.aspect=width/height;camera.updateProjectionMatrix();}).observe(element);
 renderer.setAnimationLoop(()=>{controls.update();renderer.render(scene,camera);});fit();return {update,fit};
}
