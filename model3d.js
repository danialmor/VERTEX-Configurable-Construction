/* VERTEX 0.4.0 — reference-oriented architectural composition. */
(function(){
'use strict';
const profiles={residential:{w:32,d:14,h:3.15,bays:8,trim:[.77,.76,.72],glass:[.25,.48,.60]},compact:{w:18,d:11,h:3.05,bays:5,trim:[.68,.56,.45],glass:[.27,.42,.49]},glass:{w:28,d:14,h:3.45,bays:7,trim:[.46,.51,.55],glass:[.22,.55,.69]},terrace:{w:30,d:16,h:3.15,bays:8,trim:[.84,.81,.74],glass:[.24,.49,.59]},layered:{w:36,d:16,h:3.15,bays:9,trim:[.81,.80,.76],glass:[.25,.48,.60]}};let W=24,D=13,H=3.15,P=profiles.residential;function configure(p){P=profiles[p.modelProfile]||profiles.residential;W=P.w;D=P.d;H=P.h}
let gl,canvas,program,solidBuffer,ghostBuffer,glassBuffer,solidCount=0,ghostCount=0,glassCount=0,key='',last=null,failed=false,az=-.38,el=.32;
let geometry=[],ghostGeometry=[],glassGeometry=[];let shadow=null,shadowFrame=null;const LIGHT=unitLight();function unitLight(){let v=[-.48,.84,.64],m=Math.hypot(...v);return v.map(x=>x/m)}
const palette={concrete:[.65,.68,.70],soil:[.48,.31,.20],earth:[.62,.43,.28],steel:[.37,.43,.47],gold:[.92,.67,.15],cyan:[.25,.78,.97],glass:[.29,.56,.67],brick:[.68,.46,.31],plaster:[.79,.74,.65],white:[.87,.85,.80],green:[.28,.45,.21],dark:[.20,.26,.29],wood:[.53,.37,.24],blue:[.14,.55,.82],red:[.79,.18,.13]};
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(Math.hypot(...a)||1));
let target=geometry;
function tri(a,b,c,col,grain=0){const n=unit(cross(sub(b,a),sub(c,a)));for(const v of [a,b,c])target.push(...v,...n,...col,grain)}
function quad(a,b,c,d,col,grain){tri(a,b,c,col,grain);tri(a,c,d,col,grain)}
function box(x,y,z,w,h,d,c,grain=0){
 if(w<=0||h<=0||d<=0)return;const a=[x,y,z],b=[x+w,y,z],e=[x,y,z+d],f=[x+w,y,z+d],A=[x,y+h,z],B=[x+w,y+h,z],E=[x,y+h,z+d],F=[x+w,y+h,z+d];
 quad(a,b,f,e,c,grain);quad(A,E,F,B,c,grain);quad(a,A,B,b,c,grain);quad(e,f,F,E,c,grain);quad(a,e,E,A,c,grain);quad(b,B,F,f,c,grain)
}
function tube(a,b,r,c,segments=12){const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),v=cross(axis,u);for(let i=0;i<segments;i++){let p=i*Math.PI*2/segments,q=(i+1)*Math.PI*2/segments,off=t=>add(mul(u,r*Math.cos(t)),mul(v,r*Math.sin(t))),A=add(a,off(p)),B=add(a,off(q)),C=add(b,off(q)),E=add(b,off(p));quad(A,B,C,E,c,0);tri(a,B,A,c);tri(b,E,C,c)}}
function beam(a,b,c,r=.07){tube(a,b,r,c,8)}
function grid(a,b,n){return Array.from({length:n},(_,i)=>a+(b-a)*i/(n-1))}

const stone=[.67,.66,.63], charcoal=[.13,.16,.18], warm=[1,.72,.35], fabric=[.80,.74,.65], leaf=[.22,.40,.12], chrome=[.55,.61,.65];
function tint(c,k){return c.map(v=>Math.max(0,Math.min(1,v*k)))}
function rand(seed){let n=seed|0;return ()=>{n=(Math.imul(n,1664525)+1013904223)|0;return (n>>>0)/4294967296}}
function glazing(x,y,z,w,h,d,c=P.glass){let old=target;target=glassGeometry;box(x,y,z,w,h,d,c,0);target=old}
function xrayBox(x,y,z,w,h,d){glazing(x,y,z,w,h,d,[.16,.65,.94]);const e=.022;for(let xx of [x,x+w-e])for(let zz of [z,z+d-e])glow(xx,y,zz,e,h,e,[.26,.79,1]);for(let yy of [y,y+h-e])for(let zz of [z,z+d-e])glow(x,yy,zz,w,e,e,[.25,.78,1]);for(let yy of [y,y+h-e])for(let xx of [x,x+w-e])glow(xx,yy,z,e,e,d,[.25,.78,1])}
function glow(x,y,z,w,h,d,c=warm){box(x,y,z,w,h,d,c,-1)}
function oval(cx,cy,cz,rx,ry,rz,c,segments=8,rings=5,grain=.2){function at(i,j){let t=Math.PI*i/rings, a=2*Math.PI*j/segments;return [cx+rx*Math.sin(t)*Math.cos(a),cy+ry*Math.cos(t),cz+rz*Math.sin(t)*Math.sin(a)]}for(let i=0;i<rings;i++)for(let j=0;j<segments;j++){let a=at(i,j),b=at(i+1,j),cc=at(i+1,j+1),d=at(i,j+1);if(i===0)tri(a,cc,b,c,grain);else if(i===rings-1)tri(a,d,b,c,grain);else quad(a,d,cc,b,c,grain)}}
function site(p,exc,ret){const y=-p.basements*H-.55,dep=-y;
 box(-2,y-1.10,-2,W+4,1.10,D+3.1,palette.soil,1);
 if(!exc){box(-2,y,-2,W+4,dep,D+4,palette.earth,1);box(-2,0,-2,W+4,.08,D+4,palette.green,1);return}
 box(-2,y,-2,W+4,dep,2,palette.soil,1);
 box(-2,y,0,2,dep,D+1.15,palette.soil,1);box(W,y,0,2,dep,D+1.15,palette.soil,1);
 // Exposed cut surface: horizontal strata and rough soil patches.
 for(let i=0;i<Math.max(1,p.basements*3);i++){let yy=y+(i+.5)*dep/Math.max(1,p.basements*3);for(let xx of [-1.97,W+.02])box(xx,yy,D+1.14,1.95,.045,.025,tint(palette.earth,.78+i%3*.15),1)}
 if(!ret&&p.basements){for(let i=0;i<p.basements;i++)box(.1,y+i*H,0,W-.2,.28,Math.max(.25,1.15-i*.12),palette.earth,1)}
 if(ret){for(let x=.35;x<W;x+=.60)tube([x,y,.20],[x,0,.20],.25,palette.concrete,12);
 for(let z=.35;z<D;z+=.60)for(let x of [.15,W-.15])tube([x,y,z],[x,0,z],.25,palette.concrete,12);
 for(let x of [-.22,W-.22])box(x,-.18,0,.44,.2,D,palette.concrete,.5);box(0,-.18,-.22,W,.2,.44,palette.concrete,.5);
 for(let i=0;i<p.basements;i++){const yy=y+.9+i*H;for(let z of grid(.7,D-.3,5))for(const side of [-1,1]){let x=side<0?.12:W-.12;beam([x,yy,z],[x+side*1.5,yy-.30,z],palette.gold,.065);box(x-.12,yy-.13,z-.13,.24,.26,.26,chrome,.15)}}
 for(let x=.15;x<W;x+=1.2){beam([x,0,-.65],[x,.75,-.65],palette.steel,.035);if(x+1.2<=W)for(let h of [.4,.75])beam([x,h,-.65],[x+1.2,h,-.65],palette.gold,.04)}}
}
function foundation(p){const y=-p.basements*H;box(.1,y-.53,.1,W-.2,.13,D-.2,palette.dark,.3);box(.1,y-.40,.1,W-.2,.40,D+.08,palette.concrete,.7);
 for(let x of grid(.7,W-.7,P.bays+1))for(let z of grid(.7,D-.7,4)){box(x-.42,y,z-.42,.84,.12,.84,palette.concrete,.5);for(let dx of [-.14,.14])for(let dz of [-.14,.14])beam([x+dx,y+.12,z+dz],[x+dx,y+.48,z+dz],palette.steel,.018)}
 for(let x=.55;x<W-.3;x+=1.18)tube([x,y-1.48,D-.06],[x,y-.4,D-.06],.24,palette.concrete,12);
 // Front edge reinforcement / construction joint.
 box(.1,y-.32,D+.19,W-.2,.055,.025,palette.gold);
}
function tree(x,y,z,scale=1,seed=1){let R=rand(seed);tube([x,y,z],[x,y+1.1*scale,z],.06*scale,palette.wood,7);for(let i=0;i<5;i++){let a=i*2.399,dx=Math.cos(a)*.38*scale,dz=Math.sin(a)*.38*scale,yy=y+(1+R()*.38)*scale;beam([x,y+.6*scale,z],[x+dx,yy,z+dz],palette.wood,.025*scale);oval(x+dx,yy+.15*scale,z+dz,.39*scale,.45*scale,.36*scale,tint(leaf,.85+R()*.6),7,4,.65)}oval(x,y+1.64*scale,z,.44*scale,.41*scale,.45*scale,tint(leaf,1.25),8,5,.65)}
function planter(x,y,z,w,d,seed){box(x,y,z,w,.16,d,stone,.6);box(x+.08,y+.16,z+.08,w-.16,.045,d-.16,leaf,.8);let R=rand(seed);for(let j=0;j<Math.ceil(w/.34);j++){let xx=x+.18+j*.31;if(xx>x+w-.12)break;oval(xx,y+.25,z+d*.52,.17,.13,.20,tint(leaf,.8+R()*.6),6,3,.6);if(j%3===0)oval(xx,y+.34,z+d*.45,.055,.055,.055,[.74,.34,.46],5,3)}}
function lamp(x,y,z){tube([x,y,z],[x,y+.58,z],.035,charcoal,8);glow(x-.045,y+.55,z-.045,.09,.10,.09);box(x-.07,y+.64,z-.07,.14,.035,.14,charcoal)}
function bench(x,y,z){box(x,y+.35,z,1.15,.095,.42,palette.wood,.3);for(let xx of [x+.12,x+.93])box(xx,y,z+.08,.08,.36,.25,charcoal)}
function yard(y,roof=false){let x=roof?.65:-1.6,z=roof?.65:D+.12,w=roof?W-1.3:W+3.2,d=roof?D-1.3:1.55;
 box(x,y,z,w,.10,d,[.61,.60,.56],.65);
 for(let i=0;i<=Math.floor(w/.7);i++)box(x+i*.7,y+.101,z,.012,.008,d,[.43,.44,.42]);for(let j=0;j<=Math.floor(d/.7);j++)box(x,y+.101,z+j*.7,w,.008,.012,[.43,.44,.42]);
 for(let i=0;i<Math.floor(w/2.5);i++){let xx=x+.35+i*2.5;planter(xx,y+.1,z+.13,1.65,.85,i+13);if(i%2===0)tree(xx+.8,y+.30,z+.55,.85,i+21);lamp(xx+1.85,y+.1,z+.28)}
 if(roof){for(let zz of [z+d-.45,z+.05]){box(x,y+.10,zz,w,.47,.12,stone,.5);for(let xx=x+.4;xx<x+w-.3;xx+=1.0)box(xx,y+.57,zz,.045,.45,.045,charcoal);beam([x,y+1.03,zz],[x+w,y+1.03,zz],charcoal,.035)}let a=x+w*.42,b=z+d*.45;box(a,y+.11,b,4,.12,3,palette.wood,.5);for(let dx of [0,3.8])for(let dz of [0,2.8])box(a+dx,y+.23,b+dz,.13,2.25,.13,palette.wood,.3);for(let i=0;i<12;i++)box(a+i*.34,y+2.49,b,.13,.14,3,palette.wood,.35);bench(a+.3,y+.23,b+.25);bench(a+2.3,y+.23,b+2.05);box(x+w*.70,y+.1,z+d*.20,3.2,2.65,2.5,stone,.4);for(let i=0;i<8;i++)box(x+w*.70+.18,y+.3+i*.25,z+d*.20-.025,2.8,.07,.07,charcoal);box(x+w*.72,y+2.75,z+d*.2+.2,1.3,.55,1.1,palette.steel,.3);for(let i=0;i<6;i++)box(x+w*.72+i*.2,y+3.30,z+d*.2+.24,.08,.035,1,palette.dark)}
 else{for(let i=0;i<3;i++)bench(x+w*(.57+i*.1),y+.1,z+.7)}
}
function car(x,y,z,c,axleHeight=.22){box(x-.78,y+.18,z-1.65,1.56,.42,3.3,c,.25);oval(x,y+.51,z-.12,.78,.26,1.52,c,10,5);oval(x,y+.71,z-.12,.60,.32,.88,[.14,.23,.27],10,5);box(x-.53,y+.94,z-.42,1.06,.08,.75,c);/* Original side-window glazing: two inset panels per side, contained within the cabin silhouette. */for(const side of [-1,1]){for(const wz of [-.40,.18])glazing(x+side*.585-.012,y+.62,z+wz,.024,.25,.48,[.23,.43,.50]);/* Compact mirror stems and housings, kept inside the existing body width. */beam([x+side*.60,y+.70,z+.43],[x+side*.755,y+.72,z+.43],palette.steel,.018);box(x+side*.69-.045,y+.70,z+.39,.09,.07,.10,chrome,.12);}for(let dx of [-.77,.77])for(let dz of [-1.04,1.04]){tube([x+dx-.09,y+axleHeight,z+dz],[x+dx+.09,y+axleHeight,z+dz],.23,charcoal,12);tube([x+dx-.105,y+axleHeight,z+dz],[x+dx+.105,y+axleHeight,z+dz],.11,chrome,10)}for(let dx of [-.50,.50]){glow(x+dx-.13,y+.39,z+1.63,.26,.08,.03,[.9,.92,.79]);box(x+dx-.13,y+.37,z-1.66,.26,.09,.035,palette.red)}}
function sofa(x,y,z,w=1.65){box(x,y+.11,z,w,.39,.69,fabric,.25);box(x,y+.50,z+.53,w,.43,.16,fabric,.3);for(let dx of [0,w-.15])box(x+dx,y+.47,z,.15,.23,.57,tint(fabric,.92));for(let i=0;i<2;i++)box(x+.18+i*(w-.36)/2,y+.49,z+.08,(w-.4)/2,.09,.44,tint(fabric,1.04),.2);for(let dx of [.1,w-.18])for(let dz of [.07,.57])box(x+dx,y,z+dz,.07,.11,.07,charcoal)}
function furniture(x,y,z,w){sofa(x+.18,y,z+.25,Math.min(1.7,w-.36));box(x+.4,y+.04,z+1.16,1.1,.035,.68,[.51,.44,.35],.8);box(x+.52,y+.24,z+1.3,.86,.06,.47,palette.wood,.25);for(let dx of [.56,1.27])for(let dz of [1.34,1.68])box(x+dx,y+.08,z+dz,.04,.16,.04,charcoal);box(x+.2,y+.12,z+2.2,1.12,.42,1.65,palette.wood,.3);box(x+.23,y+.54,z+2.23,1.06,.14,1.59,fabric,.2);box(x+.26,y+.69,z+2.27,.47,.10,.32,palette.white);box(x+.79,y+.69,z+2.27,.45,.10,.32,palette.white)}
function rail(x,y,z,w,color=charcoal){for(let xx=x;xx<=x+w+.01;xx+=.64)box(xx,y,z,.035,.85,.035,color);box(x,y+.85,z,w,.045,.045,color);glazing(x+.035,y+.09,z+.006,w-.07,.72,.012,[.34,.52,.57])}
function stairs(x,y,z,w,h){const steps=14,rise=h/steps,run=.23;for(let i=0;i<steps;i++){let zz=z+i*run;box(x,y+i*rise,zz,w,rise+.07,run+.03,stone,.45);if(i%2===0){box(x+w-.045,y+i*rise+.1,zz,.035,.76,.035,charcoal);if(i<steps-2)beam([x+w-.03,y+i*rise+.86,zz],[x+w-.03,y+(i+2)*rise+.86,zz+2*run],charcoal,.024)}}box(x,y+h-.12,z+steps*run,w,.12,.45,stone,.3)}
function elevator(x,y,z,w,h){const c=palette.cyan;for(let xx of [x,x+w])for(let zz of [z,z+1.25])box(xx,y,zz,.085,h,.085,charcoal);box(x,y+.03,z,w,.12,1.25,palette.steel);box(x,y+h-.13,z,w,.13,1.25,palette.steel);for(let yy of [y+.12,y+h-.16]){box(x,yy,z+1.26,w,.04,.03,c);glow(x+w*.20,yy+.04,z+1.29,w*.60,.035,.045,[.28,.88,1])}glazing(x+.085,y+.15,z+1.26,w-.17,h-.30,.025,[.20,.55,.75]);glazing(x+.015,y+.15,z+.08,.025,h-.30,1.13,[.20,.55,.75]);box(x+w*.44,y+.15,z+.08,.06,h-.30,.07,chrome);box(x+w*.49,y+.15,z+.08,.06,h-.30,.07,chrome)}
function pipeRun(x,y,z,h,c,r){beam([x,y,z],[x,y+h,z],c,r);for(let yy of [y+.35,y+h-.43]){tube([x,yy-.035,z],[x,yy+.035,z],r*1.4,c,12);beam([x,yy,z],[x+.48,yy,z],c,r*.7)}}

