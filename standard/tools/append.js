#!/usr/bin/env node
// Append one entry to the registry (R1: never edit, only add). Writes registry.json and HEAD.
const fs=require("fs"),{sha,check}=require("./aci_check.js");
function append(file,entry){const reg=JSON.parse(fs.readFileSync(file));const e={...entry,seq:reg.length,prev:sha(reg[reg.length-1])};reg.push(e);
 const r=check(reg,sha(e));if(!r.ok)throw new Error("append would break conformance: "+r.err.join("; "));
 fs.writeFileSync(file,JSON.stringify(reg,null,1));fs.writeFileSync(require("path").join(require("path").dirname(file),"HEAD"),sha(e)+"\n");return e}
module.exports={append};
if(require.main===module){const e=append(process.argv[2],JSON.parse(fs.readFileSync(process.argv[3])));console.log("appended",e.seq,e.name,"HEAD",sha(e))}
