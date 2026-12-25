const $=id=>document.getElementById(id),sv=$('sv');
let S={pts:[],lines:[],labs:[],tris:[],scale:500,nn:0,ao:1},hist=[],mode=null,mouse={x:0,y:0},sel=-1,cb=null,selSet=new Set(),box=null,drag=null,dragged=false,pan=null,spaceDown=false,lastE=null,vb={x:0,y:0,w:210},redoS=[],selLn=-1,selTx=-1;
try{const j=localStorage.getItem('bhumi_v1');if(j)S=JSON.parse(j)}catch(e){}
if(!S.fmt)S.fmt='A';{let c=0;S.pts.forEach(p=>{if(p.q===undefined)p.q=p.n?++c:0});S.nn=Math.max(S.nn||0,c)}
const PW=()=>S.land?297:210,PH=()=>S.land?210:297,K=()=>1000/S.scale,say=t=>$('st').textContent=t,pn=p=>p.q?(S.fmt=='1'?''+p.q:letter(p.q-1)):'',nm=i=>pn(S.pts[i])||'•';
const typing=()=>{const a=document.activeElement;return /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&!/^(checkbox|button)$/.test(a.type)};
function pushH(){hist.push(JSON.stringify(S));redoS=[]}
const save=()=>{try{localStorage.setItem('bhumi_v1',JSON.stringify(S));$('sd').textContent='✓ Saved '+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}catch(e){$('sd').textContent='⚠ Not saved (browser storage blocked) – use Save file'}};
const saveView=()=>{try{localStorage.setItem('bhumi_view',JSON.stringify(vb))}catch(e){}};
function loadView(){try{const v=JSON.parse(localStorage.getItem('bhumi_view'));if(v&&v.w>0&&isFinite(v.x)&&isFinite(v.y)){vb=v;setVB();return true}}catch(e){}return false}
function exportJ(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download='land-drawing.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
function loadData(o){if(!o||!Array.isArray(o.pts)||!Array.isArray(o.lines)){say('This file is not a drawing file');return false}
 pushH();S=o;['labs','tris','tx','bd'].forEach(k=>{if(!Array.isArray(S[k]))S[k]=[]});S.scale=S.scale||500;mode=null;selSet=new Set();
 initUI();$('sc').value=S.scale;$('nf').value=S.fmt;save();draw();say('Drawing loaded');return true}
addEventListener('pagehide',()=>save());document.fonts&&document.fonts.addEventListener&&document.fonts.addEventListener('loadingdone',()=>draw());document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
const letter=n=>n<26?String.fromCharCode(65+n):String.fromCharCode(65+n%26)+Math.floor(n/26);
function addPt(x,y,named=true){S.pts.push({x,y,q:named?++S.nn:0});return S.pts.length-1}
function addLine(a,b,k){S.lines.push({a,b,k:k||'m'})}
function commit(f){pushH();f();save();draw()}
function redo(){if(!redoS.length)return;hist.push(JSON.stringify(S));S=JSON.parse(redoS.pop());mode=null;selSet=new Set();sel=-1;selLn=-1;selTx=-1;save();draw()}
function undo(){if(!hist.length)return;redoS.push(JSON.stringify(S));S=JSON.parse(hist.pop());mode=null;selSet=new Set();sel=-1;selLn=-1;selTx=-1;save();draw()}
function flipLab(k,i){commit(()=>{if(k=='l')S.lines[i].fl=S.lines[i].fl?0:1;else S.labs[i].below=S.labs[i].below?0:1});say('Measurement moved to the other side')}
function reindex(keep){const m=[];let n=0;S.pts=S.pts.filter((q,i)=>keep[i]?(m[i]=n++,true):false);
 const ok=a=>a.every(j=>m[j]!==undefined);
 S.lines=S.lines.filter(l=>ok([l.a,l.b])).map(l=>({...l,a:m[l.a],b:m[l.b]}));S.labs=S.labs.filter(l=>ok([l.a,l.b])).map(l=>({...l,a:m[l.a],b:m[l.b]}));
 S.tris=S.tris.filter(t=>ok(t.p)).map(t=>({...t,p:t.p.map(j=>m[j]),...(t.q!==undefined?{q:m[t.q]}:{})}));S.bd=(S.bd||[]).filter(b=>ok(b.p)).map(b=>({...b,p:b.p.map(j=>m[j])}));
 selSet=new Set();sel=-1;selLn=-1;mode=null}
function dropOrphans(){const u=new Set();S.lines.forEach(l=>{u.add(l.a);u.add(l.b)});S.labs.forEach(l=>{u.add(l.a);u.add(l.b)});
 const k=S.pts.map((q,i)=>!!(q.q||u.has(i)));if(k.some(x=>!x))reindex(k)}
function hideAreaText(){hideMenu();selAr=false;commit(()=>{S.sar=0});$('sar').checked=false;say('പേജിലെ വിസ്തീർണ്ണം ഒഴിവാക്കി (Undo = Ctrl+Z, അല്ലെങ്കിൽ ⚙ Settings)')}
function delSel(){if(selAr){hideAreaText();return}if(selTx>=0&&S.tx[selTx]){const i=selTx;selTx=-1;$('te').style.display='none';ti=-1;commit(()=>S.tx.splice(i,1));say('Text box deleted (Undo = Ctrl+Z)');return}
 if(selLn>=0){const li=selLn;commit(()=>{const l=S.lines.splice(li,1)[0];S.labs=S.labs.filter(x=>x.b!==l.a);dropOrphans();selLn=-1;selSet=new Set()});say('Line deleted (Undo = Ctrl+Z)');return}
 const ids=selSet.size?[...selSet]:(sel>=0?[sel]:[]);if(!ids.length){say('Nothing selected. Click a point or a line first');return}
 commit(()=>{reindex(S.pts.map((q,i)=>!ids.includes(i)));dropOrphans()});say(ids.length+' point(s) deleted together with their lines (Undo = Ctrl+Z)')}
function clearAll(){commit(()=>{S.pts=[];S.lines=[];S.labs=[];S.tris=[];S.nn=0;S.tx=[];S.bd=[]});sel=-1;say('Cleared (Undo brings it back). Click on paper for point A')}
const snapOn=()=>$('sp').checked,angOn=()=>$('sa').checked;
function evPt(e){const p=sv.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(sv.getScreenCTM().inverse());return{x:q.x/K(),y:q.y/K()}}
function nearLine(p){let b=-1,r=4*ZF()/K();S.lines.forEach((l,i)=>{const A=S.pts[l.a],B=S.pts[l.b],dx=B.x-A.x,dy=B.y-A.y,L=dx*dx+dy*dy;let t=L?((p.x-A.x)*dx+(p.y-A.y)*dy)/L:0;t=Math.max(0,Math.min(1,t));const d=Math.hypot(p.x-A.x-t*dx,p.y-A.y-t*dy);if(d<r){r=d;b=i}});return b}
function near(p){let b=-1,r=(snapOn()?5:1.5)*ZF()/K();S.pts.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.y-p.y);if(d<r){r=d;b=i}});return b}
function nearPx(p,px){let b=-1,r=px*vb.w/(sv.clientWidth||innerWidth)/K();S.pts.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.y-p.y);if(d<r){r=d;b=i}});return b}
function dirTo(f,m){let a=Math.atan2(m.y-f.y,m.x-f.x);
 if(angOn()){const s=Math.PI/12;a=Math.round(a/s)*s}
 if(snapOn())S.pts.forEach(q=>{if(q===f)return;const t=Math.atan2(q.y-f.y,q.x-f.x);let d=Math.abs(a-t);d=Math.min(d,2*Math.PI-d);if(d<.035)a=t});
 return a}
function tri(P,Q,a,b,m){const dx=Q.x-P.x,dy=Q.y-P.y,d=Math.hypot(dx,dy);if(d<1e-9)return null;
 const x=(d*d+a*a-b*b)/(2*d),h2=a*a-x*x;if(h2<-1e-6*a*a)return null;
 const h=Math.sqrt(Math.max(0,h2)),ux=dx/d,uy=dy/d,s=(ux*(m.y-P.y)-uy*(m.x-P.x))>=0?1:-1;
 return{x:P.x+ux*x-uy*h*s,y:P.y+uy*x+ux*h*s}}
function off(P,Q,dd,o,m){const dx=Q.x-P.x,dy=Q.y-P.y,d=Math.hypot(dx,dy);if(d<1e-9)return null;
 const ux=dx/d,uy=dy/d,fx=P.x+ux*dd,fy=P.y+uy*dd,s=(ux*(m.y-fy)-uy*(m.x-fx))>=0?1:-1;
 return{fx,fy,x:fx-uy*o*s,y:fy+ux*o*s}}
// label geometry + layout: text keeps a constant screen size and is placed to avoid overlaps
let pdfMode=false,lay=null,layKey='';
function fitW(){const cw=sv.clientWidth||innerWidth,ch=(sv.clientHeight||innerHeight)-$('bar').offsetHeight-40;return Math.max(PW()*1.06,PH()*1.06*cw/Math.max(100,ch))}
const ZF=()=>pdfMode?1:vb.w/fitW();
const mm=i=>({x:S.pts[i].x*K(),y:S.pts[i].y*K()});
function lg(x1,y1,x2,y2,below,u,gd){const z=ZF(),fs=(S.msz||9)*.3528*z;let a=Math.atan2(y2-y1,x2-x1);if(a>Math.PI/2||a<-Math.PI/2)a+=Math.PI;
 const g=(gd===undefined?(S.gap===undefined?1.2:S.gap):gd)*z,o=below?-(g+.75*fs):g,t=u===undefined?.5:u;
 return{x:x1+(x2-x1)*t+Math.sin(a)*o,y:y1+(y2-y1)*t-Math.cos(a)*o,deg:a*180/Math.PI,a}}
function LB(a,b,below,u,gd){const A=mm(a),B=mm(b);return{g:lg(A.x,A.y,B.x,B.y,below,u,gd),t:Math.hypot(S.pts[a].x-S.pts[b].x,S.pts[a].y-S.pts[b].y).toFixed(2)}}
function lrect(g,t){const fs=3.2*ZF();return{cx:g.x+Math.sin(g.a)*.4*fs,cy:g.y-Math.cos(g.a)*.4*fs,hw:t.length*.58*fs/2,hh:.45*fs,a:g.a}}
function hit(A,B){const ax=[[Math.cos(A.a),Math.sin(A.a)],[-Math.sin(A.a),Math.cos(A.a)],[Math.cos(B.a),Math.sin(B.a)],[-Math.sin(B.a),Math.cos(B.a)]];
 for(const[x,y]of ax){const pr=R=>{const c=R.cx*x+R.cy*y,e=R.hw*Math.abs(Math.cos(R.a)*x+Math.sin(R.a)*y)+R.hh*Math.abs(-Math.sin(R.a)*x+Math.cos(R.a)*y);return[c-e,c+e]},p=pr(A),q=pr(B);
  if(p[1]<q[0]||q[1]<p[0])return false}return true}
function segHit(R,x1,y1,x2,y2){const c=Math.cos(R.a),s=Math.sin(R.a),f=(x,y)=>[(x-R.cx)*c+(y-R.cy)*s,-(x-R.cx)*s+(y-R.cy)*c],[ax,ay]=f(x1,y1),[bx,by]=f(x2,y2),dx=bx-ax,dy=by-ay;let t0=0,t1=1;
 for(const[p,q]of[[-dx,ax+R.hw],[dx,R.hw-ax],[-dy,ay+R.hh],[dy,R.hh-ay]]){if(p===0){if(q<0)return false}else{const r=q/p;if(p<0){if(r>t1)return false;if(r>t0)t0=r}else{if(r<t0)return false;if(r<t1)t1=r}}}
 return true}
function layout(){const z=ZF(),fsn=4*z,segs=S.lines.map(l=>[mm(l.a),mm(l.b)]),placed=[],out={n:[],l:[],b:[]};
 S.pts.forEach((p,i)=>{const q=mm(i);placed.push({cx:q.x,cy:q.y,hw:.9*z,hh:.9*z,a:0})});
 const cost=(R,skip)=>{let c=0;placed.forEach(P=>{if(hit(R,P))c+=3});segs.forEach((g,k)=>{if(k!==skip&&segHit(R,g[0].x,g[0].y,g[1].x,g[1].y))c+=1});return c};
 S.pts.forEach((p,i)=>{if(!p.q)return;const q=mm(i),w=pn(p).length*.65*fsn,h=.8*fsn;let best=null,bc=1e9;
  for(const[dx,dy]of[[1,-1],[1,1],[-1,-1],[-1,1],[0,-1],[0,1],[1,0],[-1,0]]){
   const R={cx:q.x+dx*(w/2+1.3*z),cy:q.y+dy*(h/2+1.3*z),hw:w/2,hh:h/2,a:0},c=cost(R,-1);if(c<bc){bc=c;best=R;if(!c)break}}
  placed.push(best);out.n[i]=best});
 const place=(a,b,fl,skip,store,k)=>{let best=null,bc=1e9;
  [[!!fl,0],[!fl,.5]].forEach(([sd,pen])=>[.5,.38,.62,.26,.74,.14,.86].forEach(u=>{const L=LB(a,b,sd,u),R=lrect(L.g,L.t),c=cost(R,skip)+pen;if(c<bc){bc=c;best={L,R}}}));
  placed.push(best.R);store[k]=best.L};
 S.lines.forEach((l,k)=>place(l.a,l.b,l.fl,k,out.l,k));
 S.labs.forEach((l,k)=>place(l.a,l.b,l.below,-1,out.b,k));
 return out}
