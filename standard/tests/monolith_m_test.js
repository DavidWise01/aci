// The monolithic M's in-page checker must agree with tools/aci_check.js exactly: verdicts AND error text.
// Real registry, every single-field change, and 300 random double changes. Known-bad: a broken port must be caught.
const fs=require("fs"),path=require("path");const ref=require("../tools/aci_check.js");
const html=fs.readFileSync(path.join(__dirname,"../monolith-m.html"),"utf8");
const core=html.split("/*CORE*/")[1].split("/*ENDCORE*/")[0];
const load=src=>new Function(src+";return{check,bump,canon}")();
const port=load(core);
const REG=JSON.parse(fs.readFileSync(path.join(__dirname,"../registry/registry.json")));const HEAD=fs.readFileSync(path.join(__dirname,"../registry/HEAD"),"utf8").trim();
const embedded=JSON.parse(html.match(/const REGISTRY=(.*);\nconst HEAD="([0-9a-f]{64})"/s)[1]);const embHead=html.match(/const HEAD="([0-9a-f]{64})"/)[1];
async function agree(reg,head){const a=await port.check(reg,head),b=ref.check(reg,head);return a.ok===b.ok&&JSON.stringify(a.err)===JSON.stringify(b.err)&&JSON.stringify(a.warn)===JSON.stringify(b.warn)}
(async()=>{let ok=true;const line=(c,m)=>{console.log(`${c?"pass":"FAIL"}  ${m}`);ok=ok&&c};
 line(JSON.stringify(embedded)===JSON.stringify(REG)&&embHead===HEAD,"the page embeds the current registry and HEAD");
 const r0=await port.check(REG,HEAD);line(r0.ok&&r0.head===HEAD,`real registry conforms in the port; HEAD ${r0.head.slice(0,12)}…`);
 let n=0,a=0;for(let i=0;i<REG.length;i++)for(const k of Object.keys(REG[i])){const m=JSON.parse(JSON.stringify(REG));m[i]={...m[i],[k]:port.bump(m[i][k])};n++;if(await agree(m,HEAD))a++}
 line(a===n,`single-field changes: port and aci_check.js agree on ${a}/${n} (verdict and error text)`);
 let caught=0;for(let i=0;i<REG.length;i++)for(const k of Object.keys(REG[i])){const m=JSON.parse(JSON.stringify(REG));m[i]={...m[i],[k]:port.bump(m[i][k])};if(!(await port.check(m,HEAD)).ok)caught++}
 line(caught===n,`the port catches ${caught}/${n} single-field changes`);
 let s=1;const rnd=()=>(s=(s*48271)%2147483647)/2147483647;let d=0;for(let t=0;t<300;t++){const m=JSON.parse(JSON.stringify(REG));for(let q=0;q<2;q++){const i=Math.floor(rnd()*m.length),ks=Object.keys(m[i]),k=ks[Math.floor(rnd()*ks.length)];m[i]={...m[i],[k]:port.bump(m[i][k])}}if(await agree(m,HEAD))d++}
 line(d===300,`300 random double changes: agree on ${d}/300`);
 // KNOWN-BAD: a port that skips the hash-chain rule must disagree somewhere
 const broken=load(core.replace("if(e.prev!==want)E(","if(false)E("));let dis=0;for(let i=1;i<REG.length;i++){const m=JSON.parse(JSON.stringify(REG));m[i]={...m[i],prev:port.bump(m[i].prev)};const x=await broken.check(m,HEAD),y=ref.check(m,HEAD);if(JSON.stringify(x.err)!==JSON.stringify(y.err))dis++}
 line(dis>0,`KNOWN-BAD a port without the chain rule is caught (${dis} disagreements)`);
 process.exit(ok?0:1)})();
