import {readFile,writeFile,access} from 'node:fs/promises';
import {randomBytes} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const hardware=path.join(root,'hardware-config.json');
const connection=path.join(root,'web-connection.local.json');
const exists=async file=>{try{await access(file);return true;}catch{return false;}};
let config;
if(await exists(hardware)) {
 config=JSON.parse((await readFile(hardware,'utf8')).replace(/^\uFEFF/,''));
} else {
 config=JSON.parse(await readFile(path.join(root,'hardware-config.example.json'),'utf8'));
 config.Gateway.Token=randomBytes(32).toString('hex');
 await writeFile(hardware,JSON.stringify(config,null,2)+'\n',{flag:'wx'});
}
if(!await exists(connection)) {
 await writeFile(connection,JSON.stringify({posBaseUrl:process.argv[2]||'http://127.0.0.1:1422',token:config.Gateway.Token},null,2)+'\n',{flag:'wx'});
}
console.log('Local configuration ready. Existing files were preserved; no token is printed.');
console.log('Set the POS address in web-connection.local.json and printer queue in hardware-config.json.');