let lastAr='';
const polyA=q=>{let a=0,pm=0;q.forEach((P,n)=>{const Q=q[(n+1)%q.length];a+=P.x*Q.y-Q.x*P.y;pm+=Math.hypot(Q.x-P.x,Q.y-P.y)});return{a:Math.abs(a)/2,pm}};
const inside=(P,poly)=>{let r=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a.y>P.y)!=(b.y>P.y)&&P.x<(b.x-a.x)*(P.y-a.y)/(b.y-a.y)+a.x)r=!r}return r};
// outer polygon(s) formed by the drawn lines (crossings and points lying on a line are split)
function autoPolys(){const V=[],E=.01,id=P=>{let i=V.findIndex(v=>Math.hypot(v.x-P.x,v.y-P.y)<E);if(i<0){i=V.length;V.push({x:P.x,y:P.y,q:P.q})}else if(P.q)V[i].q=P.q;return i};
 const segs=S.lines.map(l=>[S.pts[l.a],S.pts[l.b],l.a]);segs.forEach(g=>{id(g[0]);id(g[1])});
 segs.forEach(([A,B])=>segs.forEach(([C,D])=>{const rx=B.x-A.x,ry=B.y-A.y,sx=D.x-C.x,sy=D.y-C.y,den=rx*sy-ry*sx;if(Math.abs(den)<1e-9)return;
  const t=((C.x-A.x)*sy-(C.y-A.y)*sx)/den,u=((C.x-A.x)*ry-(C.y-A.y)*rx)/den;if(t>0&&t<1&&u>0&&u<1)id({x:A.x+t*rx,y:A.y+t*ry})}));
 const adj=V.map(()=>new Set());
 segs.forEach(([A,B])=>{const dx=B.x-A.x,dy=B.y-A.y,L=Math.hypot(dx,dy);if(L<E)return;
  const on=V.map((v,i)=>({i,t:((v.x-A.x)*dx+(v.y-A.y)*dy)/(L*L),d:Math.abs((v.x-A.x)*dy-(v.y-A.y)*dx)/L})).filter(o=>o.d<E&&o.t>-E/L&&o.t<1+E/L).sort((a,b)=>a.t-b.t);
  for(let k=1;k<on.length;k++){const a=on[k-1].i,b=on[k].i;adj[a].add(b);adj[b].add(a)}});
 const ang=(a,b)=>Math.atan2(V[b].y-V[a].y,V[b].x-V[a].x),nb=adj.map((s,i)=>[...s].sort((a,b)=>ang(i,a)-ang(i,b)));
 const comp=V.map(()=>-1);let nc=0;V.forEach((_,i)=>{if(comp[i]>=0)return;const st=[i];comp[i]=nc;while(st.length){const v=st.pop();nb[v].forEach(w=>{if(comp[w]<0){comp[w]=nc;st.push(w)}})}nc++});
 const seen=new Set(),best=[];
 V.forEach((_,u)=>nb[u].forEach(v=>{if(seen.has(u+'>'+v))return;const f=[];let a=u,b=v;
  while(!seen.has(a+'>'+b)){seen.add(a+'>'+b);f.push(a);const n=nb[b],w=n[(n.indexOf(a)+n.length-1)%n.length];a=b;b=w}
  const ar=polyA(f.map(j=>V[j])),c=comp[u];if(ar.a>.005&&(!best[c]||ar.a>best[c].a))best[c]={...ar,f}}));
 const all=best.filter(Boolean).map(o=>({...o,xy:o.f.map(j=>V[j])}));
 return all.filter(o=>!all.some(z=>z!==o&&z.a>o.a&&inside(o.xy[0],z.xy))).map(o=>{const named=o.xy.filter(v=>v.q);
  const p0=S.pts.findIndex(q=>o.xy.some(v=>Math.hypot(v.x-q.x,v.y-q.y)<E));
  return{i:-1,auto:true,lb:'Full area '+named.map(pn).join(S.fmt=='1'?'-':''),matched:[],a:o.a,pm:o.pm,xy:o.xy,p:[p0]}})}
const autoOn=()=>S.au!==0&&!(S.bd||[]).length;
function bdData(){if(autoOn())return autoPolys();return (S.bd||[]).map((b,i)=>{const xy=b.p.map(j=>S.pts[j]);return{i,p:b.p,xy,lb:b.lb||'Total (outer boundary)',matched:b.matched||[],...polyA(xy)}})}
function sameSet(a,b){if(a.length!==b.length)return false;const s=new Set(a);return b.every(x=>s.has(x))}
function matchPoly(pts){const got=new Set(),n=pts.length;
 for(let i=0;i<n;i++){const trio=[pts[i],pts[(i+1)%n],pts[(i+2)%n]];if(trio[0]===trio[1]||trio[1]===trio[2]||trio[0]===trio[2])continue;
  S.tris.forEach((t,ti)=>{if(!t.off&&sameSet(t.p,trio))got.add(ti)})}
 for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];if(a===b)continue;
  S.tris.forEach((t,ti)=>{if(t.off&&((t.p[0]===a&&t.p[2]===b)||(t.p[0]===b&&t.p[2]===a)))got.add(ti)})}
 return[...got]}
function matchedInfo(ids,d){d=d||triData();return ids.map(ti=>d.find(y=>y.i===ti)).filter(Boolean)}
function startPoly(){hideMenu();mode={t:'poly',pts:[],matched:[]};say('Boundary check: click the OUTER points one by one (in order). Click the first point again or press Enter to finish');draw()}
function finishPoly(){if(!mode||mode.t!='poly')return;if(mode.pts.length<3){say('Click at least 3 points');return}const q=mode.pts,mt=matchPoly(q);mode=null;commit(()=>{S.bd.push({p:q,matched:mt})});say('Boundary area added below')}
document.addEventListener('keydown',e=>{if(e.key=='Enter'&&!typing()&&mode&&mode.t=='poly')finishPoly()});
function triData(){return S.tris.map((t,i)=>{const[A,B,C]=t.p.map(j=>S.pts[j]),c=Math.abs((B.x-A.x)*(C.y-A.y)-(C.x-A.x)*(B.y-A.y))/2;
 return{i,lb:t.lb||(t.off?'Offset '+(t.part==2?[t.p[1],t.p[2]]:[t.p[0],t.p[2]]).map(nm).join(S.fmt=='1'?'-':'')+(t.part==2?' (2nd)':''):'Triangle '+t.p.map(nm).join(S.fmt=='1'?'-':'')),a:(t.ov!==undefined?t.ov:c)*(t.sg||1),sg:t.sg||1,off:!!t.off,part:t.part,ov:t.ov!==undefined}})}
function drawTotals(d,bb){const g=groups(),m=new Map(),get=i=>{if(!m.has(g[i]))m.set(g[i],{first:S.pts.findIndex((q,j)=>g[j]===g[i]&&q.q),t:[],b:[]});return m.get(g[i])};
 bb.forEach(x=>get(x.p[0]).b.push(x));
 d.forEach(x=>{const p=S.tris[x.i].p,c={x:p.reduce((s,j)=>s+S.pts[j].x,0)/3,y:p.reduce((s,j)=>s+S.pts[j].y,0)/3};let v=m.get(g[p[0]]);
  if(!v){const host=bb.find(b=>inside(c,b.xy));v=get(host?host.p[0]:p[0])}v.t.push(x)});
 return[...m.values()].sort((a,b)=>a.first-b.first).map(v=>({...v,a:(v.b.length?v.b.concat(v.t.filter(x=>x.a<0)):v.t).reduce((s,x)=>s+x.a,0)}))}
const fmtA=a=>`${a.toFixed(2)} m² (${(a/40.4686).toFixed(2)} cents)`;
function areas(){const d=triData(),bb=bdData(),r=[],gs=drawTotals(d,bb);
 if(gs.length>1){gs.forEach((v,n)=>r.push(`Drawing ${n+1} (${nm(v.first)}) = ${fmtA(v.a)}`));r.push(`Grand total = ${fmtA(gs.reduce((s,v)=>s+v.a,0))}`);return r}
 if(bb.length){const minus=gs.length?d.filter(x=>x.a<0):[];
  bb.forEach(x=>{r.push(`${x.lb} = ${fmtA(x.a)}`);const mi=matchedInfo(x.matched,d);if(mi.length)r.push('   '+mi.map(y=>`${y.lb} = ${y.a.toFixed(2)}`).join(' + ')+' m²')});
  minus.forEach(x=>r.push(`Minus: ${x.lb} = ${fmtA(-x.a)}`));
  if(minus.length||bb.length>1)r.push(`Total = ${fmtA(gs.reduce((s,v)=>s+v.a,0))}`)}
 else{let T=0;d.forEach(x=>{T+=x.a;r.push(`${x.lb} = ${fmtA(x.a)}`)});if(d.length>1)r.push(`Total = ${fmtA(T)}`)}
 return r}
function arPanel(){const d=triData(),bb=bdData();const gs=drawTotals(d,bb),T=gs.reduce((s,v)=>s+v.a,0);
 const f=`<div class="ah"><b>Areas</b><button id="aa">＋ Triangle (click 3 points)</button><button id="ab">⬡ Check outer boundary</button><button id="au" title="വരകൾ ചേർന്ന പുറം polygon-ന്റെ വിസ്തീർണ്ണം തനിയെ">Full area: ${S.au!==0?'ON':'OFF'}</button><button id="at">${S.ao?'▴ Show':'▾ Hide'}</button><span>${d.length||bb.length?`${gs.length>1?'Grand total ('+gs.map((v,n)=>'D'+(n+1)+': '+v.a.toFixed(2)).join(', ')+')':'Total'+(bb.length?(d.some(x=>x.a<0)?' (full area − minus)':' (full area)'):'')}: <b>${T.toFixed(2)} m²</b> = ${(T/40.4686).toFixed(2)} cents`:'No triangles yet'}</span></div>`+
 (S.ao?'':!d.length?'':'<table>'+d.map(x=>`<tr><td><input class="al" data-f="l" data-i="${x.i}" value="${esc(x.lb).replace(/"/g,'&quot;')}"></td><td><input class="av" data-f="v" data-i="${x.i}" type="number" step="any" min="0" value="${x.a.toFixed(2)}"${x.ov?' style="background:#fef3c7"':''}> m²</td><td>${(x.a/40.4686).toFixed(2)} cents</td><td>${offBtn(x)}${x.ov?`<button data-r="${x.i}" title="Back to calculated area">↺</button>`:''}<button data-d="${x.i}" title="Delete">🗑</button></td></tr>`).join('')+'</table>')+
 bb.map(x=>{const mi=matchedInfo(x.matched,d);return`<table><tr><td>${x.auto?`<b>${x.lb}</b>`:`<input class="al" data-f="bl" data-i="${x.i}" value="${esc(x.lb).replace(/"/g,'&quot;')}">`}</td><td><b>${x.a.toFixed(2)}</b> m²</td><td>${(x.a/40.4686).toFixed(2)} cents</td><td>Perimeter ${x.pm.toFixed(2)} m</td><td>${x.auto?'':`<button data-bd="${x.i}" title="Delete">🗑</button>`}</td></tr>`+(mi.length?`<tr><td colspan="5" style="font-size:12px;color:#555">`+mi.map(y=>`${y.lb} = ${y.a.toFixed(2)} m²`).join(' + ')+` = ${mi.reduce((s,y)=>s+y.a,0).toFixed(2)} m²</td></tr>`:'')+'</table>'}).join('')+
 (mode&&mode.t=='poly'&&mode.pts.length>=2?(()=>{const a=polyA(mode.pts.map(j=>S.pts[j])).a,mi=matchedInfo(mode.matched||[],d);
  return`<table style="opacity:.75"><tr><td colspan="5">⬡ Drawing… ${mode.pts.length} pts, area so far ${a.toFixed(2)} m²${mi.length?' — matched: '+mi.map(y=>y.lb).join(', '):''}</td></tr></table>`})():'');
 if(f!==lastAr){$('ar').innerHTML=f;lastAr=f}}
function addArea(){hideMenu();mode={t:'tarea',pts:[]};say('Click 3 points to add a triangle area');draw()}
$('ar').addEventListener('change',e=>{const t=e.target,i=+t.dataset.i;if(t.dataset.f=='l')commit(()=>{S.tris[i].lb=t.value.trim()||undefined});
 else if(t.dataset.f=='bl')commit(()=>{S.bd[i].lb=t.value.trim()||undefined});
 else if(t.dataset.f=='v'){const v=Math.abs(parseFloat(t.value));commit(()=>{if(v>=0)S.tris[i].ov=v;else delete S.tris[i].ov})}});
$('ar').addEventListener('click',e=>{const t=e.target,d=t.dataset;if(d.d!==undefined)commit(()=>S.tris.splice(+d.d,1));else if(d.r!==undefined)commit(()=>{delete S.tris[+d.r].ov});
 else if(d.sg!==undefined)commit(()=>toggleSg(+d.sg));else if(d.two!==undefined){if(S.tris[+d.two].q===undefined)say('ഈ പഴയ offset-ന് രണ്ടാം ത്രികോണം ചേർക്കാനാവില്ല; offset വീണ്ടും ഉണ്ടാക്കുക');else commit(()=>toggleTwo(+d.two))}else if(d.bd!==undefined)commit(()=>S.bd.splice(+d.bd,1));else if(t.id=='ab')startPoly();else if(t.id=='aa')addArea();else if(t.id=='au'){const on=S.au===0||(S.bd||[]).length>0;commit(()=>{S.au=on?1:0;if(on)S.bd=[]})}else if(t.id=='at'){S.ao=S.ao?0:1;save();draw()}});
