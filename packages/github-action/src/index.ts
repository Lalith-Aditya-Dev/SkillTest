import { spawn } from "node:child_process";
const input=(name:string)=>process.env[`INPUT_${name.toUpperCase().replaceAll("-","_")}`]??"";
const event=process.env.GITHUB_EVENT_NAME,headRepo=process.env.GITHUB_HEAD_REPOSITORY,fork=event==="pull_request"&&headRepo&&headRepo!==process.env.GITHUB_REPOSITORY;
const agents=input("agents").split(",").filter(Boolean),credentialNames=["ANTHROPIC_API_KEY","OPENAI_API_KEY","GEMINI_API_KEY"];
if(fork&&credentialNames.some(k=>process.env[k]))throw new Error("Credentialed SkillTest execution is refused for fork pull requests");
const args=["--config",input("config")||"skilltest.yaml","--reporter",input("report")||"markdown","--output",input("output")||".skilltest/results"];
for(const agent of agents)args.push("--agent",agent);if(input("repeat"))args.push("--repeat",input("repeat"));
const child=spawn("skilltest",["run",...args],{stdio:"inherit",shell:false,env:{PATH:process.env.PATH??"",...Object.fromEntries(credentialNames.filter(k=>process.env[k]).map(k=>[k,process.env[k]!]))}});
child.on("close",code=>{const out=process.env.GITHUB_OUTPUT;if(out)process.stdout.write(`status=${code===0?"passed":"failed"}\n`);process.exitCode=code??5});
