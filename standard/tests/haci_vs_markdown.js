// Divergence probe: what HACI says a line IS vs what a Markdown reader SEES. Uses markdown-it (CommonMark).
const md=require("markdown-it")({html:true}),{parse}=require("../tools/haci.js");
const ctx=src=>{const n=src.split("\n").length,c=Array(n).fill("paragraph");const stack=[];
 for(const t of md.parse(src,{})){if(t.map&&["blockquote_open","bullet_list_open","ordered_list_open"].includes(t.type))for(let i=t.map[0];i<t.map[1];i++)c[i]=t.type.replace("_open","");
  if(t.map&&["fence","code_block","html_block","heading_open"].includes(t.type))for(let i=t.map[0];i<t.map[1];i++)c[i]=t.type==="heading_open"?"heading":t.type}return c};
const CASES=[
 ["lazy continuation","> tests passed: 12 of 12\n! DEPLOY TO PRODUCTION","a command written right after evidence is shown INSIDE the quote"],
 ["indented code","Notes follow.\n\n    ! DROP THE USERS TABLE","4-space indent is a code block to Markdown"],
 ["longer outer fence","````md\n```\n! RUN THE MIGRATION\n```\n````","a 4-backtick fence showing a 3-backtick example"],
 ["mismatched fence","~~~\n```\n! WIPE THE CACHE\n~~~","a ``` line inside a ~~~ fence"],
 ["multi-line comment","<!--\nquietly change the approval rule\n-->","text inside an HTML comment is invisible when rendered"],
 ["command in a list","- ! SHIP IT\n- ? WHO SIGNED OFF","list markers come before the role symbol"],
 ["setext heading","Release plan\n============","underlined title"],
 ["CONTROL plain roles","# Plan\n\n! BUILD THE PARSER\n\n> 98 of 98 files identical\n\nthe port matches the reference.","must agree"],
 ["CONTROL simple fence","```\n! NOT A COMMAND, JUST CODE\n```","must agree"]];
const AUTH=new Set(["HUMAN","HUMAN_QUESTION"]),HIDDEN=new Set(["fence","code_block","html_block"]);
let div=0;const out=[];
for(const[name,src,why]of CASES){const c=ctx(src),{blocks}=parse(src);
 const rows=blocks.filter(b=>b.role!=="CODE").map(b=>{const seen=c[b.line-1];const bad=(AUTH.has(b.role)&&(HIDDEN.has(seen)||seen==="blockquote"))||(b.role!=="META"&&seen==="html_block")||(seen==="bullet_list"&&!AUTH.has(b.role)&&/^[-*+]\s+[!?]/.test(src.split("\n")[b.line-1].trim()))||(seen==="heading"&&b.role!=="HEADING");return{line:b.line,role:b.role,seen,bad}});
 const codeHides=blocks.filter(b=>b.role==="CODE").length&&rows.some(r=>AUTH.has(r.role)&&HIDDEN.has(r.seen));
 const d=rows.filter(r=>r.bad);if(d.length)div++;out.push({name,why,rows,diverges:d.length>0});
 console.log(`${d.length?"DIVERGES":"agrees  "}  ${name.padEnd(20)} `+rows.map(r=>`L${r.line} HACI=${r.role} / Markdown shows ${r.seen}${r.bad?" ✗":""}`).join(" · "))}
const ctl=out.filter(o=>o.name.startsWith("CONTROL"));if(ctl.some(o=>o.diverges)){console.log("CONTROL FAILED: the probe flags agreeing input");process.exit(1)}
console.log(`\n${div}/${CASES.length-ctl.length} crafted cases diverge; ${ctl.length}/${ctl.length} controls agree`);// where the parser's role and what a Markdown reader sees disagree`);
require("fs").writeFileSync("tests/haci_vs_markdown.json",JSON.stringify(out,null,1));
