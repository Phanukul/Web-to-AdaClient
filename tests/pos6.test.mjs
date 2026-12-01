import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {randomUUID} from 'node:crypto';
import {mkdtemp, readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {loadTs} from './load-ts.mjs';
process.env.WORKSHOP_ROOT=process.cwd();
process.env.WORKSHOP_DATA=await mkdtemp(path.join(tmpdir(),'pos6-workshop-tests-'));
const require=createRequire(import.meta.url);
const {createApp}=require('../ada-gateway/dist/bootstrap.js');
const {AdaClientBridgeService}=require('../ada-gateway/dist/hardware/ada-client-bridge.service.js');
const {renderEjReceipt}=require('../ada-gateway/dist/pos/ej/ej-receipt-renderer.js');
const {createRelayMiddleware}=await loadTs('../frontend/server/hardware-relay.ts');
const token='a'.repeat(64);
const webEj=JSON.parse(await readFile('frontend/src/features/workshop/ej-web-mock.json','utf8'));
async function fixture(){
 const app=await createApp(token);const calls=[];
 const bridge=app.get(AdaClientBridgeService);
 bridge.sendCommand=async payload=>{calls.push({kind:'command',payload});return JSON.stringify({status:'submitted',message:'mock'});};
 bridge.sendPrintJob=async payload=>{calls.push({kind:'printJob',payload});return JSON.stringify({status:'submitted',message:'mock'});};
 await app.listen(0,'127.0.0.1');
 return {app,calls,url:await app.getUrl()};
}
test('Nest authenticates, whitelists, deduplicates, and separates EJ from drawer',async()=>{
 const {app,calls,url}=await fixture();const id=randomUUID();
 const send=(route,body,secret=token)=>fetch(url+route,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${secret}`},body:JSON.stringify(body)});
 try{
  assert.equal((await send('/v1/hardware/command',{action:'open_drawer',requestId:id},'bad')).status,401);
  assert.equal((await send('/v1/hardware/command',{action:'shell',requestId:id})).status,400);
  for(let i=0;i<2;i++)assert.equal((await (await send('/v1/hardware/command',{action:'open_drawer',requestId:id})).json()).status,'submitted');
  assert.equal((await send('/v1/pos/ej/print',{docNo:'EJ-WORKSHOP-0001',requestId:id})).status,409);
  assert.equal((await send('/v1/pos/ej/print',{docNo:'missing',requestId:randomUUID()})).status,400);
  const response=await send('/v1/pos/ej/print',{docNo:'EJ-WORKSHOP-0001',requestId:randomUUID()});
  assert.equal(response.status,200);assert.equal((await response.json()).status,'submitted');
  assert.deepEqual(calls.map(c=>c.kind),['command','printJob']);
  assert.equal(calls[1].payload.payload.type,'receipt-reprint');assert.match(calls[1].payload.payload.html,/TEST ONLY/);
  const audit=await readFile(path.join(process.env.WORKSHOP_DATA,'gateway-audit.jsonl'),'utf8');assert.match(audit,/open_drawer/);assert.match(audit,/print_ej/);
 }finally{await app.close();}
});
test('LAN web relay reaches the same Nest services without exposing token',async()=>{
 const {app,calls,url}=await fixture();
 const middleware=createRelayMiddleware({loadConfig:async()=>({posBaseUrl:url,token})});
 const server=createServer((req,res)=>middleware(req,res,()=>{res.writeHead(404);res.end();}));
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const relay=`http://127.0.0.1:${server.address().port}/api/hardware/command`;
 const send=(action,origin='http://localhost:1421')=>fetch(relay,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','X-Workshop-Client':'1'},body:JSON.stringify({action,requestId:randomUUID()})});
 try {
  assert.equal((await send('open_drawer','https://bad.example')).status,403);
  for(const action of ['open_drawer','print_ej']){const result=await send(action);assert.equal(result.status,200);const text=await result.text();assert(!text.includes(token));assert.equal(JSON.parse(text).status,'submitted');}
  assert.deepEqual(calls.map(c=>c.kind),['command','printJob']);
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));await app.close();}
});
test('unchanged POS6 EJ renderer uses JSON mock and escapes text',async()=>{
 const mock=JSON.parse(await readFile('ada-gateway/data/ej-mock.json','utf8'));const html=renderEjReceipt(mock,true);
 assert.match(html,/85\.00/);assert.match(html,/TEST ONLY/);
 mock.lines[0].productName='<script>unsafe</script>';const escaped=renderEjReceipt(mock,true);
 assert(!escaped.includes('<script>unsafe'));assert.match(escaped,/&lt;script&gt;/);
 assert.throws(()=>renderEjReceipt({},true),/invalid render data/);
});
test('web EJ uses posted data, rejects invalid totals, ignores HTML/device settings and guards changed replays',async()=>{
 const {app,calls,url}=await fixture();const requestId=randomUUID();
 const send=(receipt,id=requestId)=>fetch(url+'/v1/pos/ej/print-from-web',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},body:JSON.stringify({requestId:id,receipt})});
 try {
  assert.equal((await send({...webEj,total:1})).status,400);
  assert.equal((await send({...webEj,lines:[]})).status,400);
  const payload={...webEj,html:'<script>BAD</script>',printerName:'BAD',format:{headerImages:['http://untrusted/image']}};
  for(let i=0;i<2;i++)assert.equal((await send(payload)).status,200);
  assert.equal(calls.length,1);const print=calls[0].payload.payload;
  assert.equal(calls[0].kind,'printJob');assert.equal(print.receiptNo,'EJ-WEB-0001');assert.match(print.html,/105\.00/);assert.match(print.html,/WEB JSON/);
  assert(!print.html.includes('untrusted'));assert(!print.html.includes('<script>BAD'));assert.notEqual(print.printerName,'BAD');
  assert.equal((await send({...webEj,docNo:'DIFFERENT'})).status,409);
 } finally {await app.close();}
});
test('web relay forwards posted EJ JSON to the new endpoint',async()=>{
 let received;
 const middleware=createRelayMiddleware({loadConfig:async()=>({posBaseUrl:'http://pos.invalid:1422',token}),fetchImpl:async(url,options)=>{received={url,body:JSON.parse(options.body)};return new Response(JSON.stringify({status:'submitted',message:'mock'}));}});
 const server=createServer((req,res)=>middleware(req,res,()=>res.end()));await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try {
  const response=await fetch(`http://127.0.0.1:${server.address().port}/api/hardware/command`,{method:'POST',headers:{Origin:'http://localhost:1421','Content-Type':'application/json','X-Workshop-Client':'1'},body:JSON.stringify({action:'print_ej_web',requestId:randomUUID(),receipt:webEj})});
  assert.equal(response.status,200);assert.match(received.url,/\/v1\/pos\/ej\/print-from-web$/);assert.deepEqual(received.body.receipt,webEj);
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
