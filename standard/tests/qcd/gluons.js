const {Conversation}=require("../../tools/maci.js"),{gluons,mesons,confinement}=require("../../tools/qcd.js");
const T="2026-12-07T12:00:00Z",m=o=>({ts:T,meta:{},refs:[],authority:"advisory",...o});
const build=xs=>{const c=new Conversation();for(const x of xs){const e=c.add(x);if(e.length)throw new Error(e)}return c};
const base=[m({id:"m-1",role:"COMMAND",content:"build the scheduler",from:"human",authority:"sovereign"}),m({id:"m-2",role:"PROPOSAL",content:"use work-stealing",from:"agent-b",refs:["m-1"]}),
 m({id:"q",role:"QUESTION",content:"what is the baseline throughput?",from:"agent-b",refs:["m-2"]})];
const answered=build([...base,m({id:"a",role:"EVIDENCE",content:"baseline 1.0x",from:"runner",refs:["q"]}),m({id:"m-3",role:"EVIDENCE",content:"work-stealing 2.3x",from:"runner",refs:["m-2"]})]);
const open=build([...base,m({id:"m-3",role:"EVIDENCE",content:"work-stealing 2.3x",from:"runner",refs:["m-2"]})]);
const dec={refs:["m-2","m-3","q"]};let ok=true;
const g=gluons(answered);console.log("gluon census (answered chain):",g.map(x=>`${x.from}→${x.to} ${x.pair} ${x.kind.split(" ")[0]}`).join(" · "));
const A=mesons(answered,dec),O=mesons(open,dec);ok=ok&&A.every(x=>x.answered)&&O.some(x=>!x.answered);
console.log(`${A.every(x=>x.answered)?"pass":"FAIL"}  answered question forms a meson: ${A.map(x=>x.question+"→"+x.by).join(", ")}`);
console.log(`${O.some(x=>!x.answered)?"pass":"FAIL"}  unanswered question flagged: ${O.filter(x=>!x.answered).map(x=>x.warning).join("; ")}`);
const cf=confinement(open,dec);console.log(`note  the open chain is still colour-neutral for V023 (${cf.neutral}): V025 catches what V023 cannot`);
process.exit(ok?0:1);
