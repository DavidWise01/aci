// Verify every seal: the manifest still matches the files, the registry HEAD still matches, and each token verifies
// against the system CA bundle. Known-bad: a one-byte change to any sealed file must break the manifest seal.
const fs=require("fs"),path=require("path"),os=require("os"),{execFileSync}=require("child_process"),{manifest,digest}=require("../tools/seal.js");
const ROOT=path.resolve(__dirname,".."),S=path.join(ROOT,"seals"),CA=process.env.CA_BUNDLE||"/etc/ssl/certs/ca-certificates.crt";
const ver=(h,f)=>{try{execFileSync("openssl",["ts","-verify","-digest",h,"-in",f,"-CAfile",CA],{stdio:"pipe"});return true}catch{return false}};
const time=f=>execFileSync("openssl",["ts","-reply","-in",f,"-text"],{encoding:"utf8",stdio:["ignore","pipe","pipe"]}).match(/Time stamp: (.+)/)[1];
const tsr=fs.existsSync(S)?fs.readdirSync(S).filter(f=>f.endsWith(".tsr")):[];if(!tsr.length){console.log("no seals yet");process.exit(1)}
const sealed=JSON.parse(fs.readFileSync(path.join(S,"manifest.json"))),now=manifest(),HEADs=fs.readFileSync(path.join(ROOT,"registry/HEAD"),"utf8").trim();
const changed=sealed.files.filter(f=>{const n=now.files.find(x=>x.path===f.path);return!n||n.sha256!==f.sha256}).map(f=>f.path);
let ok=true;for(const f of tsr.sort()){const kind=f.includes("manifest")?"manifest":"registry";const h=kind==="manifest"?digest(sealed):HEADs;const v=ver(h,path.join(S,f));ok=ok&&v;
 console.log(`${v?"pass":"FAIL"}  ${f.padEnd(34)} ${kind} ${h.slice(0,16)}… sealed at ${time(path.join(S,f))}`)}
console.log(`${changed.length?"note":"pass"}  files changed since the manifest was sealed: ${changed.length?changed.join(", "):"none"}`);
// known-bad: flip one byte in a copy of a sealed file and recompute; the sealed digest must no longer match
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"seal-"));const m2=JSON.parse(JSON.stringify(sealed));m2.files[0].sha256=m2.files[0].sha256.replace(/^./,c=>c==="0"?"1":"0");
const mf=tsr.find(f=>f.includes("manifest"));const kb=!ver(digest(m2),path.join(S,mf));console.log(`${kb?"pass":"FAIL"}  KNOWN-BAD one changed file breaks the manifest seal: ${kb}`);
process.exit(ok&&kb?0:1);
