#!/usr/bin/env node
// MACI v0.6 (PROPOSED): one shared, append-only, hash-chained keyring log for all conversations (R13).
// Each entry is a signed KEYRING operation; `prev` chains it to the entry before (like the registry); HEAD is published.
const crypto=require("crypto"),{jcs}=require("./jcs.js"),{verify}=require("./maci_sig.js"),{RANK}=require("./maci.js");
const sha=o=>crypto.createHash("sha256").update(jcs(o)).digest("hex");
// genesis: the root keys, anchored by their own hash
function replay(log){const err=[];if(!log.length)return{err:["V031 empty log"]};const g=log[0];if(g.op!=="genesis"||!g.keys)return{err:["V031 entry 0 must be the genesis key set"]};
 const keys=JSON.parse(JSON.stringify(g.keys)),revoked=new Map(),heads=[sha(g)];
 for(let i=1;i<log.length;i++){const e=log[i],at=`entry ${i}`;if(e.prev!==sha(log[i-1])){err.push(`${at}: V031 chain broken`);break}
  const m=e.msg;const ve=verify(m,{keys});if(ve.length){err.push(`${at}: ${ve[0]}`);break}
  const kid=JSON.parse(Buffer.from(m.sig.split(".")[0],"base64url")).kid;if(revoked.has(kid)){err.push(`${at}: V027 signer key ${kid} is revoked`);break}
  const k=keys[kid];if(k.max!=="sovereign"){err.push(`${at}: V026 only a sovereign key may change the keyring`);break}
  const o=m.meta||{};const live=()=>Object.entries(keys).filter(([id,v])=>v.max==="sovereign"&&!revoked.has(id)).map(([id])=>id);
  if(o.op==="add"){if(keys[o.kid]){err.push(`${at}: V028 kid exists`);break}keys[o.kid]={id:o.id,max:o.max,x:o.x}}
  else if(o.op==="revoke"||o.op==="rotate"){if(!keys[o.kid]){err.push(`${at}: V028 unknown key`);break}
   if(o.op==="revoke"&&keys[o.kid].max==="sovereign"&&live().filter(x=>x!==o.kid).length===0){err.push(`${at}: V030 cannot revoke the last sovereign key`);break}
   revoked.set(o.kid,{seq:i,compromisedAfterSeq:o.compromisedAfterSeq});if(o.op==="rotate")keys[o.newKid]={id:keys[o.kid].id,max:keys[o.kid].max,x:o.x}}
  else{err.push(`${at}: V028 unknown op`);break}heads.push(sha(e))}
 return{err,keys,revoked,heads,head:heads[heads.length-1]}}
function append(log,msg){return[...log,{seq:log.length,prev:sha(log[log.length-1]),msg}]}
module.exports={replay,append,sha};
