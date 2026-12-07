// QCD layer: which approvals are colour-neutral. Known-bad chains must carry free colour; the design document's own chain must be neutral.
const {Conversation}=require("../../tools/maci.js"),{confinement}=require("../../tools/qcd.js");
const T="2026-12-07T12:00:00Z",m=o=>({ts:T,meta:{},refs:[],authority:"advisory",...o});
const run=(name,msgs,expectNeutral)=>{const c=new Conversation();for(const x of msgs.slice(0,-1)){const e=c.add(x);if(e.length)throw new Error(name+": "+e)}const d=msgs[msgs.length-1];const r=confinement(c,d);
 const ok=r.neutral===expectNeutral;console.log(`${ok?"pass":"FAIL"}  ${name.padEnd(46)} ${r.neutral?`neutral · order ${r.order.join("-")} · slot ${r.slot} = glyph "${r.glyph}" · epsilon sign ${r.sign>0?"+":"-"}`:r.error}`);return ok};
const cmd=m({id:"m-1",role:"COMMAND",content:"build the scheduler",from:"human",authority:"sovereign"}),pro=m({id:"m-2",role:"PROPOSAL",content:"use work-stealing",from:"agent-b",refs:["m-1"]}),
 ev=m({id:"m-3",role:"EVIDENCE",content:"benchmarks 2.3x",from:"runner",refs:["m-2"]}),dec=(refs)=>m({id:"m-4",role:"DECISION",content:"approved",from:"human",authority:"sovereign",status:"approved",refs});
const r=[run("design document's own chain (COMMAND, PROPOSAL, EVIDENCE)",[cmd,pro,ev,dec(["m-2","m-3"])],true),
 run("approval with no evidence",[cmd,pro,dec(["m-2"])],false),
 run("approval of a proposal nobody asked for",[m({id:"m-2",role:"PROPOSAL",content:"use work-stealing",from:"agent-b"}),m({id:"m-3",role:"EVIDENCE",content:"bench",from:"runner",refs:["m-2"]}),dec(["m-2","m-3"])],false),
 run("evidence gathered before the proposal",[cmd,m({id:"m-3",role:"EVIDENCE",content:"baseline",from:"runner",refs:["m-1"]}),m({id:"m-2",role:"PROPOSAL",content:"use work-stealing",from:"agent-b",refs:["m-3"]}),dec(["m-2"])],true)];
console.log(`\n${r.filter(Boolean).length}/${r.length} chains classified as expected`);process.exit(r.every(Boolean)?0:1);
