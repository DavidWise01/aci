// R13: one key log shared by every conversation. A revocation written once must reach all of them.
const crypto=require("crypto"),{sign,LogConversation,voidByLog}=require("../../tools/maci_sig.js"),{replay,append}=require("../../tools/keylog.js");
const kp=()=>crypto.generateKeyPairSync("ed25519");const H=kp(),H2=kp(),B=kp(),Z=kp();const x=k=>k.publicKey.export({format:"jwk"}).x;
const T="2026-12-07T12:00:00Z";const km=(id,meta,kid="k-human",key=H)=>sign({maci:"0.6",conv:"keylog",ts:T,id,role:"KEYRING",content:meta.op,from:"human",authority:"sovereign",refs:[],meta},kid,key.privateKey);
let log=[{seq:0,op:"genesis",keys:{"k-human":{id:"human",max:"sovereign",x:x(H)},"k-beta":{id:"agent-b",max:"advisory",x:x(B)}}}];
const rows=[];const want=(n,ok,d)=>{rows.push(ok);console.log(`${ok?"pass":"FAIL"}  ${n.padEnd(66)} ${d||""}`)};
let S0=replay(log);const head0=S0.head;
const msg=(conv,id,role,from,kid,key,keylog,extra={})=>sign({maci:"0.6",conv,ts:T,id,role,content:role.toLowerCase(),from,authority:from==="human"?"sovereign":"advisory",refs:[],meta:{},keylog,...extra},kid,key.privateKey);
// two conversations, both see agent-b's key working at head0
const cA=new LogConversation(S0,"conv-A"),cB=new LogConversation(S0,"conv-B");
want("before revocation, agent-b signs in conversation A",!cA.add(msg("conv-A","a1","PROPOSAL","agent-b","k-beta",B,head0)).length);
// revoke k-beta ONCE, in the shared log
log=append(log,km("rv",{op:"revoke",kid:"k-beta",compromisedAfterSeq:0}));const S1=replay(log);want("log replays clean after the revocation",!S1.err.length,S1.err[0]);
const cA2=new LogConversation(S1,"conv-A"),cB2=new LogConversation(S1,"conv-B");
want("conversation A refuses agent-b after the log revocation",cA2.validate(msg("conv-A","a2","PROPOSAL","agent-b","k-beta",B,S1.head)).length>0);
want("conversation B (never saw a KEYRING message) refuses it too",cB2.validate(msg("conv-B","b1","PROPOSAL","agent-b","k-beta",B,S1.head)).length>0);
want("fail-closed: claiming the old head does not help",cB2.validate(msg("conv-B","b2","PROPOSAL","agent-b","k-beta",B,head0)).length>0);
want("a made-up keylog head is refused",cB2.validate(msg("conv-B","b3","COMMAND","human","k-human",H,"f".repeat(64))).length>0);
// rotation in the log reaches every conversation
log=append(log,km("rt",{op:"rotate",kid:"k-human",newKid:"k-human2",x:x(H2)}));const S2=replay(log);
const cB3=new LogConversation(S2,"conv-B");want("after a log rotation the new human key works in B",!cB3.add(msg("conv-B","b4","COMMAND","human","k-human2",H2,S2.head)).length);
want("and the old human key is refused in B",cB3.validate(msg("conv-B","b5","COMMAND","human","k-human",H,S2.head)).length>0);
// attacks on the log itself
const forged=append(log,km("fz",{op:"add",kid:"k-evil",id:"evil",max:"sovereign",x:x(Z)},"k-human2",Z));want("a log entry signed with a key not in the log is rejected",replay(forged).err.length>0,replay(forged).err[0]);
const edited=JSON.parse(JSON.stringify(log));edited[1].msg.meta.kid="k-human";want("editing an old log entry breaks the log",replay(edited).err.length>0,replay(edited).err[0]);
const byAdv=append(log,sign({maci:"0.6",conv:"keylog",ts:T,id:"ad",role:"KEYRING",content:"add",from:"agent-b",authority:"advisory",refs:[],meta:{op:"add",kid:"k-z",id:"z",max:"advisory",x:x(Z)}},"k-beta",B.privateKey));
want("a revoked agent cannot write to the log",replay(byAdv).err.length>0,replay(byAdv).err[0]);
const lock=append(log,km("lk",{op:"revoke",kid:"k-human2"},"k-human2",H2));want("revoking the last sovereign key is rejected",replay(lock).err.length>0,replay(lock).err[0]);
// KNOWN OPEN, measured: retroactive voiding across conversations trusts the head a message claims
const honestAfter=msg("conv-A","a9","PROPOSAL","agent-b","k-beta",B,S1.heads[1]);   // signed with a post-compromise head: voided
const backdated=msg("conv-A","a8","PROPOSAL","agent-b","k-beta",B,head0);           // thief claims the pre-compromise head
const V=voidByLog(S1,[honestAfter,backdated]);
console.log(`KNOWN OPEN  compromise voiding: message claiming a later head voided ${V.includes("a9")} · backdated claim to head0 voided ${V.includes("a8")} (needs trusted time, R7)`);
console.log(`\n${rows.filter(Boolean).length}/${rows.length} shared-key-log checks as expected`);process.exit(rows.every(Boolean)?0:1);
