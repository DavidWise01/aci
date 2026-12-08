#!/usr/bin/env node
// R16: seal the standard. Manifest = SHA-256 of every file under standard/ (except seals/, node_modules), canonical JSON (RFC 8785).
// The manifest digest and registry/HEAD are then timestamped by an external RFC 3161 TSA (tools/seal.sh).
const fs=require("fs"),path=require("path"),crypto=require("crypto"),{jcs}=require("./jcs.js");
const ROOT=path.resolve(__dirname,"..");
function manifest(root=ROOT){const files=[];(function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:1)){const p=path.join(d,e.name),rel=path.relative(root,p);
  if(e.isDirectory()){if(["seals","holo","node_modules",".git","__pycache__"].includes(e.name))continue;w(p)}else if(!["package-lock.json"].includes(e.name)&&!e.name.endsWith(".pyc"))files.push({path:rel.split(path.sep).join("/"),sha256:crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex")})}})(root);
 return{format:"ACI seal manifest v1",files}}
const digest=m=>crypto.createHash("sha256").update(jcs(m)).digest("hex");
module.exports={manifest,digest};
if(require.main===module){const m=manifest();if(process.argv[2]==="--write"){fs.writeFileSync(path.join(ROOT,"seals",process.argv[3]+"-manifest.json"),JSON.stringify(m,null,1))}console.log(digest(m))}
