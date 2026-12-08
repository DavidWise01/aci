// D.1: change every field of every registry entry, one at a time. Each change must be caught.
const fs=require("fs"),{check,sha}=require("../tools/aci_check.js");
const reg=JSON.parse(fs.readFileSync("registry/registry.json"));const HEAD=sha(reg[reg.length-1]);const useHead=process.argv[2]!=="--no-head";
const bump=v=>v===null?"x":typeof v==="string"?v+"·":typeof v==="number"?v+1:Array.isArray(v)?[...v,"x"]:typeof v==="object"?{...v,x:1}:!v;
let caught=0,missed=[];
reg.forEach((e,i)=>Object.keys(e).forEach(k=>{const m=JSON.parse(JSON.stringify(reg));m[i]={...m[i],[k]:bump(m[i][k])};if(check(m,useHead?HEAD:undefined).ok)missed.push(`entry ${i} (${e.name}) field ${k}`);else caught++}));
console.log(`${useHead?"with":"without"} published HEAD: field mutations caught: ${caught}/${caught+missed.length}`);missed.forEach(m=>console.log("  MISSED",m));
// Read-only: only tools/append.js may write HEAD. A test that rewrites it would repair tampering instead of catching it (graveyard 005).
const pub=fs.readFileSync("registry/HEAD","utf8").trim();if(pub!==HEAD){console.log("FAIL published registry/HEAD",pub,"does not match the last entry",HEAD);process.exit(1)}console.log("HEAD",HEAD,"matches the published file");if(missed.length)process.exit(1);