const FONTS={'Default':'system-ui,"Noto Sans Malayalam",sans-serif','Noto Sans Malayalam':'"Noto Sans Malayalam",sans-serif','Noto Serif Malayalam':'"Noto Serif Malayalam",serif','Manjari':'Manjari,sans-serif','Anek Malayalam':'"Anek Malayalam",sans-serif','Baloo Chettan 2':'"Baloo Chettan 2",sans-serif','Chilanka':'Chilanka,cursive','Meera':'Meera,sans-serif','Gayathri':'Gayathri,sans-serif','Arial':'Arial,"Noto Sans Malayalam",sans-serif','Times':'"Times New Roman","Noto Serif Malayalam",serif','Courier':'"Courier New",monospace'};
const mc=(()=>{try{return document.createElement('canvas').getContext('2d')}catch(e){return null}})();
function wrapTx(txt,fam,bold,fs,maxW){if(mc)mc.font=(bold?'700':'400')+' 100px '+FAM(fam);
 const wd=t=>mc?mc.measureText(t).width*fs/100:t.length*.55*fs,out=[];
 const brk=w=>{const c=Array.from(w);let cur='';c.forEach(ch=>{if(cur&&wd(cur+ch)>maxW&&!/[\u0D00-\u0D03\u0D3A-\u0D4F\u0D57\u0D62\u0D63]/.test(ch)){out.push(cur);cur=ch}else cur+=ch});return cur};
 String(txt).split('\n').forEach(par=>{let line='';par.split(' ').forEach(w=>{const t=line?line+' '+w:w;if(wd(t)<=maxW)line=t;else{if(line)out.push(line);line=wd(w)>maxW?brk(w):w}});out.push(line)});return out}
const CUR={nw:'nwse-resize',se:'nwse-resize',ne:'nesw-resize',sw:'nesw-resize',n:'ns-resize',s:'ns-resize',e:'ew-resize',w:'ew-resize'};
const FAM=k=>FONTS[k]||FONTS.Default,esc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;');
function build(){const k=K(),z=ZF(),fs=(S.msz||9)*.3528*z,fn=(S.nsz||11)*.3528*z,P=!pdfMode;
 let h=`<rect x="0" y="0" width="${PW()}" height="${PH()}" fill="#fff" stroke="#8a93a0" stroke-width="${.3*z}"/><rect x="5" y="5" width="${PW()-10}" height="${PH()-10}" fill="none" stroke="#000" stroke-width="${.4*z}"/>`;
 const T=(g,t,c,a='')=>`<text ${a} transform="translate(${g.x} ${g.y}) rotate(${g.deg})" text-anchor="middle" font-family='${FAM(S.mfam)}' font-size="${fs}" fill="${c}">${t}</text>`;
 if(P){bdData().forEach(b=>{h+=`<polygon points="${b.xy.map(q=>q.x*k+','+q.y*k).join(' ')}" fill="#10b98122" stroke="#059669" stroke-width="${.5*z}" stroke-dasharray="${2*z} ${z}" pointer-events="none"/>`});
  if(mode&&mode.t=='poly'&&mode.pts.length)h+=`<polyline points="${mode.pts.map(j=>{const q=mm(j);return q.x+','+q.y}).join(' ')} ${mouse.x*k},${mouse.y*k}" fill="#10b98122" stroke="#059669" stroke-width="${.5*z}" stroke-dasharray="${2*z} ${z}" pointer-events="none"/>`}
 S.lines.forEach((l,li)=>{const a=mm(l.a),b=mm(l.b),c=l.k=='o'?'#1d4ed8':'#000';
  if(P&&li==selLn)h+=`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="#f59e0b" stroke-width="${1.6*z}" opacity=".5"/>`;
  h+=`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${c}" stroke-width="${.35*z}"${{d:' stroke-dasharray="3 1.5"',t:' stroke-dasharray=".4 1.2"',dd:' stroke-dasharray="4 1.2 .4 1.2"'}[l.ls]||''}/>`;
  if(S.sm&&!l.h){const L=LB(l.a,l.b,l.fl,l.u,l.gd);h+=T(L.g,L.t,c,`data-k="l" data-i="${li}" style="cursor:pointer;pointer-events:all"`)}});
 if(S.sm)S.labs.forEach((l,li)=>{const L=LB(l.a,l.b,l.below,l.u,l.gd);h+=T(L.g,L.t,'#1d4ed8',`data-k="b" data-i="${li}" style="cursor:pointer;pointer-events:all"`)});
 S.pts.forEach((p,i)=>{const x=p.x*k,y=p.y*k;
  h+=`<circle cx="${x}" cy="${y}" r="${(p.q?.8:.5)*z}" fill="#e11d48"/>`;
  if(p.q&&S.sn&&!p.hn){const t=pn(p),w=t.length*.62*fn,o=p.no?{x:p.no.x*z,y:p.no.y*z}:{x:1.3*z+w/2,y:-(1.3*z+.4*fn)};
   h+=`<text data-k="n" data-i="${i}" x="${x+o.x}" y="${y+o.y+.35*fn}" text-anchor="middle" font-family='${FAM(S.nfam)}' font-size="${fn}" font-weight="700" style="cursor:move;pointer-events:all">${t}</text>`}
  if(P&&(i==sel||selSet.has(i)))h+=`<circle cx="${x}" cy="${y}" r="${2.4*z}" fill="none" stroke="#f59e0b" stroke-width="${.4*z}"/>`});
 if(P&&mode&&mode.p>=0){const m=mode,p=S.pts[m.p],A=mm(m.p);
  const D=(x1,y1,x2,y2)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#e11d48" stroke-width="${.3*z}" stroke-dasharray="${1.5*z} ${z}"/>`;
  h+=`<circle cx="${A.x}" cy="${A.y}" r="${2.4*z}" fill="none" stroke="#e11d48" stroke-width="${.4*z}"/>`;
  if(m.t=='line'){const a=dirTo(p,mouse);h+=D(A.x,A.y,(p.x+Math.cos(a)*m.len)*k,(p.y+Math.sin(a)*m.len)*k)}
  else if(m.t=='tri2'){const c=tri(p,S.pts[m.q],m.l1,m.l2,mouse);if(c){const B=mm(m.q);h+=D(A.x,A.y,c.x*k,c.y*k)+D(B.x,B.y,c.x*k,c.y*k)}}
  else if(m.t=='off2'){const o=off(p,S.pts[m.q],m.d,m.o,mouse);if(o)h+=D(o.fx*k,o.fy*k,o.x*k,o.y*k)}
  else if(m.t=='pen'){const j=near(mouse),e=j>=0?mm(j):{x:mouse.x*k,y:mouse.y*k};h+=D(A.x,A.y,e.x,e.y)}}
 if(P&&box)h+=`<rect x="${Math.min(box.x1,box.x2)*k}" y="${Math.min(box.y1,box.y2)*k}" width="${Math.abs(box.x2-box.x1)*k}" height="${Math.abs(box.y2-box.y1)*k}" fill="#3b82f622" stroke="#3b82f6" stroke-width="${.3*z}" stroke-dasharray="${1.5*z} ${z}"/>`;
 if(P&&selSet.size>1){const b=bbox([...selSet].filter(j=>S.pts[j]));if(b){h+=`<rect x="${b.x1*k-4*z}" y="${b.y1*k-4*z}" width="${(b.x2-b.x1)*k+8*z}" height="${(b.y2-b.y1)*k+8*z}" fill="none" stroke="#f59e0b" stroke-width="${.3*z}" stroke-dasharray="${2*z} ${z}" style="cursor:move;pointer-events:all"/>`;
  const cx=(b.x1+b.x2)/2*k,cy=(b.y1+b.y2)/2*k;let hx=cx,hy=b.y1*k-14*z,ex=cx,ey=b.y1*k-4*z;
  if(drag&&drag.t=='rot'&&drag.r){const rr=Math.hypot(drag.r.w,drag.r.h)/2*k+8*z,an=drag.a0+drag.da;hx=drag.r.cx*k+Math.cos(an)*rr;hy=drag.r.cy*k+Math.sin(an)*rr;ex=drag.r.cx*k;ey=drag.r.cy*k}
  h+=`<line x1="${ex}" y1="${ey}" x2="${hx}" y2="${hy}" stroke="#2563eb" stroke-width="${.35*z}" pointer-events="none"/><circle data-k="rot" cx="${hx}" cy="${hy}" r="${2.4*z}" fill="#2563eb" stroke="#fff" stroke-width="${.6*z}" style="cursor:grab;pointer-events:all"/>`}}
 (S.tx||[]).forEach((t,i)=>{
  if(!t.w){const f=t.fs*.3528*z;h+=`<text data-k="t" data-i="${i}" transform="translate(${t.x} ${t.y}) rotate(${t.rot||0})" text-anchor="${t.al=='c'?'middle':t.al=='r'?'end':'start'}" font-family='${FAM(t.fam)}' font-size="${f}" font-weight="${t.b?700:400}" fill="${t.tc||'#000'}" style="cursor:move;pointer-events:all">${t.s.split('\n').map((ln,j)=>`<tspan x="0" dy="${j?1.25*f:0}">${esc(ln)}</tspan>`).join('')}</text>`;return}
  const f=t.fs*.3528,pd=2,ln=wrapTx(t.s,t.fam,t.b,f,t.w-2*pd),lh=1.25*f,th=ln.length*lh,y0=t.va=='m'?t.y+(t.h-th)/2:t.va=='b'?t.y+t.h-pd-th:t.y+pd,
   tx=t.al=='c'?t.x+t.w/2:t.al=='r'?t.x+t.w-pd:t.x+pd,an=t.al=='c'?'middle':t.al=='r'?'end':'start';
  h+=`<rect data-k="t" data-i="${i}" x="${t.x}" y="${t.y}" width="${t.w}" height="${t.h}" fill="${t.fl?(t.fc||'#fff7cc'):'rgba(0,0,0,0)'}" stroke="${t.bd?'#334155':'none'}" stroke-width=".3" style="cursor:move;pointer-events:all"/>`+
   `<text x="${tx}" y="${y0+f*.9}" text-anchor="${an}" font-family='${FAM(t.fam)}' font-size="${f}" font-weight="${t.b?700:400}" fill="${t.tc||'#000'}" pointer-events="none">${ln.map((q,j)=>`<tspan x="${tx}" dy="${j?lh:0}">${esc(q)}</tspan>`).join('')}</text>`;
  if(P&&i==selTx)[['nw',0,0],['n',.5,0],['ne',1,0],['e',1,.5],['se',1,1],['s',.5,1],['sw',0,1],['w',0,.5]].forEach(([c,u,v])=>{h+=`<rect data-k="th" data-i="${i}" data-h="${c}" x="${t.x+u*t.w-1.3*z}" y="${t.y+v*t.h-1.3*z}" width="${2.6*z}" height="${2.6*z}" fill="#fff" stroke="#3b82f6" stroke-width="${.4*z}" style="cursor:${CUR[c]};pointer-events:all"/>`})});
 const ar=S.sar===0?[]:areas();
 if(P&&selAr&&ar.length)h+=`<rect x="8" y="${PH()-10-(ar.length-1)*5*z-4.5*z}" width="${Math.max(...ar.map(t=>t.length))*2*z+4*z}" height="${(ar.length-1)*5*z+6.5*z}" fill="#f59e0b22" stroke="#f59e0b" stroke-width="${.4*z}" pointer-events="none"/>`;
 ar.forEach((t,i)=>h+=`<text ${P?'data-k="ar" style="cursor:pointer;pointer-events:all" ':''}x="10" y="${PH()-10-(ar.length-1-i)*5*z}" font-size="${3.6*z}" fill="#065f46">${t}</text>`);
 h+=`<text x="${PW()-10}" y="${PH()-10}" text-anchor="end" font-size="${3*z}" fill="#555">Scale 1:${S.scale}</text>`;
 if(S.north!==0)h+=northSvg(z,P);
 return h}
// North arrow: position and angle are stored; N sits beyond the tip
let selN=false,selAr=false;
const northPos=()=>({x:Math.min(PW()-8,Math.max(8,S.nx===undefined?PW()-20:S.nx)),y:Math.min(PH()-8,Math.max(8,S.ny===undefined?26:S.ny)),a:S.na||0});
function northSvg(z,P){const n=northPos(),r=n.a*Math.PI/180,at=d=>({x:n.x+Math.sin(r)*d,y:n.y-Math.cos(r)*d}),t=at(14),g=P?' data-k="north" style="cursor:move;pointer-events:all"':'';
 let h=`<g transform="translate(${n.x} ${n.y}) rotate(${n.a})" stroke="#000" stroke-width=".4"><path d="M0 10V-9" fill="none"/><path d="M0 -10L3 -1L0 -3Z" fill="#000"/><path d="M0 -10L-3 -1L0 -3Z" fill="#fff"/></g><text${g} x="${t.x}" y="${t.y+1.8}" text-anchor="middle" font-size="5" font-weight="700" font-family="sans-serif">N</text>`;
 if(P){h+=`<circle${g} cx="${n.x}" cy="${n.y}" r="10" fill="transparent"/>`;
  if(selN){const q=at(-19);h+=`<circle cx="${n.x}" cy="${n.y}" r="18" fill="none" stroke="#f59e0b" stroke-width="${.3*z}" stroke-dasharray="${2*z} ${z}" pointer-events="none"/><line x1="${n.x}" y1="${n.y}" x2="${q.x}" y2="${q.y}" stroke="#2563eb" stroke-width="${.35*z}" pointer-events="none"/><circle data-k="nrot" cx="${q.x}" cy="${q.y}" r="${2.4*z}" fill="#2563eb" stroke="#fff" stroke-width="${.6*z}" style="cursor:grab;pointer-events:all"/>`}}
 return h}
function setLand(v){if(!!S.land===v)return;hideMenu();const ow=PW(),oh=PH();pushH();S.land=v?1:0;
 const ids=[...S.pts.keys()],dx=(PW()-ow)/2,dy=(PH()-oh)/2;shiftToCentre(ids);
 (S.tx||[]).forEach(t=>{t.x=Math.max(5,Math.min(t.x+dx,PW()-(t.w||10)-5));t.y=Math.max(5,Math.min(t.y+dy,PH()-(t.h||5)-5))});
 if(S.nx!==undefined){S.nx=S.nx*PW()/ow;S.ny=S.ny*PH()/oh}
 $('or').value=S.land;save();fit();say((v?'Landscape':'Portrait')+' page'+fitWarn())}
