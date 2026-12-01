import { Injectable, BadRequestException } from '@nestjs/common';
import { EjRepository } from './ej.repository';
import { renderEjReceipt } from './ej-receipt-renderer';
import { AdaClientBridgeService } from '../../hardware/ada-client-bridge.service';
import { HardwareJobsService } from '../../hardware/hardware-jobs.service';
import { readConfig } from '../../workshop/workshop-config';
import { normalizeWebEj } from './web-ej-receipt';
import { createHash } from 'node:crypto';
@Injectable()
export class EjService {
 constructor(private readonly repository: EjRepository,private readonly bridge: AdaClientBridgeService,private readonly jobs: HardwareJobsService) {}
 async printFromWeb(body: {requestId:string;receipt:unknown}) {
  if(!body)throw new BadRequestException('Web EJ body required');
  const receipt=normalizeWebEj(body.receipt);
  const fingerprint=createHash('sha256').update(JSON.stringify(receipt)).digest('hex');
  const html=renderEjReceipt(receipt,true);
  return this.jobs.run(`print_ej_web:${fingerprint}`,body.requestId,()=>this.bridge.sendPrintJob({requestId:body.requestId,orderId:`EJ-WEB-${body.requestId}`,requesterIp:'127.0.0.1',payload:{type:'receipt-reprint',templateFormat:'html',contentType:'text/html; charset=utf-8',paperSize:'80mm',receiptNo:receipt.docNo,html,printerName:readConfig().Hardware.PrinterName}},body.requestId));
 }
 async print(body: {requestId:string;docNo:string}) {
  if(!body || typeof body.docNo!=='string')throw new BadRequestException('docNo required');
  const receipt=await this.repository.find(body.docNo);
  const html=renderEjReceipt(receipt,true);
  return this.jobs.run(`print_ej:${body.docNo}`,body.requestId,()=>this.bridge.sendPrintJob({requestId:body.requestId,orderId:`EJ-${body.requestId}`,requesterIp:'127.0.0.1',payload:{type:'receipt-reprint',templateFormat:'html',contentType:'text/html; charset=utf-8',paperSize:'80mm',receiptNo:body.docNo,html,printerName:readConfig().Hardware.PrinterName}},body.requestId));
 }
}
