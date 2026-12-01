import { Module } from '@nestjs/common';
import { HardwareModule } from './hardware/hardware.module';
import { EjModule } from './pos/ej/ej.module';
@Module({imports:[HardwareModule,EjModule]})
export class AppModule {}
