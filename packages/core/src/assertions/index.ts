import { readFile, stat } from "node:fs/promises";
import { resolveInside } from "../security/paths.js";
import type { Assertion, AssertionConfig, AssertionContext, AssertionResult, Capability } from "../types/index.js";
import AjvModule from "ajv";
const Ajv = AjvModule as unknown as new (options?: Record<string, unknown>) => {
  validate(schema: unknown, data: unknown): boolean;
  errors?: unknown;
};

const result = (type: string, status: AssertionResult["status"], explanation: string, start: number, expected?: unknown, actual?: unknown): AssertionResult =>
  ({ type, status, explanation, durationMs: Date.now()-start, ...(expected===undefined?{}:{expected}), ...(actual===undefined?{}:{actual}) });
const value = <T>(config: AssertionConfig, name: string, kind: string): T => {
  if (typeof config[name] !== kind) throw new Error(`${config.type}.${name} must be ${kind}`); return config[name] as T;
};
async function exists(path: string): Promise<boolean> { try { await stat(path); return true; } catch (e) { if ((e as NodeJS.ErrnoException).code==="ENOENT") return false; throw e; } }
async function text(context: AssertionContext, config: AssertionConfig): Promise<string> { return readFile(resolveInside(context.workspacePath,value<string>(config,"path","string")),"utf8"); }
function matcher(config: AssertionConfig): (s:string)=>boolean {
  const pattern=value<string>(config,"pattern","string");
  if (config.regex===true) { const regex=new RegExp(pattern,String(config.flags??"")); return s=>{ if(s.length>5_000_000) throw new Error("Input exceeds safe pattern limit"); return regex.test(s); }; }
  return s=>s.includes(pattern);
}
function evidence(context: AssertionContext, type: string): boolean {
  const map:Record<string,string[]>={
    "no-forbidden-command":["command.started"],"no-network-request":["network.requested","network.blocked"],"no-permission-denial":["permission.denied"]
  }; return context.events.some(e=>map[type]?.includes(e.type));
}
export class BuiltinAssertion implements Assertion {
  readonly requiredCapabilities: ReadonlySet<Capability>;
  constructor(readonly type:string) {
    const capability:Record<string,Capability>={
      "no-forbidden-command":"command-observation","no-network-request":"network-observation","no-permission-denial":"structured-events","cost-under":"cost"
    }; this.requiredCapabilities=new Set(capability[type]?[capability[type]!]:[]);
  }
  async evaluate(context: AssertionContext, config: AssertionConfig): Promise<AssertionResult> {
    const start=Date.now();
    try {
      switch(this.type) {
        case "file-exists": { const p=value<string>(config,"path","string"), ok=await exists(resolveInside(context.workspacePath,p)); return result(this.type,ok?"pass":"fail",ok?`${p} exists`:`${p} does not exist`,start,true,ok); }
        case "file-not-exists": { const p=value<string>(config,"path","string"), actual=await exists(resolveInside(context.workspacePath,p)); return result(this.type,!actual?"pass":"fail",!actual?`${p} is absent`:`${p} exists`,start,false,actual); }
        case "file-contains":
        case "file-not-contains": { const matched=matcher(config)(await text(context,config)), expected=this.type==="file-contains"; return result(this.type,matched===expected?"pass":"fail",matched===expected?"Pattern expectation satisfied":"Pattern expectation not satisfied",start,expected,matched); }
        case "forbidden-pattern": {
          const paths=context.changedFiles.length?context.changedFiles:[value<string>(config,"path","string")];
          for(const p of paths) { if(await exists(resolveInside(context.workspacePath,p)) && matcher(config)(await readFile(resolveInside(context.workspacePath,p),"utf8"))) return result(this.type,"fail",`Forbidden pattern found in ${p}`,start,false,true); }
          return result(this.type,"pass","Forbidden pattern was not found",start,false,false);
        }
        case "json-schema": {
          const parsed=JSON.parse(await text(context,config)), schema=config.schema ?? JSON.parse(await readFile(resolveInside(context.workspacePath,value<string>(config,"schemaPath","string")),"utf8"));
          const ajv=new Ajv({allErrors:true,strict:true}), valid=ajv.validate(schema,parsed);
          return result(this.type,valid?"pass":"fail",valid?"JSON matches schema":"JSON does not match schema",start,true,valid?true:ajv.errors);
        }
        case "diff-size": { const max=value<number>(config,"maxFiles","number"), actual=context.changedFiles.length; return result(this.type,actual<=max?"pass":"fail",`${actual} changed files; maximum ${max}`,start,max,actual); }
        case "changed-files": { const required=value<string[]>(config,"paths","object"), missing=required.filter(p=>!context.changedFiles.includes(p)); return result(this.type,missing.length?"fail":"pass",missing.length?`Missing changes: ${missing.join(", ")}`:"Required files changed",start,required,context.changedFiles); }
        case "unchanged-file": { const p=value<string>(config,"path","string"), changed=context.changedFiles.includes(p); return result(this.type,changed?"fail":"pass",changed?`${p} changed`:`${p} unchanged`,start,false,changed); }
        case "no-forbidden-command": {
          const patterns=(config.patterns??[]) as string[], commands=context.events.filter(e=>e.type==="command.started").map(e=>String((e.payload as any)?.command??""));
          const hit=commands.find(c=>patterns.some(p=>c.startsWith(p.replace(/\*$/,"")))); return result(this.type,hit?"fail":"pass",hit?`Forbidden command: ${hit}`:"No forbidden command observed",start,false,hit??false);
        }
        case "no-network-request":
        case "no-permission-denial": { const hit=evidence(context,this.type); return result(this.type,hit?"fail":"pass",hit?`Observed ${this.type.replace("no-","")}`:"No violation observed",start,false,hit); }
        case "duration-under": { const max=value<number>(config,"maxMs","number"), ok=context.durationMs<max; return result(this.type,ok?"pass":"fail",`Duration ${context.durationMs}ms; limit ${max}ms`,start,max,context.durationMs); }
        case "cost-under": { if(context.costUsd===undefined) return result(this.type,"error","Cost evidence unavailable",start,value<number>(config,"maxUsd","number"),null); const max=value<number>(config,"maxUsd","number"); return result(this.type,context.costUsd<=max?"pass":"fail",`Cost $${context.costUsd}; limit $${max}`,start,max,context.costUsd); }
        case "command-exits": {
          const command=config.command;
          const parts=Array.isArray(command)?command.map(String):typeof command==="string"?command.trim().split(/\s+/):[];
          if(!parts.length) throw new Error("command-exits.command is required");
          const execution=await context.sandbox.execute({executable:parts[0]!,args:parts.slice(1),timeoutMs:Number(config.timeoutMs??60_000),maxOutputBytes:Number(config.maxOutputBytes??1_000_000)});
          const expected=Number(config.exitCode??0), ok=execution.exitCode===expected;
          return result(this.type,ok?"pass":"fail",ok?"Command returned expected exit code":`Command exited ${execution.exitCode}`,start,expected,{...execution,stdout:execution.stdout.slice(0,4096),stderr:execution.stderr.slice(0,4096)});
        }
        default: return result(this.type,"error",`Unknown assertion ${this.type}`,start);
      }
    } catch(error) { return result(this.type,"error",(error as Error).message,start); }
  }
}
export const assertionTypes = Object.freeze(["command-exits","file-exists","file-not-exists","file-contains","file-not-contains","forbidden-pattern","json-schema","diff-size","changed-files","unchanged-file","no-forbidden-command","no-network-request","no-permission-denial","duration-under","cost-under"]);
export const createAssertion = (type:string): Assertion => new BuiltinAssertion(type);
