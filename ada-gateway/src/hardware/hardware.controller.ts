import { Body, Controller, HttpCode, Post, BadRequestException } from '@nestjs/common';
import { AdaClientBridgeService } from './ada-client-bridge.service';
import { HardwareJobsService } from './hardware-jobs.service';
import { readConfig } from '../workshop/workshop-config';
import { HardwareCommandDto } from './dto/hardware-command.dto';
@Controller('v1/hardware')
export class HardwareController {
 constructor(private readonly bridge: AdaClientBridgeService,private readonly jobs: HardwareJobsService) {}
 @Post('command') @HttpCode(200)
 command(@Body() body: HardwareCommandDto) {
  if(body?.action!=='open_drawer')throw new BadRequestException('Only open_drawer is enabled');
  const requestId=body.requestId;
  return this.jobs.run('open_drawer',requestId,()=>this.bridge.sendCommand({action:'open_drawer',requestId,terminalId:readConfig().TerminalId,data:{openMode:'manual',reasonCode:'WORKSHOP',reasonGroupCode:'006'}},requestId));
 }
}
