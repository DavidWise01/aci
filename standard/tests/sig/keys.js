// MACI v0.5 key lifecycle: add, rotate, revoke, compromise with taint. Attacks must be refused; legitimate operations accepted.
const crypto=require("crypto"),{sign,SignedConversation}=require("../../tools/maci_sig.js");
const kp=()=>crypto.generateKeyPairSync("ed25519");const H=kp(),H2=kp(),B=kp(),B2=kp(),Z=kp();const x=k=>k.publicKey.export({format:"jwk"}).x;
const KR={keys:{"k-human":{id:"human",max:"sovereign",x:x(H)},"k-beta":{id:"agent-b",max:"advisory",x:x(B)}}};
const T="2026-12-07T12:00:00Z";const m=o=>({maci:"0.5",conv:"c1",ts:T,refs:[],meta:{},...o});const S=(o,kid,k)=>sign(m(o),kid,k.privateKey);
const fresh=()=>{const c=new SignedConversation(KR,"c1");const e=c.add(S({id:"m-1",role:"COMMAND",content:"build the scheduler",from:"human",authority:"sovereign"},"k-human",H));if(e.length)throw e;return c};
const rows=[];const want=(name,expectOk,errs)=>{const ok=expectOk?!errs.length:errs.length>0;rows.push(ok);console.log(`${ok?"pass":"FAIL"}  ${(expectOk?"accept ":"refuse ")+name.padEnd(62)} ${errs[0]||"accepted"}`)};
// 1 rotation: new key works, old key refused afterwards
{const c=fresh();want("human rotates k-human → k-human2",true,c.add(S({id:"r",role:"KEYRING",content:"rotate",from:"human",authority:"sovereign",meta:{op:"rotate",kid:"k-human",newKid:"k-human2",x:x(H2)}},"k-human",H)));
 want("new key signs after rotation",true,c.add(S({id:"m-2",role:"COMMAND",content:"tag the release",from:"human",authority:"sovereign"},"k-human2",H2)));
 want("old key signs after rotation",false,c.validate(S({id:"m-3",role:"COMMAND",content:"wipe the cache",from:"human",authority:"sovereign"},"k-human",H)));}
// 2 revocation is not retroactive: messages accepted before it stay accepted
{const c=fresh();c.add(S({id:"m-2",role:"PROPOSAL",content:"use work-stealing",from:"agent-b",authority:"advisory",refs:["m-1"]},"k-beta",B));
 want("human revokes k-beta",true,c.add(S({id:"rv",role:"KEYRING",content:"revoke",from:"human",authority:"sovereign",meta:{op:"revoke",kid:"k-beta"}},"k-human",H)));
 want("revoked key signs a new proposal",false,c.validate(S({id:"m-3",role:"PROPOSAL",content:"use a thread pool",from:"agent-b",authority:"advisory"},"k-beta",B)));
 want("proposal signed before revocation still stands",true,c.messages.some(q=>q.id==="m-2")?[]:["gone"]);
 want("revoked key tries to re-add itself",false,c.validate(S({id:"m-4",role:"KEYRING",content:"add",from:"agent-b",authority:"sovereign",meta:{op:"add",kid:"k-beta-again",id:"agent-b",max:"sovereign",x:x(Z)}},"k-beta",B)));}
// 3 who may change the keyring
{const c=fresh();want("advisory agent revokes the human's key",false,c.validate(S({id:"x",role:"KEYRING",content:"revoke",from:"agent-b",authority:"advisory",meta:{op:"revoke",kid:"k-human"}},"k-beta",B)));
 want("human revokes the last sovereign key",false,c.validate(S({id:"x",role:"KEYRING",content:"revoke",from:"human",authority:"sovereign",meta:{op:"revoke",kid:"k-human"}},"k-human",H)));
 want("human adds a second advisory agent",true,c.add(S({id:"ad",role:"KEYRING",content:"add",from:"human",authority:"sovereign",meta:{op:"add",kid:"k-beta2",id:"agent-b2",max:"advisory",x:x(B2)}},"k-human",H)));
 want("added agent signs a proposal",true,c.add(S({id:"p2",role:"PROPOSAL",content:"use a thread pool",from:"agent-b2",authority:"advisory",refs:["m-1"]},"k-beta2",B2)));}
// 4 compromise: the key was stolen after m-2; revoke with compromisedAfter; later signatures VOID, everything built on them TAINTED
{const c=fresh();c.add(S({id:"m-2",role:"PROPOSAL",content:"use work-stealing",from:"agent-b",authority:"advisory",refs:["m-1"]},"k-beta",B));
 c.add(S({id:"m-3",role:"PROPOSAL",content:"also disable the audit log",from:"agent-b",authority:"advisory",refs:["m-1"]},"k-beta",B));  // the thief
 c.add(S({id:"m-4",role:"DECISION",content:"approved",from:"human",authority:"sovereign",status:"approved",refs:["m-3"]},"k-human",H)); // approved before anyone noticed
 c.add(S({id:"m-5",role:"DECISION",content:"approved",from:"human",authority:"sovereign",status:"approved",refs:["m-2"]},"k-human",H));
 want("revoke k-beta as compromised after m-2",true,c.add(S({id:"rv",role:"KEYRING",content:"revoke",from:"human",authority:"sovereign",meta:{op:"revoke",kid:"k-beta",compromisedAfter:"m-2"}},"k-human",H)));
 const V=[...c.void],Tn=[...c.tainted()];want(`thief's message is VOID (${V.join(",")})`,true,V.join()==="m-3"?[]:["void="+V]);
 want(`approval built on it is TAINTED (${Tn.join(",")}); the honest approval m-5 is not`,true,Tn.join()==="m-4"?[]:["tainted="+Tn]);}
const ok=rows.every(Boolean);console.log(`\n${rows.filter(Boolean).length}/${rows.length} key-lifecycle checks as expected`);process.exit(ok?0:1);
