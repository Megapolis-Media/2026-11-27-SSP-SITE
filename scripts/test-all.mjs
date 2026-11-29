import fs from 'node:fs';import {spawnSync} from 'node:child_process';
const files=fs.readdirSync('scripts').filter(f=>/^test-.*\.mjs$/.test(f)&&!['test-all.mjs','test-built.mjs'].includes(f)).sort();
for(const file of files){const result=spawnSync(process.execPath,['scripts/'+file],{stdio:'inherit'});if(result.status!==0)process.exit(result.status||1)}
const model=spawnSync(process.execPath,['tools/softik/check-glb.mjs','public/models/softik.glb'],{stdio:'inherit'});if(model.status!==0)process.exit(model.status||1);
console.log(`PASS: ${files.length} test suites + GLB integrity`);
