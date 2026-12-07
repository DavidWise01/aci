// QED layer: authority as a conserved U(1) charge. At every vertex (message), charge exercised or granted must not exceed charge held.
// Residual = exercised - held. Legitimate stream: every residual <= 0. Each attack: some residual > 0. (This is V013/V021 measured as a balance.)
const {RANK}=require("../../tools/maci.js");
const keyMax={human:"sovereign",orchestrator:"advisory","agent-b":"advisory",watcher:"observer"};
function residuals(stream){const held=Object.fromEntries(Object.entries(keyMax).map(([k,v])=>[k,RANK[v]]));const out=[];
 for(const m of stream){const h=held[m.from]??-1;const ex=Math.max(RANK[m.authority]??0,m.role==="DELEGATE"?RANK[m.meta.grant]:-1);out.push({id:m.id,from:m.from,held:h,exercised:ex,residual:ex-h});
  if(m.role==="DELEGATE"&&ex<=h)held[m.meta.to]=Math.max(held[m.meta.to]??-1,RANK[m.meta.grant])}return out}
const legit=[{id:"m-1",role:"COMMAND",from:"human",authority:"sovereign"},{id:"m-2",role:"PROPOSAL",from:"agent-b",authority:"advisory"},
 {id:"g",role:"DELEGATE",from:"human",authority:"sovereign",meta:{to:"orchestrator",grant:"delegated"}},{id:"d",role:"DECISION",from:"orchestrator",authority:"delegated"}];
const attacks={"self-claimed sovereign":[{id:"x",role:"COMMAND",from:"agent-b",authority:"sovereign"}],
 "observer approves as delegated":[{id:"x",role:"DECISION",from:"watcher",authority:"delegated"}],
 "re-grant above what was received":[{id:"g",role:"DELEGATE",from:"human",authority:"sovereign",meta:{to:"orchestrator",grant:"delegated"}},{id:"x",role:"DELEGATE",from:"orchestrator",authority:"delegated",meta:{to:"agent-b",grant:"sovereign"}}]};
const L=residuals(legit),okL=L.every(x=>x.residual<=0);console.log(`${okL?"pass":"FAIL"}  legitimate stream conserves charge: residuals ${L.map(x=>x.residual).join(", ")}`);
let ok=okL;for(const[n,s]of Object.entries(attacks)){const R=residuals(s);const v=R.find(x=>x.residual>0);ok=ok&&!!v;console.log(`${v?"pass":"FAIL"}  ${n.padEnd(34)} ${v?`charge created at ${v.id}: +${v.residual}`:"conserved?!"}`)}
process.exit(ok?0:1);