/* Architectural modules: all remain stage-gated and in world-space metres. */
function referenceFront(l,p,t,xray,cols,x,y,z,w,d,front,top){
 if(p.modelProfile!=='residential')return;
 const bas=l.n<0,ground=l.n===0&&p.pilotis,slab=[.77,.76,.72],frame=[.13,.19,.23],sand=[.88,.82,.72];
 if(bas){
  if(t.parking){for(let xx of [W*.20,W*.52,W*.80]){box(xx-.3,y+.08,front-.32,.6,.035,.25,[.83,.72,.24]);}
   if(t.elec)for(let xx of [W*.19,W*.43,W*.67,W*.87])glow(xx-.55,y+H-.40,front-1.6,1.1,.035,.14,[1,.91,.72]);}
  return;
 }
 // Left projecting facade wing, deep window recesses, layered stone joints and dark mullions.
 if(t.facade&&!ground){
  const a=x-.20,b=x+w*.225;
  for(let i=0;i<3;i++){let xx=a+(b-a)*i/3,bw=(b-a)/3,zz=front+.34+(i===0?.45:0);
   box(xx,y+.04,zz,bw,.48,.28,slab,.55);box(xx,y+H-.52,zz,bw,.47,.28,slab,.55);
   box(xx,y+.49,zz,.33,H-1.01,.28,slab,.55);box(xx+bw-.33,y+.49,zz,.33,H-1.01,.28,slab,.55);
   if(t.doors){box(xx+.33,y+.50,zz-.025,bw-.66,.055,.30,frame,.15);for(let j of [0,.5,1])box(xx+.33+j*(bw-.66)-.025,y+.53,zz+.05,.05,H-1.11,.07,frame,.15);
    glazing(xx+.36,y+.55,zz+.015,bw-.72,H-1.17,.025,[.25,.44,.55]);
    if(t.elec&&t.paint)box(xx+.43,y+.63,zz-.12,bw-.86,H-1.34,.04,[.82,.62,.34],.12);}
   for(let j=1;j<=3;j++)box(xx+.012,y+j*H/4,zz+.284,.306,.012,.014,[.49,.50,.49]);
  }
  if(xray){let xx=x+w*.235;box(xx,y,front+.18,.13,H,.24,frame);glow(xx+.15,y,front+.42,.033,H,.032,[.19,.73,1]);}
 }
 // Frontal recessed apartment bays, continuous thick balcony edges and glass rails.
 if(t.facade&&!ground){const bays=[[.48,.615],[.825,.985]];
  for(const [a,b] of bays){let xx=x+w*a,ww=w*(b-a),zz=front+.52;
   box(xx,y+.015,front-.12,ww,.19,.85,slab,.55);box(xx,y+.015,zz+.18,ww,.20,.10,[.71,.70,.67],.35);
   box(xx,top-.10,front-.12,ww,.18,.85,slab,.45);box(xx,y+.19,front-.10,.24,H-.59,.26,slab,.40);
   box(xx+ww-.22,y+.19,front-.10,.22,H-.59,.26,slab,.40);
   if(t.doors){rail(xx+.08,y+.205,zz+.15,ww-.16);for(let q=1;q<=2;q++)box(xx+ww*q/3,y+.20,front-.50,.055,H-.56,.07,frame,.15);}
   if(t.paint){box(xx+.25,y+.16,front-2.65,ww-.5,H-.58,.12,sand,.27);box(xx+.27,y+.16,front-2.60,.14,H-.61,2.1,[.71,.58,.43],.35);}
   if(t.decor){sofa(xx+.38,y+.20,front-1.55,Math.min(ww-.8,2.1));box(xx+.62,y+.23,front-.53,.90,.30,.42,palette.wood,.3);planter(xx+ww-.75,y+.20,front+.02,.53,.42,Math.floor(l.n*19+a*100));}
   if(t.elec&&t.paint){glow(xx+.28,y+H-.48,front-1.1,ww-.56,.035,.08,warm);for(let j of [.28,.75])glow(xx+ww*j,y+H-.47,front-2.05,.08,.04,.08,warm);}
  }
 }
 // Lift tower and zig-zag stairs projected in front of the slab. This makes the
 // circulation core visibly continuous, instead of hiding it inside the frame.
 if(t.lift){let xx=x+w*.642,zz=front+.16,ww=w*.062;
  for(let dx of [0,ww])for(let dz of [0,1.12])box(xx+dx,y,zz+dz,.10,H,.10,frame,.12);
  for(let yy of [y+.12,y+H-.15]){box(xx,yy,zz,ww+.1,.12,1.22,frame,.18);glow(xx+.1,yy+.11,zz+1.23,ww-.11,.037,.04,[.20,.72,1]);}
  glazing(xx+.10,y+.24,zz+1.22,ww-.10,H-.48,.02,[.18,.49,.68]);for(let dx of [.33,.66])box(xx+ww*dx,y+.20,zz+1.24,.035,H-.40,.035,frame);
 }
 if(t.stairs){let xx=x+w*.723,ww=w*.091,zz=front+.05,rise=(H-.15)/14;
  for(let i=0;i<14;i++){let k=l.n%2===0?i:13-i,sx=xx+k*(ww-.35)/14;box(sx,y+.10+i*rise,zz,(ww-.35)/14+.06,rise+.07,1.04,slab,.43);
   if(i%2===0){box(sx,y+.10+i*rise+.16,zz+1.05,.036,.69,.035,frame);if(i<12){let nx=xx+(l.n%2===0?k+2:k-2)*(ww-.35)/14;beam([sx,y+.10+i*rise+.85,zz+1.07],[nx,y+.10+(i+2)*rise+.85,zz+1.07],frame,.024)}}}
  box(xx-.08,y+.02,zz,ww+.13,.14,1.08,slab,.4);box(xx-.08,y+H-.14,zz,ww+.13,.14,1.08,slab,.4);
 }
 // More legible mechanical services against the facade in the exposed zone.
 if(t.mech&&xray){let xx=x+w*.30,zz=front+.27;for(let i=0;i<3;i++){let px=xx+i*.24,col=i===2?palette.red:palette.blue;pipeRun(px,y,zz,H,col,.093);beam([px,y+H-.56,zz],[px+.82,y+H-.56,zz],col,.085);tube([px+.82,y+H-.56,zz],[px+.82,y+H-.56,zz-.30],.09,col,12);}
  box(xx-.54,y+.86,zz-.16,.44,.61,.30,palette.steel,.3);for(let j=0;j<5;j++)box(xx-.50,y+.91+j*.10,zz+.15,.36,.025,.02,frame);}
 if(t.elec&&xray){let xx=x+w*.385,zz=front+.25;for(let k=0;k<2;k++)pipeRun(xx+k*.12,y,zz,H,palette.gold,.047);box(xx-.13,y+H-.44,zz-.07,.60,.045,.30,palette.gold);for(let j=0;j<4;j++)box(xx-.1+j*.14,y+H-.39,zz-.06,.025,.04,.29,palette.gold);}
 // Double-height-looking lobby canopy and ground-floor landscape.
 if(ground&&t.facade){let xx=x+w*.78,ww=w*.21;box(xx,y+H-.57,front-.04,ww,.22,1.26,frame,.15);box(xx,y+H-.60,front+1.12,ww,.025,.08,slab,.2);if(t.elec)glow(xx+.2,y+H-.61,front+.82,ww-.4,.026,.065,warm);if(t.doors)for(let j=0;j<4;j++){let px=xx+j*ww/4;box(px,y+.15,front+.01,.055,H-.72,.075,frame);glazing(px+.06,y+.17,front+.025,ww/4-.08,H-.77,.02);}}
}

/* MODEL 02 — Twin-Wing Terraces. Separate superstructure; shares site,
 * foundation, basement, stage IDs and render pipeline with other models. */
// Additional rear and side envelope bays, with separate glazing and cladding stages.
function envelopeBay(y,x,z,w,d,side,clad,glass,col=P.trim){
 const n=side==='rear'?Math.max(2,Math.round(w/3.5)):Math.max(2,Math.round(d/3.5)),span=(side==='rear'?w:d)/n;
 for(let i=0;i<n;i++){const u=i*span;
 const put=(a,h,b,len,ht,depth,color)=>side==='rear'?box(x+u+a,y+h,z+b,len,ht,depth,color,.45):box(x+b,y+h,z+u+a,depth,ht,len,color,.45);
 if(clad){put(0,.04,0,span,.62,.18,col);put(0,H-.48,0,span,.44,.18,col);put(0,.66,0,.24,H-1.14,.18,col);put(span-.24,.66,0,.24,H-1.14,.18,col);}
 if(glass){if(side==='rear')glazing(x+u+.25,y+.67,z+.04,span-.50,H-1.16,.025,P.glass);else glazing(x+.04,y+.67,z+u+.25,.025,H-1.16,span-.50,P.glass);put(span*.5-.025,.67,.02,.05,H-1.16,.12,charcoal);}
 }}
