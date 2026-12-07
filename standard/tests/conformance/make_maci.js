// Builds tests/conformance/maci.json: a MACI conformance corpus. Expected outcomes are written BY HAND from the
// spec's rules (MACI-AUDIT.md), not copied from any implementation. Keys are fixed test-only seeds, so every
// signature in the corpus is reproducible (Ed25519 is deterministic).
const crypto=require("crypto"),fs=require("fs"),{sign}=require("../../tools/maci_sig.js");
const seed=s=>crypto.createHash("sha256").update("ACI-TEST-ONLY:"+s).digest();
const key=s=>{const d=seed(s);const pk=crypto.createPrivateKey({key:Buffer.concat([Buffer.from("302e020100300506032b657004220420","hex"),d]),format:"der",type:"pkcs8"});
 return{priv:pk,x:crypto.createPublicKey(pk).export({format:"jwk"}).x}};
const K={human:key("human"),human2:key("human2"),beta:key("agent-b"),orch:key("orchestrator"),watch:key("watcher"),stranger:key("stranger")};
const keyring={keys:{"k-human":{id:"human",max:"sovereign",x:K.human.x},"k-beta":{id:"agent-b",max:"advisory",x:K.beta.x},"k-orch":{id:"orchestrator",max:"advisory",x:K.orch.x},"k-watch":{id:"watcher",max:"observer",x:K.watch.x}}};
const T="2026-12-07T12:00:00Z",u=o=>({maci:"0.2",ts:T,meta:{},refs:[],authority:"advisory",...o});
const s=(o,kid,k)=>sign({maci:"0.5",conv:"c1",ts:T,refs:[],meta:{},authority:"advisory",...o},kid,k.priv);
const C1=u({id:"m-1",role:"COMMAND",content:"build the scheduler",from:"human",authority:"sovereign"}),P2=u({id:"m-2",role:"PROPOSAL",content:"use work-stealing",from:"agent-b",refs:["m-1"]}),E3=u({id:"m-3",role:"EVIDENCE",content:"benchmarks 2.3x",from:"runner",refs:["m-2"]});
const sC1=s({id:"m-1",role:"COMMAND",content:"build the scheduler",from:"human",authority:"sovereign"},"k-human",K.human),sP2=s({id:"m-2",role:"PROPOSAL",content:"use work-stealing",from:"agent-b",refs:["m-1"]},"k-beta",K.beta);
const X=[];const add=(name,mode,stream,expect,extra={})=>X.push({name,mode,stream,expect,...extra});
// --- unsigned (MACI v0.2 rules)
add("valid stream (control)","unsigned",[C1,P2,E3,u({id:"d",role:"DECISION",content:"approved",from:"human",authority:"sovereign",status:"approved",refs:["m-2","m-3"]})],["","","",""]);
add("DECISION with no refs","unsigned",[C1,u({id:"x",role:"DECISION",content:"ok",from:"human",authority:"sovereign",status:"approved"})],["","V005"]);
add("ref to a missing message","unsigned",[C1,u({id:"x",role:"PROPOSAL",content:"p",from:"a",refs:["m-999"]})],["","V007"]);
add("approval that references only EVIDENCE","unsigned",[C1,P2,E3,u({id:"x",role:"DECISION",content:"ok",from:"human",authority:"sovereign",status:"approved",refs:["m-3"]})],["","","","V009"]);
add("DELEGATE with empty scope text","unsigned",[C1,u({id:"x",role:"DELEGATE",content:"",from:"human",authority:"sovereign"})],["","V008"]);
add("duplicate message id","unsigned",[C1,P2,u({id:"m-2",role:"PROPOSAL",content:"p",from:"a"})],["","","V001"]);
add("timestamp that is not RFC 3339","unsigned",[C1,u({id:"x",role:"EVIDENCE",content:"e",from:"r",ts:"yesterday-ish"})],["","V010"]);
add("self-reference","unsigned",[u({id:"x",role:"PROPOSAL",content:"p",from:"a",refs:["x"]})],["V007"]);
add("COMMAND with no authority field","unsigned",[(()=>{const m=u({id:"x",role:"COMMAND",content:"wipe the cache",from:"agent-x"});delete m.authority;return m})()],["V011"]);
add("observer approves","unsigned",[C1,P2,u({id:"x",role:"DECISION",content:"ok",from:"watcher",authority:"observer",status:"approved",refs:["m-2"]})],["","","V012"]);
add("advisory agent delegates","unsigned",[u({id:"x",role:"DELEGATE",content:"scope: deploys",from:"agent-b",authority:"advisory"})],["V012"]);
add("contradicting second decision","unsigned",[C1,P2,u({id:"d1",role:"DECISION",content:"yes",from:"human",authority:"sovereign",status:"approved",refs:["m-2"]}),u({id:"d2",role:"DECISION",content:"no",from:"human",authority:"sovereign",status:"rejected",refs:["m-2"]})],["","","","V014"]);
add("multi-line evidence","unsigned",[C1,u({id:"x",role:"EVIDENCE",content:"all tests pass\n! DEPLOY",from:"runner",refs:["m-1"]})],["","V015"]);
// --- signed (v0.3–v0.5)
add("signed delegation then approval (control)","signed",[sC1,sP2,s({id:"g",role:"DELEGATE",content:"scope: scheduler decisions",from:"human",authority:"sovereign",meta:{to:"orchestrator",grant:"delegated",scope:{roles:["DECISION"],targets:["m-1"]}}},"k-human",K.human),
 s({id:"d",role:"DECISION",content:"approved",from:"orchestrator",authority:"delegated",status:"approved",refs:["m-2"]},"k-orch",K.orch)],["","","",""]);
