const Ajv=require("ajv/dist/2020"),fs=require("fs");const v=new Ajv({allErrors:true}).compile(JSON.parse(fs.readFileSync("registry/registry.schema.json")));
const ok=v(JSON.parse(fs.readFileSync("registry/registry.json")));console.log("registry vs JSON Schema 2020-12:",ok?"valid":JSON.stringify(v.errors));process.exit(ok?0:1);
