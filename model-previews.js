/* Model-library preview: software-rendered from the actual stage geometry.
 * No extra WebGL context, no project mutations, and no placeholder building drawings. */
(function(){
'use strict';
const cache=new Map(),W=440,H=290;
const trades=Object.fromEntries(['masonry','frames','rough','foam','mech','elec','tiles','ceramic','gypsum','knauf','stone','paint','roof','stairs','lift','parking','yard','facade','doors','decor'].map(x=>[x,true]));
function sample(id){if(id==='layered'){const p={modelProfile:id,basements:3,floors:7,pilotis:true},levels=window.VERTEXLayered.levels(p),layerIds=window.VERTEXLayered.sequence(p).map(t=>t.id);return {p,levels,shown:levels,layerIds,trade:trades,exc:true,ret:true,found:true,xray:true,ghost:false,full:true}}const p={modelProfile:id,basements:2,floors:5,pilotis:true},levels=[{id:'B2',n:-2},{id:'B1',n:-1},{id:'G',n:0},...Array.from({length:5},(_,i)=>({id:'L'+(i+1),n:i+1}))];return {p,levels,shown:levels,trade:trades,exc:true,ret:true,found:true,xray:true,ghost:false,full:true}}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const eye=[-.356,.305,.883],right=[.927,0,.374],up=[.114,.952,-.283],light=[-.42,.81,.41];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function projectData(g,s){
 const data=g.parts,all=[...data.keys()].filter(k=>k!==1);let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
 for(const k of all){const a=data[k];for(let i=0;i<a.length;i+=10){const x=a[i]*right[0]+a[i+2]*right[2],y=a[i]*up[0]+a[i+1]*up[1]+a[i+2]*up[2];x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}}
 if(!Number.isFinite(x0))return [];
 if(s?.full&&s.p.modelProfile==='layered'){const {width:w,depth:d,height:h}=g.profile,low=-s.p.basements*h-1.7,high=Math.max(0,...s.levels.map(l=>(l.n+1)*h))+3.5;for(const x of [-2,w+2])for(const y of [low,high])for(const z of [-2,d+2]){const xx=dot([x,y,z],right),yy=dot([x,y,z],up);x0=Math.min(x0,xx);x1=Math.max(x1,xx);y0=Math.min(y0,yy);y1=Math.max(y1,yy)}}
 const scale=Math.min((W-24)/(x1-x0),(H-20)/(y1-y0)),ox=(W-(x1+x0)*scale)/2,oy=(H+(y1+y0)*scale)/2;
 const triangles=[];
 for(const k of all){const a=data[k];for(let i=0;i<a.length;i+=30){const vertices=[];for(let j=i;j<i+30;j+=10){const v=[a[j],a[j+1],a[j+2]];vertices.push([dot(v,right)*scale+ox,oy-dot(v,up)*scale,dot(v,eye)])}
 const n=[a[i+3],a[i+4],a[i+5]],grain=a[i+9],shade=grain<0?1.12:.60+.46*Math.max(0,dot(n,light))+.08*Math.max(n[1],0),c=[a[i+6],a[i+7],a[i+8]].map(v=>Math.round(clamp(v*shade,0,1)*255));triangles.push({v:vertices,c,alpha:k===2?(a[i+8]>.85&&a[i+6]<.2?.27:.34):1,z:vertices.reduce((n,v)=>n+v[2],0)/3})}}
 return triangles;
}
function raster(triangles){
 const pixels=new Uint8ClampedArray(W*H*4),depth=new Float32Array(W*H);depth.fill(-Infinity);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let i=(y*W+x)*4,d=Math.min(1,Math.hypot((x-W*.5)/W,(y-H*.36)/H)*1.25);pixels[i]=Math.round(30-17*d);pixels[i+1]=Math.round(45-24*d);pixels[i+2]=Math.round(61-30*d);pixels[i+3]=255}
 function draw(t){const [a,b,c]=t.v,area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(area)<.001)return;
 const x0=clamp(Math.floor(Math.min(a[0],b[0],c[0])),0,W-1),x1=clamp(Math.ceil(Math.max(a[0],b[0],c[0])),0,W-1),y0=clamp(Math.floor(Math.min(a[1],b[1],c[1])),0,H-1),y1=clamp(Math.ceil(Math.max(a[1],b[1],c[1])),0,H-1);
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const u=((b[0]-x-.5)*(c[1]-y-.5)-(b[1]-y-.5)*(c[0]-x-.5))/area,v=((c[0]-x-.5)*(a[1]-y-.5)-(c[1]-y-.5)*(a[0]-x-.5))/area,w=1-u-v;if(u<-.00001||v<-.00001||w<-.00001)continue;const z=u*a[2]+v*b[2]+w*c[2],p=y*W+x;if(z<depth[p]-.00001)continue;let i=p*4;if(t.alpha===1){depth[p]=z;pixels[i]=t.c[0];pixels[i+1]=t.c[1];pixels[i+2]=t.c[2]}else for(let k=0;k<3;k++)pixels[i+k]=Math.round(t.c[k]*t.alpha+pixels[i+k]*(1-t.alpha));}
 }
 for(const t of triangles)if(t.alpha===1)draw(t);for(const t of triangles.filter(t=>t.alpha<1).sort((a,b)=>a.z-b.z))draw(t);return pixels;
}
function renderState(s){const g=window.VERTEX3D.exportGeometry(s),triangles=projectData(g,s),pixels=raster(triangles),c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d');const image=ctx.createImageData(W,H);image.data.set(pixels);ctx.putImageData(image,0,0);return c}function preview(id){if(cache.has(id))return cache.get(id);const url=renderState(sample(id)).toDataURL('image/png');cache.set(id,url);return url}
window.VERTEXModelPreview={render:preview,renderState,sample,buildForTest(id){const g=window.VERTEX3D.exportGeometry(sample(id)),ts=projectData(g),pixels=raster(ts);return {triangles:ts.length,pixels:pixels.length,finite:ts.every(t=>t.v.every(v=>v.every(Number.isFinite))),checksum:pixels.reduce((a,b,i)=>(a+Math.imul(i+1,b))>>>0,0)}}};
})();
