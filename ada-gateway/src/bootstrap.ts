import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { HttpException } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';
import { AppModule } from './app.module';
import type { Request, Response, NextFunction } from 'express';
class ResultFilter implements ExceptionFilter {
 catch(error: unknown, host: ArgumentsHost) {
  const res=host.switchToHttp().getResponse<Response>();
  const code=error instanceof HttpException?error.getStatus():500;
  res.status(code).json({status:code<500?'rejected':'unknown',message:error instanceof HttpException?error.message:'Gateway error; check device before retry'});
 }
}
export async function createApp(token:string) {
 if(token.length<32)throw new Error('Gateway token must have at least 32 characters');
 const app=await NestFactory.create(AppModule,{logger:false});
 app.use((req:Request,res:Response,next:NextFunction)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('Connection','close');
  const a=Buffer.from(req.headers.authorization?.replace(/^Bearer /,'')||''),b=Buffer.from(token);
  if(req.headers.origin||a.length!==b.length||!timingSafeEqual(a,b)){res.status(401).json({status:'rejected',message:'Gateway authentication required'});return;}
  if(req.method==='GET'&&req.url==='/health'){res.json({status:'ready'});return;}next();
 });
 app.useGlobalFilters(new ResultFilter());
 return app;
}