function draw(){$('or').value=S.land?1:0;$('sar').checked=S.sar!==0;sv.innerHTML=build();arPanel();if(lastE)badge(lastE)}
// input dialog
function ask(l,f){hideMenu();cb=f;$('dl').textContent=l;$('dv').value='';$('dlg').style.display='flex';$('dv').focus()}
function okd(){const v=parseFloat($('dv').value);if(!(v>0)){say('0-ൽ കൂടുതലുള്ള ഒരു സംഖ്യ ടൈപ്പ് ചെയ്യുക (ദശാംശത്തിന് dot, ഉദാ: 2.5)');$('dv').focus();return}if(document.activeElement)document.activeElement.blur();$('dlg').style.display='none';const f=cb;cb=null;f(v)}
function cancel(){selN=false;selAr=false;if(document.activeElement)document.activeElement.blur();$('dlg').style.display='none';cb=null;mode=null;say('Cancelled');draw()}
$('dok').onclick=okd;$('dx').onclick=cancel;
$('dv').onkeydown=e=>{if(e.key=='Enter')okd()};
document.onkeydown=e=>{if(e.key=='Escape')cancel();else if(e.ctrlKey&&e.key=='z'&&!typing())undo();
 else if(e.key.startsWith('Arrow')&&selSet.size&&!typing()){e.preventDefault();
  const st=(e.shiftKey?5:1)/K(),dx=e.key=='ArrowLeft'?-st:e.key=='ArrowRight'?st:0,dy=e.key=='ArrowUp'?-st:e.key=='ArrowDown'?st:0;
  pushH();selSet.forEach(i=>{S.pts[i].x+=dx;S.pts[i].y+=dy});save();draw()}};
$('sc').onchange=e=>{const v=Math.max(1,+e.target.value||500);e.target.value=v;pushH();S.scale=v;shiftToCentre([...S.pts.keys()]);save();fit();say('Scale 1:'+v+'; drawing പേജിന്റെ നടുവിൽ'+fitWarn())};
// tools
function askSide2(p,q,l1,warn){const P=S.pts[p],Q=S.pts[q],d=Math.hypot(Q.x-P.x,Q.y-P.y),lo=Math.abs(l1-d),hi=l1+d;
 const range=`${nm(p)}–${nm(q)} = ${d.toFixed(2)} m, ${nm(p)}–new = ${l1} m. അതിനാൽ ${nm(q)}–new ${lo.toFixed(2)} മുതൽ ${hi.toFixed(2)} m വരെ ആകണം`;
 ask((warn?`⚠ ${warn} m കൊണ്ട് ത്രികോണം സാധ്യമല്ല! `:'')+range+'. Length (m):',v=>{
  if(v<lo-.005||v>hi+.005){askSide2(p,q,l1,v);return}
  mode={t:'tri2',p,q,l1,l2:Math.min(hi,Math.max(lo,v))};say('Move mouse to the side you want, then click');draw()})}
const sLine=i=>ask('Line length from '+nm(i)+' (m)',v=>{mode={t:'line',p:i,len:v};say('Move mouse to the direction you want, then click')});
const sTri=i=>ask('Length from '+nm(i)+' to the new point (m)',v=>{mode={t:'tri1',p:i,l1:v};say('Now click the 2nd point (e.g. B)')});
const sOff=i=>ask('Distance along the line from '+nm(i)+' to offset foot (m)',v=>{mode={t:'off1',p:i,d:v};say('Click the end point of that baseline (e.g. B)')});
// drawings = connected groups of points
function groups(){const par=S.pts.map((_,i)=>i),f=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i},u=a=>a.forEach(j=>{par[f(j)]=f(a[0])});
 S.lines.forEach(l=>u([l.a,l.b]));S.labs.forEach(l=>u([l.a,l.b]));S.tris.forEach(t=>u(t.p));(S.bd||[]).forEach(b=>u(b.p));
 return S.pts.map((_,i)=>f(i))}
function selectDrawing(i){const g=groups();selSet=new Set([...S.pts.keys()].filter(j=>g[j]===g[i]));sel=-1;selLn=-1;draw();say('ഈ drawing select ആയി. അതിനകത്ത് drag ചെയ്ത് നീക്കാം, അല്ലെങ്കിൽ ⊕ Centre')}
function bbox(ids){if(!ids.length)return null;const x=ids.map(i=>S.pts[i].x),y=ids.map(i=>S.pts[i].y);return{x1:Math.min(...x),x2:Math.max(...x),y1:Math.min(...y),y2:Math.max(...y)}}
function shiftToCentre(ids){const b=bbox(ids);if(!b)return;const dx=PW()/2/K()-(b.x1+b.x2)/2,dy=PH()/2/K()-(b.y1+b.y2)/2;ids.forEach(i=>{S.pts[i].x+=dx;S.pts[i].y+=dy})}
function fitWarn(){const b=bbox([...S.pts.keys()]);if(!b)return'';const w=b.x2-b.x1,h=b.y2-b.y1;
 if(w*K()<=PW()-14&&h*K()<=PH()-17)return'';return` ⚠ പേജിൽ ഒതുങ്ങുന്നില്ല. Scale 1:${Math.ceil(Math.max(w*1000/(PW()-30),h*1000/(PH()-47))/50)*50} ശ്രമിക്കുക`}
function centreDrawing(){hideMenu();const ids=selSet.size>1?[...selSet]:[...S.pts.keys()];if(!ids.length){say('ആദ്യം എന്തെങ്കിലും വരയ്ക്കുക');return}
 commit(()=>shiftToCentre(ids));fit();say('പേജിന്റെ നടുവിലേക്ക് മാറ്റി (Undo = Ctrl+Z)'+fitWarn())}
function newDrawing(){hideMenu();mode={t:'newpt'};selSet=new Set();sel=-1;selLn=-1;draw();say('പുതിയ drawing-ന്റെ ആദ്യ പോയിന്റിന് ഒഴിഞ്ഞ സ്ഥലത്ത് ക്ലിക്ക് ചെയ്യുക (Esc = cancel)')}
// rotate points about a centre; positive = clockwise. Measurements stay on the same side of their line
const flips=l=>{const A=S.pts[l.a],B=S.pts[l.b],a=Math.atan2(B.y-A.y,B.x-A.x);return a>Math.PI/2||a<-Math.PI/2};
function rotState(ids){const b=bbox(ids),set=new Set(ids),both=l=>set.has(l.a)&&set.has(l.b);
 return{cx:(b.x1+b.x2)/2,cy:(b.y1+b.y2)/2,w:b.x2-b.x1,h:b.y2-b.y1,p:ids.map(i=>[i,S.pts[i].x,S.pts[i].y]),
  l:S.lines.filter(both).map(l=>[l,'fl',l.fl?1:0,flips(l)]).concat(S.labs.filter(both).map(l=>[l,'below',l.below?1:0,flips(l)]))}}
function applyRot(r,a){const c=Math.cos(a),s=Math.sin(a);r.p.forEach(([i,x,y])=>{S.pts[i].x=r.cx+(x-r.cx)*c-(y-r.cy)*s;S.pts[i].y=r.cy+(x-r.cx)*s+(y-r.cy)*c});
 r.l.forEach(([l,k,v,f])=>l[k]=flips(l)!==f?1-v:v)}
function askRotate(){ask('എത്ര ഡിഗ്രി തിരിക്കണം (clockwise). Anticlockwise-ന് 360-ൽ നിന്ന് കുറച്ച് കൊടുക്കുക',v=>{const ids=selSet.size>1?[...selSet]:[...S.pts.keys()];if(ids.length<2)return;
 commit(()=>applyRot(rotState(ids),v*Math.PI/180));say(v+'° തിരിച്ചു (Undo = Ctrl+Z)')})}
function hideMenu(){$('menu').style.display='none'}
document.addEventListener('mousedown',e=>{if(!$('menu').contains(e.target))hideMenu()});
sv.oncontextmenu=e=>{e.preventDefault();if(cb)return;const i=near(evPt(e)),it=[],tg=e.target.dataset||{};
 const ti_=+tg.i,ln_=(i<0&&!tg.k)?nearLine(evPt(e)):-1;
 if(ln_>=0){sel=-1;const LT=[['─  Solid line',0],['╌  Dash line','d'],['···  Dotted line','t'],['─·─  Dash-dot line','dd']];
  LT.forEach(([n,v])=>it.push([n+((S.lines[ln_].ls||0)===v?'  ✓':''),()=>commit(()=>{if(v)S.lines[ln_].ls=v;else delete S.lines[ln_].ls})]));it.push(['🗑 Delete this line',()=>{selLn=ln_;selSet=new Set();sel=-1;delSel()}])}
 if(tg.k=='l'||tg.k=='b'){it.push(['⇄ Measurement on the other side',()=>flipLab(tg.k,ti_)]);
  if(tg.k=='l')it.push(['↕ Distance from line…',()=>ask('Distance of this measurement from the line (mm)',v=>commit(()=>{S.lines[ti_].gd=v}))],['🙈 Hide this measurement',()=>commit(()=>{S.lines[ti_].h=1})],['↺ Reset measurement position',()=>commit(()=>{const l=S.lines[ti_];delete l.u;delete l.gd})])}
 if(tg.k=='n')it.push(['↺ Reset name position',()=>commit(()=>{delete S.pts[ti_].no})],['🙈 Hide this name',()=>commit(()=>{S.pts[ti_].hn=1})]);
 if(tg.k=='ar')it.push(['🗑 Remove area text from page',hideAreaText]);
 if(S.sar===0)it.push(['＋ Show area text on page',()=>commit(()=>{S.sar=1})]);
 if(tg.k=='north')it.push(['↻ Arrow angle…',()=>ask('North arrow angle, clockwise (0–360; 360 = മുകളിലേക്ക്)',v=>commit(()=>{S.na=v%360}))],['↺ Reset North arrow',()=>commit(()=>{delete S.nx;delete S.ny;delete S.na})]);
 if(tg.k=='t')it.push(['✎ Edit text box',()=>openTE(ti_)],['🗑 Delete text box',()=>{selTx=-1;commit(()=>S.tx.splice(ti_,1))}]);
 if(i>=0){sel=i;const n=nm(i);it.push(['📏 Line from '+n+' (length → direction)',()=>sLine(i)],['△ Triangle point from '+n+' (2 sides)',()=>sTri(i)],['⟂ 90° Offset from '+n,()=>sOff(i)],['✎ Pencil from '+n+' (then click next point)',()=>{mode={t:'pen',p:i};say('Pencil: click the next point to connect');draw()}],['🗑 Delete '+(selSet.size>1&&selSet.has(i)?selSet.size+' selected points':'point '+n),()=>{if(!(selSet.size>1&&selSet.has(i))){selSet=new Set();sel=i}selLn=-1;delSel()}])}
 if(selSet.size>1&&i<0)it.push(['🗑 Delete '+selSet.size+' selected points',delSel]);
 const gi=i>=0?i:ln_>=0?S.lines[ln_].a:-1;if(gi>=0)it.push(['⬚ Select this drawing',()=>selectDrawing(gi)]);
 it.push(['＋ New drawing',newDrawing],['⊕ Centre on page',centreDrawing],['↻ Rotate by degrees…',askRotate],[S.land?'▯ Portrait page':'▭ Landscape page',()=>setLand(!S.land)],['⬡ Check outer boundary area (click points)',startPoly],['△ Add triangle area (click 3 points)',addArea],['T Add text box here',()=>addTx(mmPt(e))],['✎ Pencil tool (point → point)',penTool],['⬚ Select all',()=>{selSet=new Set(S.pts.keys());sel=-1;draw();say('All selected. Drag any point to move everything')}],['↶ Undo',undo],['✕ Cancel (Esc)',cancel],['🗑 Clear all',clearAll],['❓ Help / Tutorial (F1)',()=>openHelp()]);
 const m=$('menu');m.innerHTML='';
 it.forEach(([t,f])=>{const d=document.createElement('div');d.textContent=t;d.onclick=()=>{hideMenu();f()};m.appendChild(d)});
 m.style.display='block';m.style.left=Math.min(e.clientX,innerWidth-m.offsetWidth-4)+'px';m.style.top=Math.min(e.clientY,innerHeight-m.offsetHeight-4)+'px';draw()};
sv.onmousedown=e=>{dragged=false;if(e.button==1||(e.button==0&&spaceDown)){e.preventDefault();pan={sx:e.clientX,sy:e.clientY,x:vb.x,y:vb.y};if(e.button==0)dragged=true;return}
 if(e.button||cb||(mode&&mode.t!='tbox'))return;const p=evPt(e),i=near(p);
 const dk=e.target.dataset||{},kk=dk.k,di=+dk.i;
 const sb=selSet.size>1?bbox([...selSet]):null,pad=4*ZF()/K(),inSel=!!sb&&p.x>=sb.x1-pad&&p.x<=sb.x2+pad&&p.y>=sb.y1-pad&&p.y<=sb.y2+pad;
 drag={sx:e.clientX,sy:e.clientY,p,last:p,i:di,h:dk.h,t:(mode&&mode.t=='tbox')?'tbox':(kk=='north'||kk=='nrot')?kk:kk=='th'?'th':(inSel&&kk!='t'&&kk!='rot')?'move':kk=='rot'?'rot':kk=='n'?'name':kk=='l'?'lab':kk=='t'?'tx':(i>=0&&selSet.has(i))?'move':'box',moved:false};
 if(kk=='north'){const n=northPos();drag.o={x:n.x-p.x*K(),y:n.y-p.y*K()}}
 if(kk=='t'){const t=S.tx[di];drag.o={x:t.x-p.x*K(),y:t.y-p.y*K()}}};
