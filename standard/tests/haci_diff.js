// Differential test: tools/haci.js against the reference haci.py, on real documents and on fuzzed lines.
const fs=require("fs"),path=require("path"),{execFileSync}=require("child_process"),{parse}=require("../tools/haci.js");
const REF=process.argv[2],ROOT=process.argv[3];
const py=f=>JSON.parse(execFileSync("python3",[REF,f,"--json"],{encoding:"utf8"}));
const norm=b=>b.map(x=>[x.role,x.content,x.line,x.lang??null]);
const same=(f)=>{const a=py(f),b=parse(fs.readFileSync(f,"utf8"));return JSON.stringify(norm(a.blocks))===JSON.stringify(norm(b.blocks))&&JSON.stringify(a.warnings)===JSON.stringify(b.warnings)};
const files=[];(function walk(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory()&&e.name!==".git")walk(p);else if(/\.(haci|maci|daci)$/.test(e.name))files.push(p)}})(ROOT);
let ok=0,bad=[];for(const f of files)same(f)?ok++:bad.push(f);
console.log(`real documents: ${ok}/${files.length} identical`);bad.slice(0,5).forEach(f=>console.log("  DIFF",f));
// fuzz: random lines built from the characters that matter
let s=7;const r=()=>{s=(s*48271)%2147483647;return s/2147483647};const P=[" ","  ","\t","!","?",">","#","##","```","~~~","<!--","a","A","é","É","数","1","-","*",":","x86","macOS","İ","ǅ","ß","ﬀ"," ","\r"];
const tmp=path.join(require("os").tmpdir(),"fuzz.haci");let fo=0,fbad=[];
for(let t=0;t<300;t++){const L=[];const n=1+Math.floor(r()*12);for(let i=0;i<n;i++){let l="";const m=1+Math.floor(r()*5);for(let j=0;j<m;j++)l+=P[Math.floor(r()*P.length)];L.push(l)}const doc=L.join("\n");fs.writeFileSync(tmp,doc);if(same(tmp))fo++;else fbad.push(doc)}
console.log(`fuzzed documents: ${fo}/300 identical`);fbad.slice(0,3).forEach(d=>console.log("  DIFF",JSON.stringify(d)));
process.exit(bad.length||fbad.length?1:0);
