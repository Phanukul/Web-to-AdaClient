import type { IncomingMessage, ServerResponse } from 'node:http';
import type { ViteDevServer, PreviewServer } from 'vite';
interface Connection {posBaseUrl:string;token:string}
import {readFile} from 'node:fs/promises';
const configUrl=new URL('../../web-connection.local.json',import.meta.url);
export function createRelayMiddleware({loadConfig=async()=>JSON.parse((await readFile(configUrl,'utf8')).replace(/^\uFEFF/,'')),fetchImpl=fetch}: {loadConfig?:()=>Promise<Connection>;fetchImpl?:typeof fetch}={}) {
  return async(req:IncomingMessage,res:ServerResponse,next:()=>void)=>{
    if(req.url!=='/api/hardware/command')return next();
    const reply=(status:number,body:unknown)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(body));};
    if(req.method!=='POST'||req.headers['x-workshop-client']!=='1')return reply(403,{status:'rejected',message:'Invalid web request'});
    const origins=['http://localhost:1421','http://127.0.0.1:1421','http://172.16.100.91:1421'];
    if(!origins.includes(req.headers.origin ?? ""))return reply(403,{status:'rejected',message:'Web origin not allowed'});
    req.setEncoding('utf8');
    let raw='';try{for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>65536)return reply(413,{status:'rejected',message:'Request too large'});}}catch{return;}
    let body;try{body=JSON.parse(raw);}catch{return reply(400,{status:'rejected',message:'Invalid JSON'});}
    if(!['open_drawer','print_ej','print_ej_web'].includes(body.action)||typeof body.requestId!=='string')return reply(400,{status:'rejected',message:'Invalid command'});
    let config;try{config=await loadConfig();const url=new URL(config.posBaseUrl);if(url.protocol!=='http:'||url.username||url.password||!config.token||config.token.length<32)throw Error();}catch{return reply(503,{status:'rejected',message:'ตั้ง web-connection.local.json บนเครื่องที่รันเว็บก่อน'});}
    try{
      const response=await fetchImpl(`${config.posBaseUrl.replace(/\/$/,'')}${body.action==='print_ej_web'?'/v1/pos/ej/print-from-web':body.action==='print_ej'?'/v1/pos/ej/print':'/v1/hardware/command'}`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${config.token}`},body:JSON.stringify(body.action==='print_ej_web'?{requestId:body.requestId,receipt:body.receipt}:body.action==='print_ej'?{docNo:'EJ-WORKSHOP-0001',requestId:body.requestId}:{action:body.action,requestId:body.requestId}),signal:AbortSignal.timeout(160000),redirect:'error'});
      const result=await response.json();reply(response.status,result);
    }catch{reply(502,{status:'unknown',message:'ติดต่อ POS ไม่สำเร็จหรือไม่ทราบผล ตรวจว่าเปิด Client, IP และ firewall พอร์ต 1422 แล้ว ห้ามส่งซ้ำทันที'});}
  };
}
export default function relayPlugin(){const attach=(server:ViteDevServer | PreviewServer)=>{server.middlewares.use(createRelayMiddleware());};return {name:'pos6-hardware-relay',configureServer:attach,configurePreviewServer:attach};}
