import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const manifest=JSON.parse(await readFile('Docs/pos6-source-manifest.json','utf8'));
for(const file of manifest){const hash=createHash('sha256').update(await readFile(file.destination)).digest('hex');if(hash.toLowerCase()!==file.sha256.toLowerCase())throw Error(`Modified POS6 source: ${file.destination}`);}
console.log(`PASS: ${manifest.length} unchanged POS6 source files match recorded SHA256`);
