#!/usr/bin/env node
// MACI v0.3 (PROPOSED): every message is signed. Detached JWS (RFC 7515 App. F) with EdDSA/Ed25519 (RFC 8037)
// over the RFC 8785 canonical form. Authority becomes a fact checked against a keyring and signed delegations,
// not a claim. Builds on tools/maci.js (V001–V016); adds V017–V022, and V024 (scoped delegation, v0.4).
const crypto=require("crypto"),{jcs}=require("./jcs.js"),{Conversation,RANK}=require("./maci.js");
const b64u=b=>Buffer.from(b).toString("base64url");
const body=m=>{const{sig,tst,...rest}=m;return rest};  // v0.7: the RFC 3161 token (tst) is added after signing and is not signed
function sign(m,kid,privateKey){const hdr=b64u(jcs({alg:"EdDSA",kid}));const input=hdr+"."+b64u(jcs(body(m)));
 return{...m,sig:hdr+".."+b64u(crypto.sign(null,Buffer.from(input),privateKey))}}
function verify(m,keyring){if(typeof m.sig!=="string")return["V017 message is not signed"];const p=m.sig.split(".");
 if(p.length!==3||p[1]!=="")return["V017 sig must be a detached JWS: header..signature"];
 let h;try{h=JSON.parse(Buffer.from(p[0],"base64url"))}catch{return["V017 unreadable JWS header"]}
 if(h.alg!=="EdDSA")return["V017 alg must be EdDSA"];const k=keyring.keys[h.kid];if(!k)return[`V018 unknown key ${h.kid}`];
 const pub=crypto.createPublicKey({key:{kty:"OKP",crv:"Ed25519",x:k.x},format:"jwk"});
 const ok=crypto.verify(null,Buffer.from(p[0]+"."+b64u(jcs(body(m)))),pub,Buffer.from(p[2],"base64url"));
 const e=[];if(!ok)e.push("V017 signature does not verify");if(k.id!==m.from)e.push(`V019 from "${m.from}" is not the key holder "${k.id}"`);return e}
