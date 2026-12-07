const fs=require("fs"),{seal}=require("../tools/aci_check.js");
const base=[
 {name:"ACI Core",letter:"",status:"SPECIFIED",version:"0.2",spec:"spec/ACI-CORE.md",ext:null,collides:["ACI: Application Centric Infrastructure (networking)","ACI: three other AI-literature expansions listed in v0.1 §5"],core:null},
 {name:"HACI",letter:"H",status:"SPECIFIED",version:"0.1",spec:"HACI Defensive Publication (companion filing)",ext:".haci",collides:[],core:"pending companion spec"},
 {name:"MACI",letter:"M",status:"RESERVED",version:"0.0",spec:null,ext:".maci",collides:["MACI: Minimal Anti-Collusion Infrastructure (zero-knowledge private voting, Ethereum)"],core:null},
 {name:"DACI",letter:"D",status:"RESERVED",version:"0.0",spec:null,ext:".daci",collides:["DACI: Driver/Approver/Contributors/Informed decision framework"],core:null}];
// registry.json is append-only and is NOT rewritten here; use tools/append.js. `base` below only seeds the known-bad vectors.
// known-bad vectors: each must FAIL
const bad={
 "reused_letter":seal([...base,{...base[2],status:"DEPRECATED"},{name:"MACI",letter:"M",status:"RESERVED",version:"0",spec:null,ext:".maci",collides:[],core:null}]),
 "two_letter_prefix":seal([...base,{name:"QXACI",letter:"Q",status:"RESERVED",version:"0",spec:null,collides:[],core:null}]),
 "lowercase_letter":seal([...base,{name:"xACI",letter:"x",status:"RESERVED",version:"0",spec:null,collides:[],core:null}]),
 "status_backward":seal([...base,{...base[1],status:"RESERVED"}]),
 "specified_no_spec":seal([...base,{...base[3],status:"SPECIFIED",spec:null}]),
 "wrong_extension":seal([...base,{name:"TACI",letter:"T",status:"RESERVED",version:"0",spec:null,ext:".tac",collides:[],core:null}]),
 "letter_stolen":seal([...base,{name:"HACI",letter:"H",status:"DEPRECATED",version:"0.1",spec:"x",collides:[],core:null},{name:"MACI",letter:"H",status:"RESERVED",version:"0",spec:null,collides:[],core:null}]),
 "edited_nested":(()=>{const full={name:"ZACI",letter:"Z",status:"SPECIFIED",version:"1",spec:"z.md",ext:".zaci",collides:[],core:{determinism:"a",attribution:"b",intentEvidence:"c",compat:"d",anchor:"e"}};const r=seal([...base,full,{...base[3],status:"DEPRECATED"}]);r[4]={...r[4],core:{...r[4].core,anchor:"forged"}};return r})(),
 "edited_history":(()=>{const r=seal(base);r[1]={...r[1],version:"9.9"};return r})(),
 "deleted_entry":(()=>{const r=seal(base);r.splice(2,1);return r})()};
fs.mkdirSync("tests/bad",{recursive:true});for(const[k,v] of Object.entries(bad))fs.writeFileSync(`tests/bad/${k}.json`,JSON.stringify(v,null,1));
