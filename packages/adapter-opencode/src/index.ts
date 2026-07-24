import { ProcessAdapter,type AdapterExecutionInput } from "@skilltest/core";
export class OpenCodeAdapter extends ProcessAdapter {
  constructor(executable="opencode"){super({id:"opencode",displayName:"OpenCode",executable,buildArgs:(i:AdapterExecutionInput)=>{if(!i.model||i.model==="default")throw new Error("OpenCode requires an explicit provider/model");return["run","--model",i.model,`${i.skill}\n\n${i.task}`];}});}
}
