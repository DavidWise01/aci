const fs=require("fs"),{jcs}=require("../../tools/jcs.js"),canon=require("canonicalize");
const rfcIn=JSON.parse(fs.readFileSync(__dirname+"/rfc8785_in.json","utf8")),rfcOut=fs.readFileSync(__dirname+"/rfc8785_out.json","utf8").trim();
const v=jcs(rfcIn)===rfcOut;console.log("RFC 8785 sample vector:",v?"match":"MISMATCH\n"+jcs(rfcIn)+"\n"+rfcOut);
let s=3;const r=()=>{s=(s*48271)%2147483647;return s/2147483647};const keys=["a","b","A","é","\u{1F600}","�","10","9","","z_"];
const gen=d=>{const k=r();if(d>3||k<.3)return [r()*1e6-5e5,Math.floor(r()*100),"s"+Math.floor(r()*9),null,true,1e21,1e-7][Math.floor(r()*7)];if(k<.6)return Array.from({length:Math.floor(r()*4)},()=>gen(d+1));const o={};for(let i=0;i<4;i++)o[keys[Math.floor(r()*keys.length)]]=gen(d+1);return o};
let ok=0;for(let i=0;i<2000;i++){const o=gen(0);if(jcs(o)===canon(o))ok++}console.log("vs canonicalize package:",ok,"/ 2000 identical");process.exit(v&&ok===2000?0:1);
