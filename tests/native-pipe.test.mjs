import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {randomBytes,randomUUID} from 'node:crypto';
import {mkdtemp,access} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {AdaClientNamedPipeClient}=require('../ada-gateway/dist/hardware/ada-client-named-pipe.client.js');
const pipe=new AdaClientNamedPipeClient();
async function sendPipe(config,kind,payload,timeout){return JSON.parse(await pipe.send({transport:'named-pipe',pipeName:config.pipeName,sessionToken:config.token},kind,payload,payload.requestId,timeout));}
test('real AdaClient pipe authenticates and rejects unsupported command without touching hardware',{skip:process.platform!=='win32',timeout:30000},async()=>{
  const pipeName=`workshop-test-${randomBytes(8).toString('hex')}`;
  const token=randomBytes(32).toString('hex');
  const data=await mkdtemp(path.join(tmpdir(),'workshop-pipe-test-'));
  const child=spawn(path.resolve('AdaClient.App/publish/AdaClient.App.exe'),[],{windowsHide:true,stdio:['ignore','pipe','pipe'],env:{...process.env,WORKSHOP_CONFIG:path.resolve('hardware-config.json'),WORKSHOP_DATA:data,WORKSHOP_PARENT_PID:String(process.pid),ADA_CLIENT_PIPE_NAME:pipeName,ADA_CLIENT_SESSION_TOKEN:token}});
  let childError='';child.stderr.on('data',chunk=>childError+=chunk);
  try{
    await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error(`AdaClient did not start: ${childError}`)),15000);child.on('error',reject);child.once('exit',code=>{clearTimeout(timer);reject(Error(`AdaClient exited ${code}: ${childError}`));});child.stdout.on('data',chunk=>{if(chunk.toString().includes('AdaClient ready')){clearTimeout(timer);resolve();}});});
    await assert.rejects(sendPipe({pipeName,token:'wrong'},'command',{action:'__unsupported_probe__',requestId:randomUUID()},5000),/401/);
    const result=await sendPipe({pipeName,token},'command',{action:'__unsupported_probe__',requestId:randomUUID()},5000);
    assert.equal(result.status,'unknown');assert.match(result.message,/Unsupported operation/);
    await assert.rejects(access(path.join(data,'adaclient-jobs.json')));
  }finally{child.kill();}
});
