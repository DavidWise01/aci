// ===== MONOLINE INFERENCE ENGINE · core (shared by the Node test and the page) =====
// P(letter | ink) ∝ likelihood(ink | letter) · prior(letter); words decoded by Viterbi with letter-pair odds.
function makeEngine(QP,trainText){
 const K=Object.keys(QP),N=16;
 const raster=(polys,deg=0,jit=[0,0],sc=1)=>{const r=deg*Math.PI/180,c=Math.cos(r),s=Math.sin(r);const tf=p=>{const x=(p[0]-50)*sc,y=(p[1]-50)*sc;return[50+x*c-y*s+jit[0],50+x*s+y*c+jit[1]]};
  const S=polys.map(([a,b])=>[tf(a),tf(b)]);const img=new Float32Array(N*N);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const px=-25+(x+.5)*150/N,py=-25+(y+.5)*150/N;let d=1e9;
   for(const[[x1,y1],[x2,y2]] of S){const dx=x2-x1,dy=y2-y1,L=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((px-x1)*dx+(py-y1)*dy)/L));d=Math.min(d,Math.hypot(px-x1-t*dx,py-y1-t*dy))}
   img[y*N+x]=Math.max(0,1-d/9)}return img};
 const segs=k=>QP[k].map(p=>[p.a,p.b]);const protos=K.map(k=>raster(segs(k)));
 const dist=img=>protos.map(p=>{let d=0;for(let j=0;j<p.length;j++)d+=(p[j]-img[j])**2;return d});
 // prior + letter pairs from training text (add-one smoothing)
 const cnt=Object.fromEntries(K.map(k=>[k,1]));const pair=Object.fromEntries(K.map(a=>[a,Object.fromEntries(K.map(b=>[b,1]))]));
 for(let i=0;i<trainText.length;i++){const c=trainText[i];if(!(c in cnt))continue;cnt[c]++;if(i&&trainText[i-1] in cnt)pair[trainText[i-1]][c]++}
 const tot=Object.values(cnt).reduce((a,b)=>a+b);const prior=K.map(k=>cnt[k]/tot);
 const trans=K.map(a=>{const row=K.map(b=>pair[a][b]);const s=row.reduce((x,y)=>x+y);return row.map(v=>v/s)});
 let TAU=40;                                                       // likelihood temperature, fitted below
 const post=(d,usePrior=true)=>{const lp=d.map((v,i)=>-v/TAU+(usePrior?Math.log(prior[i]):0));const m=Math.max(...lp);const e=lp.map(v=>Math.exp(v-m));const s=e.reduce((a,b)=>a+b);return e.map(v=>v/s)};
 const viterbi=D=>{const T=D.length;if(!T)return[];let V=K.map((_,i)=>-D[0][i]/TAU+Math.log(prior[i]));const B=[];
  for(let t=1;t<T;t++){const nv=[],nb=[];for(let j=0;j<K.length;j++){let best=-1e18,bi=0;for(let i=0;i<K.length;i++){const v=V[i]+Math.log(trans[i][j]);if(v>best){best=v;bi=i}}nv.push(best-D[t][j]/TAU);nb.push(bi)}V=nv;B.push(nb)}
  let j=V.indexOf(Math.max(...V));const out=[j];for(let t=T-2;t>=0;t--){j=B[t][j];out.unshift(j)}return out.map(i=>K[i])};
 return{K,raster,segs,dist,post,viterbi,prior,setTau:v=>TAU=v,getTau:()=>TAU}}
if(typeof module!=="undefined")module.exports={makeEngine};
