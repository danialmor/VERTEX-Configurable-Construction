/* Model 04: independent construction work packages and stable component IDs. */
(function(){
'use strict';
const MODEL='layered';
const levels=p=>[...Array.from({length:p.basements},(_,i)=>({id:'B'+(p.basements-i),n:i-p.basements,label:'Basement '+(p.basements-i)})),...(p.pilotis?[{id:'G',n:0,label:'Ground / Pilotis'}]:[]),...Array.from({length:p.floors},(_,i)=>({id:'L'+(i+1),n:i+(p.pilotis?1:0),label:'Level '+(i+1)}))];
const trades=[
 ['masonry','Masonry / block walls',['external walls','partitions']],
 ['frames','Door and window frames',['window frames','door frames']],
 ['rough','Rough plaster',['wall coat']],
 ['foam','Foam concrete',['floor screed']],
 ['mech','Mechanical installations',['cold water pipes','hot water pipes','drainage pipes','equipment']],
 ['elec','Electrical installations',['conduits and trays','distribution panels','light fixtures']],
 ['tiles','Wall tiles',['wet area tiles']],
 ['ceramic','Ceramic flooring',['floor tiles']],
 ['gypsum','Gypsum plaster',['wall finish']],
 ['knauf','Knauf ceiling',['ceiling framing','ceiling boards']],
 ['stone','Stonework',['stone finishes']],
 ['paint','Painting',['paint coat']],
 ['stairs','Stairs',['stair flights','treads and railings']],
 ['lift','Elevator',['shaft framing','glass and doors','cabin and lights']],
 ['facade','Facade',['cladding panels','balcony railings']],
 ['doors','Doors and windows',['window glazing','door leaves']],
 ['decor','Decoration',['seating and tables','beds and cabinets','plants and accessories']]
];
const slug=s=>s.replaceAll(' ','-');
function sequence(p){
 const result=[],ls=levels(p),add=(kind,part,l=null,group='Site works')=>{const key=slug(part);result.push({id:'m4:'+kind+':'+(l?l.id+':':'')+key,kind,part:key,level:l?.id??null,n:l?.n??null,name:(l?l.label+' — ':'')+part[0].toUpperCase()+part.slice(1),group,detail:'Reveal only this independently modeled component.'})};
 add('excavation','excavated soil');
 if(p.basements){add('retention','retaining piles');add('retention','anchors and wales')}
 for(const part of ['foundation piles','blinding concrete','foundation slab','starter reinforcement'])add('foundation',part);
 for(const l of ls)for(const part of ['columns','beams','floor slab'])add('structure',part,l,'Structure / '+l.id);
 for(const [kind,name,parts] of trades){
  if(kind==='stairs'||kind==='lift'||kind==='facade'||kind==='doors'||kind==='decor')continue;
  for(const l of ls)for(const part of parts)add(kind,part,l,name);
 }
 const top=ls.at(-1);
 if(top&&top.n>=0)for(const part of ['waterproofing','paving','planter boxes','pergolas and timber','vegetation','lighting','furniture','stair equipment room','roof equipment','parapets'])add('roof',part,null,'Roof garden');
 for(const [kind,name,parts] of trades.filter(x=>['stairs','lift'].includes(x[0])))for(const l of ls)for(const part of parts)add(kind,part,l,name);
 for(const l of ls.filter(x=>x.n<0))for(const part of ['parking floor','parking markings','column guards','vehicles','service equipment'])add('parking',part,l,'Basement / '+l.id);
 if(ls.some(l=>l.n>=0))for(const part of ['stone paving','planter boxes','vegetation','lighting','furniture'])add('yard',part,null,'Courtyard');
 for(const [kind,name,parts] of trades.filter(x=>['facade','doors','decor'].includes(x[0])))for(const l of ls.filter(x=>kind!=='facade'||x.n>=0))for(const part of parts)add(kind,part,l,name);
 return result;
}
function state(p,done){const seq=sequence(p),d=done instanceof Set?done:new Set(done),active=seq.filter(t=>d.has(t.id)),ids=active.map(t=>t.id),kinds=Object.fromEntries([...new Set(active.map(t=>t.kind))].map(k=>[k,true])),shown=levels(p).filter(l=>active.some(t=>t.kind==='structure'&&t.level===l.id));return {ids,active,kinds,shown}}
window.VERTEXLayered={MODEL,levels,sequence,state};
})();
