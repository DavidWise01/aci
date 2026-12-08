// R37: build caches stay out of the manifest; real files must still be counted.
const fs=require("fs"),os=require("os"),path=require("path"),{manifest}=require("../tools/seal.js");
const d=fs.mkdtempSync(path.join(os.tmpdir(),"seal-"));fs.mkdirSync(path.join(d,"tools/__pycache__"),{recursive:true});
fs.writeFileSync(path.join(d,"tools/__pycache__/x.cpython-313.pyc"),"cache");fs.writeFileSync(path.join(d,"stray.pyc"),"cache");fs.writeFileSync(path.join(d,"tools/real.py"),"print(1)");
const got=manifest(d).files.map(f=>f.path);const ok1=JSON.stringify(got)==='["tools/real.py"]';
// KNOWN-BAD: a new spec file must appear (an over-eager filter would hide it)
fs.writeFileSync(path.join(d,"spec.md"),"x");const ok2=manifest(d).files.some(f=>f.path==="spec.md");
console.log(`${ok1?"pass":"FAIL"}  caches excluded, real file kept: ${JSON.stringify(got)}`);console.log(`${ok2?"pass":"FAIL"}  KNOWN-BAD a new spec file still enters the manifest`);
fs.rmSync(d,{recursive:true});process.exit(ok1&&ok2?0:1);
