import { describe,expect,it } from "vitest";
import { mkdtemp,readFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { HtmlReporter,JunitReporter } from "../src/index.js";
const malicious=`<script>alert(1)</script><img src=x onerror=alert(1)>`;
const result:any={schemaVersion:1,runId:"r",status:"failed",startedAt:new Date().toISOString(),finishedAt:new Date().toISOString(),attempts:[{runId:"r",attemptId:"a",testName:malicious,agent:"fake",status:"failed",durationMs:1,assertionResults:[{type:"x",status:"fail",explanation:malicious,durationMs:0}],changedFiles:[malicious],commands:[],eventsPath:"events.jsonl",cacheHit:false}],metrics:{}};
describe("secure reporters",()=>{it("escapes malicious HTML",async()=>{const root=await mkdtemp(join(tmpdir(),"report-")),path=join(root,"report.html");await new HtmlReporter().report(result,path);const output=await readFile(path,"utf8");expect(output).not.toContain(malicious);expect(output).toContain("&lt;script&gt;");expect(output).toContain("\\u003cscript>")});it("escapes valid XML",async()=>{const root=await mkdtemp(join(tmpdir(),"report-")),path=join(root,"report.xml");await new JunitReporter().report(result,path);expect(await readFile(path,"utf8")).not.toContain(malicious)})});
