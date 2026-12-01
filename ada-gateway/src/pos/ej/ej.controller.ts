import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { EjService } from './ej.service';
@Controller('v1/pos/ej')
export class EjController {
 constructor(private readonly ej: EjService) {}
 @Post('print') @HttpCode(200)
 print(@Body() body: {requestId:string;docNo:string}) { return this.ej.print(body); }
 @Post('print-from-web') @HttpCode(200)
 printFromWeb(@Body() body: {requestId:string;receipt:unknown}) { return this.ej.printFromWeb(body); }
}
