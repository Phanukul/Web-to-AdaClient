import { BadRequestException, ConflictException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ActivityLogService } from '../logging/activity-log.service';
export interface HardwareResult { status: string; message: string; }
@Injectable()
export class HardwareJobsService {
 private readonly jobs=new Map<string,{action:string,promise:Promise<HardwareResult>}>();
 private busy=false;
 constructor(private readonly activity: ActivityLogService) {}
 async run(action: string, requestId: string, execute:()=>Promise<string>): Promise<HardwareResult> {
  if(typeof requestId!=='string'||!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(requestId))throw new BadRequestException('Invalid requestId');
  const old=this.jobs.get(requestId);
  if(old){if(old.action!==action)throw new ConflictException('requestId already used for another action');return old.promise;}
  if(this.busy)throw new ConflictException('อุปกรณ์กำลังทำงานจากอีกหน้าจอ');
  if(this.jobs.size>=5000)throw new ServiceUnavailableException('Workshop session limit');
  this.busy=true;
  const promise=(async()=>{try{
   await this.activity.record(action,requestId,'requested');
   const result=JSON.parse(await execute()) as HardwareResult;
   await this.activity.record(action,requestId,result);return result;
  }catch {return {status:'unknown',message:'ไม่ทราบผลจาก AdaClient ตรวจอุปกรณ์ก่อนสั่งใหม่'};}finally{this.busy=false;}})();
  this.jobs.set(requestId,{action,promise});return promise;
 }
}
