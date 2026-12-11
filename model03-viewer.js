import * as T from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { OrbitControls } from './vendor/controls/OrbitControls.js';
const $=id=>document.getElementById(id);
let renderer,scene,camera,controls,root,observer,box,clip,ready=false,error='';
function status(message,loading=false){$('statusText').textContent=message;$('progress').hidden=!loading;}
function resize(){if(!renderer||!camera)return;const w=Math.max(1,$('host').clientWidth),h=Math.max(1,$('host').clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();render()}
function render(){if(renderer&&scene&&camera)renderer.render(scene,camera)}
function fit(){
 if(!box||!controls)return;
 const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
 const radius=Math.max(.001,size.length()*.5),vfov=T.MathUtils.degToRad(camera.fov),hfov=2*Math.atan(Math.tan(vfov/2)*camera.aspect),distance=radius/Math.sin(Math.min(vfov,hfov)/2)*1.12;
 controls.target.copy(center);camera.position.copy(center).add(new T.Vector3(-.44,.32,1).normalize().multiplyScalar(distance));camera.near=Math.max(.0001,radius/1000);camera.far=distance+radius*10;camera.updateProjectionMatrix();controls.minDistance=radius*.15;controls.maxDistance=radius*25;controls.update();render();
}
function zoom(f){if(!ready)return;const offset=camera.position.clone().sub(controls.target).multiplyScalar(f);const length=T.MathUtils.clamp(offset.length(),controls.minDistance,controls.maxDistance);camera.position.copy(controls.target).add(offset.setLength(length));controls.update();render()}
function reveal(){
 if(!ready)return;const v=Number($('reveal').value)/100;
 clip.constant=T.MathUtils.lerp(box.min.y,box.max.y,v)+(v===1?.01:-.00001);
 $('revealValue').value=Math.round(v*100)+'%';
 render();
}
function fail(e){error=String(e?.message||e);ready=false;status('3D preview unavailable: '+error+' — showing original preview image.');$('fallback').hidden=false;for(const id of ['fit','minus','plus','reveal'])$(id).disabled=true;}
try{
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;renderer.setClearColor(0,0);renderer.localClippingEnabled=true;
 $('host').append(renderer.domElement);
 scene=new T.Scene();camera=new T.PerspectiveCamera(36,1,.001,1000);
 const hemi=new T.HemisphereLight(0xffffff,0x8995ab,2.4);scene.add(hemi);
 const sun=new T.DirectionalLight(0xffefd9,2.5);sun.position.set(-5,9,7);scene.add(sun);
 const fill=new T.DirectionalLight(0xc8e2ff,1.8);fill.position.set(6,4,-4);scene.add(fill);
 controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.enableZoom=false;controls.enablePan=true;controls.rotateSpeed=.75;controls.addEventListener('change',render);
 renderer.domElement.addEventListener('wheel',e=>{e.preventDefault();if(e.deltaY!==0)zoom(e.deltaY>0?.90:1.10)},{passive:false});
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('WebGL context lost')});
 $('fit').onclick=fit;$('minus').onclick=()=>zoom(1.12);$('plus').onclick=()=>zoom(.89);$('reveal').oninput=reveal;
 observer=new ResizeObserver(resize);observer.observe($('host'));resize();
 const loader=new GLTFLoader();
 loader.load('assets/models/model-03/model.glb',gltf=>{
  try{
   root=gltf.scene;root.updateMatrixWorld(true);box=new T.Box3().setFromObject(root);
   if(box.isEmpty()||!Number.isFinite(box.min.y)||box.max.y<=box.min.y)throw Error('Invalid model bounds');
   clip=new T.Plane(new T.Vector3(0,-1,0),box.max.y+.01);
   root.traverse(o=>{if(o.isMesh){for(const m of Array.isArray(o.material)?o.material:[o.material]){m.clippingPlanes=[clip];m.needsUpdate=true}}});
   scene.add(root);ready=true;$('fallback').hidden=true;$('reveal').value=100;
   for(const id of ['fit','minus','plus','reveal'])$(id).disabled=false;
   fit();status('Original GLB loaded · drag to rotate · scroll down to zoom in · reveal from bottom');
  }catch(e){fail(e)}
 },e=>{if(e.total>0){const pct=Math.min(100,Math.round(100*e.loaded/e.total));$('progress').value=pct;status('Loading original GLB · '+pct+'%',true)}else status('Loading original GLB · '+(e.loaded/1e6).toFixed(1)+' MB',true)},fail);
}catch(e){fail(e)}
window.VERTEXModel03={stats(){let meshes=0;if(root)root.traverse(o=>{if(o.isMesh)meshes++});return {ready,error,meshes,reveal:Number($('reveal').value),clippingHeight:clip?.constant??null,bounds:box?{min:box.min.toArray(),max:box.max.toArray()}:null}}};