function terraceFloor(l,p,t,xray,ghost=false){
 const y=l.n*H,top=y+H-.22,ground=l.n===0&&p.pilotis,con=ghost?palette.cyan:[.69,.70,.70],ivory=[.86,.83,.76],bronze=[.42,.30,.20],dark=[.14,.20,.23],wall=t.paint?[.88,.84,.76]:t.gypsum?palette.white:t.rough?palette.plaster:palette.brick;
 // Two wings separated by a recessed circulation spine. Fixed structural grid.
 const wings=[{a:.65,b:W*.39},{a:W*.61,b:W-.65}],front=D-.55,back=.65,coreX=W*.39,coreW=W*.22,coreZ=D*.36,coreD=D*.54;
 for(const {a,b} of wings){const w=b-a;
  const cols=grid(a+.35,b-.35,4),zs=[back+.38,back+(front-back)*.5,front-.38];
  for(const xx of cols)for(const zz of zs){if(!ghost&&xray&&xx<W*.39&&zz>back+(front-back)*.45)xrayBox(xx-.22,y,zz-.22,.44,H-.22,.44);else box(xx-.22,y,zz-.22,.44,H-.22,.44,con,.45)}
  for(const zz of zs)box(a,top-.25,zz-.15,w,.25,.30,con,.45);
  for(const xx of cols)box(xx-.15,top-.25,back,.30,.25,front-back,con,.45);
  box(a,top,back,w,.22,front-back,con,.55);
  // Balconies are structural, so appear with slabs, not prematurely as finish.
  const balconies=ground?0:((l.n%2===0)?1.05:1.55);
  if(balconies)box(a,top,front,w,.22,balconies,con,.5);
  if(ghost)continue;
  if(t.foam)box(a+.12,y+.025,back+.12,w-.24,.055,front-back-.24,[.76,.75,.68],.5);
  if(t.ceramic){box(a+.12,y+.08,back+.12,w-.24,.045,front-back-.24,[.73,.70,.64],.45);for(let xx=a+.6;xx<b-.1;xx+=.8)box(xx,y+.126,back+.12,.012,.007,front-back-.24,[.45,.43,.39]);}
  if(t.masonry&&!ground){box(a+.15,y+.13,back+.18,w-.3,H-.54,.18,wall,.6);for(let i=1;i<3;i++){let xx=a+w*i/3;box(xx,y+.13,back+.36,.16,H-.55,(front-back)*.55,wall,.5)}if(!xray){box(a+.18,y+.13,front-.24,w-.36,.52,.18,wall,.5);box(a+.18,y+H-.63,front-.24,w-.36,.38,.18,wall,.5)}}
  if(t.frames){for(let i=0;i<3;i++){let xx=a+w*i/3+.12,ww=w/3-.24,zz=front-.19;if(xray&&a>W/2)continue;for(let dx of [0,ww*.5,ww])box(xx+dx,y+.20,zz,.055,H-.54,.08,dark,.15);for(let yy of [y+.20,y+H-.34])box(xx,yy,zz,ww,.06,.08,dark);if(t.doors)glazing(xx+.055,y+.26,zz+.015,ww-.055,H-.63,.025,[.25,.48,.59]);}}
  if(t.facade){const left=a<W/2;
   // White horizontal ribbons and deep bronze fins give Model 02 a distinct silhouette.
   box(a-.05,y+H-.29,front-.05,w+.10,.29,balconies+.09,ivory,.50);
   for(let j=0;j<=4;j++){const xx=a+j*w/4-.065;box(xx,y+.16,front+.10,.13,H-.45,.26,bronze,.33);}
   if(!xray||left){for(let i=0;i<3;i++){let xx=a+w*i/3+.16,ww=w/3-.32;box(xx,y+.13,front-.18,ww,.36,.19,ivory,.45);if(t.doors)glazing(xx,y+.5,front-.15,ww,H-.86,.022,[.23,.46,.58]);}}
   if(!ground&&t.doors){rail(a+.05,y+.22,front+balconies-.10,w-.10,bronze);for(let xx=a+.18;xx<b-.15;xx+=.8)box(xx,y+.20,front+balconies-.13,.035,.80,.045,bronze,.25);}
   if(!ground&&t.yard){planter(a+.3,y+.22,front+.10,Math.min(1.7,w*.3),.40,11+l.n);planter(b-1.6,y+.22,front+.12,1.3,.40,29+l.n);}
   if(ground){box(a,y+H-.5,front-.08,w,.22,1.15,ivory,.4);if(t.elec)glow(a+.2,y+H-.51,front+.85,w-.4,.025,.065,warm)}
  }
  if(t.facade||t.doors){envelopeBay(y,a,back-.18,w,front-back,'rear',t.facade,t.doors,ivory);for(const xx of [a-.18,b])envelopeBay(y,xx,back,w,front-back,'side',t.facade,t.doors,ivory);}
  if(t.stone)box(a+.16,y+.14,front-1.2,w-.32,.035,.95,stone,.45);
  if(t.tiles&&!ground){for(let i=0;i<5;i++)for(let j=0;j<6;j++)box(a+.28+i*.25,y+.16+j*.25,back+.39,.24,.24,.022,[.70,.79,.78],.15)}
  if(t.decor){for(let i=0;i<2;i++)furniture(a+.22+i*w*.48,y+.13,front-3.5,w*.43);}
  if(t.knauf)box(a+.2,y+H-.4,back+.2,w*.48,.075,front-back-.4,palette.white,.1);
  if(t.mech){let xx=a+w*.20,zz=front-.55;for(let i=0;i<3;i++){let px=xx+i*.24,col=i===2?palette.red:palette.blue;pipeRun(px,y,zz,H,col,.075);beam([px,y+H-.56,zz],[b-.6,y+H-.56,zz],col,.065)}}
  if(t.elec){let xx=b-.60,zz=front-.58;pipeRun(xx,y,zz,H,palette.gold,.047);beam([a+.4,y+H-.43,zz],[b-.3,y+H-.43,zz],palette.gold,.043);if(t.paint)for(let k=1;k<=3;k++)glow(a+w*k/4-.3,y+H-.39,front-1.45,.6,.035,.08,warm);}
 }
 // Recessed core connecting both wings; exposed stairs and lift remain separate trade elements.
 box(coreX,top,coreZ,coreW,.22,coreD,con,.55);
 for(let xx of [coreX+.20,coreX+coreW-.20])for(let zz of [coreZ+.2,coreZ+coreD-.2])box(xx-.17,y,zz-.17,.34,H-.22,.34,con,.45);
 if(ghost)return;
 if(t.masonry)box(coreX+.15,y+.10,coreZ+.15,coreW-.30,H-.48,.16,wall,.55);
 if(t.stairs){const sx=coreX+.35,sz=coreZ+coreD-.9,run=(coreW*.49)/14,rise=(H-.15)/14;for(let i=0;i<14;i++){const k=l.n%2===0?i:13-i;box(sx+k*run,y+.10+i*rise,sz,run+.035,rise+.07,1.0,ivory,.43);if(i%2===0)box(sx+k*run,y+.18+i*rise,sz+1.01,.04,.74,.04,dark)}}
 if(t.lift)elevator(coreX+coreW*.56,y,coreZ+coreD-1.3,coreW*.33,H);
 if(t.facade){for(let j=0;j<=4;j++)box(coreX+j*coreW/4-.035,y+.05,coreZ+coreD+.02,.07,H-.10,.09,dark,.15);if(t.doors&&!xray)glazing(coreX+.05,y+.17,coreZ+coreD+.07,coreW-.10,H-.34,.025,[.22,.46,.60]);}
 if(t.elec&&t.paint)glow(coreX+.2,y+H-.35,coreZ+coreD-.25,coreW-.4,.035,.07,warm);
}
function terraceRoof(y){
 const h=y+.15;for(const [a,b] of [[.65,W*.39],[W*.61,W-.65]]){const w=b-a;
  box(a,y,D*.12,w,.15,D*.76,[.74,.72,.67],.55);
  for(const zz of [D*.13,D*.87]){box(a,h,zz,w,.30,.13,stone,.45);for(let i=0;i<Math.floor(w/1.9);i++)planter(a+.15+i*1.9,h,zz+.18,1.55,.65,i+71);}
  for(let i=0;i<3;i++)tree(a+1.4+i*w/4,h,D*.35,.7,i+30);
  for(let dx of [.5,w-2.2])bench(a+dx,h,D*.60);
  const ax=a+w*.30,zz=D*.45;for(const dx of [0,2.2])for(const dz of [0,1.8])box(ax+dx,h,zz+dz,.10,2.1,.10,palette.wood,.3);for(let i=0;i<9;i++)box(ax+i*.28,h+2.10,zz,.10,.10,1.9,palette.wood,.35);
 }
 box(W*.42,y,D*.43,W*.16,2.40,D*.35,stone,.45);
}

