import { Module } from '@nestjs/common';
import { AdaClientBridgeService } from './ada-client-bridge.service';
import { AdaClientNamedPipeClient } from './ada-client-named-pipe.client';
import { HardwareJobsService } from './hardware-jobs.service';
import { HardwareController } from './hardware.controller';
import { ActivityLogService } from '../logging/activity-log.service';
@Module({controllers:[HardwareController],providers:[AdaClientBridgeService,AdaClientNamedPipeClient,HardwareJobsService,ActivityLogService],exports:[AdaClientBridgeService,HardwareJobsService]})
export class HardwareModule {}
