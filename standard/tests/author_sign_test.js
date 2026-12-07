// Mechanism test for R18 with throwaway keys (the real signature must come from the author's own key).
// CONTROL: the right key verifies. KNOWN-BAD: a different key, or an edited manifest, fails.
const {execFileSync}=require("child_process"),fs=require("fs"),os=require("os"),path=require("path");
const d=fs.mkdtempSync(path.join(os.tmpdir(),"auth-"));const run=(c,a,o={})=>{try{execFileSync(c,a,{stdio:"pipe",...o});return true}catch{return false}};
for(const k of ["author","impostor"])execFileSync("ssh-keygen",["-q","-t","ed25519","-N","","-C",k,"-f",path.join(d,k)]);
const man=path.join(d,"manifest.json");const S=path.join(__dirname,"../seals");const latest=fs.readdirSync(S).filter(f=>/-manifest\.json$/.test(f)).sort().pop();fs.copyFileSync(path.join(S,latest),man);
const allowed=path.join(d,"allowed");fs.writeFileSync(allowed,"DavidWise01 "+fs.readFileSync(path.join(d,"author.pub"),"utf8"));
const sign=k=>{fs.rmSync(man+".sig",{force:true});execFileSync("ssh-keygen",["-Y","sign","-f",path.join(d,k),"-n","aci-seal",man],{stdio:"pipe"})};
const verify=()=>run("ssh-keygen",["-Y","verify","-f",allowed,"-I","DavidWise01","-n","aci-seal","-s",man+".sig"],{input:fs.readFileSync(man)});
sign("author");const ctl=verify();sign("impostor");const imp=!verify();sign("author");fs.appendFileSync(man," ");const edit=!verify();
console.log(`${ctl?"pass":"FAIL"}  CONTROL the author's key verifies against the allowed-signers list`);
console.log(`${imp?"pass":"FAIL"}  KNOWN-BAD a different key is refused`);console.log(`${edit?"pass":"FAIL"}  KNOWN-BAD an edited manifest is refused`);
const real=fs.existsSync(path.join(S,latest+".sig"));console.log(`${real?"present":"missing"} the author's real signature (seals/${latest}.sig): ${real?"verify it with the commands in tools/author_sign.sh":"R18, your action"}`);
process.exit(ctl&&imp&&edit?0:1);
