import { Injectable } from '@nestjs/common';
import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { dataDir } from '../workshop/workshop-config';
// Workshop has no authenticated POS session/database. Preserve the Gateway boundary;
// replace this mock sink with POS6 ActivityLogService when integrating.
@Injectable()
export class ActivityLogService {
 async record(action: string, requestId: string, result: unknown) {
  await mkdir(dataDir,{recursive:true});
  await appendFile(path.join(dataDir,'gateway-audit.jsonl'),JSON.stringify({time:new Date().toISOString(),user:'WORKSHOP-MOCK',screen:'hardware-workshop',action,requestId,result})+'\n');
 }
}
