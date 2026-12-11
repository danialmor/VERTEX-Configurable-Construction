/* VERTEX 0.2.0 — dependency-free WebGL architectural renderer. */
(function(){
'use strict';
const W=24,D=13,H=3.15;
let gl,canvas,program,solidBuffer,ghostBuffer,solidCount=0,ghostCount=0,key='',last=null,failed=false,az=-.48,el=.40;
let geometry=[],ghostGeometry=[];
const palette={concrete:[.65,.68,.70],soil:[.48,.31,.20],earth:[.62,.43,.28],steel:[.37,.43,.47],gold:[.92,.67,.15],cyan:[.25,.78,.97],glass:[.29,.56,.67],brick:[.68,.46,.31],plaster:[.79,.74,.65],white:[.87,.85,.80],green:[.28,.45,.21],dark:[.20,.26,.29],wood:[.53,.37,.24],blue:[.14,.55,.82],red:[.79,.18,.13]};
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(Math.hypot(...a)||1));
let target=geometry;
function tri(a,b,c,col,grain=0){const n=unit(cross(sub(b,a),sub(c,a)));for(const v of [a,b,c])target.push(...v,...n,...col,grain)}
function quad(a,b,c,d,col,grain){tri(a,b,c,col,grain);tri(a,c,d,col,grain)}
function box(x,y,z,w,h,d,c,grain=0){
 if(w<=0||h<=0||d<=0)return;const a=[x,y,z],b=[x+w,y,z],e=[x,y,z+d],f=[x+w,y,z+d],A=[x,y+h,z],B=[x+w,y+h,z],E=[x,y+h,z+d],F=[x+w,y+h,z+d];
 quad(a,e,f,b,c,grain);quad(A,B,F,E,c,grain);quad(a,b,B,A,c,grain);quad(e,E,F,f,c,grain);quad(a,A,E,e,c,grain);quad(b,f,F,B,c,grain)
}
function tube(a,b,r,c,segments=12){const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),v=cross(axis,u);for(let i=0;i<segments;i++){let p=i*Math.PI*2/segments,q=(i+1)*Math.PI*2/segments,off=t=>add(mul(u,r*Math.cos(t)),mul(v,r*Math.sin(t))),A=add(a,off(p)),B=add(a,off(q)),C=add(b,off(q)),E=add(b,off(p));quad(A,B,C,E,c,0);tri(a,B,A,c);tri(b,E,C,c)}}
function beam(a,b,c,r=.07){tube(a,b,r,c,8)}
function grid(a,b,n){return Array.from({length:n},(_,i)=>a+(b-a)*i/(n-1))}
function site(p,exc,ret){const y=-p.basements*H-.55,dep=-y;
 box(-2,y-.65,-2,W+4,.65,D+4,palette.soil,1);
 if(!exc){box(-2,y,-2,W+4,dep,D+4,palette.earth,1);box(-2,0,-2,W+4,.08,D+4,palette.green,1);return}
 box(-2,y,-2,W+4,dep,2,palette.soil,1);
 box(-2,y,0,2,dep,D+1.5,palette.soil,1);
 box(W,y,0,2,dep,D+1.5,palette.soil,1);
 for(let i=0;i<Math.max(1,p.basements);i++){let yy=y+i*H;if(!ret)box(0,yy,0,W,.65,Math.max(.4,1.7-i*.45),palette.earth,1)}
 if(ret){for(let x=.35;x<W;x+=.62)tube([x,y,.20],[x,0,.20],.25,palette.concrete,10);
 for(let z=.35;z<D;z+=.62)for(let x of [.15,W-.15])tube([x,y,z],[x,0,z],.25,palette.concrete,10);
 for(let x of [-.22,W-.22])box(x,-.18,0,.44,.2,D,palette.concrete,.5);box(0,-.18,-.22,W,.2,.44,palette.concrete,.5);
 for(let i=0;i<p.basements;i++){const yy=y+.9+i*H;for(let z of [1,4,7,10,12.5]){beam([.12,yy,z],[-1.45,yy-.25,z],palette.gold,.075);beam([W-.12,yy,z],[W+1.45,yy-.25,z],palette.gold,.075)}}
 for(let x=0;x<=W;x+=1.2){beam([x,0,-.65],[x,.75,-.65],palette.steel,.035);if(x+1.2<=W)for(let h of [.4,.75])beam([x,h,-.65],[x+1.2,h,-.65],palette.gold,.04)}}
}
function foundation(p){const y=-p.basements*H;box(.1,y-.53,.1,W-.2,.13,D-.2,palette.dark,.3);box(.1,y-.40,.1,W-.2,.40,D-.2,palette.concrete,.7);box(.1,y-.25,D-.08,W-.2,.055,.06,palette.gold);for(let x of grid(.7,W-.7,6))for(let z of grid(.7,D-.7,4)){box(x-.42,y,z-.42,.84,.12,.84,palette.concrete,.5);for(let dx of [-.14,.14])for(let dz of [-.14,.14])beam([x+dx,y+.12,z+dz],[x+dx,y+.48,z+dz],palette.steel,.018)}}
function tree(x,y,z){tube([x,y,z],[x,y+1,z],.065,palette.wood,7);for(let i=0;i<5;i++){let yy=y+.55+i*.24,r=.52-i*.065;tube([x,yy,z],[x,yy+.30,z],r,[.20+i*.025,.37+i*.025,.16],9)}}
function yard(y,roof=false){let x=roof?1.5:-1.6,z=roof?1.6:D+.12,w=roof?21:27,d=roof?9.8:1.55;box(x,y,z,w,.12,d,[.57,.57,.53],.6);for(let i=0;i<7;i++){let xx=x+.4+i*(w-1)/7;box(xx,y+.12,z+.14,1.1,.20,.8,palette.green,.4);tree(xx+.55,y+.32,z+.54)}if(roof){for(let xx of [8,12,16])box(xx,y+.12,z+3,2,.14,3,palette.wood,.4);for(let xx of [8,10,14,16])box(xx,y+.26,z+3,.11,2.1,.11,palette.wood);for(let xx of [8,14])box(xx,y+2.35,z+3,2.2,.12,3,palette.wood)}}
function floor(l,p,t,xray,ghost=false){const y=l.n*H,bas=l.n<0,ground=l.n===0&&p.pilotis,x=bas?0:.65,z=bas?0:.55,w=bas?W:W-1.3,d=bas?D:D-1.1,top=y+H-.20,cols=grid(x+.45,x+w-.45,6),zs=grid(z+.45,z+d-.45,4),c=ghost?palette.cyan:palette.concrete;
 if(!ghost){
 if(t.foam&&!bas)box(x+.15,y+.018,z+.15,w-.3,.07,d-.3,[.75,.74,.67],.5);
 if(t.ceramic&&!bas){box(x+.15,y+.09,z+.15,w-.3,.035,d-.3,[.70,.68,.62],.5);for(let xx=x+.3;xx<x+w-.2;xx+=.85)box(xx,y+.125,z+.15,.012,.008,d-.3,palette.dark);for(let zz=z+.3;zz<z+d-.2;zz+=.85)box(x+.15,y+.125,zz,w-.3,.008,.012,palette.dark)}
 if(t.parking&&bas){box(x+.1,y+.03,z+.1,w-.2,.04,d-.2,palette.dark,.3);for(let xx=1;xx<W-1;xx+=2.6){box(xx,y+.08,.65,.045,.01,4,palette.gold);box(xx,y+.08,D-4.65,.045,.01,4,palette.gold)}}
 if(t.masonry&&!bas&&!ground){const wall=t.paint?[.86,.80,.71]:t.gypsum?palette.white:t.rough?palette.plaster:palette.brick;for(let i=0;i<5;i++){let xx=cols[i]+.22,ww=cols[i+1]-cols[i]-.44;
 box(xx,y+.13,z+.16,ww,2.65,.21,wall,.65);
 if(!xray||i===0){box(xx,y+.13,z+d-.37,ww,.75,.19,wall,.55);box(xx,y+2.32,z+d-.37,ww,.48,.19,wall,.55);box(xx,y+.88,z+d-.37,.45,1.44,.19,wall,.55)}
 if(i%2===0)box(xx,y+.13,z+2,.16,2.55,d-3.1,wall,.5);
 if(!t.rough&&!t.gypsum&&!t.paint)for(let j=1;j<8;j++)box(xx,y+.13+j*.32,z+.37,ww,.018,.012,[.46,.36,.29]);
 if(t.tiles)for(let a=0;a<5;a++)for(let b=0;b<5;b++)box(xx+.2+a*.3,y+.15+b*.30,z+.39,.285,.285,.035,[.66,.79,.80],.1);
 if(t.decor){box(xx+.5,y+.13,z+d*.52,1.7,.45,.8,palette.wood,.2);box(xx+.5,y+.58,z+d*.52,1.7,.46,.19,palette.plaster);box(xx+.85,y+.13,z+d*.69,1.05,.42,.55,palette.wood,.3);box(xx+2.3,y+.13,z+d*.28,1.4,.42,2,palette.white,.2)}
 }}
 if(t.frames&&!bas){for(let i=0;i<5;i++){let xx=cols[i]+.7,zz=z+d-.28;for(let a of [xx,xx+1.8])box(a,y+.8,zz,.07,1.52,.07,palette.steel);for(let yy of [y+.8,y+2.32])box(xx,yy,zz,1.87,.07,.07,palette.steel);if(t.doors){box(xx+.07,y+.87,zz+.015,1.73,1.45,.025,palette.glass);box(xx+2.25,y+.12,z+.45,.82,2.12,.10,palette.wood)}}}
 if(t.stone&&!bas)box(x+w-1,y+.14,z+1,.65,.05,d-2,[.68,.63,.57],.5);
 if(t.stairs){for(let k=0;k<14;k++){const zz=z+d*.45+k*.22;box(x+w*.72,y+.10+k*.20,zz,1.5,.20,.25,palette.plaster,.3)}}
 if(t.lift){const xx=x+w*.62,zz=z+d-.75;for(let a of [xx,xx+1.55])box(a,y,zz,.09,H,.12,palette.cyan);box(xx,y+.13,zz+.02,1.55,.09,1.1,palette.steel);box(xx+.14,y+.23,zz+.18,1.28,2.1,.06,palette.glass)}
 if(t.mech){for(let i=0;i<3;i++){let xx=x+w*.25+i*.27,zz=z+d-.67,col=i===2?palette.red:palette.blue;beam([xx,y,zz],[xx,y+H,zz],col,.085);beam([xx,y+H-.56,zz],[xx,y+H-.56,z+1],col,.085);beam([xx,y+H-.56,z+1],[x+w*.57,y+H-.56,z+1],col,.085)}}
 if(t.elec){let xx=x+w*.40,zz=z+d-.55;beam([xx,y,zz],[xx,y+H,zz],palette.gold,.052);beam([xx,y+H-.4,zz],[x+w-.5,y+H-.4,zz],palette.gold,.055);box(xx,y+1.1,zz-.15,.42,.6,.21,palette.steel)}
 if(t.knauf&&!bas)box(x+.3,y+H-.43,z+.3,xray?w*.35:w-.6,.075,d-.6,palette.white,.1);
 if(t.parking&&bas&&t.mech&&l.id==='B1'){tube([w-2.2,y+.15,2],[w-2.2,y+2.25,2],.54,palette.red,18);for(let j=0;j<3;j++)beam([w-3.2+j*.25,y+.15,3],[w-3.2+j*.25,y+1.8,3],palette.red,.07)}
 }
 for(let xx of cols)for(let zz of zs)box(xx-.23,y,zz-.23,.46,H-.20,.46,c,.45);
 for(let zz of zs)box(x,top-.24,zz-.14,w,.24,.28,c,.45);
 for(let xx of cols)box(xx-.14,top-.24,z,.28,.24,d,c,.45);
 box(x-.08,top,z-.08,w+.16,.20,d+.16,c,.6);
 if(xray&&!ghost){box(x-.08,top+.18,z+d+.08,w+.16,.028,.03,palette.cyan);box(x-.09,top+.18,z-.08,.03,.028,d+.16,palette.cyan)}
 if(!ghost&&t.facade&&!bas){for(let i=0;i<5;i++){if(xray&&i>1)continue;let xx=cols[i],ww=cols[i+1]-xx;box(xx-.18,y+.05,z+d+.14,.37,H-.10,.20,palette.white,.45);box(xx+.18,y+.05,z+d+.14,ww-.35,.55,.20,palette.white,.35);box(xx+.18,y+H-.55,z+d+.14,ww-.35,.45,.20,palette.white,.35);if(t.doors)box(xx+.20,y+.60,z+d+.13,ww-.38,H-1.16,.06,palette.glass,.1)}}
}
function build(s){geometry=[];ghostGeometry=[];target=geometry;site(s.p,s.exc,s.ret);if(s.found)foundation(s.p);for(const l of s.shown)floor(l,s.p,s.trade,s.xray);if(s.trade.yard)yard(.02);if(s.trade.roof&&s.shown.length)yard((s.shown.at(-1).n+1)*H,true);if(s.ghost&&s.exc){target=ghostGeometry;for(const l of s.levels.slice(s.shown.length))floor(l,s.p,{},true,true);target=geometry}return [geometry,ghostGeometry]}
function shader(type,src){let a=gl.createShader(type);gl.shaderSource(a,src);gl.compileShader(a);if(!gl.getShaderParameter(a,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(a));return a}
function init(host,old){canvas=document.createElement('canvas');canvas.id='webglModel';canvas.setAttribute('aria-label','Rotatable 3D construction model');gl=canvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true});if(!gl)throw Error('WebGL unavailable');
 const vs='attribute vec3 p,n,c;attribute float g;uniform vec3 center,right,up,eye;uniform vec2 size,offset;varying vec3 col,world;varying float grain;void main(){vec3 v=p-center;gl_Position=vec4(dot(v,right)/size.x+offset.x,dot(v,up)/size.y+offset.y,-dot(v,eye)/250.0,1.0);float l=.49+.51*abs(dot(normalize(n),normalize(vec3(-.5,.85,.65))));col=c*l;world=p;grain=g;}';
 const fs='precision mediump float;varying vec3 col,world;varying float grain;uniform float alpha;void main(){float v=fract(sin(dot(floor(world*37.0),vec3(12.9898,78.233,39.425)))*43758.5453);gl_FragColor=vec4(clamp(col+(v-.5)*grain*.13,0.0,1.0),alpha);}';
 program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 solidBuffer=gl.createBuffer();ghostBuffer=gl.createBuffer();host.insertBefore(canvas,old.nextSibling);let drag=null;
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,az,el];canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(!drag)return;az=drag[2]+(e.clientX-drag[0])*.008;el=Math.max(.12,Math.min(1.15,drag[3]+(e.clientY-drag[1])*.006));if(last)render(last)};
 canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
 canvas.addEventListener('wheel',e=>{e.preventDefault();document.getElementById(e.deltaY<0?'plus':'minus')?.click()},{passive:false});
 canvas.ondblclick=()=>{az=-.48;el=.40;document.getElementById('fit')?.click()};
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;canvas.style.display='none';old.style.display='';document.getElementById('render3d')?.click()});
}
function upload(buffer,data){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW)}
function drawBuffer(buffer,count,alpha){if(!count)return;gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(const [name,n,offset] of [['p',3,0],['n',3,12],['c',3,24],['g',1,36]]){let a=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,n,gl.FLOAT,false,40,offset)}gl.uniform1f(gl.getUniformLocation(program,'alpha'),alpha);gl.drawArrays(gl.TRIANGLES,0,count)}
function render(s){const host=s.host,w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;let dpr=Math.min(devicePixelRatio||1,2),cw=Math.round(w*dpr),ch=Math.round(h*dpr);if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}let k=JSON.stringify([s.p.basements,s.levels.map(l=>l.id),s.shown.map(l=>l.id),s.exc,s.ret,s.found,s.trade,s.xray,s.ghost]);if(k!==key){let [a,b]=build(s);upload(solidBuffer,a);upload(ghostBuffer,b);solidCount=a.length/10;ghostCount=b.length/10;key=k}
 const all=s.full||s.ghost?s.levels:s.shown,high=Math.max(0,...all.map(l=>(l.n+1)*H))+(s.full||s.trade.roof?3:1),low=-s.p.basements*H-1.2,center=[W/2,(high+low)/2,D/2],eye=[Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)],right=unit(cross([0,1,0],eye)),up=cross(eye,right);
 const corners=[];for(let x of [-2,W+2])for(let y of [low,high])for(let z of [-2,D+2])corners.push(sub([x,y,z],center));let mx=Math.max(...corners.map(a=>Math.abs(dot(a,right)))),my=Math.max(...corners.map(a=>Math.abs(dot(a,up)))),aspect=w/h,sy=Math.max(my,mx/aspect)*1.17/s.zoom,sx=sy*aspect;
 gl.viewport(0,0,cw,ch);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.useProgram(program);
 for(const [name,v] of [['center',center],['right',right],['up',up],['eye',eye]])gl.uniform3fv(gl.getUniformLocation(program,name),v);gl.uniform2f(gl.getUniformLocation(program,'size'),sx,sy);gl.uniform2f(gl.getUniformLocation(program,'offset'),2*s.panX/w,-2*s.panY/h-.04);
 gl.disable(gl.BLEND);gl.depthMask(true);drawBuffer(solidBuffer,solidCount,1);if(ghostCount){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);drawBuffer(ghostBuffer,ghostCount,.10);gl.depthMask(true);gl.disable(gl.BLEND)}
 const labelHost=document.getElementById('webglLabels');if(labelHost){labelHost.replaceChildren();if(s.labels)for(const l of s.shown){let v=sub([W+.25,(l.n+.48)*H,D+.1],center),px=(dot(v,right)/sx+2*s.panX/w+1)*w/2,py=(1-dot(v,up)/sy+2*s.panY/h+.04)*h/2;if(px<0||px>w-20||py<0||py>h)continue;let e=document.createElement('span');e.textContent=l.id;e.style.cssText='position:absolute;left:'+px+'px;top:'+py+'px;color:#b9e8ff;font:600 10px system-ui;pointer-events:none;background:#0b111bbb;padding:2px 4px;border-radius:3px';labelHost.append(e)}}
}
window.VERTEX3D={draw(s){if(failed)return false;try{if(!gl){init(s.host,s.old);let labels=document.createElement('div');labels.id='webglLabels';labels.style.cssText='position:absolute;inset:0;pointer-events:none';s.host.insertBefore(labels,canvas.nextSibling)}last=s;render(s);s.old.style.display='none';canvas.style.display='block';document.getElementById('webglLabels').style.display='block';return true}catch(e){console.error('VERTEX WebGL:',e);failed=true;if(canvas)canvas.style.display='none';s.old.style.display='';return false}},hide(){if(canvas)canvas.style.display='none';const l=document.getElementById('webglLabels');if(l)l.style.display='none';if(last)last.old.style.display=''},reset(){az=-.48;el=.40},png(){return canvas?.style.display==='block'?canvas.toDataURL('image/png'):null},stats(){return {solidTriangles:solidCount/3,ghostTriangles:ghostCount/3}},buildForTest(s){return build(s).map(a=>({vertices:a.length/10,finite:a.every(Number.isFinite)}))}};
})();
