#!/usr/bin/env node
// HACI v0.1 — JavaScript port of the reference parser (haci/haci.py in the author's repo).
// Conformance target is haci.py, byte-for-byte on role, content and line. See tests/haci_diff.js.
const WS="\t\n\u000b\f\r\u001c- \u0085   -     　";const FENCE=new RegExp("^["+WS+"]*(`{3,}|~{3,})","u"),HEAD=new RegExp("^["+WS+"]*#{1,6}["+WS+"]","u");
// Python's str.isalpha / isupper semantics for a single character
const pyAlpha=c=>/^[\p{L}]$/u.test(c);
const pyUpper=c=>/^\p{Lu}$/u.test(c);
const STRIP=new RegExp("^["+WS+"]+|["+WS+"]+$","gu");const strip=s=>s.replace(STRIP,"");
function classify(line){const s=strip(line);if(!s)return["BLANK","",null];
 if(s.startsWith("!")){const b=strip(s.slice(1));return b.startsWith("?")?["HUMAN_QUESTION",strip(b.slice(1)),"!?"]:["HUMAN",b,"!"]}
 if(s.startsWith("?")){const b=strip(s.slice(1));if(b.startsWith("!"))return["HUMAN_QUESTION",strip(b.slice(1)),"?!"];
  for(const ch of b)if(pyAlpha(ch))return[pyUpper(ch)?"HUMAN_QUESTION":"AI_QUESTION",b,"?"];return["AI_QUESTION",b,"?"]}
 if(s.startsWith(">"))return["EVIDENCE",strip(s.slice(1)),">"];
 if(FENCE.test(s))return["CODE_FENCE",s,null];
 if(HEAD.test(s)){let n=0;for(const ch of s){if(ch==="#")n++;else break}return["HEADING",strip(s.replace(/^#+/,"")),"h"+n]}
 if(s.startsWith("<!--"))return["META",s,null];
 for(const ch of s)if(pyAlpha(ch))return[pyUpper(ch)?"DOCUMENTATION":"AI",s,null];
 return["DOCUMENTATION",s,null]}
function parse(text){const lines=text.replace(/\r\n?/g,"\n").split("\n"),blocks=[],warnings=[];let inF=false,buf=[],start=0,lang=null;
 lines.forEach((line,k)=>{const i=k+1,s=strip(line);
  if(FENCE.test(s)){if(inF){buf.push(line);blocks.push({role:"CODE",content:buf.join("\n"),line:start,lang});buf=[];inF=false;lang=null;return}
   inF=true;buf=[line];start=i;const m=s.match(new RegExp("^["+WS+"]*`{3,}["+WS+"]*([\\p{L}\\p{N}_]+)","u"));lang=m?m[1]:null;return}
  if(inF){buf.push(line);return}
  const[role,content]=classify(line);if(role==="BLANK")return;blocks.push({role,content,line:i,lang:null})});
 if(buf.length){warnings.push(`Unclosed code fence starting at line ${start}`);blocks.push({role:"CODE",content:buf.join("\n"),line:start,lang})}
 return{blocks,warnings}}
module.exports={parse,classify};
if(require.main===module){const r=parse(require("fs").readFileSync(process.argv[2],"utf8"));
 if(process.argv.includes("--json"))console.log(JSON.stringify({warnings:r.warnings,block_count:r.blocks.length,blocks:r.blocks}));
 else{r.blocks.forEach(b=>console.log(`${b.role.padEnd(15)} L${String(b.line).padStart(3)}  ${b.content.split("\n")[0].slice(0,70)}`));r.warnings.forEach(w=>console.log("warning: "+w))}}