sv.onmousemove=e=>{lastE=e;badge(e);
 if(pan){const f=vb.w/sv.clientWidth;vb.x=pan.x-(e.clientX-pan.sx)*f;vb.y=pan.y-(e.clientY-pan.sy)*f;setVB();return}
 mouse=evPt(e);
 if(drag){if(!drag.moved&&Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<5)return;
  if(!drag.moved){drag.moved=true;dragged=true;if(drag.t!='box'&&drag.t!='tbox')pushH();if(drag.t=='move'){
   if(S.lines.some(l=>selSet.has(l.a)!=selSet.has(l.b)))say('Moving only the selected points: lines joined to unselected points will change length')}}
  if(drag.t=='north'){S.nx=mouse.x*K()+drag.o.x;S.ny=mouse.y*K()+drag.o.y;selN=true}
  else if(drag.t=='nrot'){const n=northPos();let a=Math.atan2(mouse.x*K()-n.x,n.y-mouse.y*K())*180/Math.PI+180;if(e.shiftKey)a=Math.round(a/15)*15;S.na=Math.round(((a%360)+360)%360*10)/10;say('North arrow: '+S.na+'°')}
  else if(drag.t=='rot'){const k=K();if(!drag.r){drag.r=rotState([...selSet]);drag.a0=Math.atan2(drag.p.y-drag.r.cy,drag.p.x-drag.r.cx)}
   let da=Math.atan2(mouse.y-drag.r.cy,mouse.x-drag.r.cx)-drag.a0;if(e.shiftKey)da=Math.round(da/(Math.PI/12))*(Math.PI/12);drag.da=da;applyRot(drag.r,da);
   say('തിരിവ്: '+((Math.round(da*1800/Math.PI)/10+360)%360).toFixed(1)+'° clockwise (Shift = 15° വീതം)')}
  else if(drag.t=='move'){const dx=mouse.x-drag.last.x,dy=mouse.y-drag.last.y;selSet.forEach(i=>{S.pts[i].x+=dx;S.pts[i].y+=dy});drag.last=mouse}
  else if(drag.t=='name'){const q=S.pts[drag.i],z=ZF();q.no={x:(mouse.x-q.x)*K()/z,y:(mouse.y-q.y)*K()/z}}
  else if(drag.t=='lab'){const l=S.lines[drag.i],k=K(),z=ZF(),A=mm(l.a),B=mm(l.b),m={x:mouse.x*k,y:mouse.y*k},dx=B.x-A.x,dy=B.y-A.y;let a=Math.atan2(dy,dx);if(a>Math.PI/2||a<-Math.PI/2)a+=Math.PI;
   l.u=Math.min(.95,Math.max(.05,((m.x-A.x)*dx+(m.y-A.y)*dy)/(dx*dx+dy*dy)));
   const sd=(m.x-(A.x+dx*l.u))*Math.sin(a)-(m.y-(A.y+dy*l.u))*Math.cos(a),f=(S.msz||9)*.3528*z;l.fl=sd<0?1:0;l.gd=Math.max(.2,(sd<0?-sd-.35*f:sd-.4*f)/z)}
  else if(drag.t=='th'){const t=S.tx[drag.i],k=K(),mx=mouse.x*k,my=mouse.y*k,c=drag.h;
   if(c.includes('e'))t.w=Math.max(10,mx-t.x);if(c.includes('s'))t.h=Math.max(6,my-t.y);
   if(c.includes('w')){const rr=t.x+t.w,nx=Math.min(mx,rr-10);t.w=rr-nx;t.x=nx}if(c.includes('n')){const bb=t.y+t.h,ny=Math.min(my,bb-6);t.h=bb-ny;t.y=ny}}
  else if(drag.t=='tx'){const t=S.tx[drag.i];t.x=mouse.x*K()+drag.o.x;t.y=mouse.y*K()+drag.o.y}
  else box={x1:drag.p.x,y1:drag.p.y,x2:mouse.x,y2:mouse.y};
  draw();return}
 if(mode)draw()};
window.onmouseup=()=>{pan=null;if(!drag)return;const d=drag;drag=null;if(!d.moved)return;
 if(d.t=='tbox'){const b=box;box=null;mode=null;const k=K();newBox(Math.min(b.x1,b.x2)*k,Math.min(b.y1,b.y2)*k,Math.max(Math.abs(b.x2-b.x1)*k,15),Math.max(Math.abs(b.y2-b.y1)*k,8));return}
 if(d.t!='box'){save();draw();return}
 const b=box;box=null;const x1=Math.min(b.x1,b.x2),x2=Math.max(b.x1,b.x2),y1=Math.min(b.y1,b.y2),y2=Math.max(b.y1,b.y2);
 selSet=new Set();S.pts.forEach((p,i)=>{if(p.x>=x1&&p.x<=x2&&p.y>=y1&&p.y<=y2)selSet.add(i)});sel=-1;draw();
 say(selSet.size?selSet.size+' points selected. Drag one of them to move all (arrow keys nudge)':'Nothing selected')};
sv.onclick=e=>{if(dragged){dragged=false;return}if(cb)return;hideMenu();const p=evPt(e),m=mode,i=(m&&m.t=='poly')?nearPx(p,12):near(p),tg=e.target.dataset||{};
 if(!m&&(tg.k=='north'||tg.k=='nrot')){selN=true;selSet=new Set();sel=-1;selLn=-1;draw();say('North arrow: drag ചെയ്ത് നീക്കാം, നീല dot കൊണ്ട് തിരിക്കാം');return}
 selN=false;selAr=false;
 if(!m&&tg.k=='ar'){selAr=true;selSet=new Set();sel=-1;selLn=-1;selTx=-1;draw();say('വിസ്തീർണ്ണം select ആയി. ഒഴിവാക്കാൻ Delete അമർത്തുക');return}
 if(!m&&e.detail==2&&!tg.k){const l=i<0?nearLine(p):-1;if(i>=0||l>=0){selectDrawing(i>=0?i:S.lines[l].a);return}}
 if(!m&&tg.k){if(tg.k=='t')openTE(+tg.i);else if(tg.k!='n'&&tg.k!='th'&&tg.k!='rot')flipLab(tg.k,+tg.i);return}
 if(!m){
  if(!S.pts.length){commit(()=>{sel=addPt(p.x,p.y)});say('Point A placed. Right-click on A for tools')}
  else if(i>=0){selSet=new Set();sel=i;selLn=-1;draw();say(nm(i)+' selected. Right-click on it for tools')}
  else{selSet=new Set();sel=-1;selLn=nearLine(p);draw();say(selLn>=0?'Line selected. Press Delete to remove it, right-click to change line type':'Right-click on a point to open the tools. Drag on empty paper to select. F1 = Help')};
  return}
 if(m.t=='newpt'){if(i>=0){say('ഒഴിഞ്ഞ സ്ഥലത്ത് ക്ലിക്ക് ചെയ്യുക');return}mode=null;
  commit(()=>{sel=addPt(p.x,p.y)});say('പോയിന്റ് '+nm(sel)+' വെച്ചു. അതിൽ right-click ചെയ്ത് വരയ്ക്കൽ തുടരാം');return}
 if(m.t=='line'){const a=dirTo(S.pts[m.p],p),q=S.pts[m.p];mode=null;
  commit(()=>{const j=addPt(q.x+Math.cos(a)*m.len,q.y+Math.sin(a)*m.len);addLine(m.p,j);sel=j});say('Line drawn. Right-click on the new point to continue')}
 else if(m.t=='tri1'||m.t=='off1'){
  if(i<0||i==m.p){say('Click on an existing point (Snap to points ON)');return}
  mode=null;
  if(m.t=='tri1')askSide2(m.p,i,m.l1);
  else ask('Offset distance at 90° (m)',v=>{mode={t:'off2',p:m.p,q:i,d:m.d,o:v};say('Move mouse to the side you want, then click')})}
 else if(m.t=='tri2'){const c=tri(S.pts[m.p],S.pts[m.q],m.l1,m.l2,p);mode=null;
  if(!c){say('Triangle not possible with these lengths');draw();return}
  commit(()=>{const j=addPt(c.x,c.y);addLine(m.p,j);addLine(m.q,j);S.tris.push({p:[m.p,m.q,j]});sel=j});say('Triangle added. Area is shown below')}
 else if(m.t=='off2'){const o=off(S.pts[m.p],S.pts[m.q],m.d,m.o,p);mode=null;if(!o)return;
  commit(()=>{const f=addPt(o.fx,o.fy,false),j=addPt(o.x,o.y);addLine(f,j,'o');S.labs.push({a:m.p,b:f,below:1});S.tris.push({p:[m.p,f,j],off:1,part:1,q:m.q,sg:1});sel=j});say('Offset drawn; its triangle area is added below')}
 else if(m.t=='pen'){if(i<0){say('Click on a point (Snap to points ON)');return}
  if(m.p<0){mode={t:'pen',p:i};draw();say('Click the next point to connect');return}
  if(i==m.p){mode={t:'pen',p:-1};draw();say('Pencil released. Click a point to start again');return}
  const a=m.p,ex=S.lines.some(l=>(l.a==a&&l.b==i)||(l.a==i&&l.b==a));mode={t:'pen',p:-1};
  if(!ex)commit(()=>addLine(a,i));else draw();say('Connected. Click a point to start the next line (Esc = stop pencil)')}
 else if(m.t=='tarea'){if(i<0){say('Click on a point (Snap to points ON)');return}if(m.pts.includes(i))return;m.pts.push(i);
  if(m.pts.length==3){const q=m.pts;mode=null;commit(()=>{S.tris.push({p:q})});say('Triangle area added below')}else say('Click point '+(m.pts.length+1)+' of 3')}
 else if(m.t=='poly'){if(i<0){say('Click on a point (Snap to points ON)');return}
  if(i==m.pts[0]&&m.pts.length>=3){finishPoly();return}if(m.pts.includes(i))return;m.pts.push(i);
  m.matched=matchPoly(m.pts);const mi=matchedInfo(m.matched);
  const a=polyA(m.pts.map(j=>S.pts[j])).a;say('Boundary: '+m.pts.length+' points, area '+a.toFixed(2)+' m² ('+(a/40.4686).toFixed(2)+' cents)'+(mi.length?'; matched: '+mi.map(y=>y.lb).join(', '):'')+'. Click the first point again or press Enter to finish');draw()}
 else if(m.t=='tbox'){mode=null;newBox(p.x*K(),p.y*K(),70,25)}};
