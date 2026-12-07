#!/usr/bin/env node
// MACI v0.3 (PROPOSED): every message is signed. Detached JWS (RFC 7515 App. F) with EdDSA/Ed25519 (RFC 8037)
// over the RFC 8785 canonical form. Authority becomes a fact checked against a keyring and signed delegations,
// not a claim. Builds on tools/maci.js (V001–V016); adds V017–V022, and V024 (scoped delegation, v0.4).
const crypto=require("crypto"),{jcs}=require("./jcs.js"),{Conversation,RANK}=require("./maci.js");
const b64u=b=>Buffer.from(b).toString("base64url");
const body=m=>{const{sig,...rest}=m;return rest};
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
 constructor(keyring,convId){super();this.keyring=keyring;this.convId=convId;this.grants=new Map()}
 // V024 (v0.4): a grant has a machine-readable scope {roles:[...], targets:[ids]}; it only applies to messages inside that scope.
 inScope(sc,m){if(!sc)return false;if(Array.isArray(sc.roles)&&!sc.roles.includes(m.role))return false;
  if(Array.isArray(sc.targets)){const refs=m.refs||[];if(!refs.length||!refs.every(r=>this.under(r,sc.targets)))return false}return true}
 under(id,targets){const seen=new Set(),st=[id];while(st.length){const x=st.pop();if(targets.includes(x))return true;if(seen.has(x))continue;seen.add(x);const mm=this.index.get(x);if(mm)st.push(...(mm.refs||[]))}return false}
 effective(id,m){const base=Object.values(this.keyring.keys).find(k=>k.id===id);let r=base?RANK[base.max]:-1;for(const g of this.grants.get(id)||[])if(!m||this.inScope(g.scope,m))r=Math.max(r,g.rank);return r}
 validate(m){const e=verify(m,this.keyring);if(m.conv!==this.convId)e.push(`V020 conv "${m.conv}" is not this conversation "${this.convId}" (replay)`);
  if((RANK[m.authority]??9)>this.effective(m.from,m))e.push(this.effective(m.from)>=(RANK[m.authority]??9)?`V024 ${m.from} holds ${m.authority} only for another scope`:`V021 ${m.from} claims ${m.authority} but holds ${Object.keys(RANK).find(k=>RANK[k]===this.effective(m.from,m))||"nothing"}`);
  if(m.role==="DELEGATE"&&!(m.meta&&m.meta.to&&m.meta.grant))e.push("V022 DELEGATE must name meta.to and meta.grant");
  if(m.role==="DELEGATE"&&!(m.meta&&m.meta.scope&&(Array.isArray(m.meta.scope.roles)||Array.isArray(m.meta.scope.targets))))e.push("V024 DELEGATE must carry a machine-readable meta.scope {roles, targets}");
  if(m.role==="DELEGATE"&&m.meta&&(RANK[m.meta.grant]??9)>this.effective(m.from,m))e.push("V013 cannot delegate more authority than the sender holds");
  return e.concat(super.validate(m))}
 add(m){const e=this.validate(m);if(!e.length){super.add(m);if(m.role==="DELEGATE"){const L=this.grants.get(m.meta.to)||[];L.push({rank:RANK[m.meta.grant],scope:m.meta.scope});this.grants.set(m.meta.to,L)}}return e}}
// The keyring itself is anchored like the registry: publish its SHA-256 over the canonical form.
const keyringAnchor=kr=>crypto.createHash("sha256").update(jcs(kr)).digest("hex");
module.exports={sign,verify,SignedConversation,keyringAnchor};
