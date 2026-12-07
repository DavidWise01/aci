// Runs the MACI corpus against an implementation adapter: (mode, keyring) -> conversation with add(msg) -> [errors].
const fs=require("fs"),C=JSON.parse(fs.readFileSync(__dirname+"/maci.json"));
const impl=process.argv[2]?require(require("path").resolve(process.argv[2])):(()=>{const {Conversation}=require("../../tools/maci.js"),{SignedConversation}=require("../../tools/maci_sig.js"),{confinement}=require("../../tools/qcd.js");
 return{open:(mode,kr)=>mode==="signed"?new SignedConversation(kr,"c1"):new Conversation(),confinement}})();
let ok=0,n=0,skipped=0;
for(const e of C.examples){if(!impl.open(e.mode,C.keyring)){skipped++;continue}n++;const c=impl.open(e.mode,C.keyring);const got=e.stream.map(m=>{const r=c.add(m);return r.length?r[0].slice(0,4):""});
 let pass=JSON.stringify(got)===JSON.stringify(e.expect);
 if(pass&&e.qcd){const q=impl.confinement?impl.confinement(c,e.stream[e.stream.length-1]):null;pass=!!q&&q.neutral===e.qcd.neutral&&(!e.qcd.glyph||q.glyph===e.qcd.glyph)&&(!e.qcd.missing||JSON.stringify(q.missing)===JSON.stringify(e.qcd.missing))}
 ok+=pass;if(!pass)console.log(`FAIL ${e.name}: expected [${e.expect}] got [${got}]`)}
console.log(`MACI conformance: ${ok}/${n}${skipped?` (${skipped} skipped: mode not supported by this implementation)`:""}`);process.exit(ok===n?0:1);
