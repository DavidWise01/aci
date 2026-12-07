#!/usr/bin/env node
// HACI v0.2 (PROPOSED) — roles assigned on top of a CommonMark block parse (markdown-it), so the role a line gets
// always agrees with what a Markdown reader sees. Line-level HACI rules (! ? case) apply inside paragraphs and list items.
const MD=require("markdown-it"),{classify,parse:parse01}=require("./haci.js");
const md=new MD("commonmark");
const V02=/^<!--\s*HACI\s+v0\.2\s*-->\s*$/;
function version(text){const first=text.replace(/\r\n?/g,"\n").split("\n").find(l=>l.trim()!=="");return first&&V02.test(first.trim())?"0.2":"0.1"}
function parse02(text){const src=text.replace(/\r\n?/g,"\n"),lines=src.split("\n"),toks=md.parse(src,{}),blocks=[],warnings=[];let quote=0,list=0;
 for(let k=0;k<toks.length;k++){const t=toks[k];
  if(t.type==="blockquote_open"){quote++;continue}if(t.type==="blockquote_close"){quote--;continue}
  if(t.type==="list_item_open"){list++;continue}if(t.type==="list_item_close"){list--;continue}
  if(!t.map||t.nesting===-1)continue;const L=t.map[0]+1;
  if(t.type==="fence"||t.type==="code_block"){blocks.push({role:quote?"EVIDENCE":"CODE",content:t.content.replace(/\n$/,""),line:L,lang:t.info?t.info.split(/\s+/)[0]||null:null});continue}
  if(t.type==="html_block"){blocks.push({role:"META",content:t.content.replace(/\n$/,""),line:L,lang:null});continue}
  if(t.type==="heading_open"){blocks.push({role:"HEADING",content:toks[k+1].content,line:L,lang:null});k+=2;continue}
  if(t.type==="hr")continue;
  if(t.type==="paragraph_open"){const inl=toks[k+1];inl.content.split("\n").forEach((ln,i)=>{const n=L+i;
    if(quote){blocks.push({role:"EVIDENCE",content:ln.trim(),line:n,lang:null});if(/^[!?]/.test(ln.trim()))warnings.push(`line ${n}: a line that starts with ${ln.trim()[0]} is inside evidence (quoted, or a lazy continuation) and is EVIDENCE, not intent`);return}
    const[role,content]=classify(ln);if(role!=="BLANK")blocks.push({role:role==="CODE_FENCE"?"DOCUMENTATION":role,content,line:n,lang:null})});k+=2;continue}}
 return{version:"0.2",blocks,warnings}}
function parse(text){return version(text)==="0.2"?parse02(text):{version:"0.1",...parse01(text)}}
module.exports={parse,parse02,version};
if(require.main===module){const r=parse(require("fs").readFileSync(process.argv[2],"utf8"));console.log(`HACI v${r.version}`);
 r.blocks.forEach(b=>console.log(`${b.role.padEnd(15)} L${String(b.line).padStart(3)}  ${b.content.split("\n")[0].slice(0,70)}`));r.warnings.forEach(w=>console.log("warning: "+w))}
