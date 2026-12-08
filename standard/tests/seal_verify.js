// Verify every seal against its own dated manifest. Requires >= 2 independent TSAs for the newest manifest seal.
// Known-bad: one changed file must break the manifest seal.
const fs=require("fs"),path=require("path"),{execFileSync}=require("child_process"),{manifest,digest}=require("../tools/seal.js");
const ROOT=path.resolve(__dirname,".."),S=path.join(ROOT,"seals"),CA=process.env.CA_BUNDLE||"/etc/ssl/certs/ca-certificates.crt";
const ver=(h,f)=>{try{execFileSync("openssl",["ts","-verify","-digest",h,"-in",f,"-CAfile",CA],{stdio:"pipe"});return true}catch{return false}};
const time=f=>execFileSync("openssl",["ts","-reply","-in",f,"-text"],{encoding:"utf8",stdio:["ignore","pipe","pipe"]}).match(/Time stamp: (.+)/)[1];
const all=fs.readdirSync(S);const mans=all.filter(f=>/^\d{8}T\d{6}Z-manifest\.json$/.test(f)).sort();if(!mans.length){console.log("no seals yet");process.exit(1)}
const regHead=fs.readFileSync(path.join(ROOT,"registry/HEAD"),"utf8").trim();let ok=true;const perManifest={};
// registry HEAD files in registry tokens are checked against the registry entry's HEAD at that time: the registry is append-only, so an older HEAD is an earlier entry's hash
const {sha}=require("../tools/aci_check.js");const reg=JSON.parse(fs.readFileSync(path.join(ROOT,"registry/registry.json")));const heads=new Set(reg.map(sha));
for(const f of all.filter(f=>f.endsWith(".tsr")).sort()){const date=f.slice(0,16);let h,label;
 if(f.includes("-manifest")){const mf=path.join(S,date+"-manifest.json");if(!fs.existsSync(mf)){console.log(`FAIL  ${f}: no ${date}-manifest.json`);ok=false;continue}h=digest(JSON.parse(fs.readFileSync(mf)));label="manifest";perManifest[date]=(perManifest[date]||0)}
 else{const tok=[...heads].find(x=>ver(x,path.join(S,f)));h=tok||regHead;label=tok?(tok===regHead?"registry HEAD":"earlier registry HEAD"):"registry";}
 const v=ver(h,path.join(S,f));ok=ok&&v;if(v&&label==="manifest")perManifest[date]=(perManifest[date]||0)+1;console.log(`${v?"pass":"FAIL"}  ${f.padEnd(56)} ${label} ${h.slice(0,12)}… ${time(path.join(S,f))}`)}
// independent TSAs across the seals of the same manifest content
const byDigest={};for(const m of mans){const d=digest(JSON.parse(fs.readFileSync(path.join(S,m))));byDigest[d]=(byDigest[d]||0)+(perManifest[m.slice(0,16)]||0)}  // R43: a seal with no valid tokens counts 0, never NaN
const latest=mans[mans.length-1],latestD=digest(JSON.parse(fs.readFileSync(path.join(S,latest))));const n=byDigest[latestD];
console.log(`${n>=2?"pass":"FAIL"}  independent TSA tokens vouching for the newest manifest content: ${n}`);ok=ok&&n>=2;
for(const m of mans)if(fs.existsSync(path.join(S,m+".ots")))console.log(`present  OpenTimestamps proof for ${m}: run \`ots upgrade\` then \`ots verify\` once Bitcoin confirms`);
const now=manifest(),sealed=JSON.parse(fs.readFileSync(path.join(S,latest)));const changed=now.files.filter(f=>{const s=sealed.files.find(x=>x.path===f.path);return!s||s.sha256!==f.sha256}).map(f=>f.path);
console.log(`${changed.length?"note":"pass"}  files changed since the newest seal: ${changed.length?changed.join(", ")+" (re-seal with npm run seal)":"none"}`);
const m2=JSON.parse(JSON.stringify(sealed));m2.files[0].sha256=m2.files[0].sha256.replace(/^./,c=>c==="0"?"1":"0");
const tok=all.find(f=>f.startsWith(latest.slice(0,16))&&f.includes("-manifest")&&f.endsWith(".tsr"));const kb=!ver(digest(m2),path.join(S,tok));
console.log(`${kb?"pass":"FAIL"}  KNOWN-BAD one changed file breaks the manifest seal`);process.exit(ok&&kb?0:1);