// v0+1 (R51): the HACI parser embedded in the stone must be tools/haci.js byte-for-byte (everything between the shebang and the export line),
// and must parse the same as tools/haci.js on every .md file in the repo. Known-bad: one changed character is caught.
(async()=>{const fs=require("fs"),path=require("path");const html=fs.readFileSync(path.join(__dirname,"../monolith-m.html"),"utf8");
 const L=fs.readFileSync(path.join(__dirname,"../tools/haci.js"),"utf8").split("\n");const src=L.slice(1,L.findIndex(l=>l.startsWith("module.exports"))).join("\n");
 const emb=html.split("/*HACI*/\n")[1].split("\n/*ENDHACI*/")[0];const same=emb===src;
 console.log(`${same?"pass":"FAIL"}  v0+1 embedded HACI parser is tools/haci.js byte-for-byte`);
 const P=new Function(emb+";return parse")(),ref=require("../tools/haci.js");let n=0,a=0;
 (function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory()){if(!["node_modules",".git","seals","holo"].includes(e.name))w(p)}else if(/\.(md|haci)$/.test(e.name)){n++;const t=fs.readFileSync(p,"utf8");if(JSON.stringify(P(t))===JSON.stringify(ref.parse(t)))a++}}})(path.join(__dirname,"../.."));
 console.log(`${a===n&&n>0?"pass":"FAIL"}  v0+1 embedded parser agrees with tools/haci.js on ${a}/${n} repo documents`);
 const bad=html.replace("/*HACI*/\n","/*HACI*/\n ").split("/*HACI*/\n")[1].split("\n/*ENDHACI*/")[0];const kb=bad!==src;
 console.log(`${kb?"pass":"FAIL"}  KNOWN-BAD one added character in the embedded parser is caught`);
 if(!(same&&a===n&&n>0&&kb))process.exit(1)})();
// v0+2 (R54): maci.js and qcd.js embedded byte-for-byte; the in-stone sheet is exactly the unsigned+qcd part of
// tests/conformance/maci.json; the in-stone runner passes 15/15 and agrees per example with the repo's own modules.
// Known-bad: one changed expected answer must fail.
(async()=>{const fs=require("fs"),path=require("path");const R=f=>path.join(__dirname,"..",f);const html=fs.readFileSync(R("monolith-m.html"),"utf8");
 const sl=f=>{const L=fs.readFileSync(R(f),"utf8").split("\n");return L.slice(L[0].startsWith("#!")?1:0,L.findIndex(l=>l.startsWith("module.exports"))).join("\n")};
 const cut=(a,b)=>html.split(a)[1].split(b)[0];const mE=cut("/*MACI*/\n","\n/*ENDMACI*/"),qE=cut("/*QCD*/\n","\n/*ENDQCD*/");
 const same=mE===sl("tools/maci.js")&&qE===sl("tools/qcd.js");console.log(`${same?"pass":"FAIL"}  v0+2 maci.js and qcd.js embedded byte-for-byte`);
 const C=JSON.parse(fs.readFileSync(R("tests/conformance/maci.json")));const want=C.examples.filter(e=>e.mode!=="signed");
 const SHEET=JSON.parse(html.match(/const SHEET=(.*);\nconst SIGNED=/)[1]);const sheetOK=JSON.stringify(SHEET)===JSON.stringify(want);
 console.log(`${sheetOK?"pass":"FAIL"}  v0+2 in-stone sheet = the ${want.length} unsigned/qcd examples of maci.json`);
 const runner=cut("/*RUNNER*/\n","\n/*ENDRUNNER*/");const run=new Function(mE+"\n"+qE+"\n"+runner+";return runSheet")();
 const rows=run(SHEET);const ok=rows.filter(r=>r.pass).length;console.log(`${ok===rows.length?"pass":"FAIL"}  v0+2 in-stone runner: ${ok}/${rows.length}`);
 const {Conversation}=require(R("tools/maci.js")),{confinement}=require(R("tools/qcd.js"));let agree=0;
 for(const e of SHEET){const c=new Conversation();const got=e.stream.map(m=>{const r=c.add(m);return r.length?r[0].slice(0,4):""});let p=JSON.stringify(got)===JSON.stringify(e.expect);
  if(p&&e.qcd){const q=confinement(c,e.stream[e.stream.length-1]);p=!!q&&q.neutral===e.qcd.neutral&&(!e.qcd.glyph||q.glyph===e.qcd.glyph)&&(!e.qcd.missing||JSON.stringify(q.missing)===JSON.stringify(e.qcd.missing))}
  if(p===rows[SHEET.indexOf(e)].pass)agree++}
 console.log(`${agree===SHEET.length?"pass":"FAIL"}  v0+2 agrees per example with the repo modules: ${agree}/${SHEET.length}`);
 const bad=JSON.parse(JSON.stringify(SHEET));const x=bad[0].expect;x[x.length-1]=x[x.length-1]?"":"V999";const kb=!run(bad)[0].pass;
 console.log(`${kb?"pass":"FAIL"}  KNOWN-BAD one changed expected answer fails`);
 if(!(same&&sheetOK&&ok===rows.length&&agree===SHEET.length&&kb))process.exit(1)})();
