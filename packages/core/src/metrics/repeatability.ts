import type { AttemptResult, RepeatabilityMetrics } from "../types/index.js";
const mean = (v: readonly number[]): number => v.reduce((a, b) => a + b, 0) / v.length;
const median = (v: readonly number[]): number => { const s = [...v].sort((a,b)=>a-b); const m=Math.floor(s.length/2); return s.length%2 ? s[m]! : (s[m-1]!+s[m]!)/2; };
const jaccard = (a: readonly string[], b: readonly string[]): number => { const x=new Set(a), y=new Set(b), union=new Set([...x,...y]); return union.size ? [...x].filter(v=>y.has(v)).length/union.size : 1; };
const sequenceSimilarity = (a: readonly string[], b: readonly string[]): number => { const max=Math.max(a.length,b.length); if (!max) return 1; let same=0; for(let i=0;i<Math.min(a.length,b.length);i++) if(a[i]===b[i]) same++; return same/max; };
const pairwise = (sets: readonly (readonly string[])[], fn: (a: readonly string[],b: readonly string[])=>number): number | undefined => {
  if (sets.length < 2) return undefined; const values:number[]=[]; for(let i=0;i<sets.length;i++) for(let j=i+1;j<sets.length;j++) values.push(fn(sets[i]!,sets[j]!)); return mean(values);
};
export function calculateRepeatability(attempts: readonly AttemptResult[]): RepeatabilityMetrics {
  if (!attempts.length) throw new Error("At least one attempt is required");
  const passed=attempts.filter(a=>a.status==="passed").length, durations=attempts.map(a=>a.durationMs);
  const assertionCount=attempts.reduce((n,a)=>n+a.assertionResults.length,0);
  const assertionPassed=attempts.reduce((n,a)=>n+a.assertionResults.filter(r=>r.status==="pass").length,0);
  const durationMean=mean(durations), variance=mean(durations.map(v=>(v-durationMean)**2));
  const outcomes=["passed","failed","error","cancelled"].map(s=>attempts.filter(a=>a.status===s).length/attempts.length).filter(Boolean);
  const entropy=-outcomes.reduce((n,p)=>n+p*Math.log2(p),0);
  const changed=pairwise(attempts.map(a=>a.changedFiles),jaccard), commands=pairwise(attempts.map(a=>a.commands),sequenceSimilarity);
  const agreement=Math.max(passed,attempts.length-passed)/attempts.length;
  const assertionVectors=attempts.map(a=>a.assertionResults.map(r=>`${r.type}:${r.status}`));
  const assertionAgreement=pairwise(assertionVectors,jaccard) ?? 1;
  const stability=durationMean===0 ? 1 : Math.max(0,1-Math.sqrt(variance)/durationMean);
  const dimensions=[["outcome",40,agreement],["assertions",25,assertionAgreement],["changed-files",20,changed],["commands",10,commands],["duration",5,stability]] as const;
  const available=dimensions.filter(([, ,v])=>v!==undefined), weight=available.reduce((n,[,w])=>n+w,0);
  const score=Math.round(available.reduce((n,[,w,v])=>n+w*(v ?? 0),0)/weight*10000)/100;
  const costs=attempts.map(a=>a.costUsd).filter((v):v is number=>v!==undefined);
  return {
    passRate: passed/attempts.length, assertionPassRate: assertionCount ? assertionPassed/assertionCount : 1,
    medianDurationMs: median(durations), durationVariance: variance,
    ...(costs.length ? { cost:{ min:Math.min(...costs), max:Math.max(...costs), mean:mean(costs) } } : {}),
    ...(changed===undefined?{}:{changedFileSimilarity:changed}), ...(commands===undefined?{}:{commandSimilarity:commands}),
    outcomeEntropy: entropy, score, unavailable: dimensions.filter(([, ,v])=>v===undefined).map(([n])=>n)
  };
}
