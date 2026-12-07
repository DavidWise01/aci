// CONTROL: the original maci.py (v0.1), run through Python, on the unsigned cases only. It must fail the corpus.
const {execFileSync}=require("child_process"),path=require("path");const REPO=process.env.ACI_REPO||path.resolve(__dirname,"../../..");
const PY=`
import sys,json,importlib.util
s=importlib.util.spec_from_file_location("maci","${REPO}/maci/maci.py");m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
c=m.Conversation();out=[]
for d in json.loads(sys.stdin.read()):
    msg=m.Message(d["role"],d["content"],d["from"],refs=d.get("refs"),authority=d.get("authority"),status=d.get("status"),meta=d.get("meta"),msg_id=d["id"])
    msg.ts=d.get("ts")
    e=c.add(msg);out.append(e[0][:4] if e else "")
print(json.dumps(out))`;
module.exports={open:(mode)=>{if(mode!=="unsigned")return null;const q=[];return{add:m=>{q.push(m);const r=JSON.parse(execFileSync("python3",["-I","-c",PY],{input:JSON.stringify(q),encoding:"utf8"}));const last=r[r.length-1];if(last)q.pop();return last?[last]:[]}}}};
