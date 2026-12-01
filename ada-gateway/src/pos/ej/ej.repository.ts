import { Injectable, BadRequestException } from '@nestjs/common';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { workspace } from '../../workshop/workshop-config';
@Injectable()
export class EjRepository {
 async find(docNo: string) {
  const receipt=JSON.parse(await readFile(path.join(workspace,'ada-gateway/data/ej-mock.json'),'utf8'));
  if(docNo!==receipt.docNo)throw new BadRequestException('Mock EJ document not found');
  return receipt;
 }
}
