// D.1: change every field of every registry entry, one at a time. Each change must be caught.
const fs=require("fs"),{check,sha}=require("../tools/aci_check.js");
const reg=JSON.parse(fs.readFileSync("registry/registry.json"));const HEAD=sha(reg[reg.length-1]);const useHead=process.argv[2]!=="--no-head";
const bump=v=>v===null?"x":typeof v==="string"?v+"·":typeof v==="number"?v+1:Array.isArray(v)?[...v,"x"]:typeof v==="object"?{...v,x:1}:!v;
let caught=0,missed=[];
reg.forEach((e,i)=>Object.keys(e).forEach(k=>{const m=JSON.parse(JSON.stringify(reg));m[i]={...m[i],[k]:bump(m[i][k])};if(check(m,useHead?HEAD:undefined).ok)missed.push(`entry ${i} (${e.name}) field ${k}`);else caught++}));
console.log(`${useHead?"with":"without"} published HEAD: field mutations caught: ${caught}/${caught+missed.length}`);missed.forEach(m=>console.log("  MISSED",m));
fs.writeFileSync("registry/HEAD",sha(reg[reg.length-1])+"\n");console.log("HEAD",sha(reg[reg.length-1]));
