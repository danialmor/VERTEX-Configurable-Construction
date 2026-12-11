/* Architectural Studio renderer. Three.js r160 is vendored locally (MIT).
 * Uses exactly the same activity-gated geometry as the native renderer. */
import * as T from './vendor/three.module.min.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const V=(x,y,z)=>new T.Vector3(x,y,z);
const byId=id=>document.getElementById(id);
let renderer,scene,camera,canvas,host,overlay,group,lights,ground,sun,env,materials,signature='',last,profile,failed=false,failureReason='',az=-.38,el=.28;
const colors={soil:[.48,.31,.20],earth:[.62,.43,.28],concrete:[.65,.68,.70],wood:[.53,.37,.24],steel:[.37,.43,.47]};
function noiseFactory(seed){let n=seed|0;return ()=>{n=(Math.imul(n,1664525)+1013904223)|0;return (n>>>0)/4294967296}}
function texture(kind){
 const N=256,R=noiseFactory(101+kind.length*137),grids=[4,8,16,32,64].map(n=>({n,a:Float32Array.from({length:n*n},R)}));
 function sample(g,x,y){const a=x*g.n/N,b=y*g.n/N,i=Math.floor(a),j=Math.floor(b);let u=a-i,v=b-j;u=u*u*(3-2*u);v=v*v*(3-2*v);let at=(k,l)=>g.a[(l%g.n)*g.n+(k%g.n)];return (at(i,j)*(1-u)+at(i+1,j)*u)*(1-v)+(at(i,j+1)*(1-u)+at(i+1,j+1)*u)*v}
 let pixels=new Uint8Array(N*N*4),height=new Uint8Array(N*N*4);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let q=.34*sample(grids[0],x,y)+.25*sample(grids[1],x,y)+.18*sample(grids[2],x,y)+.13*sample(grids[3],x,y)+.10*sample(grids[4],x,y),detail=R()-.5;let h=q;
 if(kind==='soil')h=clamp(.65*q+.35*Math.abs(Math.sin(q*24+x*.07+y*.04))+detail*.18,0,1);
 else if(kind==='wood')h=clamp(.45*q+.40*Math.sin((x+q*23)*.32)**2+.15*detail,0,1);
 else if(kind==='leaf')h=clamp(.55*q+.45*R(),0,1);
 else if(kind==='metal')h=.66+.08*Math.sin(y*.63)+detail*.04;
 else if(kind==='stone')h=clamp(q*.85+.12*Math.sin(q*17+x*.022)+.06*detail,0,1);
 else if(kind==='fabric')h=clamp(.55+.16*Math.sin(x*1.57)*Math.sin(y*1.57)+.14*(q-.5)+.07*detail,0,1);
 else h=clamp(q+.14*detail,0,1);
 let contrast=kind==='soil'?.66:kind==='wood'?.38:kind==='leaf'?.43:kind==='metal'?.13:.31;
 let v=clamp(1-contrast+contrast*h,0,1),k=4*(y*N+x);pixels[k]=pixels[k+1]=pixels[k+2]=Math.round(255*v);pixels[k+3]=255;height[k]=height[k+1]=height[k+2]=Math.round(255*h);height[k+3]=255}
 function make(a,srgb){const t=new T.DataTexture(a,N,N,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(srgb)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t}
 return {map:make(pixels,true),bumpMap:make(height,false)};
}
function environment(){
 // Self-contained studio reflection rig: sky gradient and broad softboxes.
 const w=256,h=128,a=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let u=x/w,v=y/h,panel=Math.exp(-((u-.24)**2/.006+(v-.28)**2/.026))*.47+Math.exp(-((u-.73)**2/.012+(v-.38)**2/.055))*.31;let base=v<.5?.62+.20*Math.sin(v*Math.PI):.32+.20*(1-v);let k=(y*w+x)*4;a[k]=255*clamp(base+panel*.98,0,1);a[k+1]=255*clamp(base+panel,0,1);a[k+2]=255*clamp(base+.045+panel,0,1);a[k+3]=255}
 const tex=new T.DataTexture(a,w,h,T.RGBAFormat);tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;const pm=new T.PMREMGenerator(renderer);const target=pm.fromEquirectangular(tex);tex.dispose();pm.dispose();return target;
}
function makeMaterials(){
 const out={};const params={concrete:[.87,.02,.025],soil:[.99,0,.10],wood:[.70,.03,.025],leaf:[.92,0,.025],stone:[.67,.02,.025],metal:[.33,.65,.012],fabric:[.95,0,.008]};
 for(const [name,[roughness,metalness,bumpScale]] of Object.entries(params)){const maps=texture(name);out[name]=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness,metalness,bumpScale,...maps,envMapIntensity:name==='metal'?1.15:.47})}
 out.emissive=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
 out.glass=new T.MeshPhysicalMaterial({vertexColors:true,transparent:true,opacity:.27,depthWrite:false,roughness:.10,metalness:.18,clearcoat:1,clearcoatRoughness:.10,side:T.DoubleSide,envMapIntensity:1.55});
 out.xray=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.25,depthWrite:false,side:T.DoubleSide,toneMapped:false});
 out.future=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.095,depthWrite:false,side:T.DoubleSide});
 return out;
}
function classify(r,g,b,grain,part){
 if(part===1)return 'future';if(part===2)return b>.85&&g>.57&&r<.2?'xray':'glass';
 if(grain<0)return 'emissive';
 if(g>r*1.17&&g>b*1.30)return 'leaf';
 if(r>g*1.22&&g>b*1.21&&grain>=.7)return 'soil';
 if(r>g*1.18&&g>b*1.15&&grain<.7&&r<.65)return 'wood';
 if(grain<.17&&(Math.max(r,g,b)-Math.min(r,g,b)>.25||r<.55))return 'metal';
 if(r>.73&&g>.66&&b>.55&&grain<.40)return 'fabric';
 if(grain>.44)return 'concrete';return 'stone';
}
function partitions(parts,p,s){
 const result=new Map(),W=p.width,D=p.depth,H=p.height;for(let part=0;part<parts.length;part++){const a=parts[part];for(let i=0;i<a.length;i+=30){const name=classify(a[i+6],a[i+7],a[i+8],a[i+9],part);let key=name;
 // Transparent geometry is sorted by level, not batched into one building-sized object.
 if(part>0)key+=':'+Math.floor((a[i+1]+a[i+11]+a[i+21])/(3*H)+.01)+':'+Math.floor(a[i]/(W/3));
 let g=result.get(key);if(!g){g={name,positions:[],normals:[],colors:[],uv:[]};result.set(key,g)}
 for(let j=i;j<i+30;j+=10){const x=a[j],y=a[j+1],z=a[j+2],nx=a[j+3],ny=a[j+4],nz=a[j+5];let r=a[j+6],gg=a[j+7],b=a[j+8];
 if(name!=='emissive'&&name!=='xray'&&name!=='future'){let shade=1;const fy=((y%H)+H)%H;if(ny<-.5)shade=.86;else if(Math.abs(ny)<.35&&fy<.20)shade=.90;if(name==='concrete'&&z<D*.76&&x>W*.45&&y>=0&&s.trade.paint&&s.trade.elec){r=Math.min(1,r*1.09);gg*=.97;b*=.86}r*=shade;gg*=shade;b*=shade}
 const linear=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;g.colors.push(linear(clamp(r,0,1)),linear(clamp(gg,0,1)),linear(clamp(b,0,1)));g.positions.push(x,y,z);g.normals.push(nx,ny,nz);
 let scale=name==='soil'?.42:name==='wood'?.8:name==='fabric'?2.8:name==='metal'?1.2:.67;
 if(Math.abs(ny)>=Math.max(Math.abs(nx),Math.abs(nz)))g.uv.push(x*scale,z*scale);else if(Math.abs(nx)>Math.abs(nz))g.uv.push(z*scale,y*scale);else g.uv.push(x*scale,y*scale);
 }}}
 return result;
}
function clearGroup(g){if(!g)return;for(const o of [...g.children]){if(o.geometry)o.geometry.dispose();g.remove(o)}}
function createMesh(data){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data.positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(data.normals,3));g.setAttribute('color',new T.Float32BufferAttribute(data.colors,3));g.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2));g.computeBoundingSphere();const m=new T.Mesh(g,materials[data.name]);const solid=!['glass','xray','future','emissive'].includes(data.name);m.castShadow=solid;m.receiveShadow=solid;m.userData.kind=data.name;return m}
function rebuild(s){
 const data=window.VERTEX3D.exportGeometry(s);profile=data.profile;clearGroup(group);clearGroup(lights);const bins=partitions(data.parts,profile,s);for(const d of bins.values())group.add(createMesh(d));
 const {width:W,depth:D,height:H}=profile;const low=-s.p.basements*H-1.68,high=Math.max(0,...s.levels.map(l=>(l.n+1)*H))+3.5,center=V(W/2,(high+low)/2,D/2),span=Math.max(W+8,D+8,high-low);
 ground.position.set(W/2,low-.08,D/2);ground.scale.set(span*4,span*4,1);
 sun.target.position.copy(center);sun.position.copy(center).add(V(-.58,.95,.72).normalize().multiplyScalar(span*2));sun.target.updateMatrixWorld();Object.assign(sun.shadow.camera,{left:-span*.84,right:span*.84,top:span*.84,bottom:-span*.84,near:.1,far:span*4.5});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.035;
 if(s.trade.elec&&s.trade.paint){const levels=s.shown.filter(l=>l.n>=0),step=Math.max(1,Math.ceil(levels.length/5));for(let i=0;i<levels.length;i+=step){const l=levels[i],lamp=new T.PointLight(0xffc184,23,5.4,2);lamp.position.set(W*.87,l.n*H+H-.52,D-1.8);lights.add(lamp)}}
 renderer.shadowMap.needsUpdate=true;
}
function init(s){
 host=s.host;renderer=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});canvas=renderer.domElement;canvas.id='studioModel';canvas.setAttribute('aria-label','Architectural studio 3D model');canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;touch-action:none';
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 scene=new T.Scene();scene.background=new T.Color(0xeceff1);camera=new T.OrthographicCamera(-1,1,1,-1,.1,500);
 try{env=environment();scene.environment=env.texture}catch(e){console.warn('Studio environment fallback',e)}
 materials=makeMaterials();group=new T.Group();lights=new T.Group();scene.add(group,lights);
 scene.add(new T.HemisphereLight(0xf7faff,0x898079,1.70));
 sun=new T.DirectionalLight(0xfff3de,3.0);sun.castShadow=true;const sm=Math.min(2048,renderer.capabilities.maxTextureSize);sun.shadow.mapSize.set(sm,sm);sun.shadow.bias=-.00015;sun.shadow.radius=3;scene.add(sun,sun.target);
 const fill=new T.DirectionalLight(0xd7e9ff,.90);fill.position.set(45,28,-30);scene.add(fill);const rim=new T.DirectionalLight(0xffffff,.75);rim.position.set(-20,55,-32);scene.add(rim);
 ground=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShadowMaterial({opacity:.16}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
 host.insertBefore(canvas,s.old.nextSibling);overlay=document.createElementNS('http://www.w3.org/2000/svg','svg');overlay.id='studioLabels';overlay.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';host.append(overlay);
 let drag=null;canvas.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY,az,el];canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(!drag)return;az=drag[2]+(e.clientX-drag[0])*.008;el=clamp(drag[3]+(e.clientY-drag[1])*.006,.10,1.12);if(last)render(last)});const stop=()=>drag=null;canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);canvas.addEventListener('lostpointercapture',stop);
 canvas.addEventListener('wheel',e=>{e.preventDefault();if(e.deltaY!==0)byId(e.deltaY>0?'plus':'minus')?.click()},{passive:false});canvas.addEventListener('dblclick',()=>byId('fit')?.click());
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;failureReason='WebGL context lost';hide();if(typeof window.draw==='function')window.draw()});
}
function labelElement(tag,attrs,text){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text)e.textContent=text;overlay.append(e);return e}
function labels(s,w,h){
 overlay.replaceChildren();overlay.setAttribute('viewBox','0 0 '+w+' '+h);const {width:W,depth:D,height:H}=profile;
 function point(x,y,z){const p=V(x,y,z).project(camera);return [(p.x+1)*w/2,(1-p.y)*h/2]}
 if(s.labels)for(const l of s.shown){let [x,y]=point(W+.24,(l.n+.46)*H,D+.1);if(x>2&&x<w-24&&y>65&&y<h-15){labelElement('rect',{x:x+2,y:y-9,width:24,height:16,rx:4,fill:'#203244',opacity:.86});labelElement('text',{x:x+14,y:y+2,fill:'#ffffff','font-size':9,'text-anchor':'middle','font-weight':600},l.id)}}
 if(!s.callouts||w<700||h<400)return;
 const t=s.trade,top=s.shown.length?(s.shown.at(-1).n+1)*H:0,mid=Math.max(.25,top*.57),low=-s.p.basements*H;
 const items=[
 ['Excavation & retention',s.exc,[-.3,low*.45,D-.15],.79,'left','#dc963f'],
 ['Foundation',s.found,[W*.20,low-.35,D+.10],.91,'left','#a27bdc'],
 ['Structure',s.shown.length>0,[W*.38,mid,D+.06],.54,'left','#54a9e3'],
 ['Facade',t.facade,[W*.06,mid,D-.25],.20,'left','#3987be'],
 ['Mechanical',t.mech,[W*.30,top*.78,D-.62],.10,'left','#249ecf'],
 ['Electrical',t.elec,[W*.39,top*.76,D-.50],.10,'right','#d2a523'],
 ['Finishing',t.paint,[W*.79,top*.78,D-1.4],.24,'right','#9d77c7'],
 ['Final fit-out',t.decor,[W*.91,top*.54,D-1.2],.42,'right','#38a4a5'],
 ['Common areas',t.yard||t.roof,[W*.84,.55,D+.5],.72,'right','#539c66']];
 for(const [name,on,pos,fy,side,col] of items){if(!on)continue;const [px,py]=point(...pos);if(px<0||px>w||py<0||py>h)continue;const bw=Math.min(153,name.length*6+19),bh=25,bx=side==='left'?9:w-bw-9,by=clamp(h*fy,75,h-bh-8),sx=side==='left'?bx+bw:bx,sy=by+bh/2;
 labelElement('path',{d:'M'+sx+' '+sy+' L'+px+' '+py,stroke:col,'stroke-width':1.45,fill:'none',opacity:.9});labelElement('circle',{cx:px,cy:py,r:3.3,fill:'#fff',stroke:col,'stroke-width':2});labelElement('rect',{x:bx,y:by,width:bw,height:bh,rx:8,fill:'#192632',stroke:col,'stroke-width':1});labelElement('text',{x:bx+bw/2,y:by+16,fill:'#f7fafb','font-size':10.5,'font-weight':600,'text-anchor':'middle'},name)}
}
function render(s){
 const w=s.host.clientWidth,h=s.host.clientHeight;if(!w||!h)return;
 const next=JSON.stringify([s.p.basements,s.p.modelProfile,s.p.pilotis,s.levels.map(l=>l.id),s.shown.map(l=>l.id),s.trade,s.exc,s.ret,s.found,s.xray,s.ghost]);if(next!==signature){rebuild(s);signature=next}
 const {width:W,depth:D,height:H}=profile,all=s.full||s.ghost?s.levels:s.shown,high=Math.max(0,...all.map(l=>(l.n+1)*H))+(s.full||s.trade.roof?3.5:1),low=-s.p.basements*H-1.70,center=V(W/2,(high+low)/2,D/2),eye=V(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)),right=V(0,1,0).cross(eye).normalize(),up=eye.clone().cross(right);
 let mx=0,my=0;for(let x of [-2,W+2])for(let y of [low,high])for(let z of [-2,D+2]){const v=V(x,y,z).sub(center);mx=Math.max(mx,Math.abs(v.dot(right)));my=Math.max(my,Math.abs(v.dot(up)))}
 const aspect=w/h,scale=s.callouts&&w>=700?1.27:1.12,sy=Math.max(my,mx/aspect)*scale/s.zoom,sx=sy*aspect;
 const pan=right.clone().multiplyScalar(-s.panX*2*sx/w).addScaledVector(up,s.panY*2*sy/h+.08*sy);center.add(pan);
 camera.left=-sx;camera.right=sx;camera.top=sy;camera.bottom=-sy;camera.near=.1;camera.far=500;camera.position.copy(center).addScaledVector(eye,200);camera.lookAt(center);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 renderer.setSize(w,h,false);renderer.render(scene,camera);labels(s,w,h);
}
function hide(){if(canvas)canvas.style.display='none';if(overlay)overlay.style.display='none';host?.classList.remove('studio-active')}
window.VERTEXStudio={
 draw(s){if(failed)return false;try{if(!renderer)init(s);last=s;render(s);canvas.style.display='block';overlay.style.display='block';host.classList.add('studio-active');s.old.style.display='none';return true}catch(e){console.error('Architectural Studio unavailable',e);failed=true;failureReason=String(e?.message||e);hide();return false}},
 hide,reset(){az=-.38;el=.28},png(){return canvas?.style.display==='block'?canvas.toDataURL('image/png'):null},
 stats(){return {renderer:'Three.js r160',active:!!canvas&&canvas.style.display==='block'&&!failed,error:failureReason,meshCount:group?.children.length||0,triangles:renderer?.info.render.triangles||0}},
 buildForTest(parts,p,s){return [...partitions(parts,p,s).values()].map(g=>({kind:g.name,vertices:g.positions.length/3,finite:g.positions.every(Number.isFinite)&&g.normals.every(Number.isFinite)&&g.colors.every(Number.isFinite)&&g.uv.every(Number.isFinite)}))}
};
if(typeof window.draw==='function')window.draw();

