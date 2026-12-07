// RFC 8785 JSON Canonicalization Scheme: sorted keys (by UTF-16 code units), ECMAScript number and string forms, no whitespace.
function jcs(v){if(v===null||typeof v==="boolean")return JSON.stringify(v);
 if(typeof v==="number"){if(!isFinite(v))throw new Error("JCS: non-finite number");return JSON.stringify(v)}
 if(typeof v==="string")return JSON.stringify(v);
 if(Array.isArray(v))return"["+v.map(jcs).join(",")+"]";
 if(typeof v==="object")return"{"+Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>JSON.stringify(k)+":"+jcs(v[k])).join(",")+"}";
 throw new Error("JCS: unsupported type "+typeof v)}
module.exports={jcs};
