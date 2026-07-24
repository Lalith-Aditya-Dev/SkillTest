import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import type { CommandResult, RunContext, SandboxCommand, SandboxProvider, SandboxSession } from "@skilltest/core";
import { SandboxError } from "@skilltest/core";
const run=(exe:string,args:readonly string[],timeout=10_000):Promise<CommandResult>=>new Promise((resolve,reject)=>{
  const started=Date.now(),child=spawn(exe,args,{shell:false,windowsHide:true,env:{PATH:process.env.PATH??""}});let stdout="",stderr="",timedOut=false,bytes=0;
  const collect=(kind:"stdout"|"stderr")=>(d:Buffer)=>{bytes+=d.length;if(bytes<=1_000_000){if(kind==="stdout")stdout+=d;else stderr+=d;}};
  child.stdout.on("data",collect("stdout"));child.stderr.on("data",collect("stderr"));child.on("error",reject);
  const timer=setTimeout(()=>{timedOut=true;child.kill("SIGKILL");},timeout);
  child.on("close",code=>{clearTimeout(timer);resolve({exitCode:code,stdout,stderr,durationMs:Date.now()-started,timedOut});});
});
export class DockerSandboxProvider implements SandboxProvider {
  readonly id="docker"; constructor(readonly image="skilltest-runtime:0.1.0"){}
  async detect(){try{const r=await run("docker",["info","--format","{{json .ServerVersion}}"]);return r.exitCode===0?{available:true}:{available:false,reason:r.stderr||"Docker daemon unavailable"};}catch(e){return{available:false,reason:(e as Error).message};}}
  async create(context:RunContext):Promise<SandboxSession>{
    const detection=await this.detect();if(!detection.available)throw new SandboxError(detection.reason??"Docker unavailable");
    const name=`skilltest-${context.attemptId.replace(/[^a-zA-Z0-9_.-]/g,"-")}`,workspace=context.root;
    return new DockerSession(randomUUID(),name,workspace,this.image);
  }
}
class DockerSession implements SandboxSession {
  constructor(readonly id:string,private readonly name:string,readonly workspacePath:string,private readonly image:string){}
  async execute(command:SandboxCommand):Promise<CommandResult>{
    const args=["run","--rm","--name",this.name,"--network","none","--read-only","--cap-drop","ALL","--security-opt","no-new-privileges","--pids-limit","128","--memory","1g","--cpus","1","--user","10001:10001","--mount",`type=bind,source=${this.workspacePath},target=/workspace`,"--workdir","/workspace"];
    for(const [k,v] of Object.entries(command.environment??{}))args.push("--env",`${k}=${v}`);args.push(this.image,command.executable,...command.args);
    return run("docker",args,command.timeoutMs);
  }
  async destroy():Promise<void>{try{await run("docker",["rm","-f",this.name]);}catch{ /* already removed by --rm */ }}
}