function floor(l,p,t,xray,ghost=false){if(p.modelProfile==='terrace'&&l.n>=0){terraceFloor(l,p,t,xray,ghost);return}const y=l.n*H,bas=l.n<0,ground=l.n===0&&p.pilotis,x=bas?0:.50,z=bas?0:.40,w=bas?W:W-1,d=bas?D:D-.80,front=z+d,top=y+H-.20,cols=grid(x+.36,x+w-.36,P.bays+1),zs=grid(z+.45,z+d-.45,4),c=ghost?palette.cyan:palette.concrete;
 // Structural frame: individual columns, beams and slab, with blue X-ray detailing only on the exposed bay.
 const cut=xray&&!ghost&&p.modelProfile!=='compact'&&t.facade, split=x+w*.43, edge=x+w*.19;
 for(let xx of cols)for(let zz of zs){if(cut&&xx>edge&&xx<split&&zz>z+d*.28)xrayBox(xx-.22,y,zz-.22,.44,H-.20,.44);else{box(xx-.22,y,zz-.22,.44,H-.20,.44,c,.45);if(!ghost&&xray&&xx<x+w*.46&&zz>z+d*.65){for(let dx of [-.225,.225])for(let dz of [-.225,.225])glow(xx+dx-.01,y,zz+dz-.01,.021,H-.20,.021,[.23,.75,1])}}}
 for(let zz of zs){if(cut){box(x,top-.24,zz-.14,edge-x,.24,.28,c,.45);xrayBox(edge,top-.24,zz-.14,split-edge,.24,.28);box(split,top-.24,zz-.14,x+w-split,.24,.28,c,.45)}else box(x,top-.24,zz-.14,w,.24,.28,c,.45)}
 for(let xx of cols){if(cut&&xx>edge&&xx<split)xrayBox(xx-.14,top-.24,z,.28,.24,d);else box(xx-.14,top-.24,z,.28,.24,d,c,.45)}
 if(cut){box(x-.08,top,z-.08,edge-x+.08,.20,d+.16,c,.6);xrayBox(edge,top,z-.08,split-edge,.20,d+.16);box(split,top,z-.08,x+w+.08-split,.20,d+.16,c,.6)}else box(x-.08,top,z-.08,w+.16,.20,d+.16,c,.6);
 if(ghost)return;
 if(xray){glow(x-.08,top+.17,front+.085,w*.45,.032,.035,[.24,.78,1]);glow(x-.09,top+.17,z-.08,.035,.032,d+.16,[.24,.78,1])}
 if(bas){if(t.parking){box(.1,y+.025,.1,W-.2,.045,D-.2,[.27,.29,.29],.65);for(let xx=1;xx<W-1;xx+=2.6){box(xx,y+.075,.6,.045,.01,4,palette.gold);box(xx,y+.075,D-4.65,.045,.01,4,palette.gold)}for(let xx of cols)for(let zz of zs){box(xx-.23,y+.05,zz-.23,.46,.32,.46,palette.gold);for(let a=0;a<3;a++)box(xx-.20+a*.14,y+.05,zz+.235,.04,.32,.025,charcoal)}for(let i=0;i<Math.min(4,Math.floor(w/4));i++)car(2.4+i*4.6,y+.075,D-2.1,[ [.72,.75,.78],[.16,.19,.22],[.55,.58,.61],[.36,.40,.45]][i])}
 if(t.mech){for(let i=0;i<3;i++){let zz=1.2+i*.3;beam([.4,y+H-.60,zz],[W-.4,y+H-.60,zz],i===0?palette.red:palette.blue,.075);beam([W-1,y+H-.60,zz],[W-1,y+.1,zz],palette.red,.07)}if(l.id==='B1'&&t.parking){let xx=W-3.1,zz=D-2.1;tube([xx,y+.28,zz],[xx,y+2.25,zz],.57,palette.red,18);oval(xx,y+2.26,zz,.57,.17,.57,palette.red,12,5);for(let i=0;i<3;i++){let px=xx+1+i*.36;pipeRun(px,y+.15,zz,.95,palette.red,.07);tube([px-.15,y+.40,zz],[px+.15,y+.40,zz],.14,palette.red,10)}box(xx+1.15,y+.14,zz-1.2,1.10,1.65,.42,palette.steel,.3)}}
 if(t.elec){beam([.4,y+H-.44,front-.65],[W-.4,y+H-.44,front-.65],palette.gold,.045);for(let xx of cols)glow(xx,y+H-.34,front-1.2,.9,.03,.11,[.91,.86,.68])}
 if(t.stairs)stairs(W*.72,y+.04,D*.45,1.4,H-.10);if(t.lift)elevator(W*.63,y,front-1.45,1.45,H);referenceFront(l,p,t,xray,cols,x,y,z,w,d,front,top);
 return}
 // The reference uses left-hand facade, central exposed MEP, right-hand apartment fit-out.
 const wall=t.paint?[.87,.81,.72]:t.gypsum?palette.white:t.rough?palette.plaster:palette.brick;
 if(t.foam)box(x+.1,y+.02,z+.1,w-.2,.065,d-.2,[.76,.75,.68],.5);
 if(t.ceramic){box(x+.1,y+.086,z+.1,w-.2,.04,d-.2,[.72,.69,.63],.45);for(let xx=x+.3;xx<x+w-.2;xx+=.86)box(xx,y+.128,z+.1,.012,.006,d-.2,[.46,.44,.40]);for(let zz=z+.3;zz<front-.2;zz+=.86)box(x+.1,y+.128,zz,w-.2,.006,.012,[.46,.44,.40])}
 if(t.masonry&&!ground){for(let i=0;i<P.bays;i++){let xx=cols[i]+.23,ww=cols[i+1]-cols[i]-.46;
 if(!xray||i<2||i>=Math.ceil(P.bays*.49)){box(xx,y+.13,z+.15,ww,H-.50,.20,wall,.65);if(i>0)box(xx,y+.13,z+.36,.17,H-.50,d*.45,wall,.55)}
 if(!xray||i===0){box(xx,y+.13,front-.24,ww,.70,.19,wall,.6);box(xx,y+H-.62,front-.24,ww,.40,.19,wall,.6);box(xx,y+.83,front-.24,.34,H-1.45,.19,wall,.6)}
 if(!t.rough&&!t.gypsum&&!t.paint){let zz=z+.38;for(let j=1;j<8;j++){box(xx,y+.14+j*.30,zz,ww,.013,.012,[.48,.36,.28]);for(let q=0;q<Math.floor(ww/.47);q++){let vx=xx+q*.47+(j%2)*.22;if(vx<xx+ww-.05)box(vx,y+.14+j*.30,zz,.012,.29,.012,[.48,.36,.28])}}}
 if(t.tiles&&i>=P.bays-2)for(let a=0;a<5;a++)for(let b=0;b<6;b++)box(xx+.2+a*.25,y+.15+b*.25,z+.38,.24,.24,.035,[.70,.79,.78],.15);
 if(t.decor&&i>=Math.ceil(P.bays*.48))furniture(xx+.05,y+.13,front-3.4,ww);
 }}
 if(t.frames){for(let i=0;i<P.bays;i++){if(xray&&i>0&&i<Math.ceil(P.bays*.47))continue;let xx=cols[i]+.35,ww=cols[i+1]-xx-.3,zz=front-.15;for(let a of [xx,xx+ww,xx+ww*.5])box(a,y+.12,zz,.065,H-.39,.09,charcoal);for(let yy of [y+.12,y+H-.27])box(xx,yy,zz,ww,.07,.09,charcoal);if(t.doors&&(!xray||i===0||ground)){glazing(xx+.07,y+.19,zz+.03,ww-.14,H-.54,.025);box(xx+.12,y+.23,z+.45,.82,2.10,.085,palette.wood,.3)}}}
 if(t.stone)box(x+w*.55,y+.14,front-1.15,w*.40,.035,.98,stone,.45);
 if(t.stairs&&p.modelProfile!=='residential')stairs(x+w*.73,y+.12,front-3.45,w*.07,H-.15);
 if(t.lift&&p.modelProfile!=='residential')elevator(x+w*.63,y,front-1.35,w*.075,H);
 if(t.mech){let xx=x+w*.29,zz=front-.55;for(let i=0;i<3;i++){let px=xx+i*.24,col=i===2?palette.red:palette.blue;pipeRun(px,y,zz,H,col,.075);beam([px,y+H-.57,zz],[px,y+H-.57,z+.9],col,.075);beam([px,y+H-.57,z+.9],[x+w*.59,y+H-.57,z+.9],col,.075)}box(xx-.43,y+.75,zz-.3,.38,.53,.27,palette.steel,.3);for(let j=0;j<4;j++)box(xx-.40,y+.81+j*.09,zz-.02,.31,.025,.02,charcoal)}
 if(t.elec){let xx=x+w*.39,zz=front-.50;for(let k=0;k<2;k++)pipeRun(xx+k*.13,y,zz,H,palette.gold,.042);beam([xx,y+H-.43,zz],[x+w-.45,y+H-.43,zz],palette.gold,.045);box(xx+.23,y+.85,zz-.05,.42,.62,.18,palette.steel,.2)}
 if(t.knauf)box(x+.25,y+H-.40,z+.24,xray?w*.31:w-.50,.075,d-.48,palette.white,.1);
 if(t.elec&&t.paint)for(let i=Math.ceil(P.bays*.5);i<P.bays;i++){let xx=(cols[i]+cols[i+1])*.5;glow(xx-.38,y+H-.43,front-1.7,.76,.025,.09,warm);glow(xx-.10,y+H-.49,front-2.8,.20,.035,.20,warm)}
 if(t.facade){for(let i=0;i<P.bays;i++){let xx=cols[i],ww=cols[i+1]-xx;if(xray&&i>0)continue;box(xx-.16,y+.04,front+.08,.34,H-.08,.20,P.trim,.55);box(xx+.18,y+.04,front+.08,ww-.35,.50,.20,P.trim,.45);box(xx+.18,y+H-.52,front+.08,ww-.35,.45,.20,P.trim,.45);if(t.doors)glazing(xx+.20,y+.55,front+.10,ww-.40,H-1.10,.025);for(let k=1;k<4;k++)box(xx+.18,y+.04+k*.11,front+.285,ww-.35,.013,.014,tint(P.trim,.70))}
 // Side cladding with vertical dark glazing and stone panel seams, exposed in the reference camera.
 if(!ground){for(let j=0;j<4;j++){let zz=z+.3+j*(d-.6)/4,dd=(d-.6)/4;box(x-.24,y+.02,zz,.18,H-.04,.32,P.trim,.55);box(x-.24,y+.02,zz+.33,.18,.49,dd-.33,P.trim,.5);box(x-.24,y+H-.48,zz+.33,.18,.45,dd-.33,P.trim,.5);if(t.doors)glazing(x-.23,y+.52,zz+.34,.025,H-.99,dd-.35,P.glass)}}
 if(t.doors&&xray&&!ground&&p.modelProfile!=='residential'){for(let i=Math.ceil(P.bays*.48);i<P.bays;i++){let xx=cols[i]+.25,ww=cols[i+1]-cols[i]-.50;if(xx>x+w*.59&&xx<x+w*.80)continue;box(xx,y+.03,front+.01,ww,.12,.47,stone,.3);rail(xx,y+.15,front+.46,ww)}}
 }
 if(t.facade||t.doors){envelopeBay(y,x,z-.18,w,d,'rear',t.facade,t.doors);envelopeBay(y,x+w,z,w,d,'side',t.facade,t.doors);}
 if(ground&&t.decor){sofa(x+w*.80,y+.13,front-2.1,1.75);sofa(x+w*.86,y+.13,front-3.8,1.5);box(x+w*.82,y+.15,front-2.9,.8,.42,.55,palette.wood,.2)}
 referenceFront(l,p,t,xray,cols,x,y,z,w,d,front,top);
}

/* Model 04. Each invocation emits only the specified component. No combined
 * finish mesh or screen-space cut is used. The shared coordinate system is metres. */
