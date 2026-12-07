#!/usr/bin/env node
// ACI registry conformance checker — rules N1–N3, R1–R3 of spec/ACI-CORE.md. No dependencies.
const crypto=require("crypto"),fs=require("fs");
const canon=o=>Array.isArray(o)?"["+o.map(canon).join(",")+"]":o&&typeof o==="object"?"{"+Object.keys(o).sort().map(k=>JSON.stringify(k)+":"+canon(o[k])).join(",")+"}":JSON.stringify(o);
const sha=o=>crypto.createHash("sha256").update(canon(o)).digest("hex");
const NAME=/^(ACI Core|[A-Z]ACI)$/,ORDER={RESERVED:0,SPECIFIED:1,DEPRECATED:2};
const CORE_KEYS=["determinism","attribution","intentEvidence","compat","anchor"];
function check(reg,head){const err=[],warn=[];const letters=new Map(),last=new Map();
 reg.forEach((e,i)=>{const at=`entry ${i} (${e.name})`;
  if(e.seq!==i)err.push(`${at}: seq ${e.seq}, expected ${i} [R1]`);
  if(!NAME.test(e.name||""))err.push(`${at}: name does not match the grammar [N1]`);
  const L=e.name==="ACI Core"?"":(e.name||"")[0];if(e.letter!==L)err.push(`${at}: letter "${e.letter}" does not match name [N1]`);
  if(letters.has(e.letter)&&letters.get(e.letter)!==e.name)err.push(`${at}: letter ${e.letter} already belongs to ${letters.get(e.letter)} [N2]`);letters.set(e.letter,e.name);
  if(!(e.status in ORDER))err.push(`${at}: unknown status [3.1]`);
  if(last.has(e.name)&&ORDER[e.status]<ORDER[last.get(e.name)])err.push(`${at}: status moved backward ${last.get(e.name)} → ${e.status} [R2]`);last.set(e.name,e.status);
  if(e.status==="SPECIFIED"&&!e.spec)err.push(`${at}: SPECIFIED with no spec [3.1]`);
  if(e.status==="SPECIFIED"&&e.name!=="ACI Core"){if(typeof e.core==="string")warn.push(`${at}: Core declarations ${e.core} [4]`);else{const miss=CORE_KEYS.filter(k=>!(e.core&&e.core[k]));if(miss.length)err.push(`${at}: missing Core declarations ${miss.join(", ")} [4]`);CORE_KEYS.filter(k=>e.core&&/^NOT DEFINED/.test(String(e.core[k]))).forEach(k=>warn.push(`${at}: Core principle "${k}" declared NOT DEFINED by the member spec [4]`))}}
  if(e.ext!==undefined&&e.ext!==(L?"."+L.toLowerCase()+"aci":null))err.push(`${at}: extension ${e.ext} breaks the extension rule [N3]`);
  const want=i===0?"0".repeat(64):sha(reg[i-1]);if(e.prev!==want)err.push(`${at}: hash chain broken [R3]`)});
 if(head!==undefined){if(!reg.length||sha(reg[reg.length-1])!==head)err.push(`registry head does not match the published HEAD [R5]`)}else warn.push("no published HEAD given: the newest entry is unprotected [R5]");
 return{ok:!err.length,err,warn}}
function seal(entries){const out=[];entries.forEach((e,i)=>{out.push({...e,seq:i,prev:i?sha(out[i-1]):"0".repeat(64)})});return out}
module.exports={check,seal,sha,canon};
if(require.main===module){const hp=process.argv[3]||"registry/HEAD";const head=fs.existsSync(hp)?fs.readFileSync(hp,"utf8").trim():undefined;const r=check(JSON.parse(fs.readFileSync(process.argv[2]||"registry/registry.json")),head);
 r.warn.forEach(w=>console.log("warn ",w));r.err.forEach(e=>console.log("FAIL ",e));console.log(r.ok?"CONFORMS":"DOES NOT CONFORM");process.exit(r.ok?0:1)}
