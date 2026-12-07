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
module.exports={confinement,COLOUR,closure,GLYPHS};
