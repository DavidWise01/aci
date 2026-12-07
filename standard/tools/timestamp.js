// MACI v0.7 (PROPOSED): RFC 3161 trusted timestamps (R7). The token covers SHA-256 of the message's canonical body
// (everything except `sig` and `tst`). Uses OpenSSL's `ts` tool; the TSA's CA certificate is the trust anchor.
const {execFileSync}=require("child_process"),fs=require("fs"),path=require("path"),os=require("os"),crypto=require("crypto"),{jcs}=require("./jcs.js");
const digest=m=>{const{sig,tst,...b}=m;return crypto.createHash("sha256").update(jcs(b)).digest("hex")};
const tmp=()=>fs.mkdtempSync(path.join(os.tmpdir(),"tst-"));
function stamp(m,tsaDir){const d=tmp(),q=path.join(d,"q.tsq"),r=path.join(d,"r.tsr");
 execFileSync("openssl",["ts","-query","-digest",digest(m),"-sha256","-cert","-out",q],{stdio:"pipe"});
 execFileSync("openssl",["ts","-reply","-queryfile",q,"-config","tsa.cnf","-section","t","-out",r],{cwd:tsaDir,stdio:"pipe"});
 return{...m,tst:fs.readFileSync(r).toString("base64")}}
// returns {ok, time (ms since epoch), error}
function check(m,caFile,tsaCert){if(!m.tst)return{ok:false,error:"no timestamp token"};const d=tmp(),r=path.join(d,"r.tsr");fs.writeFileSync(r,Buffer.from(m.tst,"base64"));
 try{execFileSync("openssl",["ts","-verify","-digest",digest(m),"-in",r,"-CAfile",caFile,"-untrusted",tsaCert],{stdio:"pipe"})}catch(e){return{ok:false,error:"token does not verify for this message under the pinned TSA"}}
 const txt=execFileSync("openssl",["ts","-reply","-in",r,"-text"],{encoding:"utf8",stdio:["ignore","pipe","pipe"]});const t=txt.match(/Time stamp: (.+)/);return{ok:true,time:Date.parse(t[1].replace(/ GMT$/," UTC"))}}
module.exports={stamp,check,digest};
