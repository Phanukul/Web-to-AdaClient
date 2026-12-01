// Offline browser test. Every request is intercepted; no POS hardware is contacted.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || '@playwright/test');
const {readFile}=require('node:fs/promises');
const path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'msedge'});
 try {
  const page=await browser.newPage({viewport:{width:1100,height:850}});const webCalls=[];
  await page.route('**/*',async route=>{
   const request=route.request(),url=new URL(request.url());
   if(url.pathname==='/api/hardware/command'){
    webCalls.push(JSON.parse(request.postData()).action);
    return route.fulfill({contentType:'application/json',body:JSON.stringify({status:'submitted',message:'Mock accepted — no hardware'})});
   }
   const host=url.host==='127.0.0.1:1420';
   if(!host&&!['localhost:1421','172.16.100.91:1421'].includes(url.host))return route.abort();
   const dir=path.resolve('dist',host?'host':'web');
   const file=path.resolve(dir,'.'+(url.pathname==='/'?'/index.html':url.pathname));
   if(!file.startsWith(dir+path.sep))return route.abort();
   try {const contentType=file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html';return route.fulfill({contentType,body:await readFile(file)});}catch{return route.abort();}
  });
  await page.addInitScript(()=>{
   window.isTauri=true;
   window.mockNativeCalls=[];
   window.__TAURI_INTERNALS__={invoke:async(command,args)=>{window.mockNativeCalls.push({command,...args});return {status:'submitted',message:'Mock native accepted — no hardware'};}};
  });
  await page.goto('http://localhost:1421');
  for(const name of ['เปิดลิ้นชัก','พิมพ์ EJ','พิมพ์ EJ จากเว็บ']){await page.getByRole('button',{name,exact:true}).click();await page.getByRole('status').filter({hasText:'Mock accepted'}).waitFor();}
  assert.deepEqual(webCalls,['open_drawer','print_ej','print_ej_web']);
  await page.screenshot({path:'artifacts/web-v3.png',fullPage:true});
  await page.goto('http://127.0.0.1:1420/host.html');
  const frame=page.frameLocator('iframe');
  for(const name of ['เปิดลิ้นชัก','พิมพ์ EJ','พิมพ์ EJ จากเว็บ']){await frame.getByRole('button',{name,exact:true}).click();await frame.getByRole('status').filter({hasText:'Mock native accepted'}).waitFor();}
  const calls=await page.evaluate(()=>window.mockNativeCalls);
  assert.deepEqual(calls.map(c=>c.action),['open_drawer','print_ej','print_ej_web']);assert(calls.every(c=>c.command==='hardware_command'));assert.equal(calls[2].receipt.docNo,'EJ-WEB-0001');
  await page.screenshot({path:'artifacts/pos-client-v3.png',fullPage:true});
  console.log('PASS: browser and iframe POS Host each dispatch all three buttons; all device responses mocked');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});
