// ACI x monoline, QCD layer: colour confinement for MACI decision chains.
// Colours: COMMAND = red (human intent), PROPOSAL = green (machine proposal), EVIDENCE = blue (the world).
// The 27 monoline glyph slots are the 27 states |i j k> of three colour triplets (3 (x) 3 (x) 3 = 1 + 8 + 8 + 10,
// verified in tests/qcd/su3.py). The one colour-neutral state is epsilon_ijk over slots 5,7,11,15,19,21 = glyphs e,g,k,o,s,u.
const COLOUR={COMMAND:0,PROPOSAL:1,EVIDENCE:2},NAME=["red","green","blue"];
const GLYPHS=" abcdefghijklmnopqrstuvwxyz";
const sign=p=>((p[1]-p[0])*(p[2]-p[0])*(p[2]-p[1]))>0?1:-1;
function closure(conv,ids){const seen=new Set(),st=[...ids];while(st.length){const id=st.pop();if(seen.has(id))continue;seen.add(id);const m=conv.index.get(id);if(m)st.push(...(m.refs||[]))}return seen}
// V023 (PROPOSED): an approving DECISION must be colour-neutral: its reference closure holds a red, a green and a blue message.
function confinement(conv,decision){const ids=closure(conv,decision.refs||[]);const order=conv.messages.filter(m=>ids.has(m.id)&&m.role in COLOUR);
 const first=[];for(const m of order){const c=COLOUR[m.role];if(!first.includes(c))first.push(c)}
 if(first.length<3){const miss=[0,1,2].filter(c=>!first.includes(c)).map(c=>NAME[c]);return{neutral:false,overlap:0,missing:miss,error:`V023 free colour charge: the decision's chain has no ${miss.join(" or ")} message`}}
 const slot=first[0]*9+first[1]*3+first[2];return{neutral:true,overlap:1/6,slot,glyph:GLYPHS[slot],sign:sign(first),order:first.map(c=>NAME[c])}}
// Gluons: every ref edge links two coloured messages and carries a colour pair (i, anti-j). 3 (x) 3bar = 8 + 1 (tests/qcd/su3.py).
// Off-diagonal pairs (i != j) are pure octet: colour is handed over. Diagonal pairs (i == i) carry the only singlet component.
function gluons(conv){const out=[];for(const m of conv.messages)for(const r of (m.refs||[])){const t=conv.index.get(r);if(!t||!(m.role in COLOUR)||!(t.role in COLOUR))continue;
 const i=COLOUR[t.role],j=COLOUR[m.role];out.push({from:t.id,to:m.id,pair:NAME[i]+"→"+NAME[j],kind:i===j?"diagonal (holds the singlet part)":"octet (colour handed over)"})}return out}
// Antiquarks: a QUESTION is an open anti-colour until some later message references it. Answered = a meson, colour-neutral (3 (x) 3bar holds 1 singlet).
// V025 (SHOULD, lint): a DECISION should not close a chain that still holds an unanswered QUESTION.
function mesons(conv,decision){const ids=decision?closure(conv,decision.refs||[]):new Set(conv.messages.map(m=>m.id));const res=[];
 for(const q of conv.messages.filter(m=>m.role==="QUESTION"&&ids.has(m.id))){const ans=conv.messages.find(m=>(m.refs||[]).includes(q.id)&&m.role!=="QUESTION");res.push({question:q.id,answered:!!ans,by:ans?ans.id:null,warning:ans?null:`V025 question ${q.id} is unanswered: a free anti-colour under this decision`})}return res}
module.exports={confinement,COLOUR,closure,GLYPHS,gluons,mesons};