let layerRanges=[];
function captureLayer(id,fn){
 const arrays=[geometry,ghostGeometry,glassGeometry],starts=arrays.map(a=>a.length);target=geometry;fn();
 const ranges=arrays.map((a,i)=>[starts[i],a.length]);if(ranges.some(r=>r[1]>r[0]))layerRanges.push({id,ranges});
}
const m4stone=[.76,.75,.71],m4ivory=[.87,.82,.73],m4gray=[.57,.60,.62],m4dark=[.15,.20,.24];
function m4Paving(x,y,z,w,d,col=m4stone,spacing=.75){
 // Keep grout inside the paving footprint, including narrow edge cuts.
 // Stable patch tones without adding meshes or changing layer ownership.
 const tone=((Math.round(x*10)+3*Math.round(z*10)+7*Math.round(y*10))%5+5)%5;
 box(x,y,z,w,.08,d,tint(col,.97+tone*.015),.6);
 // Embed joints 1 mm into the slab; leave a 3 mm visible relief.
 const grout=col.map(v=>Math.max(0,Math.min(1,v*.72*(.97+tone*.015)))),joint=.014;
 for(let dx=spacing;dx<w;dx+=spacing){const left=dx-joint/2;if(left>0&&left+joint<=w)box(x+left,y+.079,z,joint,.004,d,grout)}
 // Offset transverse joint tops by 1 mm to avoid coplanar overlap at crossings.
 for(let dz=spacing;dz<d;dz+=spacing){const front=dz-joint/2;if(front>0&&front+joint<=d)box(x,y+.078,z+front,w,.004,joint,grout)}
}
function m4Planter(x,y,z,w,d){
 // Butt the side walls into the full-width end walls to avoid overlapping corner faces.
 const t=Math.min(.10,w/3,d/3);
 for(let zz of [z,z+d-t])box(x,y,zz,w,.32,t,m4stone,.5);
 if(d>2*t)for(let xx of [x,x+w-t])box(xx,y,z+t,t,.32,d-2*t,m4stone,.5);
 // Close the planter underside with a recessed stone base, seated into the soil by 5 mm.
 box(x+t-.005*Math.min(1,t/.01),y+.002,z+t-.005*Math.min(1,t/.01),w-2*t+.01*Math.min(1,t/.01),.053,d-2*t+.01*Math.min(1,t/.01),m4stone,.5);
 // Seat the soil surface against the independently rendered planting layer.
 box(x+t,y+.05,z+t,w-2*t,.165,d-2*t,palette.soil,.8);
}
function m4Planting(x,y,z,w,d,seed){
 let R=rand(seed);const t=Math.min(.10,w/3,d/3),iw=w-2*t,id=d-2*t;
 box(x+t,y,z+t,iw,.04,id,palette.green,.65);
 const rx=Math.min(.17,iw/2),rz=Math.min(.20,id/2);
 const count=Math.max(1,Math.floor((iw-2*rx)/.27)+1);
 for(let j=0;j<count;j++){
  const xx=x+w/2+(j-(count-1)/2)*.27,zz=z+d/2;
  oval(xx,y+.11,zz,rx,.13,rz,tint(leaf,.8+R()*.65),8,4,.65);
  if(R()>.70)oval(xx,y+.225,zz,Math.min(.06,rx),.055,Math.min(.06,rz),[.75,.39,.39],6,3);
 }
}
function m4Pergola(x,y,z,w,d){
 // Detailed timber joinery and perimeter warm lighting.
 for(let xx of [x+.10,x+w-.20])for(let zz of [z+.10,z+d-.20]){
 box(xx-.035,y+.10,zz-.035,.19,.075,.19,m4dark,.2);
 for(let dx of [0,.14])for(let dz of [0,.14])tube([xx-.01+dx,y+.175,zz-.01+dz],[xx-.01+dx,y+.20,zz-.01+dz],.012,chrome,8);
 }
 for(let zz of [z+.18,z+d-.18])glow(x+.20,y+2.32,zz,w-.40,.025,.035,warm);
box(x,y,z,w,.10,d,palette.wood,.45);for(let xx of [x+.10,x+w-.20])for(let zz of [z+.10,z+d-.20])box(xx,y+.10,zz,.12,2.4,.12,palette.wood,.35);for(let i=0;i<Math.ceil(w/.25);i++){const offset=i*.25,slatWidth=Math.min(.12,w-offset);if(slatWidth>0)box(x+offset,y+2.50,z,slatWidth,.13,d,palette.wood,.35);}for(let zz of [z,z+d-.13])box(x,y+2.37,zz,w,.13,.13,palette.wood,.35)}
function m4Site(p,exc){
 const low=-p.basements*H-.60,depth=-low;
 box(-2,low-1.10,-2,W+4,1.10,D+3.1,palette.soil,1);
 if(!exc){box(-2,low,-2,W+4,depth,D+4,palette.earth,1);box(-2,0,-2,W+4,.04,D+4,palette.green,.65);return}
 box(-2,low,-2,W+4,depth,2,palette.soil,1);
 box(-2,low,0,2,depth,D+1.15,palette.soil,1);box(W,low,0,2,depth,D+1.15,palette.soil,1);
 for(let i=0;i<Math.max(1,p.basements*4);i++){let y=low+(i+.5)*depth/Math.max(1,p.basements*4);for(let x of [-1.97,W+.02])box(x,y,D+1.15,1.95,.035,.024,tint(palette.earth,.80+i%3*.13),1)}
}
function m4SitePart(t,p){
 const y=-p.basements*H,low=y-.60;
 if(t.kind==='excavation'){m4Site(p,true);return}
 if(t.kind==='retention'){
  if(t.part==='retaining-piles'){for(let x=.35;x<W;x+=.68)tube([x,low,.20],[x,0,.20],.27,palette.concrete,12);for(let z=.35;z<D;z+=.68)for(let x of [.15,W-.15])tube([x,low,z],[x,0,z],.27,palette.concrete,12);}
  else{for(let x of [-.24,W-.22])box(x,-.20,0,.46,.23,D,palette.concrete,.5);box(0,-.20,-.23,W,.23,.46,palette.concrete,.5);for(let i=0;i<p.basements;i++)for(let z of grid(.7,D-.3,5))for(let side of [-1,1]){let x=side<0?.12:W-.12,yy=low+1+i*H;beam([x,yy,z],[x+side*1.65,yy-.28,z],palette.gold,.068);box(x-.13,yy-.13,z-.13,.26,.26,.26,chrome,.15)}}
  return
 }
 if(t.kind==='foundation'){
  if(t.part==='foundation-piles'){for(let x=.6;x<W;x+=1.35)for(let z of [.6,D*.48,D-.15])tube([x,y-1.52,z],[x,y-.45,z],.24,palette.concrete,12)}
  if(t.part==='blinding-concrete')box(.08,y-.58,.08,W-.16,.13,D-.16,m4gray,.55);
  if(t.part==='foundation-slab')box(.10,y-.45,.10,W-.20,.45,D+.03,palette.concrete,.7);
  if(t.part==='starter-reinforcement')for(let x of grid(.7,W-.7,10))for(let z of grid(.7,D-.7,4)){box(x-.40,y,z-.40,.80,.08,.80,palette.concrete,.55);for(let dx of [-.13,.13])for(let dz of [-.13,.13])beam([x+dx,y+.08,z+dz],[x+dx,y+.45,z+dz],palette.steel,.020)}
 }
}
/* Model 04 reference-inspired upholstery, cushions, rugs and balcony furniture. */
function m4DetailedLiving(x,y,z,w,n,i){
 const colors=[[.76,.68,.57],[.88,.83,.74],[.60,.63,.61],[.72,.59,.47],[.83,.77,.68],[.57,.60,.66],[.78,.71,.64]];
 const c=colors[((n+i)%colors.length+colors.length)%colors.length],accent=tint(c,.83);
 box(x-.06,y-.008,z-.12,w+.12,.012,1.42,tint([.61,.53,.44],1+(((n+i)%5+5)%5-2)*.025),.35);
 // Recess the sofa feet into the rug while preserving their upper seating.
 for(let dx of [.09,w-.16])for(let dz of [.07,.57])box(x+dx,y-.002,z+dz,.065,.127,.065,m4dark);
 box(x,y+.12,z,w,.30,.70,c,.28);
 for(let j=0;j<3;j++){let a=(w-.32)/3;box(x+.16+j*a,y+.415,z+.055,a-.025,.125,.48,tint(c,1.06),.25);oval(x+.16+(j+.5)*a,y+.70,z+.57,a*.46,.22,.11,c,16,10,.22);}
 for(let dx of [.075,w-.075])oval(x+dx,y+.49,z+.35,.095,.15,.32,accent,16,10,.25);
 for(let j=0;j<2;j++)oval(x+.30+j*(w-.60),y+.69,z+.42,.15,.16,.075,j?accent:[.88,.83,.73],16,10,.22);
}
function m4FloorPart(t,p,xray){
 const y=t.n*H,bas=t.n<0,ground=t.level==='G',x=bas?0:.45,z=bas?0:.42,w=bas?W:W-.9,d=bas?D:D-.84,f=z+d,top=y+H-.22;
 const cols=grid(x+.37,x+w-.37,10),zs=grid(z+.46,f-.46,4),left=x+w*.23,right=x+w*.44,core=x+w*.66,stair=x+w*.74;
 const rooms=Array.from({length:9},(_,i)=>({x:cols[i]+.23,w:cols[i+1]-cols[i]-.46,i})),visible=rooms.filter(r=>!xray||r.i<2||r.i>=4),finished=rooms.filter(r=>!xray||r.i>=4),con=palette.concrete;
 const layer=t.kind+':'+t.part;
 if(t.kind==='structure'){
  if(t.part==='columns')for(let xx of cols)for(let zz of zs){if(xray&&xx>left&&xx<right&&zz>z+d*.35)xrayBox(xx-.22,y,zz-.22,.44,H-.22,.44);else box(xx-.22,y,zz-.22,.44,H-.22,.44,tint(con,1+(((cols.indexOf(xx)*3+zs.indexOf(zz)*2+((t.n%5)+5)%5)%5)-2)*.012),.45)}
  if(t.part==='beams'){for(let zz of zs){if(xray){box(x,top-.24,zz-.14,left-x,.24,.28,con,.45);xrayBox(left,top-.24,zz-.14,right-left,.24,.28);box(right,top-.24,zz-.14,x+w-right,.24,.28,con,.45)}else box(x,top-.24,zz-.14,w,.24,.28,con,.45)}for(let xx of cols){if(xray&&xx>left&&xx<right)xrayBox(xx-.14,top-.24,z,.28,.24,d);else box(xx-.14,top-.24,z,.28,.24,d,con,.45)}}
  if(t.part==='floor-slab'){if(xray){box(x-.08,top,z-.08,left-x+.08,.22,d+.16,con,.6);xrayBox(left,top,z-.08,right-left,.22,d+.16);box(right,top,z-.08,x+w-right+.08,.22,d+.16,con,.6)}else box(x-.08,top,z-.08,w+.16,.22,d+.16,con,.6);if(!bas&&!ground)for(const r of finished.filter(r=>r.i>=4&&r.i!==6&&r.i!==7))box(r.x,top,f,r.w,.22,.74,con,.5)}
  return
 }
 // Substrate, coatings and wall finishes are actual thin successive shells.
 if(t.kind==='masonry'){if(t.part==='external-walls'){for(const r of visible){box(r.x,y+.12,z+.14,r.w,H-.52,.19,palette.brick,.62);if(!bas&&!ground&&(!xray||r.i<2)){box(r.x,y+.12,f-.24,r.w,.58,.18,palette.brick,.6);box(r.x,y+H-.60,f-.24,r.w,.33,.18,palette.brick,.6);box(r.x,y+.70,f-.24,.34,H-1.30,.18,palette.brick,.6)}}}else for(const r of visible.filter(r=>r.i>0))box(r.x,y+.12,z+.35,.16,H-.52,d*.53,palette.brick,.6);return}
 if(t.kind==='rough'||t.kind==='gypsum'||t.kind==='paint'){const k=t.kind==='rough'?0:t.kind==='gypsum'?1:2,c=k===0?palette.plaster:k===1?palette.white:m4ivory,off=.003+k*.011;for(const r of visible){box(r.x,y+.13,z+.333+off-(k===0?.008:.003),r.w,H-.55,k===0?.018:.013,c,.42);if(r.i>0)box(r.x+.162+off-(k===0?.007:.003),y+.13,z+.35,k===0?.017:.013,H-.55,d*.53,c,.32);if(!bas&&!ground&&(!xray||r.i<2)){box(r.x,y+.13,f-.251-off,r.w,.56,k===0?.016:.013,c,.3);box(r.x,y+H-.59,f-.251-off,r.w,.32,k===0?.016:.013,c,.3)}}return}
 if(t.kind==='frames'){if(t.part==='window-frames'){for(const r of visible){const xx=r.x+.10,ww=r.w-.20,zz=f-.16;for(let dx of [0,ww*.5,ww])box(xx+dx,y+.75,zz,.055,H-1.02,.08,m4dark,.15);for(let yy of [y+.75,y+H-.27])box(xx,yy,zz,ww,.06,.08,m4dark)}}else for(const r of visible){const xx=r.x+.35,zz=z+.55;for(let dx of [0,.9])box(xx+dx,y+.14,zz,.065,2.15,.10,m4dark,.2);box(xx,y+2.23,zz,.96,.06,.10,m4dark,.2)}return}
 if(t.kind==='foam'){for(const r of rooms)box(r.x,y+.025,z+.21,r.w,.06,d-.42,[.75,.74,.68],.5);return}
 if(t.kind==='ceramic'){for(const r of rooms)m4Paving(r.x,y+.086,z+.23,r.w,d-.46,[.72,.69,.65],.85);return}
 if(t.kind==='mech'){const px=x+w*.28,zz=f-.34;
  if(t.part==='equipment'){box(px-.64,y+.85,zz-.30,.48,.63,.30,palette.steel,.3);/* Recessed-looking dark grille backing, behind the existing raised slats and perimeter. */box(px-.610,y+.900,zz-.005,.415,.450,.012,m4dark,.08);/* Raised steel-grey louvers contrast with the recessed dark backing. */for(let i=0;i<5;i++)box(px-.604,y+.912+i*.10,zz-.010,.403,.026,.023,m4gray,.15);/* Raised grille perimeter, seated into the equipment casing. */for(const dx of [-.625,-.205])box(px+dx,y+.885,zz-.005,.025,.48,.022,m4gray,.2);for(const dy of [.885,1.34])box(px-.604,y+dy,zz-.005,.403,.025,.022,m4gray,.2);/* Four grille-frame fastener heads, embedded in the vertical rails. */for(const dx of [-.6125,-.1925])for(const dy of [.8975,1.3525])tube([px+dx,y+dy,zz+.012],[px+dx,y+dy,zz+.020],.006,m4dark,8);if(bas){tube([W-3.15,y+.18,D-2.0],[W-3.15,y+2.18,D-2.0],.57,palette.red,18);oval(W-3.15,y+2.175,D-2.0,.57,.175,.57,palette.red,18,6);for(let i=0;i<3;i++){const xx=W-2.1+i*.36;pipeRun(xx,y+.15,D-2.0,.95,palette.red,.068);tube([xx-.15,y+.42,D-2.0],[xx+.15,y+.42,D-2.0],.15,palette.red,12);tube([xx,y+.42,D-1.91],[xx,y+.42,D-1.78],.105,palette.steel,16);tube([xx,y+.42,D-1.79],[xx,y+.42,D-1.74],.075,m4dark,12)}}}
  else {const i=t.part==='cold-water-pipes'?0:t.part==='hot-water-pipes'?1:2,col=i===0?palette.blue:i===1?palette.red:[.36,.40,.43],xx=px+i*.28,rr=i===2?.095:.075;pipeRun(xx,y,zz,H,col,rr);for(const h of [.30,H-.30])tube([xx,y+h-.035,zz],[xx,y+h+.035,zz],rr*1.35,palette.steel,12);for(const h of [H*.35,H*.65]){tube([xx,y+h-.025,zz],[xx,y+h+.025,zz],rr*1.22,palette.steel,12);box(xx-rr*.45,y+h-.025,zz+rr*.95,rr*.9,.05,.12,palette.steel,.2);}beam([xx,y+H-.57-i*.12,zz],[xx,y+H-.57-i*.12,z+1.05],col,rr);beam([xx,y+H-.57-i*.12,z+1.05],[x+w-.65,y+H-.57-i*.12,z+1.05],col,rr*.8);const junctionY=y+H-.57-i*.12;for(const u of [xx,x+w*.49,x+w*.89])tube([u-.055,junctionY,z+1.05],[u+.055,junctionY,z+1.05],rr*1.22,palette.steel,12);for(let u of [x+w*.49,x+w*.89])beam([u,y+H-.57-i*.12,z+1.05],[u,y+.42,z+1.05],col,rr*.65)}
  return
 }
 if(t.kind==='elec'){let xx=x+w*.39,zz=f-.30;if(t.part==='conduits-and-trays'){for(let j=0;j<2;j++)pipeRun(xx+j*.13,y,zz,H,palette.gold,.042);box(xx-.16,y+H-.44,zz-.10,.67,.045,.30,palette.gold,.2);for(let j=0;j<5;j++)box(xx-.14+j*.13,y+H-.40,zz-.10,.025,.04,.30,palette.gold);beam([xx,y+H-.43,zz],[x+w-.5,y+H-.43,zz],palette.gold,.042)}if(t.part==='distribution-panels'){for(let j=0;j<4;j++)box(xx+.29+j*.075,y+1.03,zz-.005,.035,.035,.018,j===0?[.25,.78,.34]:m4dark,.1);box(xx+.23,y+.85,zz-.20,.42,.64,.20,palette.steel,.2);box(xx+.28,y+1.31,zz-.005,.14,.08,.02,m4dark)}if(t.part==='light-fixtures'){for(const r of rooms){glow(r.x+r.w*.5-.38,y+H-.49,f-1.45,.76,.035,.09,warm);glow(r.x+r.w*.5-.10,y+H-.47,z+d*.48,.20,.035,.20,warm)}}return}
 if(t.kind==='tiles'){for(const r of finished.filter(r=>r.i%2===0))for(let a=0;a<5;a++)for(let b=0;b<6;b++)box(r.x+.2+a*.25,y+.16+b*.25,z+.38,.24,.24,.027,tint([.70,.79,.78],1+(((a*7+b*11+r.i*3+((t.n%5)+5)%5)%5)-2)*.018),.15);return}
 if(t.kind==='knauf'){for(const r of finished){if(t.part==='ceiling-framing'){for(let zz=z+.5;zz<f-2;zz+=.75)box(r.x,y+H-.42,zz,r.w,.055,.045,palette.steel,.15);for(let xx=r.x;xx<r.x+r.w;xx+=.6)box(xx,y+H-.42,z+.5,.045,.055,d-2.5,palette.steel,.15)}else box(r.x,y+H-.46,z+.5,r.w,.05,d-2.5,palette.white,.2)}return}
 if(t.kind==='stone'){for(const r of finished){const tone=(r.i*3+((t.n%5)+5)%5)%5;box(r.x,y+.178,f-1.18,r.w,.035,.94,tint(m4stone,1+(tone-2)*.02),.45)}return}
 if(t.kind==='stairs'){const xx=stair,ww=w*.085,zz=f+.05,rise=(H-.15)/14,run=(ww-.10)/14;for(let i=0;i<14;i++){const k=t.n%2===0?i:13-i,sx=xx+k*run,yy=y+.1+i*rise;if(t.part==='stair-flights')box(sx,yy,zz,run+.04,rise+.07,1.10,con,.5);else{box(sx,yy+rise+.065,zz,run+.04,.040,1.11,m4stone,.4);if(i%2===0){box(sx,yy+.15,zz+1.12,.036,.75,.036,m4dark);if(i<12){let nx=xx+(t.n%2===0?k+2:k-2)*run;beam([sx,yy+.9,zz+1.12],[nx,yy+2*rise+.9,zz+1.12],m4dark,.024)}}}}return}
 if(t.kind==='lift'){const xx=core,ww=w*.058,zz=f+.13;if(t.part==='shaft-framing'){for(let dx of [0,ww])for(let dz of [0,1.13])box(xx+dx,y,zz+dz,.09,H,.09,m4dark);for(let yy of [y+.10,y+H-.14])box(xx,yy,zz,ww+.09,.12,1.22,palette.steel,.2)}else if(t.part==='glass-and-doors'){glazing(xx+.09,y+.20,zz+1.22,ww-.09,H-.39,.025,[.18,.49,.69]);glazing(xx+.02,y+.20,zz+.12,.025,H-.39,1.10,[.18,.49,.69]);for(let dx of [.33,.66])box(xx+ww*dx,y+.20,zz+1.25,.035,H-.39,.035,m4dark)}else{box(xx+.17,y+.12,zz+.15,ww-.30,.10,.92,chrome,.15);glow(xx+.15,y+H-.19,zz+1.26,ww-.25,.038,.045,[.22,.81,1]);glow(xx+.15,y+.15,zz+1.26,ww-.25,.038,.045,[.22,.81,1])}return}
 if(t.kind==='parking'){if(t.part==='parking-floor')box(.1,y+.17,.1,W-.2,.035,D-.2,[.29,.31,.32],.55);if(t.part==='parking-markings'){for(let xx=1;xx<W-1;xx+=2.6){box(xx,y+.202,.6,.045,.012,4,palette.gold);box(xx,y+.202,D-4.65,.045,.012,4,palette.gold)}}if(t.part==='column-guards')for(let xx of cols)for(let zz of zs){/* Column guards and stripes seat 5 mm into the parking finish. */box(xx-.225,y+.200,zz-.225,.45,.17,.45,palette.gold);for(let j=0;j<3;j++)box(xx-.20+j*.14,y+.200,zz+.222,.04,.17,.023,m4dark)}if(t.part==='vehicles')for(let i=0;i<5&&2.4+i*5.6+.875<=W-.1;i++)car(2.4+i*5.6,y+.21,D-2.0,[[.72,.75,.78],[.16,.19,.22],[.55,.58,.61],[.36,.40,.45],[.8,.78,.72]][i],.225);if(t.part==='service-equipment'){for(let i=0;i<3;i++){const cx=W-2.4+i*.48,cz=D-3.0;/* Recessed cabinet plinth: seats into parking finish and cabinet body. */box(cx+.025,y+.200,cz+.025,.37,.045,.39,m4dark,.25);box(cx,y+.240,cz,.42,1.51,.44,palette.steel,.3);box(cx+.035,y+.48,cz+.437,.35,1.20,.023,m4gray,.2);box(cx+.30,y+1.04,cz+.457,.025,.13,.023,m4dark,.2);/* Two recessed hinge blocks bridge the cabinet body and left door edge. */for(const hy of [.65,1.43])box(cx+.020,y+hy,cz+.437,.025,.065,.028,m4dark,.2);/* Cabinet identification plate, seated into the upper door face. */box(cx+.065,y+1.52,cz+.457,.12,.045,.008,palette.steel,.3);/* Round dark fastener heads seated into the identification plate. */for(const dx of [.081,.169])tube([cx+dx,y+1.542,cz+.462],[cx+dx,y+1.542,cz+.468],.006,m4dark,8);/* Lower cabinet ventilation grille: seated on the body, below the door. */for(let slot=0;slot<3;slot++){const gy=y+.306+slot*.045;box(cx+.075,gy,cz+.437,.27,.018,.010,m4dark,.15);box(cx+.080,gy+.010,cz+.444,.26,.006,.007,palette.steel,.3)}}}return}
 if(t.kind==='facade'){if(t.part==='cladding-panels'){envelopeBay(y,x,z-.18,w,d,'rear',true,false,m4stone);envelopeBay(y,x+w,z,w,d,'side',true,false,m4stone);
  // Fine stone joints and dark recessed facade strips.
  for(const r of rooms.filter(r=>!xray||r.i<2)){let zz=f+.24+(r.i===0?.35:0),xx=r.x-.12,ww=r.w+.24;
  for(let dx=.48;dx<ww-.1;dx+=.48)for(let yy of [y+.04,y+H-.52])box(xx+dx,yy+.015,zz+.228,.012,.43,.013,m4gray,.1);
  for(let dx of [.31,ww-.35])box(xx+dx,y+.52,zz-.025,.035,H-1.08,.22,m4dark,.15);
  }

  for(const r of rooms.filter(r=>!xray||r.i<2)){const zz=f+.24+(r.i===0?.35:0),xx=r.x-.12,ww=r.w+.24;for(let yy of [y+.04,y+H-.52])box(xx,yy,zz,ww,.47,.23,m4stone,.55);for(let dx of [0,ww-.29])box(xx+dx,y+.50,zz,.29,H-1.03,.23,m4stone,.55);for(let j=1;j<4;j++)box(xx,y+j*H/4,zz+.228,.29,.012,.020,m4gray)}
  for(const r of finished.filter(r=>r.i>=4&&r.i!==6&&r.i!==7)){box(r.x,top-.05,f+.02,r.w,.27,.76,m4stone,.55);box(r.x,y+.04,f-.10,.20,H-.32,.23,m4stone,.5)}
  for(let j=0;j<5;j++){let zz=z+.3+j*(d-.6)/5,dd=(d-.6)/5;box(x-.23,y+.02,zz,.20,H-.04,.24,m4stone,.5);for(let yy of [y+.02,y+H-.48])box(x-.23,yy,zz+.25,.20,.44,dd-.25,m4stone,.5)}
 }else if(!ground){for(const r of finished.filter(r=>r.i>=4&&r.i!==6&&r.i!==7))rail(r.x+.04,y+.22,f+.67,r.w-.08,m4dark)}else{box(x+w*.78,y+H-.57,f-.05,w*.20,.22,1.20,m4dark,.2);glow(x+w*.79,y+H-.61,f+.83,w*.18,.025,.07,warm)}return}
 if(t.kind==='doors'){if(t.part==='window-glazing'){if(!bas){envelopeBay(y,x,z-.18,w,d,'rear',false,true);envelopeBay(y,x+w,z,w,d,'side',false,true);}for(const r of visible){const zz=f-.14;if(!xray||r.i<2||ground)glazing(r.x+.16,y+.81,zz,r.w-.32,H-1.12,.022,P.glass)}if(!bas)for(let j=0;j<5;j++){let zz=z+.3+j*(d-.6)/5,dd=(d-.6)/5;glazing(x-.24,y+.49,zz+.25,.023,H-1.0,dd-.27,P.glass)}}else for(const r of visible){box(r.x+.42,y+.17,z+.57,.82,2.03,.065,tint(palette.wood,1+(((r.i+3*t.n)%5+5)%5-2)*.025),.3);box(r.x+1.13,y+1.11,z+.630,.04,.06,.055,chrome,.1)}return}
 if(t.kind==='decor'){for(const r of finished.filter(r=>r.i>=4&&r.i!==6&&r.i!==7)){if(t.part==='seating-and-tables'){m4DetailedLiving(r.x+.18,y+.19,f-1.55,Math.min(r.w-.36,2.1),t.n,r.i);box(r.x+.60,y+.42,f-.54,.90,.07,.45,tint(palette.wood,1+((((t.n+r.i*2)%5+5)%5)-2)*.02),.3);for(let dx of [.64,1.42])for(let dz of [f-.50,f-.15])box(r.x+dx,y+.19,dz,.04,.235,.04,m4dark)}if(t.part==='beds-and-cabinets'){/* Recessed bed supports bridge the finish floor and timber base. */for(const dx of [.43,1.61])for(const dz of [2.08,3.76])box(r.x+dx,y+.185,z+dz,.06,.12,.06,m4dark,.2);box(r.x+.35,y+.30,z+2,1.40,.32,1.90,tint(palette.wood,1+((((t.n+r.i*2)%5+5)%5)-2)*.02),.3);box(r.x+.38,y+.615,z+2.03,1.34,.145,1.84,fabric,.2);for(let j of [0,1])box(r.x+.42+j*.65,y+.755,z+2.08,.59,.125,.36,palette.white,.2);box(r.x+r.w-.65,y+.19,z+1.0,.50,2.0,.85,tint(palette.wood,1+((((t.n+r.i*2)%5+5)%5)-2)*.02),.3)}if(t.part==='plants-and-accessories'){box(r.x+r.w-.50,y+.19,f-1.2,.35,.40,.35,m4stone,.45);tree(r.x+r.w-.325,y+.57,f-1.025,.38,r.i+t.n*19);box(r.x+.25,y+1.45,z+.39,.65,.42,.04,[.48,.57,.62],.2)}}return}
}
function m4Landscape(t,p,levels){
 const roof=t.kind==='roof',y=roof?(levels.at(-1).n+1)*H:.025,x=roof?.65:-1.55,z=roof?.65:D+.12,w=roof?W-1.3:W+3.1,d=roof?D-1.3:1.55,part=t.part,boxes=[];
 for(let i=0;i<Math.floor(w/2.7);i++)boxes.push({x:x+.27+i*2.7,z:z+.14,w:1.8,d:roof?.85:.78,i});
 if(roof){for(let i=0;i<Math.floor(w/3);i++)boxes.push({x:x+.3+i*3,z:z+d-1.35,w:2.1,d:.85,i:i+30})}
 if(part==='waterproofing')box(x,y,z,w,.025,d,[.20,.26,.29],.65);
 if(part==='paving'||part==='stone-paving')m4Paving(x,y+(roof?.026:0),z,w,d,m4stone,.70);
 if(part==='planter-boxes')for(const b of boxes)m4Planter(b.x,y+.11,b.z,b.w,b.d);
 if(part==='vegetation')for(const b of boxes){const t=Math.min(.10,b.w/3,b.d/3),iw=b.w-2*t,id=b.d-2*t,rx=Math.min(.12,iw/14),rz=Math.min(.11,id/6),fx=Math.min(.045,rx),fz=Math.min(.045,rz);for(let j=0;j<7;j++){const xx=b.x+t+iw*(j+.5)/7;for(let k=0;k<3;k++){const zz=b.z+t+id*(k+.5)/3;oval(xx,y+.37+(j%3)*.035,zz,rx,.15,rz,tint(leaf,.75+((j+k)%5)*.13),10,6,.45);if((j+k+b.i)%5===0)oval(xx,y+.52,zz,fx,.045,fz,[.91,.73,.36],8,5,.2)}}m4Planting(b.x,y+.32,b.z,b.w,b.d,b.i+17);if(b.i%2===0)tree(b.x+b.w*.5,y+.35,b.z+b.d*.5,Math.min(roof?.72:.90,iw/(2*.77),id/(2*.74)),b.i+23)}
 if(part==='lighting')for(const b of boxes){for(let dx of [.18,b.w-.18]){box(b.x+dx-.055,y+.09,b.z+b.d+.12,.11,.045,.11,m4dark,.2);glow(b.x+dx-.035,y+.134,b.z+b.d+.14,.07,.014,.07,warm)}lamp(b.x+b.w+.12,y+.10,b.z+.21);glow(b.x+.15,y+.12,b.z+b.d+.05,b.w-.3,.025,.035,warm)}
 if(part==='furniture'){for(let i=0;i<3;i++)bench(x+w*(.23+i*.23),y+.11,z+(roof?d*.57:.90));if(roof){for(let i=0;i<2;i++){let xx=x+w*(.28+i*.43),zz=z+d*.42;sofa(xx+.3,y+.21,zz+.3,1.9);box(xx+.5,y+.43,zz+1.2,.9,.07,.50,palette.wood,.3)}}}
 if(part==='pergolas-and-timber')for(let i=0;i<2;i++)m4Pergola(x+w*(.24+i*.44),y+.11,z+d*.35,3.8,2.7);
 if(part==='stair-equipment-room'){box(x+w*.57,y+.11,z+d*.18,3.0,2.65,2.45,m4stone,.48);box(x+w*.57+.12,y+.22,z+d*.18-.035,.86,2.10,.045,m4dark);for(let j=0;j<8;j++)box(x+w*.57+1.1,y+.34+j*.24,z+d*.18-.045,1.55,.07,.055,m4dark,.2)}
 if(part==='roof-equipment'){for(let i=0;i<3;i++){const equipmentY=y+.04;let xx=x+w*.68+i*1.15,zz=z+d*.23;box(xx,equipmentY+.13,zz,.91,1.32,1.10,palette.steel,.3);/* Roof condenser front grille: steel-grey louvers over a dark recessed-looking panel. */box(xx+.065,equipmentY+.25,zz-.010,.78,.86,.015,m4dark,.08);for(let j=0;j<7;j++)box(xx+.071,equipmentY+.2675+j*.13,zz-.023,.768,.045,.028,m4gray,.15);/* Perimeter rails seat 5 mm into casing and overlap corners by 4 mm. */for(const dx of [.04,.835])box(xx+dx,equipmentY+.225,zz-.020,.035,.91,.025,m4gray,.15);for(const dy of [.225,1.10])box(xx+.071,equipmentY+dy,zz-.020,.768,.035,.025,m4gray,.15);box(xx+.05,equipmentY+.075,zz+.05,.81,.060,1.0,m4dark,.2);/* Dark side grille backing, seated into casing behind raised louvers. */box(xx+.905,equipmentY+.28,zz+.105,.010,.92,.89,m4dark,.08);for(let k=0;k<8;k++)box(xx+.905,equipmentY+.3025+k*.12,zz+.111,.025,.035,.878,m4gray,.15);/* Side grille perimeter: rails overlap backing edges and seat 5 mm into casing. */for(const dz of [.09,.985])box(xx+.905,equipmentY+.265,zz+dz,.025,.95,.025,m4gray,.15);for(const dy of [.265,1.19])box(xx+.905,equipmentY+dy,zz+.111,.025,.025,.878,m4gray,.15);/* Seat support rails 5 mm into nominal roof paving and 10 mm into equipment base. */for(const dz of [.12,.88])box(xx-.035,y+.101,zz+dz,.98,.024,.10,palette.steel,.25);tube([xx+.455,equipmentY+1.445,zz+.55],[xx+.455,equipmentY+1.500,zz+.55],.34,m4dark,24);for(let k=0;k<8;k++){const angle=k*Math.PI/4;beam([xx+.455+Math.cos(angle)*.065,equipmentY+1.505,zz+.55+Math.sin(angle)*.065],[xx+.455+Math.cos(angle)*.32,equipmentY+1.505,zz+.55+Math.sin(angle)*.32],palette.steel,.025)}tube([xx+.455,equipmentY+1.485,zz+.55],[xx+.455,equipmentY+1.53,zz+.55],.085,palette.steel,24)}}
 if(part==='parapets'){const thickness=Math.min(.13,w/3,d/3);for(let zz of [z,z+d-thickness])box(x,y+.11,zz,w,.48,thickness,m4stone,.5);for(let xx of [x,x+w-thickness])box(xx,y+.11,z+thickness,thickness,.48,d-2*thickness,m4stone,.5)}
}
function buildLayered(s){
 const p=s.p,ls=s.levels||window.VERTEXLayered.levels(p),seq=window.VERTEXLayered.sequence(p),active=new Set(s.layerIds||[]),exc=active.has('m4:excavation:excavated-soil');
 if(s.xray&&!p.siteContext?.hideTerrain&&p.siteContext?.soilXray===false&&p.siteContext?.roadXray===false&&!exc&&!s.previewMode)captureLayer('m4:site:existing-ground',()=>m4Site(p,false));
 for(const t of seq){if(!active.has(t.id))continue;if(!s.xray&&(t.n!==null?t.n<0:!['roof','yard'].includes(t.kind)))continue;captureLayer(t.id,()=>{if(t.n!==null)m4FloorPart(t,p,s.xray);else if(t.kind==='roof'||t.kind==='yard')m4Landscape(t,p,ls);else m4SitePart(t,p)})}
 // Ghost geometry is intentionally omitted: every visible part represents its own layer.
 return [geometry,ghostGeometry,glassGeometry];
}

