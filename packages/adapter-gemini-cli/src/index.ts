import { ProcessAdapter,type AdapterExecutionInput } from "@skilltest/core";
export class GeminiCliAdapter extends ProcessAdapter {
  constructor(executable="gemini"){super({id:"gemini-cli",displayName:"Gemini CLI",executable,buildArgs:(i:AdapterExecutionInput)=>["--prompt",`${i.skill}\n\n${i.task}`,...(i.model!=="default"?["--model",i.model??""]:[])]});}
}
