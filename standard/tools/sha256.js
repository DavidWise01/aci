function sha256hex(str){const b=new TextEncoder().encode(str);const K=[];let n=2;const isP=x=>{for(let i=2;i*i<=x;i++)if(x%i==0)return false;return true};const H=[];
 while(K.length<64){if(isP(n)){if(H.length<8)H.push((Math.sqrt(n)%1*2**32)>>>0);K.push((Math.cbrt(n)%1*2**32)>>>0)}n++}
 const l=b.length,pad=new Uint8Array(((l+9+63)>>6)<<6);pad.set(b);pad[l]=0x80;const dv=new DataView(pad.buffer);dv.setUint32(pad.length-4,l*8>>>0);dv.setUint32(pad.length-8,Math.floor(l*8/2**32));
 const r=(x,k)=>(x>>>k)|(x<<(32-k));const W=new Uint32Array(64);
 for(let o=0;o<pad.length;o+=64){for(let i=0;i<16;i++)W[i]=dv.getUint32(o+i*4);for(let i=16;i<64;i++){const s0=r(W[i-15],7)^r(W[i-15],18)^(W[i-15]>>>3),s1=r(W[i-2],17)^r(W[i-2],19)^(W[i-2]>>>10);W[i]=(W[i-16]+s0+W[i-7]+s1)>>>0}
  let[a,b2,c,d,e,f,g,h]=H;for(let i=0;i<64;i++){const t1=(h+(r(e,6)^r(e,11)^r(e,25))+((e&f)^(~e&g))+K[i]+W[i])>>>0,t2=((r(a,2)^r(a,13)^r(a,22))+((a&b2)^(a&c)^(b2&c)))>>>0;h=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b2;b2=a;a=(t1+t2)>>>0}
  [a,b2,c,d,e,f,g,h].forEach((v,i)=>H[i]=(H[i]+v)>>>0)}return H.map(v=>v.toString(16).padStart(8,"0")).join("")}
if(typeof module!=="undefined")module.exports={sha256hex};