function surroundings(p,xray){
 const depth=p.basements*H+1.65,soilX=(p.siteContext?.soilXray!==false),roadX=(p.siteContext?.roadXray!==false);const soilBox=(...args)=>{if(p.siteContext?.hideTerrain)return;if(soilX){const [x,y,z,w,h,d]=args;xrayBox(x,y,z,w,h,d)}else box(...args)};
 if(!xray){soilBox(-16,-depth,-16,W+32,depth-.08,D+32,[.48,.31,.20],1);if(!p.siteContext?.hideTerrain&&!soilX&&!roadX)box(-16,-.08,-16,W+32,.075,D+32,[.32,.34,.35],.65);}
 else {soilBox(-16,-depth,-16,W+32,1,D+32,[.48,.31,.20],1);soilBox(-16,-depth+1,-16,W+32,depth-1.08,16,[.48,.31,.20],1);for(const xx of [-16,W])soilBox(xx,-depth+1,0,16,depth-1.08,D+16,[.48,.31,.20],1);soilBox(0,-depth+1,D,W,depth-1.08,16,[.48,.31,.20],1);}
 const surface=[.32,.34,.35];if(!soilX&&!roadX){for(const xx of [-16,W])box(xx,-.08,-16,16,.075,D+32,surface,.65);for(const zz of [-16,D])box(0,-.08,zz,W,.075,16,surface,.65);
 } const road=[.19,.22,.25],paving=[.57,.58,.59],land=[.32,.34,.35],mark=[.88,.85,.67];
 for(const side of ['front','rear','left','right']){const horizontal=side==='front'||side==='rear',positive=side==='front'||side==='right',edge=horizontal?D:W,len=horizontal?W:D;
 const roadBox=(x,y,z,w,h,d,c)=>roadX?glazing(x,y,z,w,h,d,[.16,.65,.94]):box(x,y,z,w,h,d,c,.55);const put=(u,y,v,l,h,d,c)=>horizontal?roadBox(u,y,positive?edge+v:-v-d,l,h,d,c):roadBox(positive?edge+v:-v-d,y,u,d,h,l,c);
 const street=p.siteContext?.roads?.[side]??side==='front',neighbor=p.siteContext?.neighbors?.[side]&&!street;
 
 if(street&&!p.siteContext?.hideTerrain){put(-16,-.08,0,len+32,.10,1.8,paving);put(-16,-.025,1.8,len+32,.04,6,road);put(-16,-.08,7.8,len+32,.10,1.8,paving);for(let u=-15;u<len+15;u+=3)put(u,.018,4.76,1.4,.015,.08,mark);}
 if(neighbor){const depth=9,l=len,x=horizontal?0:(positive?W:-depth),z=horizontal?(positive?D:-depth):0;const height=Math.max(1,Math.min(100,Number(p.siteContext?.neighborHeights?.[side])||9));if(p.siteContext?.neighborMode==='xray')xrayBox(x,0,z,horizontal?l:depth,height,horizontal?depth:l);else box(x,0,z,horizontal?l:depth,height,horizontal?depth:l,[.58,.61,.65],.55);}
 }
}
function build(s){if(s.p.siteContext?.hideTerrain||s.p.siteContext?.soilXray!==false||s.p.siteContext?.roadXray!==false)s={...s,xray:true};configure(s.p);geometry=[];ghostGeometry=[];glassGeometry=[];layerRanges=[];target=geometry;if(s.p.modelProfile==='layered'){captureLayer('context:surroundings',()=>surroundings(s.p,s.xray));return buildLayered(s)}surroundings(s.p,s.xray);if(s.xray){site(s.p,s.exc,s.ret);if(s.found)foundation(s.p);}for(const l of s.shown)if(s.xray||l.n>=0)floor(l,s.p,s.trade,s.xray);if(s.trade.yard)yard(.02);if(s.trade.roof&&s.shown.length){const y=(s.shown.at(-1).n+1)*H;if(s.p.modelProfile==='terrace'&&s.shown.at(-1).n>=0)terraceRoof(y);else yard(y,true)}if(s.ghost&&s.exc){target=ghostGeometry;for(const l of s.levels.slice(s.shown.length))if(s.xray||l.n>=0)floor(l,s.p,{},true,true);target=geometry}return [geometry,ghostGeometry,glassGeometry]}
/* Labels are anchored in world coordinates, projected each frame. No edge pins. */
function labelAnchors(s,p){
 const W=p.width,D=p.depth,H=p.height,t=s.trade||{},levels=(s.shown||[]).map(l=>({...l,n:l.id.startsWith('B')?-Number(l.id.slice(1)):l.n})),above=levels.filter(l=>l.n>=0),mid=above[Math.floor(above.length*.55)]||levels.at(-1),upper=above.at(-1),y=mid?(mid.n+.55)*H:0,top=upper?(upper.n+1)*H:0,low=-s.p.basements*H,items=[];
 if(s.labels)for(const l of levels.filter(l=>s.xray||s.p.siteContext?.hideTerrain||s.p.siteContext?.soilXray!==false||s.p.siteContext?.roadXray!==false||l.n>=0))items.push({text:s.recordLabels?.[l.id]?.text||l.id,pos:[W+.22,(l.n+.46)*H,D+.10],color:s.recordLabels?.[l.id]?.approved?'#65d5a5':'#a9c8dd',kind:'level'});
 if(!s.callouts)return items;
 const push=(text,on,pos,color)=>{if(on)items.push({text,pos,color,kind:'system'})};
 push('Excavation',s.xray&&s.exc,[-.65,low*.45-.15,D+.35],'#dba36a');
 push('Retention',s.xray&&s.ret,[-.2,low*.67-.05,D-.25],'#dba36a');
 push('Foundation',s.xray&&s.found,[W*.25,low-.35,D+.12],'#b4a1ea');
 push('Structure',levels.length>0,[W*.40,y,D+.13],'#69d5ff');
 push('Facade',t.facade&&above.length,[W*.10,y+H*.5,D+.50],'#b9d4e7');
 push('Mechanical',t.mech&&above.length,[W*.30,top-H*.52,D-.38],'#64c8f2');
 push('Electrical',t.elec&&above.length,[W*.39,y-H*.60,D+.22],'#f4cf67');
 push('Finishes',t.paint&&above.length,[W*.86,top-H*.55,D-.85],'#dfb6f4');
 push('Interiors',t.decor&&above.length,[W*.89,y-H*.55,D-.65],'#d1c6a9');
 push('Elevator',t.lift&&above.length,[W*(s.p.modelProfile==='terrace'?.52:.67),y+H*.45,D+.85],'#8edbff');
 push('Roof garden',t.roof&&above.length,[W*.57,top+.65,D*.55],'#94ce93');
 push('Landscaping',t.yard,[W*.78,.35,D+1.1],'#94ce93');
 return items;
}
function projectedLabels(s,p,project,w,h){
 const result=[],occupied=[];
 for(const a of labelAnchors(s,p)){
  const [px,py]=project(a.pos);if(!Number.isFinite(px)||!Number.isFinite(py))continue;
  // Keep visible floor labels inside the viewport, including basement levels in locked elevation views.
  const bw=a.kind==='level'?Math.max(26,a.text.length*5.6+12):Math.max(46,a.text.length*5.9+13),bh=a.kind==='level'?16:20,x=a.kind==='level'?Math.max(3,Math.min(w-bw-3,px+5)):px-bw/2,y=a.kind==='level'?Math.max(60,Math.min(h-bh-4,py-bh/2)):py-bh/2;
  if(x<3||x+bw>w-3||y<60||y+bh>h-3)continue;
  if(a.kind!=='level'&&occupied.some(b=>x<b.x+b.w+3&&x+bw+3>b.x&&y<b.y+b.h+3&&y+bh+3>b.y))continue;
  const b={...a,x,y,w:bw,h:bh};occupied.push(b);result.push(b);
 }
 return result;
}

