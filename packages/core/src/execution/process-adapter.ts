import { spawn, type ChildProcess } from "node:child_process";
import type { AdapterDetectionResult, AdapterEvent, AdapterExecutionInput, AgentAdapter, Capability } from "../types/index.js";
import { redact } from "../security/redaction.js";

export interface ProcessAdapterOptions {
  id:string; displayName:string; executable:string; versionArgs?:string[];
  buildArgs(input:AdapterExecutionInput):readonly string[]; compatibleVersion?:(version:string)=>boolean;
}
export class ProcessAdapter implements AgentAdapter {
  readonly id:string; readonly displayName:string; #processes=new Map<string,ChildProcess>();
  constructor(private readonly options:ProcessAdapterOptions){this.id=options.id;this.displayName=options.displayName;}
  async detect():Promise<AdapterDetectionResult>{
    return new Promise(resolve=>{
      const child=spawn(this.options.executable,this.options.versionArgs??["--version"],{stdio:["ignore","pipe","pipe"],shell:false,windowsHide:true,env:{PATH:process.env.PATH??""}});
      let output=""; child.stdout?.on("data",d=>output+=String(d)); child.stderr?.on("data",d=>output+=String(d));
      child.on("error",e=>resolve({available:false,reason:e.message}));
      child.on("close",code=>{const version=output.trim().slice(0,200); if(code!==0)resolve({available:false,reason:`Version command exited ${code}`}); else if(this.options.compatibleVersion&&!this.options.compatibleVersion(version))resolve({available:false,version,reason:"Unsupported CLI version"}); else resolve({available:true,version});});
    });
  }
  async capabilities():Promise<ReadonlySet<Capability>>{return new Set(["structured-events","cancellation"]);}
  async *execute(input:AdapterExecutionInput):AsyncIterable<AdapterEvent>{
    const args=this.options.buildArgs(input), child=spawn(this.options.executable,args,{cwd:input.workspacePath,env:{PATH:process.env.PATH??"",...input.environment},stdio:["ignore","pipe","pipe"],shell:false,windowsHide:true});
    this.#processes.set(input.runId,child); yield {type:"process.started",payload:{executable:this.options.executable,args:args.map(a=>a.includes(input.task)?"[TASK]":a)}};
    const queue:AdapterEvent[]=[]; let wake:(()=>void)|undefined,done=false;
    const push=(event:AdapterEvent)=>{queue.push(event);wake?.();wake=undefined;};
    child.stdout?.on("data",d=>push({type:"stdout.chunk",payload:{text:redact(String(d))}}));
    child.stderr?.on("data",d=>push({type:"stderr.chunk",payload:{text:redact(String(d))}}));
    child.on("error",e=>push({type:"adapter.finished",payload:{exitCode:null,error:redact(e.message)}}));
    child.on("close",code=>{push({type:"adapter.finished",payload:{exitCode:code}});done=true;wake?.();});
    const timer=setTimeout(()=>child.kill("SIGTERM"),input.timeoutMs);
    try { while(!done||queue.length){if(!queue.length)await new Promise<void>(r=>wake=r); while(queue.length)yield queue.shift()!;} }
    finally {clearTimeout(timer);this.#processes.delete(input.runId);if(!child.killed)child.kill("SIGTERM");}
  }
  async cancel(runId:string):Promise<void>{this.#processes.get(runId)?.kill("SIGTERM");}
}