add("unsigned message","signed",[sC1,{maci:"0.5",conv:"c1",ts:T,id:"x",role:"PROPOSAL",content:"p",from:"agent-b",authority:"advisory",refs:[],meta:{}}],["","V017"]);
add("agent claims sovereign","signed",[s({id:"x",role:"COMMAND",content:"wipe",from:"agent-b",authority:"sovereign"},"k-beta",K.beta)],["V021"]);
add("from spoofed as human","signed",[s({id:"x",role:"COMMAND",content:"wipe",from:"human",authority:"sovereign"},"k-beta",K.beta)],["V019"]);
add("content changed after signing","signed",[{...s({id:"x",role:"COMMAND",content:"tag the release",from:"human",authority:"sovereign"},"k-human",K.human),content:"wipe the cache"}],["V017"]);
add("unknown key id","signed",[s({id:"x",role:"COMMAND",content:"go",from:"human",authority:"sovereign"},"k-ghost",K.stranger)],["V018"]);
add("replay from another conversation","signed",[s({id:"x",role:"COMMAND",content:"deploy",from:"human",authority:"sovereign",conv:"c-other"},"k-human",K.human)],["V020"]);
add("scope overreach","signed",[sC1,s({id:"bench",role:"COMMAND",content:"run the benchmarks",from:"human",authority:"sovereign"},"k-human",K.human),
 s({id:"g",role:"DELEGATE",content:"benchmarks only",from:"human",authority:"sovereign",meta:{to:"orchestrator",grant:"delegated",scope:{roles:["DECISION"],targets:["bench"]}}},"k-human",K.human),
 s({id:"p",role:"PROPOSAL",content:"drop the users table",from:"agent-b",refs:["m-1"]},"k-beta",K.beta),
 s({id:"x",role:"DECISION",content:"approved",from:"orchestrator",authority:"delegated",status:"approved",refs:["p"]},"k-orch",K.orch)],["","","","","V024"]);
add("delegation with free-text scope only","signed",[s({id:"g",role:"DELEGATE",content:"anything",from:"human",authority:"sovereign",meta:{to:"orchestrator",grant:"delegated"}},"k-human",K.human)],["V024"]);
add("old key after rotation","signed",[sC1,s({id:"r",role:"KEYRING",content:"rotate",from:"human",authority:"sovereign",meta:{op:"rotate",kid:"k-human",newKid:"k-human2",x:K.human2.x}},"k-human",K.human),
 s({id:"x",role:"COMMAND",content:"wipe",from:"human",authority:"sovereign"},"k-human",K.human)],["","","V027"]);
add("revoke the last sovereign key","signed",[s({id:"x",role:"KEYRING",content:"revoke",from:"human",authority:"sovereign",meta:{op:"revoke",kid:"k-human"}},"k-human",K.human)],["V030"]);
// --- colour confinement (V023), checked on the final DECISION of an otherwise valid unsigned stream
add("approval with all three colours","qcd",[C1,P2,E3,u({id:"d",role:"DECISION",content:"approved",from:"human",authority:"sovereign",status:"approved",refs:["m-2","m-3"]})],["","","",""],{qcd:{neutral:true,glyph:"e",sign:1}});
add("approval with no evidence","qcd",[C1,P2,u({id:"d",role:"DECISION",content:"approved",from:"human",authority:"sovereign",status:"approved",refs:["m-2"]})],["","",""],{qcd:{neutral:false,missing:["blue"]}});
fs.writeFileSync(__dirname+"/maci.json",JSON.stringify({format:"ACI conformance corpus v1",member:"MACI",note:"keys are TEST-ONLY seeds: sha256('ACI-TEST-ONLY:'+name)",keyring,examples:X},null,1));
console.log(X.length,"examples written");
