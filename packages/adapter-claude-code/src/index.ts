import { ProcessAdapter,type AdapterExecutionInput } from "@skilltest/core";
export class ClaudeCodeAdapter extends ProcessAdapter {
  constructor(executable="claude"){super({id:"claude-code",displayName:"Claude Code",executable,buildArgs:(i:AdapterExecutionInput)=>["--print","--permission-mode","dontAsk",...(i.model!=="default"?["--model",i.model??""]:[]),`${i.skill}\n\n${i.task}`]});}
}
