import 'reflect-metadata';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { createApp } from './bootstrap';
import { configPath, dataDir, readConfig, workspace } from './workshop/workshop-config';
async function main() {
 const config=readConfig();
 process.env.ADA_CLIENT_PIPE_NAME=`Pos6Workshop-${process.pid}-${randomBytes(6).toString('hex')}`;
 process.env.ADA_CLIENT_SESSION_TOKEN=randomBytes(32).toString('hex');
 const child=spawn(process.env.ADACLIENT_EXE||path.join(workspace,'AdaClient.App/publish/AdaClient.App.exe'),[],{windowsHide:true,stdio:['ignore','pipe','pipe'],env:{...process.env,WORKSHOP_CONFIG:configPath,WORKSHOP_DATA:dataDir,WORKSHOP_PARENT_PID:String(process.pid)}});
 process.on('exit',()=>child.kill());
 process.on('SIGINT',()=>process.exit());process.on('SIGTERM',()=>process.exit());
 child.on('exit',()=>process.exit(1));child.stderr.pipe(process.stderr);
 await new Promise<void>((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('AdaClient startup timeout')),30000);child.once('error',reject);let output='';child.stdout.on('data',chunk=>{process.stdout.write(chunk);output+=chunk;if(output.includes('AdaClient ready')){clearTimeout(timer);resolve();}});});
 const app=await createApp(config.Gateway.Token);
 await app.listen(config.Gateway.Port,config.Gateway.BindAddress);
 console.log('POS6 NestJS Gateway ready');
}
main().catch(error=>{console.error(error.message);process.exit(1);});