function shader(type,src){let a=gl.createShader(type);gl.shaderSource(a,src);gl.compileShader(a);if(!gl.getShaderParameter(a,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(a));return a}
function init(host,old){canvas=document.createElement('canvas');canvas.id='webglModel';canvas.setAttribute('aria-label','Rotatable 3D construction model');gl=canvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true});if(!gl)throw Error('WebGL unavailable');
 const vs='attribute vec3 p,n,c;attribute float g;uniform vec3 center,right,up,eye;uniform vec2 size,offset;varying vec3 col,world,norm;varying float grain;void main(){vec3 v=p-center;gl_Position=vec4(dot(v,right)/size.x+offset.x,dot(v,up)/size.y+offset.y,-dot(v,eye)/250.0,1.0);col=c;norm=n;world=p;grain=g;}';
 const precision=gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT).precision?'highp':'mediump';
 const fs='precision '+precision+' float;varying vec3 col,world,norm;varying float grain;uniform float alpha,shadowOn,interiorOn;uniform vec3 lightCenter,lightRight,lightUp,lightEye,building;uniform vec2 lightSize;uniform sampler2D shadowMap;uniform float shadowTexel;float hash(vec3 v){return fract(sin(dot(v,vec3(12.9898,78.233,39.425)))*4375.85);}float visibility(vec3 N){if(shadowOn<.5)return 1.0;vec3 v=world-lightCenter;vec2 uv=vec2(dot(v,lightRight)/lightSize.x,dot(v,lightUp)/lightSize.y)*.5+.5;float dep=-dot(v,lightEye)/500.0+.5;if(uv.x<0.002||uv.x>0.998||uv.y<0.002||uv.y>0.998)return 1.0;float bias=.0009+.0014*(1.0-max(0.0,dot(N,lightEye)));float lit=0.0;for(int a=-1;a<=1;a++){for(int b=-1;b<=1;b++){vec4 t=texture2D(shadowMap,uv+vec2(float(a),float(b))*shadowTexel);float d=t.r+t.g/255.0;lit+=step(dep-bias,d);}}return lit/9.0;}void main(){vec3 N=normalize(norm);float sun=max(0.0,dot(N,normalize(vec3(-.48,.84,.64))));float fill=max(0.0,dot(N,normalize(vec3(.6,.4,-.5))));float shade=visibility(N);float light=.38+.55*sun*mix(.24,1.0,shade)+.15*fill+.08*max(N.y,0.0);float noise=(hash(floor(world*45.0))-.5)*.11+(hash(floor(world*5.0))-.5)*.10;vec3 color=col*light+noise*max(grain,0.0);if(interiorOn>.5&&world.y>=0.0&&world.x>building.x*.49&&world.z>building.y*.52&&world.z<building.y){float dy=abs(mod(world.y,building.z)-(building.z-.42));float dz=abs(world.z-(building.y-1.6));float warmLight=.17/(1.0+.48*dy*dy+.26*dz*dz);color+=warmLight*vec3(1.0,.62,.27)*col;}if(grain<0.0)color=col*1.18;if(alpha<.99)color=mix(color,col,.45);gl_FragColor=vec4(clamp(color,0.0,1.0),alpha);}';
 program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 solidBuffer=gl.createBuffer();ghostBuffer=gl.createBuffer();glassBuffer=gl.createBuffer();try{initShadow(precision)}catch(e){shadow=null;gl.bindFramebuffer(gl.FRAMEBUFFER,null);console.warn('Optional shadow pass unavailable',e)}host.insertBefore(canvas,old.nextSibling);let drag=null;
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,az,el];canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(!drag)return;az=drag[2]-(e.clientX-drag[0])*.008;el=Math.max(.12,Math.min(1.15,drag[3]+(e.clientY-drag[1])*.006));if(last)render(last)};
 canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
 canvas.addEventListener('wheel',e=>{e.preventDefault();if(e.deltaY!==0)document.getElementById((e.deltaY>0)!==Boolean(window.vertexReverseZoom)?'plus':'minus')?.click()},{passive:false});
 canvas.ondblclick=()=>{az=-.38;el=.32;document.getElementById('fit')?.click()};
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;canvas.style.display='none';old.style.display='';document.getElementById('render3d')?.click()});
}

