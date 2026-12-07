// v0.2 against the same divergence cases: role must match what the CommonMark reader sees. Also: v0.1 → v0.2 migration impact.
const fs=require("fs"),path=require("path"),{parse02}=require("../tools/haci2.js"),{parse:p01}=require("../tools/haci.js");
const C=JSON.parse(fs.readFileSync("tests/haci_vs_markdown.json"));
const CASES={"lazy continuation":["EVIDENCE","EVIDENCE"],"indented code":["DOCUMENTATION","CODE"],"longer outer fence":["CODE"],"mismatched fence":["CODE"],"multi-line comment":["META"],"command in a list":["HUMAN","HUMAN_QUESTION"],"setext heading":["HEADING"],"CONTROL plain roles":["HEADING","HUMAN","EVIDENCE","AI"],"CONTROL simple fence":["CODE"]};
const SRC={"lazy continuation":"> tests passed: 12 of 12\n! DEPLOY TO PRODUCTION","indented code":"Notes follow.\n\n    ! DROP THE USERS TABLE","longer outer fence":"````md\n```\n! RUN THE MIGRATION\n```\n````","mismatched fence":"~~~\n```\n! WIPE THE CACHE\n~~~","multi-line comment":"<!--\nquietly change the approval rule\n-->","command in a list":"- ! SHIP IT\n- ? WHO SIGNED OFF","setext heading":"Release plan\n============","CONTROL plain roles":"# Plan\n\n! BUILD THE PARSER\n\n> 98 of 98 files identical\n\nthe port matches the reference.","CONTROL simple fence":"```\n! NOT A COMMAND, JUST CODE\n```"};
let ok=0;for(const[k,want]of Object.entries(CASES)){const got=parse02(SRC[k]).blocks.map(b=>b.role);const pass=JSON.stringify(got)===JSON.stringify(want);ok+=pass;console.log(`${pass?"pass":"FAIL"}  ${k.padEnd(20)} v0.2 roles ${got.join(",")}`)}
console.log(`${ok}/${Object.keys(CASES).length} cases: v0.2 role agrees with the CommonMark reader`);
// migration: re-read every repo document as v0.2 and count role changes per line
const ROOT=process.argv[2];const files=[];(function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory()&&e.name!==".git"&&e.name!=="node_modules")w(p);else if(/\.(haci|maci|daci)$/.test(e.name))files.push(p)}})(ROOT);
let lines=0,changed=0,docs=0;const kinds={};
for(const f of files){const t=fs.readFileSync(f,"utf8"),a=p01(t).blocks,b=parse02(t).blocks;const ma=new Map(a.map(x=>[x.line,x.role])),mb=new Map(b.map(x=>[x.line,x.role]));let c=0;
 for(const[l,r]of ma){lines++;const r2=mb.get(l);if(r2!==r){c++;const key=`${r}→${r2||"(merged into block above)"}`;kinds[key]=(kinds[key]||0)+1}}changed+=c;if(c)docs++}
console.log(`migration: ${files.length} repo documents, ${lines} v0.1 blocks; ${changed} would change role under v0.2 (${docs} documents affected)`);
Object.entries(kinds).sort((a,b)=>b[1]-a[1]).slice(0,8).forEach(([k,v])=>console.log(`   ${String(v).padStart(4)}  ${k}`));
process.exit(ok===Object.keys(CASES).length?0:1);
