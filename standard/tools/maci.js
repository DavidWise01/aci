#!/usr/bin/env node
// MACI v0.2 (PROPOSED) reference validator. Keeps maci.py's V001–V008 and adds V009–V016 from the audit (spec/MACI-AUDIT.md).
const ROLES=new Set(["COMMAND","PROPOSAL","EVIDENCE","QUESTION","CODE","DOCUMENT","DECISION","DELEGATE","KEYRING"]);  // KEYRING added in v0.5 (accretion)
const RANK={observer:0,advisory:1,delegated:2,sovereign:3};const STATUS=new Set(["pending","approved","rejected","executed","superseded"]);
const RFC3339=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;
class Conversation{constructor(){this.messages=[];this.index=new Map();this.decided=new Map()}
 validate(m){const e=[],ids=this.index;
  if(ids.has(m.id))e.push("V001 duplicate id");if(!ROLES.has(m.role))e.push("V002 invalid role");
  if(!(m.authority in RANK))e.push("V011 authority is required and must be one of observer, advisory, delegated, sovereign");
  if(m.status!=null&&!STATUS.has(m.status))e.push("V004 invalid status");
  const refs=m.refs||[];if(m.role==="DECISION"&&!refs.length)e.push("V005 DECISION needs refs");
  if(m.role==="DECISION"&&!["approved","rejected"].includes(m.status))e.push("V006 DECISION status must be approved or rejected");
  for(const r of refs)if(!ids.has(r))e.push(`V007 ref ${r} not found`);
  if(m.role==="DELEGATE"&&!m.content)e.push("V008 DELEGATE needs a scope");
  if(m.role==="DECISION"&&m.status==="approved"&&!refs.some(r=>ids.has(r)&&["PROPOSAL","QUESTION"].includes(ids.get(r).role)))e.push("V009 an approval must reference a PROPOSAL or QUESTION");
  if(typeof m.ts!=="string"||!RFC3339.test(m.ts)||isNaN(Date.parse(m.ts)))e.push("V010 ts must be an RFC 3339 timestamp");
  if(["COMMAND","DECISION","DELEGATE"].includes(m.role)&&(RANK[m.authority]??-1)<RANK.delegated)e.push(`V012 ${m.role} needs authority delegated or sovereign`);
  if(m.role==="DELEGATE"&&m.meta&&m.meta.grant&&(RANK[m.meta.grant]??9)>(RANK[m.authority]??-1))e.push("V013 cannot delegate more authority than the sender holds");
  if(m.role==="DECISION")for(const r of refs){const prev=this.decided.get(r);if(prev&&prev!==m.status)e.push(`V014 ${r} already decided ${prev}; supersede it first`)}
  if(typeof m.content==="string"&&/\n/.test(m.content)&&m.role!=="CODE")e.push("V015 content of a non-CODE message must be a single line");
  return e}
 add(m){const e=this.validate(m);if(!e.length){this.messages.push(m);this.index.set(m.id,m);if(m.role==="DECISION")for(const r of m.refs)this.decided.set(r,m.status);if(m.role==="DECISION"&&m.status==="superseded")for(const r of m.refs)this.decided.delete(r)}return e}}
function load(json){const arr=typeof json==="string"?JSON.parse(json):json;const c=new Conversation(),errs=[];
 if(!Array.isArray(arr))return{conv:c,errors:["V016 a .maci file must be a JSON array"]};arr.forEach((m,i)=>{const e=c.add(m);e.forEach(x=>errs.push(`message ${i} (${m.id}): ${x}`))});return{conv:c,errors:errs}}
// MACI → HACI: only COMMAND/DECISION/DELEGATE (already gated by V012) become ! lines; everything else is rendered so it cannot carry authority.
function toHaci(conv){const out=["<!-- HACI v0.1 -->",""];for(const m of conv.messages){const one=String(m.content).replace(/\s*\n\s*/g," ⏎ ");
  if(m.role==="COMMAND")out.push(`! ${one.toUpperCase()}`);else if(m.role==="DECISION")out.push(`! ${m.status.toUpperCase()}: ${one} (refs: ${m.refs.join(", ")})`);
  else if(m.role==="DELEGATE")out.push(`! DELEGATE: ${one}`);else if(m.role==="EVIDENCE")out.push(`> ${one}`);
  else if(m.role==="CODE")out.push("````",m.content.replace(/`{4,}/g,"```"),"````");
  else if(m.role==="QUESTION")out.push(`? ${m.authority==="sovereign"?"":"q: "}${one}`);
  else out.push(`${m.role.toLowerCase()} (${m.id}, ${m.from}): ${one}`);out.push("")}return out.join("\n")}
module.exports={Conversation,load,toHaci,RANK};
if(require.main===module){const{errors}=load(require("fs").readFileSync(process.argv[2],"utf8"));errors.forEach(e=>console.log(e));console.log(errors.length?"DOES NOT CONFORM":"CONFORMS");process.exit(errors.length?1:0)}
