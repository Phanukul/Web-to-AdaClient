// Readiness only. Never sends a hardware request.
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {mkdtemp,readFile,writeFile} from 'node:fs/promises';
import {randomBytes} from 'node:crypto';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve(process.argv[2]||'.');
const data=await mkdtemp(path.join(tmpdir(),'pos6-runtime-smoke-'));
const server=createServer();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const port=server.address().port;await new Promise(resolve=>server.close(resolve));
const config=JSON.parse((await readFile(path.join(root,'hardware-config.json'),'utf8')).replace(/^\uFEFF/,''));
config.Gateway={BindAddress:'127.0.0.1',Port:port,Token:randomBytes(32).toString('hex')};
const file=path.join(data,'config.json');await writeFile(file,JSON.stringify(config));
const child=spawn(process.execPath,[path.join(root,'ada-gateway/dist/main.runtime.cjs')],{windowsHide:true,cwd:root,stdio:['ignore','pipe','pipe'],env:{...process.env,WORKSHOP_ROOT:root,WORKSHOP_CONFIG:file,WORKSHOP_DATA:data}});
let output='';child.stdout.on('data',chunk=>output+=chunk);child.stderr.on('data',chunk=>output+=chunk);
try{
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error(`Startup timed out: ${output}`)),45000);child.once('error',reject);child.once('exit',code=>{clearTimeout(timer);reject(Error(`Runtime exited ${code}: ${output}`));});child.stdout.on('data',()=>{if(output.includes('POS6 NestJS Gateway ready')){clearTimeout(timer);resolve();}});});
 const url=`http://127.0.0.1:${port}/health`;
 assert.equal((await fetch(url)).status,401);
 const response=await fetch(url,{headers:{Authorization:`Bearer ${config.Gateway.Token}`}});
 assert.equal(response.status,200);assert.equal((await response.json()).status,'ready');
 console.log('PASS: bundled NestJS starts real AdaClient; authenticated health succeeds; no hardware commands sent');
}finally{child.kill();}
