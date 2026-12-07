// Runs the HACI conformance corpus against any implementation exporting parse(text) -> {version, blocks:[{role}], warnings}.
const fs=require("fs"),impl=require(require("path").resolve(process.argv[2]||"tools/haci2.js"));
const {examples}=JSON.parse(fs.readFileSync(__dirname+"/haci.json"));let ok=0;
for(const e of examples){const r=impl.parse(e.input);const roles=r.blocks.map(b=>b.role);const pass=r.version===e.version&&JSON.stringify(roles)===JSON.stringify(e.roles)&&r.warnings.length===e.warnings;ok+=pass;if(!pass)console.log(`FAIL ${e.name}: got v${r.version} ${roles.join(",")} (${r.warnings.length} warnings)`)}
console.log(`conformance: ${ok}/${examples.length}`);process.exit(ok===examples.length?0:1);
