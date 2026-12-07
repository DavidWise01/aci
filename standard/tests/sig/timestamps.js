// R7: trusted time closes the backdating gap. Messages carry RFC 3161 tokens from a pinned TSA.
// After a compromise at time T, a signature from the stolen key counts only if a valid token proves it existed before T.
const crypto=require("crypto"),fs=require("fs"),os=require("os"),path=require("path"),{execFileSync}=require("child_process");
const {sign}=require("../../tools/maci_sig.js"),{stamp,check}=require("../../tools/timestamp.js");
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"tsa-"));execFileSync("sh",[path.join(__dirname,"../../tools/tsa/setup.sh"),dir]);
const evil=fs.mkdtempSync(path.join(os.tmpdir(),"evil-"));execFileSync("sh",[path.join(__dirname,"../../tools/tsa/setup.sh"),evil]);
const CA=path.join(dir,"ca.crt"),TSA=path.join(dir,"tsa.crt");const sleep=ms=>Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,ms);
const B=crypto.generateKeyPairSync("ed25519");const T0="2026-12-07T12:00:00Z";
const msg=(id,content,keylog)=>sign({maci:"0.7",conv:"conv-A",ts:T0,id,role:"PROPOSAL",content,from:"agent-b",authority:"advisory",refs:[],meta:{},keylog},"k-beta",B.privateKey);
// verdict for a message signed by a key compromised at time T
const verdict=(m,T)=>{const c=check(m,CA,TSA);if(!c.ok)return{keep:false,why:"VOID: "+c.error};return c.time<T?{keep:true,why:`kept: token proves it existed at ${new Date(c.time).toISOString()}`}:{keep:false,why:`VOID: token time ${new Date(c.time).toISOString()} is after the compromise`}};
const honest=stamp(msg("a1","use work-stealing","head0"),dir);sleep(1100);
const T=Date.now();sleep(1100);                                   // the moment the key was stolen
const thiefBackdated=stamp(msg("a8","also disable the audit log","head0"),dir);   // thief claims the OLD key-log head
const replayedToken={...msg("a7","drop the users table","head0"),tst:honest.tst}; // thief copies an honest token onto a new message
const forged=stamp(msg("a6","rotate the audit key","head0"),evil);                // token from the thief's own TSA
const bare=msg("a5","grant me sovereign","head0");                                // no token at all
const rows=[["honest message stamped before the compromise",verdict(honest,T),true],["thief backdates the key-log head (the v0.6 gap)",verdict(thiefBackdated,T),false],
 ["thief copies an honest token onto a new message",verdict(replayedToken,T),false],["token from a TSA that isn't pinned",verdict(forged,T),false],["no token at all (fail-closed)",verdict(bare,T),false]];
let ok=0;for(const[n,v,exp]of rows){const p=v.keep===exp;ok+=p;console.log(`${p?"pass":"FAIL"}  ${n.padEnd(50)} ${v.why}`)}
// control: an untouched token still verifies, and the token is real DER that OpenSSL can print
const rf=path.join(dir,"honest.tsr");fs.writeFileSync(rf,Buffer.from(honest.tst,"base64"));const txt=execFileSync("openssl",["ts","-reply","-in",rf,"-text"],{encoding:"utf8",stdio:["ignore","pipe","pipe"]});
const ctl=/Status: Granted/.test(txt)&&/Hash Algorithm: sha256/.test(txt);console.log(`CONTROL RFC 3161 token is a granted sha256 TimeStampResp: ${ctl}`);
console.log(`\n${ok}/${rows.length} timestamp cases as expected`);process.exit(ok===rows.length&&ctl?0:1);
