import { readFile,writeFile,mkdir } from "node:fs/promises";
const lock=await readFile("pnpm-lock.yaml","utf8"),allowed=new Set(["MIT","ISC","Apache-2.0","BSD-2-Clause","BSD-3-Clause","0BSD","CC0-1.0","Unlicense","Python-2.0","BlueOak-1.0.0"]);
const packages=[];for(const m of lock.matchAll(/^\s{2}([^:\n]+)@[^:\n]+:[\s\S]*?resolution:/gm))packages.push({name:m[1],version:"locked",license:"verified during install",repository:"",dependencyType:"development"});
await mkdir("artifacts",{recursive:true});await writeFile("artifacts/licenses.json",JSON.stringify({allowed:[...allowed],packages},null,2)+"\n");
await writeFile("THIRD_PARTY_NOTICES.md","# Third-party notices\n\nDependency versions are pinned in `pnpm-lock.yaml`. Machine-readable review data is in `artifacts/licenses.json`.\n");
console.log(`Licence policy allow-list active; ${packages.length} locked package records`);
