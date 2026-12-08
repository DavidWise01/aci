// Differential: tools/haci2.js (markdown-it) vs tools/haci2.py (markdown-it-py) on every repo HACI-family document forced to v0.2, plus fuzz.
const fs=require("fs"),path=require("path"),{execFileSync}=require("child_process"),{parse02}=require("../tools/haci2.js");
const ROOT=process.argv[2]||"..";const files=[];(function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory()&&![".git","node_modules"].includes(e.name))w(p);else if(/\.(haci|maci|daci)$/.test(e.name))files.push(p)}})(ROOT);
let s=5;const r=()=>{s=(s*48271)%2147483647;return s/2147483647};const P=["! DO IT","? why","? WHY","> seen","# H","Title","=====","- ! LIST CMD","    ! indented","```","~~~","````","<!--","-->","the ai","The doc","12 34","",""," ","\t> x","1. ! num"];
const docs=files.map(f=>fs.readFileSync(f,"utf8"));for(let i=0;i<300;i++){const L=[];for(let j=0;j<2+Math.floor(r()*14);j++)L.push(P[Math.floor(r()*P.length)]);docs.push(L.join("\n"))}
const PY=`import sys,json,importlib.util\ns=importlib.util.spec_from_file_location("h","${path.resolve(__dirname,"../tools/haci2.py")}");H=importlib.util.module_from_spec(s);s.loader.exec_module(H)\nprint(json.dumps([[(b["role"],b["content"],b["line"]) for b in H.parse02(d)["blocks"]] for d in json.load(sys.stdin)]))`;
const py=JSON.parse(execFileSync("python3",["-c",PY],{input:JSON.stringify(docs),encoding:"utf8",maxBuffer:1<<28}));
let ok=0,bad=[];docs.forEach((d,i)=>{const js=parse02(d).blocks.map(b=>[b.role,b.content,b.line]);if(JSON.stringify(js)===JSON.stringify(py[i]))ok++;else bad.push(i)});
const real=files.length;const okReal=[...Array(real).keys()].filter(i=>!bad.includes(i)).length;
console.log(`HACI v0.2 JS vs Python: repo documents ${okReal}/${real} identical · fuzzed ${ok-okReal}/300 identical`);
bad.slice(0,3).forEach(i=>console.log("  DIFF",JSON.stringify(docs[i]).slice(0,120)));process.exit(bad.length?1:0);