class SignedConversation extends Conversation{
 constructor(keyring,convId){super();this.keyring={keys:JSON.parse(JSON.stringify(keyring.keys))};this.convId=convId;this.grants=new Map();this.revoked=new Map();this.void=new Set()}
 // v0.5 key lifecycle: KEYRING messages (signed, in-stream, so their order is the receiver's order, not a claimed time).
 //   meta.op "add"    {kid, id, max, x}      new key
 //   meta.op "revoke" {kid, compromisedAfter?} key stops verifying from here on; with compromisedAfter, its signatures
 //                                             after that message id are VOID and everything built on them is TAINTED
 //   meta.op "rotate" {kid, newKid, x}       revoke kid + add newKid for the same holder and max
 sovereignKeys(){return Object.entries(this.keyring.keys).filter(([k,v])=>v.max==="sovereign"&&!this.revoked.has(k)).map(([k])=>k)}
 // V024 (v0.4): a grant has a machine-readable scope {roles:[...], targets:[ids]}; it only applies to messages inside that scope.
 inScope(sc,m){if(!sc)return false;if(Array.isArray(sc.roles)&&!sc.roles.includes(m.role))return false;
  if(Array.isArray(sc.targets)){const refs=m.refs||[];if(!refs.length||!refs.every(r=>this.under(r,sc.targets)))return false}return true}
 under(id,targets){const seen=new Set(),st=[id];while(st.length){const x=st.pop();if(targets.includes(x))return true;if(seen.has(x))continue;seen.add(x);const mm=this.index.get(x);if(mm)st.push(...(mm.refs||[]))}return false}
 effective(id,m){const base=Object.values(this.keyring.keys).find(k=>k.id===id);let r=base?RANK[base.max]:-1;for(const g of this.grants.get(id)||[])if(!m||this.inScope(g.scope,m))r=Math.max(r,g.rank);return r}
 validate(m){const e=verify(m,this.keyring);const kid=(()=>{try{return JSON.parse(Buffer.from(String(m.sig).split(".")[0],"base64url")).kid}catch{return null}})();
  if(kid&&this.revoked.has(kid))e.push(`V027 key ${kid} was revoked at ${this.revoked.get(kid)}`);
  if(m.role==="KEYRING"){const o=m.meta||{};if(this.effective(m.from)<RANK.sovereign)e.push("V026 KEYRING changes need sovereign authority held by key");
   if(!["add","revoke","rotate"].includes(o.op))e.push("V026 KEYRING op must be add, revoke or rotate");
   if(o.op==="add"&&(!o.kid||!o.id||!(o.max in RANK)||!o.x||this.keyring.keys[o.kid]))e.push("V028 add needs a new kid, id, max and x");
   if((o.op==="revoke"||o.op==="rotate")&&!this.keyring.keys[o.kid])e.push(`V028 unknown key ${o.kid}`);
   if(o.op==="rotate"&&(!o.newKid||!o.x||this.keyring.keys[o.newKid]))e.push("V028 rotate needs a new kid and x");
   if(o.op==="revoke"&&this.keyring.keys[o.kid]&&this.keyring.keys[o.kid].max==="sovereign"&&this.sovereignKeys().filter(k=>k!==o.kid).length===0)e.push("V030 cannot revoke the last sovereign key (lock-out)");
   if(o.op==="add"&&o.max&&(RANK[o.max]??9)>this.effective(m.from))e.push("V026 cannot add a key above the signer's authority")}if(m.conv!==this.convId)e.push(`V020 conv "${m.conv}" is not this conversation "${this.convId}" (replay)`);
  if((RANK[m.authority]??9)>this.effective(m.from,m))e.push(this.effective(m.from)>=(RANK[m.authority]??9)?`V024 ${m.from} holds ${m.authority} only for another scope`:`V021 ${m.from} claims ${m.authority} but holds ${Object.keys(RANK).find(k=>RANK[k]===this.effective(m.from,m))||"nothing"}`);
  if(m.role==="DELEGATE"&&!(m.meta&&m.meta.to&&m.meta.grant))e.push("V022 DELEGATE must name meta.to and meta.grant");
  if(m.role==="DELEGATE"&&!(m.meta&&m.meta.scope&&(Array.isArray(m.meta.scope.roles)||Array.isArray(m.meta.scope.targets))))e.push("V024 DELEGATE must carry a machine-readable meta.scope {roles, targets}");
  if(m.role==="DELEGATE"&&m.meta&&(RANK[m.meta.grant]??9)>this.effective(m.from,m))e.push("V013 cannot delegate more authority than the sender holds");
  return e.concat(super.validate(m))}
 add(m){const e=this.validate(m);if(!e.length&&m.role==="KEYRING"){const o=m.meta,K=this.keyring.keys;
   if(o.op==="add")K[o.kid]={id:o.id,max:o.max,x:o.x};
   if(o.op==="revoke"||o.op==="rotate"){this.revoked.set(o.kid,m.id);if(o.op==="rotate")K[o.newKid]={id:K[o.kid].id,max:K[o.kid].max,x:o.x}}
   if(o.op==="revoke"&&o.compromisedAfter){const start=this.messages.findIndex(x=>x.id===o.compromisedAfter);
    this.messages.forEach((x,i)=>{if(i>start&&String(x.sig).startsWith(Buffer.from(JSON.stringify({alg:"EdDSA",kid:o.kid})).toString("base64url")))this.void.add(x.id)})}}
  if(!e.length){super.add(m);if(m.role==="DELEGATE"){const L=this.grants.get(m.meta.to)||[];L.push({rank:RANK[m.meta.grant],scope:m.meta.scope});this.grants.set(m.meta.to,L)}}return e}}
// The keyring itself is anchored like the registry: publish its SHA-256 over the canonical form.
// Messages built on a VOID message (directly or through refs) are TAINTED and need re-approval.
SignedConversation.prototype.tainted=function(){const t=new Set();for(const m of this.messages){if(this.void.has(m.id))continue;const st=[...(m.refs||[])],seen=new Set();while(st.length){const r=st.pop();if(seen.has(r))continue;seen.add(r);if(this.void.has(r)){t.add(m.id);break}const x=this.index.get(r);if(x)st.push(...(x.refs||[]))}}return t};
const keyringAnchor=kr=>crypto.createHash("sha256").update(jcs(kr)).digest("hex");
module.exports={sign,verify,SignedConversation,keyringAnchor};
// v0.6: a conversation verified against the shared key log. Messages carry `keylog`: the log HEAD the signer saw.
//   V032 `keylog` must be a real head of the log.   V033 fail-closed: a key revoked anywhere in the log is refused for every new message,
//   whatever head the message claims.   Retroactive voiding across conversations uses compromisedAfterSeq and the CLAIMED head (see KNOWN OPEN).
class LogConversation extends SignedConversation{constructor(state,convId){super({keys:state.keys},convId);this.state=state;for(const[k,v]of state.revoked)this.revoked.set(k,"key log seq "+v.seq)}
 validate(m){const e=super.validate(m);const hi=this.state.heads.indexOf(m.keylog);if(hi<0)e.push("V032 keylog is not a head of the shared key log");return e}}
function voidByLog(state,msgs){const out=[];for(const m of msgs){let kid;try{kid=JSON.parse(Buffer.from(m.sig.split(".")[0],"base64url")).kid}catch{continue}const r=state.revoked.get(kid);
 if(r&&r.compromisedAfterSeq!==undefined&&state.heads.indexOf(m.keylog)>r.compromisedAfterSeq)out.push(m.id)}return out}
module.exports.LogConversation=LogConversation;module.exports.voidByLog=voidByLog;
