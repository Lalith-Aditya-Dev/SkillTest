import { readFile } from "node:fs/promises";
for (const path of ["schemas/skilltest.schema.json","schemas/result.schema.json"]) JSON.parse(await readFile(path,"utf8"));
console.log("Schemas are valid JSON");
