import { Module } from '@nestjs/common';
import { HardwareModule } from '../../hardware/hardware.module';
import { EjController } from './ej.controller';
import { EjService } from './ej.service';
import { EjRepository } from './ej.repository';
@Module({imports:[HardwareModule],controllers:[EjController],providers:[EjService,EjRepository]})
export class EjModule {}
