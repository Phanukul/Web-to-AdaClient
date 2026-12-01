// Same envelope used by POS6 EjService -> AdaClientBridgeService.sendPrintJob.
export class PrintJobDto {
 requestId!: string;
 requesterIp!: string;
 orderId!: string;
 payload!: unknown;
}