// DXF (R12 ASCII): real size in metres, origin = bottom-left of the page
function dxfText(){pdfMode=true;try{
 const o=[],g=(...a)=>{for(let i=0;i<a.length;i+=2)o.push(a[i],a[i+1])},k=K(),H=PH(),
  X=x=>(x/k).toFixed(4),Y=y=>((H-y)/k).toFixed(4),M=v=>(v/k).toFixed(4),
  U=t=>Array.from(String(t).replace(/²/g,'2').replace(/−/g,'-'),c=>c.codePointAt(0)<128?c:'\\U+'+c.codePointAt(0).toString(16).toUpperCase().padStart(4,'0')).join('');
 const line=(la,x1,y1,x2,y2,lt)=>{g(0,'LINE',8,la);if(lt)g(6,lt);g(10,X(x1),20,Y(y1),30,0,11,X(x2),21,Y(y2),31,0)};
 const text=(la,x,y,h,t,rot=0,al=1)=>{g(0,'TEXT',8,la,10,X(x),20,Y(y),30,0,40,M(h),1,U(t),50,rot.toFixed(3),7,'STANDARD');if(al)g(72,al,11,X(x),21,Y(y),31,0)};
 const poly=(la,pts)=>{g(0,'POLYLINE',8,la,66,1,70,1,10,0,20,0,30,0);pts.forEach(q=>g(0,'VERTEX',8,la,10,X(q.x),20,Y(q.y),30,0));g(0,'SEQEND',8,la)};
 const LT=[['CONTINUOUS',[]],['DASHED',[3,-1.5]],['DOTTED',[.4,-1.2]],['DASHDOT',[4,-1.2,.4,-1.2]]];
 const layers=[['FRAME',8],['BOUNDARY',3],['LINES',7],['OFFSET',5],['POINTS',1],['NAMES',7],['DIMENSIONS',7],['AREA',3],['NORTH',7],['TEXT',7]];
 g(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1009',9,'$EXTMIN',10,0,20,0,30,0,9,'$EXTMAX',10,M(PW()),20,M(H),30,0,0,'ENDSEC');
 g(0,'SECTION',2,'TABLES',0,'TABLE',2,'LTYPE',70,LT.length);
 LT.forEach(([n,d])=>{g(0,'LTYPE',2,n,70,0,3,n,72,65,73,d.length,40,M(d.reduce((a,v)=>a+Math.abs(v),0)));d.forEach(v=>g(49,M(v)))});
 g(0,'ENDTAB',0,'TABLE',2,'LAYER',70,layers.length);layers.forEach(([n,c])=>g(0,'LAYER',2,n,70,0,62,c,6,'CONTINUOUS'));
 g(0,'ENDTAB',0,'TABLE',2,'STYLE',70,1,0,'STYLE',2,'STANDARD',70,0,40,0,41,1,50,0,71,0,42,2.5,3,'Nirmala.ttf',4,'',0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'ENTITIES');
 poly('FRAME',[{x:5,y:5},{x:PW()-5,y:5},{x:PW()-5,y:H-5},{x:5,y:H-5}]);
 bdData().forEach(b=>poly('BOUNDARY',b.xy.map(q=>({x:q.x*k,y:q.y*k}))));
 const fs=(S.msz||9)*.3528,fn=(S.nsz||11)*.3528,dim=L=>text('DIMENSIONS',L.g.x,L.g.y,fs*.72,L.t,-L.g.deg);
 S.lines.forEach(l=>{const a=mm(l.a),b=mm(l.b);line(l.k=='o'?'OFFSET':'LINES',a.x,a.y,b.x,b.y,{d:'DASHED',t:'DOTTED',dd:'DASHDOT'}[l.ls]);if(S.sm&&!l.h)dim(LB(l.a,l.b,l.fl,l.u,l.gd))});
 if(S.sm)S.labs.forEach(l=>dim(LB(l.a,l.b,l.below,l.u,l.gd)));
 S.pts.forEach((p,i)=>{const q=mm(i);g(0,'POINT',8,'POINTS',10,X(q.x),20,Y(q.y),30,0);
  if(p.q&&S.sn&&!p.hn){const t=pn(p),w=t.length*.62*fn,d=p.no||{x:1.3+w/2,y:-(1.3+.4*fn)};text('NAMES',q.x+d.x,q.y+d.y+.35*fn,fn*.72,t)}});
 if(S.north!==0){const n=northPos(),r=n.a*Math.PI/180,at=(x,y)=>({x:n.x+x*Math.cos(r)-y*Math.sin(r),y:n.y+x*Math.sin(r)+y*Math.cos(r)}),
   seg=(A,B)=>line('NORTH',A.x,A.y,B.x,B.y),tip=at(0,-10),L=at(-3,-1),R=at(3,-1),m=at(0,-3),N=at(0,-14);
  seg(at(0,10),tip);[L,R].forEach(c=>{seg(tip,c);seg(c,m)});text('NORTH',N.x,N.y+1.8,3.6,'N')}
 (S.tx||[]).forEach(t=>{const f=t.fs*.3528,al=t.al=='c'?1:t.al=='r'?2:0;
  if(!t.w){const r=(t.rot||0)*Math.PI/180;t.s.split('\n').forEach((s,j)=>{if(s)text('TEXT',t.x-Math.sin(r)*j*1.25*f,t.y+Math.cos(r)*j*1.25*f,f*.72,s,-(t.rot||0),al)});return}
  const ln=wrapTx(t.s,t.fam,t.b,f,t.w-4),lh=1.25*f,y0=t.va=='m'?t.y+(t.h-ln.length*lh)/2:t.va=='b'?t.y+t.h-2-ln.length*lh:t.y+2,x=al==1?t.x+t.w/2:al==2?t.x+t.w-2:t.x+2;
  ln.forEach((s,j)=>{if(s)text('TEXT',x,y0+f*.9+j*lh,f*.72,s,0,al)});if(t.bd)poly('TEXT',[{x:t.x,y:t.y},{x:t.x+t.w,y:t.y},{x:t.x+t.w,y:t.y+t.h},{x:t.x,y:t.y+t.h}])});
 const ar=S.sar===0?[]:areas();ar.forEach((t,i)=>text('AREA',10,H-10-(ar.length-1-i)*5,2.6,t,0,0));
 text('AREA',PW()-10,H-10,2.2,'Scale 1:'+S.scale,0,2);
 g(0,'ENDSEC',0,'EOF');return o.join('\r\n')+'\r\n'}finally{pdfMode=false}}
function dxf(){if(!S.pts.length){say('ആദ്യം എന്തെങ്കിലും വരയ്ക്കുക');return}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([dxfText()],{type:'application/dxf'}));a.download='land-sketch.dxf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);say('DXF download ചെയ്തു (യൂണിറ്റ്: മീറ്റർ)')}
function pdf(){if(!window.jspdf){say('PDF library not loaded (internet needed)');return}
 const W=PW(),H=PH();pdfMode=true;const h=build();pdfMode=false;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W*10}" height="${H*10}" viewBox="0 0 ${W} ${H}">${h}</svg>`,img=new Image();
 img.onload=()=>{const c=document.createElement('canvas');c.width=W*10;c.height=H*10;c.getContext('2d').drawImage(img,0,0);
  const d=new jspdf.jsPDF({unit:'mm',format:'a4',orientation:W>H?'l':'p'});d.addImage(c.toDataURL('image/jpeg',.93),'JPEG',0,0,W,H);d.save('land-sketch.pdf')};
 img.onerror=()=>say('PDF export failed');img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)}
const ICON={line:'📏',tri1:'△',tri2:'△',off1:'⟂',off2:'⟂',pen:'✏️',tarea:'△',poly:'⬡',tbox:'▭',newpt:'＋'};
function badge(e){const b=$('bd'),ic=mode?ICON[mode.t]:'';if(!ic||cb){b.style.display='none';return}
 b.textContent=ic;b.style.display='block';b.style.left=(e.clientX+14)+'px';b.style.top=(e.clientY+14)+'px'}
sv.onmouseleave=()=>{$('bd').style.display='none'};
function penTool(){hideMenu();mode={t:'pen',p:-1};draw();say('Pencil: click a point to start, then click another point to connect. Esc to stop')}
function setVB(){const cw=sv.clientWidth||innerWidth,ch=sv.clientHeight||innerHeight;sv.setAttribute('viewBox',vb.x+' '+vb.y+' '+vb.w+' '+vb.w*ch/cw);$('zm').textContent=Math.round(100*fitW()/vb.w)+'%';saveView();draw()}
function mmPt(e){const p=sv.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(sv.getScreenCTM().inverse())}
function zoomAt(q,f){const w=Math.min(fitW()*4,Math.max(4,vb.w*f)),r=w/vb.w;vb={x:q.x-(q.x-vb.x)*r,y:q.y-(q.y-vb.y)*r,w};setVB()}
function zoomBy(f){zoomAt({x:vb.x+vb.w/2,y:vb.y+vb.w*sv.clientHeight/sv.clientWidth/2},f)}
function fit(){const cw=sv.clientWidth||innerWidth,ch=sv.clientHeight||innerHeight,bh=$('bar').offsetHeight,w=fitW(),f=w/cw;vb={w,x:PW()/2-w/2,y:PH()/2-(bh+(ch-bh-40)/2)*f};setVB()}
document.addEventListener('wheel',e=>{if(e.target.closest&&e.target.closest('#bar,#dlg,#menu,#set,#te,#ar,#hp'))return;
 e.preventDefault();const d=e.deltaY*(e.deltaMode==1?33:1);zoomAt(mmPt(e),Math.exp(d*0.0018))},{passive:false});
document.addEventListener('keydown',e=>{if(typing()||e.ctrlKey)return;
 if(e.key=='+'||e.key=='=')zoomBy(1/1.3);else if(e.key=='-')zoomBy(1.3);else if(e.key=='0')fit()});
document.addEventListener('keydown',e=>{if(e.code=='Space'&&!typing()){e.preventDefault();spaceDown=true}});
document.addEventListener('keyup',e=>{if(e.code=='Space')spaceDown=false});
addEventListener('blur',()=>{spaceDown=false;pan=null});
$('nf').onchange=e=>{S.fmt=e.target.value;save();draw()};
let ti=-1;
function newBox(x,y,w,h){commit(()=>{S.tx.push({x,y,w,h,s:'',fs:14,fam:'Default',al:'l',va:'t',b:0,rot:0,tc:'#000000',bd:1,fl:0,fc:'#fff7cc'})});openTE(S.tx.length-1)}
function addTx(p){newBox(p.x,p.y,70,25)}
function tboxTool(){hideMenu();mode={t:'tbox'};say('Drag on the paper to draw a text box (a single click = default size). Esc = cancel');draw()}
function openTE(i){ti=i;selTx=i;const t=S.tx[i];$('tt').value=t.s;$('tf').value=t.fam;$('ts').value=t.fs;$('ta').value=t.al;$('tb').checked=!!t.b;$('tr').value=t.rot||0;$('tr').disabled=!!t.w;
 $('tw').value=t.w?Math.round(t.w):'';$('thh').value=t.w?Math.round(t.h):'';$('tw').disabled=$('thh').disabled=$('tva').disabled=!t.w;$('tva').value=t.va||'t';$('tcol').value=t.tc||'#000000';$('tbd').checked=!!t.bd;$('tfl').checked=!!t.fl;$('tfc').value=t.fc||'#fff7cc';
 $('te').style.display='block';$('tt').focus();draw()}
function teUp(){const t=S.tx[ti];if(!t)return;t.s=$('tt').value;t.fam=$('tf').value;t.fs=+$('ts').value||12;t.al=$('ta').value;t.b=$('tb').checked?1:0;t.rot=+$('tr').value||0;
 if(t.w){t.w=Math.max(10,+$('tw').value||t.w);t.h=Math.max(6,+$('thh').value||t.h);t.va=$('tva').value}t.tc=$('tcol').value;t.bd=$('tbd').checked?1:0;t.fl=$('tfl').checked?1:0;t.fc=$('tfc').value;save();draw()}
['tt','tf','ts','ta','tb','tr','tw','thh','tva','tcol','tbd','tfl','tfc'].forEach(id=>$(id).oninput=teUp);
$('tk').onclick=()=>{if(document.activeElement)document.activeElement.blur();$('te').style.display='none';ti=-1;selTx=-1;draw()};
$('td').onclick=()=>{if(ti>=0)commit(()=>S.tx.splice(ti,1));$('tk').onclick()};
$('tc').onclick=()=>{const t=S.tx[ti];if(!t)return;if(t.w)t.x=PW()/2-t.w/2;else{t.x=PW()/2;t.al='c';$('ta').value='c'}save();draw()};
function initUI(){['mf','nf2','tf'].forEach(id=>{$(id).innerHTML=Object.keys(FONTS).map(f=>`<option>${f}</option>`).join('')});
 const d=(k,v)=>{if(S[k]===undefined)S[k]=v};d('gap',1.2);d('mfam','Default');d('msz',9);d('nfam','Default');d('nsz',11);d('sn',1);d('sm',1);d('north',1);d('sar',1);if(!S.tx)S.tx=[];if(!S.bd)S.bd=[];S.tris=S.tris.map(t=>Array.isArray(t)?{p:t}:t);
 $('sg').value=S.gap;$('mf').value=S.mfam;$('mz').value=S.msz;$('nf2').value=S.nfam;$('nz').value=S.nsz;$('shn').checked=!!S.sn;$('shm').checked=!!S.sm;$('shr').checked=!!S.north;$('sar').checked=!!S.sar;
 ['sg','mf','mz','nf2','nz','shn','shm','shr','sar'].forEach(id=>$(id).oninput=()=>{S.gap=Math.max(.2,+$('sg').value||1.2);S.mfam=$('mf').value;S.msz=+$('mz').value||9;S.nfam=$('nf2').value;S.nsz=+$('nz').value||11;S.sn=$('shn').checked?1:0;S.sm=$('shm').checked?1:0;S.north=$('shr').checked?1:0;S.sar=$('sar').checked?1:0;save();draw()});
 $('uh').onclick=()=>commit(()=>{S.lines.forEach(l=>delete l.h);S.pts.forEach(p=>delete p.hn)});offTris()}
function offTris(){S.lines.forEach(l=>{if(l.k!='o')return;const f=l.a,j=l.b;if(S.tris.some(t=>t.off&&t.p[1]===f&&t.p[2]===j))return;const lab=S.labs.find(x=>x.b===f);if(!lab)return;S.tris.push({p:[lab.a,f,j],off:1,part:1,sg:1})})}
const offFoot=t=>t.part==2?t.p[0]:t.p[1];
function offGroup(i){const t=S.tris[i],f=offFoot(t);return S.tris.map((u,k)=>[u,k]).filter(([u])=>u.off&&offFoot(u)===f&&u.p[2]===t.p[2])}
function toggleSg(i){(S.tris[i].off?offGroup(i).map(x=>x[0]):[S.tris[i]]).forEach(u=>u.sg=-(u.sg||1))}
function toggleTwo(i){const t=S.tris[i],g=offGroup(i),has=g.find(([u])=>u.part==2);if(has){S.tris.splice(has[1],1);return}
 S.tris.push({p:[offFoot(t),t.q,t.p[2]],off:1,part:2,q:t.q,sg:t.sg||1})}
function offBtn(x){const pm=`<button data-sg="${x.i}" title="Plus / minus (minus = ആകെയിൽ നിന്ന് കുറയ്ക്കും)" style="min-width:64px${x.sg<0?';background:#fecaca':''}">${x.sg<0?'− minus':'+ plus'}</button>`;
 if(!x.off)return pm;const two=offGroup(x.i).some(([u])=>u.part==2);
 return pm+(x.part!=2?`<button data-two="${x.i}" title="Second triangle F-Q-J">${two?'− 2nd':'+ 2nd'}</button>`:'')}
