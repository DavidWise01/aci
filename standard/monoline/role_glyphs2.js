// Rethink after the control beat the "optimal" set: pick glyphs by MEASURED accuracy (train samples), score on fresh samples.
const fs=require("fs"),{makeEngine}=require("./engine_core.js");const QP=JSON.parse(fs.readFileSync(__dirname+"/quadpieces.json"));const F=JSON.parse(fs.readFileSync(__dirname+"/field_fit.json"));
const E=makeEngine(QP,"");const K=E.K;const poses=[];for(const a of F.angs)for(const x of F.shs)for(const y of F.shs)poses.push({a,x,y});
const W=K.map(k=>poses.map(p=>E.raster(E.segs(k),p.a,[p.x,p.y])));const d2=(p,q)=>{let s=0;for(let j=0;j<256;j++)s+=(p[j]-q[j])**2;return s};
const L=[...Array(27).keys()].filter(i=>K[i]!==" ");
const sample=(seed,n)=>{let s=seed;const r=()=>{s=(s*16807)%2147483647;return s/2147483647};const out=[];
 for(const c of L)for(let t=0;t<n;t++){const img=E.raster(E.segs(K[c]),(r()-.5)*30,[(r()-.5)*16,(r()-.5)*16],1+(r()-.5)*.36);out.push({c,e:K.map((_,i)=>Math.min(...W[i].map(w=>d2(img,w))))})}return out};
const acc=(set,S)=>{const m=S.filter(x=>set.includes(x.c));let ok=0;for(const x of m){let b=-1,be=F.V;for(const i of set)if(x.e[i]<be){be=x.e[i];b=i}if(b===x.c)ok++}return ok/m.length};
const TR=sample(11,40),TE=sample(77,60);
// per-glyph: how often its own distorted samples beat the void at all
const solo=L.map(c=>({c:K[c],own:TR.filter(x=>x.c===c&&x.e[c]<F.V).length/40})).sort((a,b)=>a.own-b.own);
console.log("glyphs the void swallows most often (own sample loses to V=5):",solo.slice(0,6).map(x=>`${x.c} ${(100-x.own*100).toFixed(0)}%`).join(" · "));
let set=[];while(set.length<8){let best=null,ba=-1;for(const c of L){if(set.includes(c))continue;const a=acc([...set,c],TR);if(a>ba){ba=a;best=c}}set.push(best)}
let s=5;const r=()=>{s=(s*16807)%2147483647;return s/2147483647};const rnd=[];for(let t=0;t<200;t++)rnd.push(acc([...L].sort(()=>r()-.5).slice(0,8),TE));rnd.sort((a,b)=>a-b);
const mn=["c","p","e","q","k","d","v","g"].map(c=>K.indexOf(c)),old=["d","f","k","l","m","p","q","v"].map(c=>K.indexOf(c));
const g=acc(set,TE);const pct=rnd.filter(v=>v<g).length/rnd.length;
console.log(`greedy set (chosen on train) ${set.map(i=>K[i]).join("")}: held-out accuracy ${(g*100).toFixed(1)}%  (beats ${(pct*100).toFixed(0)}% of 200 random sets; random median ${(rnd[100]*100).toFixed(1)}%)`);
console.log(`mnemonic set cpeqkdvg: held-out ${(acc(mn,TE)*100).toFixed(1)}% · max-min-distance set dfklmpqv: held-out ${(acc(old,TE)*100).toFixed(1)}%`);
fs.writeFileSync(__dirname+"/role_glyphs2.json",JSON.stringify({set:set.map(i=>K[i]),heldOut:g,randomMedian:rnd[100],beats:pct,mnemonic:acc(mn,TE),maxmin:acc(old,TE),swallowed:solo.slice(0,6)}));
// R36 (2026-12-08): this step had no way to fail. It now checks the claims the spec makes about it.
const claims=r=>{const bad=[];if(r.set.join("")!=="abcdehjl")bad.push("set is not abcdehjl");if(r.heldOut<1)bad.push("held-out accuracy below 100%");if(r.beats<0.95)bad.push("beats fewer than 95% of random sets");if(!(r.heldOut>r.maxmin))bad.push("does not beat the max-min-distance set");return bad};
const res={set:set.map(i=>K[i]),heldOut:g,beats:pct,maxmin:acc(old,TE)};
const kb=claims({set:["d","f","k","l","m","p","q","v"],heldOut:acc(old,TE),beats:0.5,maxmin:acc(old,TE)});
console.log(`KNOWN-BAD (the dead max-min set) rejected for ${kb.length} reason(s): ${kb.join("; ")}`);
const fails=claims(res);if(fails.length||!kb.length){console.log("FAIL",fails.join("; ")||"known-bad was not rejected");process.exit(1)}console.log("pass  role-glyph claims hold");
