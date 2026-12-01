import { Injectable } from '@nestjs/common';
import { AdaClientNamedPipeClient } from './ada-client-named-pipe.client';
@Injectable()
export class AdaClientBridgeService {
 constructor(private readonly pipe: AdaClientNamedPipeClient) {}
 private send(kind: 'command' | 'printJob', payload: Record<string, unknown>, requestId: string) {
  return this.pipe.send({transport:'named-pipe',pipeName:process.env.ADA_CLIENT_PIPE_NAME!,sessionToken:process.env.ADA_CLIENT_SESSION_TOKEN!},kind,payload,requestId,150000);
 }
 sendCommand(payload: Record<string, unknown>, requestId: string) { return this.send('command', payload, requestId); }
 sendPrintJob(payload: Record<string, unknown>, requestId: string) { return this.send('printJob', payload, requestId); }
}
