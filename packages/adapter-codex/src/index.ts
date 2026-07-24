import { ProcessAdapter,type AdapterExecutionInput } from "@skilltest/core";
export class CodexAdapter extends ProcessAdapter {
  constructor(executable="codex"){super({id:"codex",displayName:"Codex CLI",executable,buildArgs:(i:AdapterExecutionInput)=>["exec","--skip-git-repo-check","--sandbox","workspace-write",...(i.model!=="default"?["--model",i.model??""]:[]),`${i.skill}\n\n${i.task}`]});}
}