onresize=()=>setVB();
const K_=t=>`<kbd>${t}</kbd>`;
const HELP=[['വീഡിയോ ഗൈഡ്',`<h3>📹 ആപ്പ് എങ്ങനെ ഉപയോഗിക്കാം (വീഡിയോ)</h3><p>ഈ വീഡിയോയിൽ Line, Triangle point, 90° Offset, Pencil, Check outer boundary എന്നീ ടൂളുകൾ ഉപയോഗിച്ച് ഒരു ഭൂമിയുടെ അതിർത്തി വരച്ച് ആകെ വിസ്തീർണ്ണം കണ്ടെത്തുന്നത് കാണിക്കുന്നു. (ശബ്ദം: കമ്പ്യൂട്ടർ ശബ്ദത്തിൽ ഉള്ള വിവരണം ആണ്, വ്യക്തമല്ലെങ്കിൽ താഴെയുള്ള എഴുത്ത് വായിക്കുക.)</p><video controls playsinline style="width:100%;max-width:640px;border-radius:8px;display:block;margin:8px 0;background:#000" preload="metadata" src="doc/alavu_compressed_V1.mp4"></video><h3>സ്ക്രിപ്റ്റ് (സമയം അനുസരിച്ച്)</h3><ol style="padding-left:18px;line-height:1.7"><li>0:00 – ഇത് ഭൂമി രേഖ ഡ്രോയിംഗ് ടൂളിന്റെ ഒരു ഡെമോ ആണ്. പേപ്പറിൽ ക്ലിക്ക് ചെയ്ത് പോയിന്റ് A ഇടുന്നു.</li><li>0:06 – A യിൽ റൈറ്റ് ക്ലിക്ക് ചെയ്താൽ Line, Triangle, Offset ടൂളുകൾ കിട്ടും.</li><li>0:08 – Line ടൂൾ ഉപയോഗിച്ച് ദിശയും നീളവും കൊടുത്ത് B പോയിന്റിലേക്ക് ഒരു ബേസ്‌ലൈൻ വരക്കുന്നു.</li><li>0:22 – Triangle point ടൂൾ വഴി A, B എന്നിവയിൽ നിന്നുള്ള രണ്ട് അളവുകൾ കൊടുത്ത് C പോയിന്റ് ഉണ്ടാക്കുന്നു.</li><li>0:35 – ട്രയാംഗിൾ ചേർന്നു കഴിഞ്ഞാൽ അതിന്റെ ഏരിയ താഴെ ഓട്ടോമാറ്റിക് ആയി കാണിക്കും.</li><li>0:44 – ബേസ്‌ലൈനിൽ നിന്ന് 90° Offset എടുത്ത് വേറൊരു പോയിന്റ് ഉണ്ടാക്കാം.</li><li>1:02 – Offset വരച്ചാൽ അതിന്റെ ത്രികോണത്തിന്റെ ഏരിയയും താഴെ ചേരും.</li><li>1:08 – Pencil ടൂൾ ഉപയോഗിച്ച് പോയിന്റുകൾ തമ്മിൽ നേരിട്ട് ലൈൻ വരക്കാം.</li><li>1:18 – അളവ് ലേബൽ വേണമെങ്കിൽ ഡ്രാഗ് ചെയ്ത് മറ്റൊരു വശത്തേക്ക് മാറ്റാം.</li><li>1:54 – ഇതുപോലെ വേറെ ഒരു Offset കൂടി എടുത്ത് D പോയിന്റ് ഉണ്ടാക്കുന്നു.</li><li>2:40 – എല്ലാ പോയിന്റുകളും ആയിക്കഴിഞ്ഞാൽ, ⬡ Check outer boundary ടൂൾ എടുത്ത് പുറം അതിരിലെ പോയിന്റുകൾ ക്രമത്തിൽ ക്ലിക്ക് ചെയ്യുക.</li><li>2:46 – ഓരോ പോയിന്റ് ചേർക്കുമ്പോഴും ആകെ ഏരിയ തത്സമയം കാണിക്കും.</li><li>2:55 – ആദ്യത്തെ പോയിന്റിൽ തിരിച്ചു ക്ലിക്ക് ചെയ്താൽ അതിർത്തി പൂർത്തിയാകും. മൊത്തം വിസ്തീർണ്ണം ചതുരശ്ര മീറ്ററിലും സെന്റിലും താഴെ കാണാം.</li></ol>`],['തുടക്കം',`<h3>1. തുടങ്ങാൻ</h3><p>വെളുത്ത പേപ്പറിൽ എവിടെയെങ്കിലും <b>ഇടത് ക്ലിക്ക്</b> ചെയ്യുക — ഇതാണ് <b>ആദ്യ പോയിന്റ്</b> (A). ഏത് പോയിന്റിലും <b>വലത് ക്ലിക്ക്</b> (right-click) ചെയ്താൽ ടൂളുകളുടെ മെനു വരും.</p>
<h3>2. പേജ് കാണാൻ</h3><p><b>Mouse wheel</b> = സൂം ഇൻ/ഔട്ട്. ${K_('Space')} അമർത്തിപ്പിടിച്ച് drag ചെയ്താൽ (അല്ലെങ്കിൽ middle button drag) പേജ് നീക്കാം. <b>Fit</b> ബട്ടൺ A4 പൂർണ്ണമായി കാണിക്കും. സൂം ചെയ്താലും അക്കങ്ങളും പേരുകളും ഒരേ വലിപ്പത്തിൽ നിൽക്കും.</p>
<h3>3. സേവ്</h3><p>നിങ്ങൾ ചെയ്യുന്നതെല്ലാം ഈ ബ്രൗസറിൽ <b>തനിയെ സേവ്</b> ആകും (മുകളിൽ "✓ Saved"). പേജ് refresh ചെയ്താലും തിരികെ വരും. മറ്റൊരു ഫോണിലേക്കോ കമ്പ്യൂട്ടറിലേക്കോ മാറ്റാൻ <b>💾 Save file</b> ഉപയോഗിക്കുക.</p>
<h3>4. അളവും സ്കെയിലും</h3><p>നീളങ്ങൾ എല്ലാം <b>മീറ്ററിൽ</b> ടൈപ്പ് ചെയ്യുക. മുകളിലെ <b>Scale 1:N</b> (സാധാരണ 1:500) പേപ്പറിൽ എത്ര വലുപ്പത്തിൽ വരയ്ക്കണമെന്ന് നിശ്ചയിക്കുന്നു.</p>`],
['വരയ്ക്കൽ',`<h3>📏 Line (നീളം + ദിശ)</h3><p>പോയിന്റിൽ right-click → <b>Line</b> → നീളം ടൈപ്പ് ചെയ്ത് Enter → മൗസ് കൊണ്ട് ദിശ കാണിച്ച് ക്ലിക്ക് ചെയ്യുക. <b>Angle snap 15°</b> ഓൺ ആക്കിയാൽ ദിശ 15° ഘട്ടങ്ങളിൽ നിൽക്കും. <b>Snap to points</b> ഓൺ ആണെങ്കിൽ നിലവിലുള്ള പോയിന്റിന്റെ ദിശയിലേക്ക് ഒട്ടും.</p>
<h3>△ Triangle point (രണ്ട് വശങ്ങൾ)</h3><p>A യിൽ right-click → <b>Triangle point</b> → A→C നീളം ടൈപ്പ് ചെയ്യുക → B പോയിന്റ് ക്ലിക്ക് ചെയ്യുക → B→C നീളം ടൈപ്പ് ചെയ്യുക → മൗസ് ഇടത്/വലത് കൊണ്ടുപോയി വശം തിരഞ്ഞ് ക്ലിക്ക് ചെയ്യുക. C പോയിന്റും രണ്ട് വരകളും വരും; ത്രികോണത്തിന്റെ വിസ്തീർണ്ണം താഴെ പാനലിൽ കാണും.</p>
<h3>⟂ 90° Offset</h3><p>A യിൽ right-click → <b>Offset</b> → baseline-ൽ A യിൽ നിന്നുള്ള ദൂരം (chainage) ടൈപ്പ് ചെയ്യുക → baseline-ന്റെ അറ്റത്തെ പോയിന്റ് (B) ക്ലിക്ക് ചെയ്യുക → offset നീളം ടൈപ്പ് ചെയ്യുക → വശം തിരഞ്ഞ് ക്ലിക്ക് ചെയ്യുക. നീല നിറത്തിലുള്ള offset വരയും chainage അളവും വരും.</p>
<h3>✏ Pencil</h3><p>ടൂൾബാറിലെ <b>✏ Pencil</b> (അല്ലെങ്കിൽ ${K_('P')}). ഒരു പോയിന്റ് ക്ലിക്ക് = തുടക്കം; അടുത്ത പോയിന്റ് ക്ലിക്ക് = വര വരും, പെൻസിൽ ഒഴിയും. വീണ്ടും ഒരു പോയിന്റ് ക്ലിക്ക് ചെയ്ത് അടുത്ത വര വരയ്ക്കാം. ${K_('Esc')} = നിർത്താൻ.</p>
<h3>വരയുടെ തരം</h3><p>വരയിൽ <b>right-click</b> → Solid / Dash / Dotted / Dash-dot.</p>`],
['എഡിറ്റും ഡിലീറ്റും',`<h3>തിരഞ്ഞെടുക്കൽ (Select)</h3><p>പോയിന്റ് / വരയിൽ ക്ലിക്ക്. ഒഴിഞ്ഞ പേപ്പറിൽ <b>drag</b> ചെയ്താൽ ബോക്സ് സെലക്ട്. ${K_('Ctrl')}+${K_('A')} = എല്ലാ പോയിന്റുകളും. തിരഞ്ഞെടുത്ത ഒരു പോയിന്റ് <b>drag</b> ചെയ്താൽ എല്ലാം ഒരുമിച്ച് നീങ്ങും. ${K_('←')}${K_('→')}${K_('↑')}${K_('↓')} = ചെറുതായി നീക്കാം (${K_('Shift')} = 5 mm).</p>
<h3>പേജിൽ നീക്കാനും നടുവിലാക്കാനും</h3><p>വരയിൽ / പോയിന്റിൽ <b>double-click</b> = ആ drawing മുഴുവൻ select. ഓറഞ്ച് ബോക്സിനകത്ത് drag ചെയ്ത് നീക്കാം. <b>⊕ Centre</b> = select ചെയ്തത് (ഇല്ലെങ്കിൽ എല്ലാം) പേജിന്റെ നടുവിലേക്ക്. Scale മാറ്റിയാൽ തനിയെ നടുവിൽ വരും.</p><h3>North-ലേക്ക് തിരിക്കാൻ</h3><p>Drawing double-click ചെയ്ത് select ചെയ്യുക. മുകളിലെ <b>നീല dot</b> drag ചെയ്ത് പേജിലെ N arrow-യ്ക്ക് അനുസരിച്ച് തിരിക്കുക (${K_('Shift')} = 15° വീതം). കൃത്യ ഡിഗ്രിക്ക് right-click → <b>Rotate by degrees</b>.</p><h3>പേജിലെ വിസ്തീർണ്ണം ഒഴിവാക്കാൻ</h3><p>താഴെയുള്ള എഴുത്തിൽ ക്ലിക്ക് ചെയ്ത് ${K_('Delete')} അമർത്തുക, അല്ലെങ്കിൽ ⚙ Settings → <b>Show area text on page</b> ഓഫ് ആക്കുക. PDF / DXF-ലും വരില്ല.</p><h3>Landscape page, North arrow</h3><p>മുകളിലെ <b>Page</b> list-ൽ Portrait / Landscape. N arrow drag ചെയ്ത് നീക്കാം; ക്ലിക്ക് ചെയ്താൽ വരുന്ന നീല dot കൊണ്ട് തിരിക്കാം. Right-click → angle / reset.</p><h3>രണ്ടാമത്തെ drawing</h3><p><b>＋ New drawing</b> → ഒഴിഞ്ഞ സ്ഥലത്ത് ക്ലിക്ക്. ഓരോ drawing-ന്റെയും വിസ്തീർണ്ണം വേറെ കാണിക്കും.</p><h3>🗑 ഡിലീറ്റ്</h3><p>പോയിന്റ് / വര / ടെക്സ്റ്റ് ബോക്സ് തിരഞ്ഞെടുത്ത് ${K_('Delete')} അമർത്തുക (അല്ലെങ്കിൽ ബാറിലെ <b>🗑 Delete</b>), അല്ലെങ്കിൽ right-click → <b>Delete point / Delete this line</b>. പോയിന്റ് ഡിലീറ്റ് ചെയ്താൽ അതിന്റെ വരകളും, അത് ഉൾപ്പെട്ട triangle / boundary വിസ്തീർണ്ണങ്ങളും പോകും. തെറ്റിയാൽ ${K_('Ctrl')}+${K_('Z')} (Undo); വീണ്ടും വേണമെങ്കിൽ ${K_('Ctrl')}+${K_('Y')} (Redo).</p>
<h3>അളവുകൾ (measurements)</h3><p>അളവിൽ <b>ക്ലിക്ക്</b> = വരയുടെ മറുവശത്തേക്ക് മാറും. <b>Drag</b> = എവിടെയും മാറ്റാം (വരയ്ക്ക് സമാന്തരമായി). Right-click: <b>Distance from line…</b>, മറയ്ക്കുക, പഴയ സ്ഥാനത്തേക്ക്. ⚙ Settings-ൽ എല്ലാ അളവുകൾക്കുമുള്ള ദൂരം, font, വലിപ്പം, കാണിക്കുക/മറയ്ക്കുക എന്നിവ മാറ്റാം. നിങ്ങൾ മാറ്റുന്നതുവരെ അളവുകൾ തനിയെ മാറില്ല.</p>
<h3>പോയിന്റ് പേരുകൾ (A,B,C / 1,2,3)</h3><p>മുകളിലെ <b>Points</b> dropdown കൊണ്ട് A,B,C അല്ലെങ്കിൽ 1,2,3 തിരഞ്ഞെടുക്കാം. പേരിൽ <b>drag</b> ചെയ്ത് മാറ്റാം; right-click → reset / hide. ⚙ Settings-ൽ <b>Show point names</b> ഓഫ് ആക്കിയാൽ എല്ലാ പേരുകളും മറയും. <b>Unhide all</b> കൊണ്ട് മറച്ചവ തിരികെ വരും.</p>`],
['ടെക്സ്റ്റ് ബോക്സ്',`<h3>PPT സ്ലൈഡ് പോലെ ടെക്സ്റ്റ് ബോക്സ്</h3><p>ടൂൾബാറിലെ <b>T Text box</b> (അല്ലെങ്കിൽ ${K_('N')}) അമർത്തി പേപ്പറിൽ <b>drag</b> ചെയ്ത് ബോക്സ് വരയ്ക്കുക. വെറുതെ ക്ലിക്ക് ചെയ്താൽ സാധാരണ വലിപ്പത്തിൽ ബോക്സ് വരും (വലത് ക്ലിക്ക് → Add text box here എന്നതും ഉപയോഗിക്കാം).</p>
<h3>ടെക്സ്റ്റ് ചേർക്കാൻ</h3><p>ഇടത് വശത്തെ പാനലിൽ ടെക്സ്റ്റ് ടൈപ്പ് ചെയ്യുക. ബോക്സിന്റെ വീതി അനുസരിച്ച് വാക്കുകൾ തനിയെ അടുത്ത വരിയിലേക്ക് മാറും. പുതിയ വരിക്ക് Enter. മലയാളം ടൈപ്പ് ചെയ്യാൻ ഉപകരണത്തിൽ Malayalam കീബോർഡ് ഓൺ ആക്കുക.</p>
<h3>വലിപ്പം മാറ്റാനും നീക്കാനും</h3><p>ബോക്സ് തിരഞ്ഞെടുക്കുമ്പോൾ മൂലകളിലും വശങ്ങളിലും ചെറിയ ചതുരങ്ങൾ വരും — അവ <b>drag</b> ചെയ്ത് വലിപ്പം മാറ്റാം. ബോക്സിനകത്ത് drag ചെയ്താൽ ബോക്സ് നീങ്ങും; ക്ലിക്ക് ചെയ്താൽ വീണ്ടും എഡിറ്റ് ചെയ്യാം. ${K_('Delete')} = ബോക്സ് നീക്കം ചെയ്യും.</p>
<h3>പാനലിലെ ഓപ്ഷനുകൾ</h3><p><b>Font</b> (മലയാളം ഫോണ്ടുകൾ: Noto Sans / Serif Malayalam, Manjari, Anek Malayalam, Baloo Chettan 2, Chilanka, Meera, Gayathri), <b>വലിപ്പം</b> (pt), <b>ഇടത് / നടു / വലത്</b>, <b>മുകൾ / നടു / താഴെ</b>, Bold, ടെക്സ്റ്റ് നിറം, <b>Border</b>, <b>Fill</b> + നിറം, വീതി / ഉയരം (mm), <b>Centre on page</b>, Delete.</p>
<p>ടെക്സ്റ്റ് ബോക്സ് പേപ്പറിന്റെ ഭാഗമാണ്; അതിനാൽ സൂം ചെയ്യുമ്പോൾ പേപ്പറിനൊപ്പം വലുതാകും (PPT പോലെ).</p>
<h3>അക്കങ്ങളുടെയും പേരുകളുടെയും font</h3><p>⚙ Settings → Measurement font / size, Point name font / size.</p>`],
['വിസ്തീർണ്ണം',`<h3>ത്രികോണങ്ങൾ</h3><p>പേജിന് താഴെ <b>Areas പാനൽ</b>. ഓരോ triangle-നും പേര്, വിസ്തീർണ്ണം (m²), സെന്റ് എന്നിവ. പേര് മാറ്റാം; വിസ്തീർണ്ണം കൈകൊണ്ടും മാറ്റാം (മഞ്ഞ നിറമാകും; <b>↺</b> അമർത്തിയാൽ കണക്കാക്കിയ മൂല്യം തിരികെ വരും); <b>🗑</b> കൊണ്ട് ഡിലീറ്റ്. <b>＋ Triangle</b> (അല്ലെങ്കിൽ ${K_('A')}) = ഏത് 3 പോയിന്റുകൾ ക്ലിക്ക് ചെയ്തും വിസ്തീർണ്ണം ചേർക്കാം. 1 സെന്റ് = 40.4686 m². ⟂ Offset വരയിൽ നിന്ന് ഉണ്ടാകുന്ന വലംകോൺ ത്രികോണത്തിന്റെ വിസ്തീർണ്ണവും ഇവിടെയും ആകെയിലും ചേരും. Offset-ന്റെ ത്രികോണത്തിന് <b>+ / −</b> ബട്ടൺ കൊണ്ട് plus/minus മാറ്റാം (minus ആയാൽ ആകെയിൽ കുറയും); <b>+ 2nd</b> കൊണ്ട് രണ്ടാമത്തെ ത്രികോണം (F-Q-J) കൂടി ചേർക്കാം.</p>
<h3>Full area (തനിയെ)</h3><p>പോയിന്റുകൾ വരകൾ കൊണ്ട് (✏ Pencil) ചേർത്ത് polygon അടച്ചാൽ മുഴുവൻ വിസ്തീർണ്ണം തനിയെ കാണിക്കും. ഒഴിവാക്കേണ്ട triangle / offset-ന്റെ <b>+ plus</b> ബട്ടൺ അമർത്തി <b>− minus</b> ആക്കുക. അതിർത്തി വര തന്നെ അകത്തേക്ക് വളഞ്ഞാണെങ്കിൽ minus ആക്കേണ്ട.</p><h3>⬡ പുറം അതിർത്തി പരിശോധന</h3><p><b>⬡ Check outer boundary</b> (അല്ലെങ്കിൽ ${K_('B')}): പുറത്തെ പോയിന്റുകൾ ക്രമത്തിൽ ക്ലിക്ക് ചെയ്യുക (12px സ്നാപ്പ്). ആദ്യ പോയിന്റ് വീണ്ടും ക്ലിക്ക് ചെയ്യുക (അല്ലെങ്കിൽ ${K_('Enter')}) — പൂർത്തിയാകും. ഇനി മുതൽ <b>Total</b> എന്നത് ഈ പുറം അതിർത്തിയുടെ ആകെ വിസ്തീർണ്ണം ആണ് (ഓരോ triangle-ഉം പ്രത്യേകം കൂട്ടേണ്ട). ക്ലിക്ക് ചെയ്യുന്ന points, മുമ്പ് ഉണ്ടാക്കിയ ഏതെങ്കിലും triangle / offset-ന്റെ അതേ points ആണെങ്കിൽ, അത് system തിരിച്ചറിഞ്ഞ് boundary-ക്ക് താഴെ ഒരു <b>breakdown</b> ആയി കാണിക്കും (ഉദാ: Triangle A-B-C = … + Offset A-D = … = ആകെ). ബാക്കിയുള്ള (ഉപയോഗിക്കാത്ത) triangles ആശയക്കുഴപ്പം ഒഴിവാക്കാൻ panel-ൽ default ആയി മറഞ്ഞിരിക്കും; <b>▴ Show</b> അമർത്തിയാൽ എല്ലാം കാണാം. ക്രമം തെറ്റിച്ച് (കുറുകെ) ക്ലിക്ക് ചെയ്യരുത്.</p>`],
['സേവും PDF ഉം',`<p><b>Auto save</b>: ചെയ്യുന്നതെല്ലാം ഈ ബ്രൗസറിൽ സേവ് ആകും. <b>💾 Save file</b> = land-drawing.json ഡൗൺലോഡ് ചെയ്യും. <b>📂 Open file</b> = അത് വീണ്ടും തുറക്കാം. ബ്രൗസർ ഡാറ്റ മായ്ച്ചാൽ / മറ്റൊരു ഉപകരണത്തിൽ ഉപയോഗിക്കാൻ ഈ file ഉപയോഗിക്കുക.</p>
<p><b>Download DXF</b> = AutoCAD / QGIS-ൽ തുറക്കാം. യഥാർത്ഥ അളവ്, യൂണിറ്റ് മീറ്റർ; വരകൾ, അളവുകൾ, പേരുകൾ, boundary എന്നിവ വേറെ വേറെ layer-കളിൽ.</p><p><b>Download PDF</b> = A4 PDF (ചിത്രരൂപത്തിൽ, ഉയർന്ന റെസല്യൂഷനിൽ). പേപ്പറിലെ scale-ഉം വിസ്തീർണ്ണങ്ങളും PDF-ൽ വരും. മലയാളം അക്ഷരങ്ങൾ നിങ്ങളുടെ ഉപകരണത്തിലെ മലയാളം ഫോണ്ടിൽ കാണും.</p>`],
['ഷോർട്ട്കട്ടുകൾ',`<table>
<tr><td>ഇടത് ക്ലിക്ക്</td><td>പോയിന്റ് വെക്കുക / തിരഞ്ഞെടുക്കുക (ആദ്യ ക്ലിക്ക് = ആദ്യ പോയിന്റ്)</td></tr>
<tr><td>വലത് ക്ലിക്ക്</td><td>ടൂൾ മെനു (പോയിന്റ്, വര, അളവ്, പേര്, ടെക്സ്റ്റ്, പേപ്പർ)</td></tr>
<tr><td>Drag (ഒഴിഞ്ഞ സ്ഥലം)</td><td>ബോക്സ് സെലക്ട്</td></tr><tr><td>Drag (തിരഞ്ഞെടുത്ത പോയിന്റ്)</td><td>തിരഞ്ഞെടുത്തവ നീക്കുക</td></tr>
<tr><td>Wheel / ${K_('+')} ${K_('−')} ${K_('0')}</td><td>സൂം ഇൻ / ഔട്ട് / Fit</td></tr><tr><td>${K_('Space')}+drag</td><td>പേജ് നീക്കുക</td></tr>
<tr><td>${K_('Delete')} / ${K_('Backspace')}</td><td>തിരഞ്ഞെടുത്ത പോയിന്റ് / വര / ടെക്സ്റ്റ് ബോക്സ് ഡിലീറ്റ്</td></tr>
<tr><td>${K_('Ctrl')}+${K_('Z')} / ${K_('Ctrl')}+${K_('Y')}</td><td>Undo / Redo</td></tr><tr><td>${K_('Ctrl')}+${K_('A')}</td><td>എല്ലാ പോയിന്റുകളും സെലക്ട്</td></tr>
<tr><td>${K_('Ctrl')}+${K_('S')} / ${K_('Ctrl')}+${K_('E')}</td><td>Save file / PDF ഡൗൺലോഡ്</td></tr>
<tr><td>${K_('Esc')}</td><td>ടൂൾ / ഡയലോഗ് റദ്ദാക്കുക</td></tr><tr><td>${K_('Enter')}</td><td>boundary പരിശോധന പൂർത്തിയാക്കുക</td></tr>
<tr><td>(പോയിന്റ് തിരഞ്ഞ ശേഷം) ${K_('L')}</td><td>Line</td></tr><tr><td>(പോയിന്റ് തിരഞ്ഞ ശേഷം) ${K_('T')}</td><td>Triangle point</td></tr><tr><td>(പോയിന്റ് തിരഞ്ഞ ശേഷം) ${K_('O')}</td><td>90° Offset</td></tr>
<tr><td>${K_('P')}</td><td>Pencil</td></tr><tr><td>${K_('A')}</td><td>Triangle വിസ്തീർണ്ണം (3 പോയിന്റ്)</td></tr><tr><td>${K_('B')}</td><td>പുറം അതിർത്തി പരിശോധന</td></tr><tr><td>${K_('N')}</td><td>പുതിയ ടെക്സ്റ്റ് ബോക്സ്</td></tr>
<tr><td>${K_('S')} / ${K_('G')}</td><td>Snap to points / Angle snap ഓൺ-ഓഫ്</td></tr><tr><td>${K_('Arrows')}</td><td>തിരഞ്ഞെടുത്തവ ചെറുതായി നീക്കുക (${K_('Shift')} = കൂടുതൽ)</td></tr><tr><td>${K_('F1')} / ${K_('?')} / ${K_('H')}</td><td>ഈ സഹായം</td></tr></table>`]];
function openHelp(i){const t=$('hta');if(!t.children.length){t.innerHTML=HELP.map((h,j)=>`<button data-j="${j}">${h[0]}</button>`).join('');t.onclick=e=>{if(e.target.dataset.j!==undefined)showHelp(+e.target.dataset.j)}}showHelp(i||0);$('hp').style.display='flex'}
function showHelp(j){[...$('hta').children].forEach((b,x)=>b.classList.toggle('on',x==j));$('hc').innerHTML=HELP[j][1];$('hc').scrollTop=0}
function closeHelp(){$('hp').style.display='none'}
$('hx').onclick=closeHelp;$('hp').onclick=e=>{if(e.target.id=='hp')closeHelp()};
document.addEventListener('keydown',e=>{if(typing()||cb||e.altKey)return;const k=e.key,lc=k.toLowerCase(),C=e.ctrlKey||e.metaKey;
 if($('hp').style.display=='flex'){if(k=='Escape')closeHelp();return}
 if(k=='F1'||k=='?'||(!C&&lc=='h')){e.preventDefault();openHelp();return}
 if(C){if(lc=='y'||(lc=='z'&&e.shiftKey)){e.preventDefault();redo()}else if(lc=='s'){e.preventDefault();exportJ()}else if(lc=='e'){e.preventDefault();pdf()}
  else if(lc=='a'){e.preventDefault();selSet=new Set(S.pts.keys());sel=-1;selLn=-1;draw();say('All points selected')}return}
 if(k=='Delete'||k=='Backspace'){e.preventDefault();delSel();return}
 const pt=sel>=0?sel:(selSet.size==1?[...selSet][0]:-1),need=f=>pt>=0?f(pt):say('First click the point you want to start from');
 if(lc=='l')need(sLine);else if(lc=='t')need(sTri);else if(lc=='o')need(sOff);else if(lc=='p')penTool();else if(lc=='a')addArea();else if(lc=='b')startPoly();
 else if(lc=='n')addTx({x:vb.x+vb.w/2,y:vb.y+vb.w*sv.clientHeight/sv.clientWidth/2});
 else if(lc=='s'){$('sp').checked=!$('sp').checked;say('Snap to points '+($('sp').checked?'ON':'OFF'))}
 else if(lc=='g'){$('sa').checked=!$('sa').checked;say('Angle snap 15° '+($('sa').checked?'ON':'OFF'))}});
$('fi').onchange=e=>{const f=e.target.files[0];if(!f)return;const rd=new FileReader();rd.onload=()=>{try{loadData(JSON.parse(rd.result))}catch(x){say('Could not read the file')}};rd.readAsText(f);e.target.value=''};
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
$('sc').value=S.scale;$('nf').value=S.fmt;initUI();loadView()||fit();save();
say(S.pts.length?'Right-click on a point for tools':'Click anywhere on the paper to place the first point. Mouse wheel = zoom, Space+drag = pan. Press F1 for Help');