function initShadow(precision){
 const n=Math.min(1536,gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));if(n<512)return;
 const sp=gl.createProgram();
 gl.attachShader(sp,shader(gl.VERTEX_SHADER,'attribute vec3 p;uniform vec3 center,right,up,eye;uniform vec2 size;void main(){vec3 v=p-center;gl_Position=vec4(dot(v,right)/size.x,dot(v,up)/size.y,-dot(v,eye)/250.0,1.0);}'));
 gl.attachShader(sp,shader(gl.FRAGMENT_SHADER,'precision '+precision+' float;void main(){float d=clamp(gl_FragCoord.z,0.0,.99999);float h=floor(d*255.0)/255.0;float l=fract(d*255.0);gl_FragColor=vec4(h,l,0.0,1.0);}'));
 gl.linkProgram(sp);if(!gl.getProgramParameter(sp,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(sp));
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
 const rb=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,n,n);
 const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;gl.bindFramebuffer(gl.FRAMEBUFFER,null);if(!ok)throw Error('Shadow framebuffer incomplete');shadow={n,sp,tex,fb};
}
function updateShadow(s){if(!shadow||!solidCount)return;const lo=-s.p.basements*H-1.8,hi=Math.max(0,...s.levels.map(l=>(l.n+1)*H))+3.5,center=[W/2,(lo+hi)/2,D/2],eye=LIGHT,right=unit(cross([0,1,0],eye)),up=cross(eye,right);
 const corners=[];for(let x of [-16,W+16])for(let y of [lo,hi])for(let z of [-16,D+16])corners.push(sub([x,y,z],center));const size=[Math.max(...corners.map(v=>Math.abs(dot(v,right))))*1.04,Math.max(...corners.map(v=>Math.abs(dot(v,up))))*1.04];shadowFrame={center,eye,right,up,size};
 gl.bindFramebuffer(gl.FRAMEBUFFER,shadow.fb);gl.viewport(0,0,shadow.n,shadow.n);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.depthMask(true);gl.useProgram(shadow.sp);
 for(const [name,v] of [['center',center],['right',right],['up',up],['eye',eye]])gl.uniform3fv(gl.getUniformLocation(shadow.sp,name),v);gl.uniform2fv(gl.getUniformLocation(shadow.sp,'size'),size);
 gl.bindBuffer(gl.ARRAY_BUFFER,solidBuffer);const a=gl.getAttribLocation(shadow.sp,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,40,0);gl.drawArrays(gl.TRIANGLES,0,solidCount);gl.disableVertexAttribArray(a);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
}
function setShadowUniforms(s){const on=!!(shadow&&shadowFrame);gl.uniform1f(gl.getUniformLocation(program,'shadowOn'),on?1:0);gl.uniform1f(gl.getUniformLocation(program,'interiorOn'),s.trade.elec&&s.trade.paint?1:0);gl.uniform3fv(gl.getUniformLocation(program,'building'),[W,D,H]);if(!on)return;const f=shadowFrame;for(const [name,v] of [['lightCenter',f.center],['lightRight',f.right],['lightUp',f.up],['lightEye',f.eye]])gl.uniform3fv(gl.getUniformLocation(program,name),v);gl.uniform2fv(gl.getUniformLocation(program,'lightSize'),f.size);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,shadow.tex);gl.uniform1i(gl.getUniformLocation(program,'shadowMap'),0);gl.uniform1f(gl.getUniformLocation(program,'shadowTexel'),1/shadow.n)}

function upload(buffer,data){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW)}
function drawBuffer(buffer,count,alpha){if(!count)return;gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(const [name,n,offset] of [['p',3,0],['n',3,12],['c',3,24],['g',1,36]]){let a=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,n,gl.FLOAT,false,40,offset)}gl.uniform1f(gl.getUniformLocation(program,'alpha'),alpha);gl.drawArrays(gl.TRIANGLES,0,count)}
function render(s){const host=s.host,w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;let dpr=Math.min(devicePixelRatio||1,2),cw=Math.round(w*dpr),ch=Math.round(h*dpr);if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}let k=JSON.stringify([s.p.siteContext,s.p.modelProfile,s.p.pilotis,s.p.basements,s.levels.map(l=>l.id),s.shown.map(l=>l.id),s.exc,s.ret,s.found,s.trade,s.xray,s.ghost,s.layerIds,s.previewMode]);if(k!==key){let [a,b,c]=build(s);upload(solidBuffer,a);upload(ghostBuffer,b);upload(glassBuffer,c);solidCount=a.length/10;ghostCount=b.length/10;glassCount=c.length/10;key=k;try{updateShadow(s)}catch(e){shadow=null;shadowFrame=null;gl.bindFramebuffer(gl.FRAMEBUFFER,null);console.warn('Shadow pass disabled',e)}}
 configure(s.p);const all=s.full||s.ghost?s.levels:s.shown,high=Math.max(0,...all.map(l=>(l.n+1)*H))+(s.full||s.trade.roof?3.5:1),low=-s.p.basements*H-1.7,center=[W/2,(high+low)/2,D/2],eye=[Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)],right=unit(cross([0,1,0],eye)),up=cross(eye,right);
 const corners=[];for(let x of [-16,W+16])for(let y of [low,high])for(let z of [-16,D+16])corners.push(sub([x,y,z],center));let mx=Math.max(...corners.map(a=>Math.abs(dot(a,right)))),my=Math.max(...corners.map(a=>Math.abs(dot(a,up)))),aspect=w/h,sy=Math.max(my,mx/aspect)*1.17/s.zoom,sx=sy*aspect;
 gl.viewport(0,0,cw,ch);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.useProgram(program);setShadowUniforms(s);
 for(const [name,v] of [['center',center],['right',right],['up',up],['eye',eye]])gl.uniform3fv(gl.getUniformLocation(program,name),v);gl.uniform2f(gl.getUniformLocation(program,'size'),sx,sy);gl.uniform2f(gl.getUniformLocation(program,'offset'),2*s.panX/w,-2*s.panY/h-.04);
 gl.disable(gl.BLEND);gl.depthMask(true);drawBuffer(solidBuffer,solidCount,1);if(glassCount){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);drawBuffer(glassBuffer,glassCount,.36);gl.depthMask(true);gl.disable(gl.BLEND)}if(ghostCount){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);drawBuffer(ghostBuffer,ghostCount,.10);gl.depthMask(true);gl.disable(gl.BLEND)}
 const labelHost=document.getElementById('webglLabels');if(labelHost){labelHost.replaceChildren();const project=pos=>{let v=sub(pos,center);return [(dot(v,right)/sx+2*s.panX/w+1)*w/2,(1-dot(v,up)/sy+2*s.panY/h+.04)*h/2]};for(const l of projectedLabels(s,{width:W,depth:D,height:H},project,w,h)){const e=document.createElement('span');e.className='model-tag '+l.kind;e.textContent=l.text;e.style.cssText='position:absolute;left:'+l.x+'px;top:'+l.y+'px;width:'+l.w+'px;height:'+l.h+'px;color:'+l.color+';border-color:'+l.color+'55';labelHost.append(e)}}
}
window.VERTEX3D={elevation(angle){az=angle;el=0;},orbitDelta(dx,dy){az-=dx*.008;el=Math.max(.12,Math.min(1.15,el+dy*.006))},draw(s){if(failed)return false;try{if(!gl){init(s.host,s.old);let labels=document.createElement('div');labels.id='webglLabels';labels.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:2';s.host.insertBefore(labels,canvas.nextSibling)}last=s;render(s);s.old.style.display='none';canvas.style.display='block';document.getElementById('webglLabels').style.display='block';return true}catch(e){console.error('VERTEX WebGL:',e);failed=true;if(canvas)canvas.style.display='none';s.old.style.display='';return false}},hide(){if(canvas)canvas.style.display='none';const l=document.getElementById('webglLabels');if(l)l.style.display='none';if(last)last.old.style.display=''},reset(){az=-.38;el=.32},png(){return canvas?.style.display==='block'?canvas.toDataURL('image/png'):null},stats(){return {solidTriangles:solidCount/3,ghostTriangles:ghostCount/3,glassTriangles:glassCount/3}},projectedLabels,labelAnchors,exportGeometry(s){const parts=build(s);return {parts:parts.map(a=>new Float32Array(a)),profile:{width:W,depth:D,height:H},stride:10,layers:layerRanges.map(l=>({id:l.id,ranges:l.ranges.map(r=>r.slice())}))}},buildForTest(s){return build(s).map(a=>({vertices:a.length/10,finite:a.every(Number.isFinite)}))}};
})();