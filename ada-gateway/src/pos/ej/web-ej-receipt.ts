import { BadRequestException } from '@nestjs/common';

// Web input is data only. Never accept HTML, image URLs, layout or device settings.
export function normalizeWebEj(input: unknown) {
 const fail=():never=>{throw new BadRequestException('Invalid web EJ: check document, items and totals');};
 const record=(v:unknown):Record<string,unknown>=>v!==null&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:fail();
 const text=(v:unknown,max=160):string=>typeof v==='string'&&v.trim().length>0&&v.length<=max?v:fail();
 const number=(v:unknown):number=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1_000_000?v:fail();
 if(Buffer.byteLength(JSON.stringify(input)??'')>65536)fail();
 const r=record(input);
 const docNo=text(r.docNo,64),date=text(r.date,64);
 if(!Number.isFinite(Date.parse(date)))fail();
 if(!Array.isArray(r.lines)||r.lines.length<1||r.lines.length>100)fail();
 const lines=(r.lines as unknown[]).map((value,index)=>{
  const row=record(value);const qty=number(row.qty),price=number(row.price),discount=number(row.discount??0);
  if(qty<=0||discount>qty*price)fail();
  const amount=Math.round((qty*price-discount)*100)/100;
  return {line:index+1,productCode:text(row.productCode,64),productName:text(row.productName),unit:text(row.unit??'ชิ้น',32),qty,price,discount,amount,netAmount:amount};
 });
 const subTotal=Math.round(lines.reduce((sum,row)=>sum+row.qty*row.price,0)*100)/100;
 const lineDiscount=lines.reduce((sum,row)=>sum+row.discount,0);
 const discount=number(r.discount??0),total=number(r.total),tax=number(r.tax??0);
 if(Math.abs(number(r.subTotal)-subTotal)>0.01||Math.abs(total-(subTotal-lineDiscount-discount))>0.01||tax>total)fail();
 const paid=number(r.paid);if(paid<total)fail();
 return {docNo,date,lines,subTotal,discount,tax,total,printCount:0,status:'completed',branch:null,repack:[],
  cashier:{id:'WEB-TEST',name:'WEB JSON MOCK'},remark:'TEST ONLY — ข้อมูลส่งจากเว็บ ไม่ใช่ใบเสร็จจริง',
  payments:[{method:'เงินสด',fmtCode:'001',amount:total,received:paid,change:Math.round((paid-total)*100)/100,status:'confirmed'}],
  format:{sections:[],messages:{header:['WEB JSON — TEST ONLY','ข้อมูลส่งจากเว็บ'],footer:['ข้อมูลจำลอง ไม่ใช่ใบเสร็จจริง']},paperWidthMm:80}};
}
