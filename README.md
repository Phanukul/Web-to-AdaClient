# POS6 Hardware Workshop v3

## หลัง clone จาก GitHub

ต้องมี Node.js/npm, Rust toolchain และ Windows C++ build tools สำหรับ Tauri, .NET SDK ที่บิวด์ net8.0 ได้ และ WebView2 Runtime

```powershell
npm.cmd ci
node scripts/setup-local.mjs http://172.16.100.19:1422
npm.cmd run build
npm.cmd run build:adaclient
npm.cmd run dev
```

สคริปต์ setup สร้าง token แบบสุ่มและ config สองไฟล์ที่ใช้ token เดียวกัน โดยไม่เขียนทับไฟล์ที่มีอยู่ ต้องปรับ IP POS และ printer queue ให้ตรงเครื่องจริง หน้า iframe/allowed origins ยังใช้ IP เครื่องเว็บ 172.16.100.91 ตาม Workshop นี้ หากเปลี่ยนเครื่องเว็บให้ปรับ frontend Host, relay และ CSP ใน tauri.conf.json ด้วย

Repo เก็บ source, JSON mock, เอกสาร และ build scripts ส่วน token/config เฉพาะเครื่อง, node_modules, EXE/ZIP และ source รุ่นเก่าไม่รวมใน Git สามารถสร้างชุด POS ด้วยคำสั่ง build/package ด้านล่าง


Workshop แยกส่วนจาก POS6 สำหรับทดลองเปิดลิ้นชักและพิมพ์ EJ จาก JSON mock โดยมีสามปุ่ม กดได้ทั้งเว็บบนเครื่องพัฒนาและ POS Client

## โครงสร้าง

```text
frontend/                              React + TypeScript (.tsx/.ts)
  src/features/backoffice-documents/   Host รับ iframe postMessage
  src/features/workshop/               หน้าเว็บ มีสองปุ่ม
  src/services/hardware/               สัญญาคำขอ/ผลลัพธ์
  src/services/api/receiptMappers.ts    คัดจาก POS6 ตรง ๆ
  src/services/receipt*.ts             คัดตัวสร้างใบเสร็จ POS6
  server/hardware-relay.ts             เพิ่มเพื่อให้เว็บจากเครื่องพัฒนาสั่ง POS ได้
ada-gateway/                           NestJS + TypeScript
  src/hardware/                        Controller, Module, Bridge, Named Pipe client
  src/pos/ej/                          Controller, Service, Repository, renderer
  src/logging/                         จุดบันทึกกิจกรรมสำหรับ Workshop
  data/ej-mock.json                    ข้อมูล EJ จำลอง แก้ไฟล์นี้เพื่อทดสอบ
AdaClient.Core/                        Models / Interfaces (.cs / .csproj)
AdaClient.Services/Hardware/           Drawer / RAW printer / terminal profile จาก POS6
AdaClient.WebSocket/                   Named Pipe server (AdaClientPipe/1)
AdaClient.App/                         composition + HTML/raster printer จาก POS6
  Services/cHardwareRequestHandler.cs  จำกัดสองงาน, journal, กันซ้ำ, ตรวจ queue
  publish/                            runtime .NET ที่บิวด์แล้ว
 tauri-shell/src-tauri/                Rust shell เริ่ม Gateway ไม่มี driver logic
Docs/                                 Diagram และบัญชีไฟล์ต้นฉบับ
scripts/                              Build / package / verify source
```

ไฟล์ business code ใช้ประเภทเดียวกับ POS6: frontend `.tsx/.ts`, NestJS `.ts`, AdaClient `.cs/.csproj`, shell `.rs` ส่วน `.mjs` ใช้กับ build/test scripts ตาม POS6

## เส้นทางคำสั่ง

- POS: iframe → React Host → Tauri invoke → NestJS Gateway → Named Pipe → AdaClient → Windows printer/driver → ลิ้นชักหรือกระดาษ
- เว็บเครื่องพัฒนา: React → same-origin web relay → LAN → NestJS Gateway บน POS → Named Pipe → AdaClient → อุปกรณ์
- เปิดลิ้นชัก: POST /v1/hardware/command, action=open_drawer
- พิมพ์ EJ: POST /v1/pos/ej/print → EjRepository อ่าน JSON → renderEjReceipt ของ POS6 → sendPrintJob แบบ receipt-reprint
- พิมพ์ EJ ไม่เรียกเปิดลิ้นชัก

## ขอบเขตการนำกลับเข้า POS6

ไฟล์ที่คัดเหมือนต้นฉบับระบุใน Docs/pos6-source-manifest.json พร้อม SHA256 ตรวจด้วย `node scripts/verify-pos6-source.mjs`

โครงสร้าง ภาษา framework การแบ่งชั้น และสัญญา Named Pipe อิง POS6 แต่ไม่ได้คัด POS6 ทั้งระบบ:

- Hardware/EJ controllers และ services ตัดให้เหลือสองฟังก์ชัน; ไม่มีระบบขาย, login, shift, SQL และ policy engine
- EjRepository อ่าน JSON mock แทนฐานข้อมูล/snapshot จริง; body ทดสอบรับ docNo + requestId ยังไม่ใช้ snapshotHash/reasonCode/authorization ของ EJ จริง
- ActivityLogService เขียน JSONL โดยระบุ WORKSHOP-MOCK; ไม่ใช่การบันทึก TCNTUsrActivityEvent และไม่ได้อ้างว่าได้ทดสอบฐานข้อมูล POS6
- AdaClient pipe server/โปรแกรมเริ่มต้นถูกย่อเพื่อใช้เฉพาะสองงาน พร้อม bounded reads และ journal; drawer/HTML printer/raster ใช้ไฟล์ต้นฉบับ POS6
- Web relay และ iframe device protocol เป็นส่วนเพิ่มที่จะต้องนำไปรวมใน POS6; ไม่อ้างว่า POS6 เดิมรองรับแล้ว
- เมื่อรวมกลับ POS6 ให้ต่อ controller เข้ากับ session/สิทธิ์/กะ, EjRepository จริง และ ActivityLogService จริง ก่อนใช้ production

## ทดสอบบน POS

1. ปิด workshop เก่าบน POS
2. แตก artifacts/pos6-workshop-v3.zip ทั้งชุดลงโฟลเดอร์ใหม่ แล้วเปิด POS6-Workshop.exe ค้างไว้
3. ตรวจ Hardware.PrinterName ใน hardware-config.json ให้ตรง Windows printer queue; ลิ้นชักต่อผ่าน printer
4. ต้องมี WebView2 Runtime และ driver ของเครื่องพิมพ์; Node กับ .NET runtime รวมในชุดแล้ว
5. อนุญาต private LAN TCP 1422 ที่ POS เพื่อรับคำสั่งจากเครื่องพัฒนา
6. เครื่องพัฒนา (172.16.100.91) รัน `npm.cmd run dev:web` จากโฟลเดอร์โปรเจกต์นี้ ต้องหยุดเว็บรุ่นเดิมก่อน
7. เปิด http://localhost:1421 บนเครื่องพัฒนา หรือกดใน POS Client ได้ทั้งสองทาง
8. web-connection.local.json บนเครื่องพัฒนาตั้ง POS เป็น http://172.16.100.19:1422; เปลี่ยนเมื่อ IP POS เปลี่ยน

เว็บต้องรันไว้บนเครื่องพัฒนาเพราะ Client โหลด iframe จาก http://172.16.100.91:1421 ส่วน Gateway/AdaClient เริ่มให้โดย EXE ไม่ต้องรันเอง

config token ต้องตรงกันระหว่าง web-connection.local.json กับ hardware-config.json; token อยู่ฝั่ง server ไม่ส่งให้ React bundle ห้ามนำ config ไปเผยแพร่ public

ข้อมูล EJ อยู่ใน ada-gateway/data/ej-mock.json ทั้ง source และชุด POS; เปลี่ยนรายการ/ยอดรวมให้สอดคล้องกัน เป็นข้อมูล mock ไม่เชื่อมบิลจริง ตัว renderer เป็นไฟล์ POS6 จริง

## Build และ checks

```powershell
npm.cmd install
npm.cmd run build
npm.cmd run build:adaclient
npm.cmd test
npm.cmd run test:adaclient
npm.cmd run test:native
node scripts/verify-pos6-source.mjs
npm.cmd run tauri -- build --debug --no-bundle
npm.cmd run package:pos
```

Native test ส่งเฉพาะ token ผิดและคำสั่งที่ไม่รองรับ ไม่สั่งอุปกรณ์จริง ZIP เป็น portable test build x64 ไม่ใช่ installer

## ผลลัพธ์และ log

submitted = ส่งคำสั่งเข้า Windows แล้ว ไม่ได้ยืนยันกระดาษออกหรือลิ้นชักเปิดจริง ไม่สามารถยืนยันการดันลิ้นชักปิดถ้าอุปกรณ์/driver ไม่มี status feedback

Log และ journal: %LOCALAPPDATA%\Pos6HardwareWorkshop
- runtime.log: Gateway/AdaClient startup
- gateway-audit.jsonl: คำขอและผลสองปุ่ม
- adaclient-jobs.json: กันคำสั่งซ้ำ และจำงานไม่ทราบผลหลัง restart

หากสถานะ unknown ให้ตรวจอุปกรณ์ก่อน ห้ามกดซ้ำเพื่อเดาผล เมื่อผู้ดูแลตรวจแล้วให้ปิด Client เก็บสำเนา journal และย้าย journal เดิมออกจาก data folder ก่อนเริ่มใหม่ การย้ายนี้ทำให้ลืม dedup history เดิม จึงต้องทำหลังยืนยันสถานะจริงเท่านั้น

รุ่นนี้บิวด์และทดสอบซอฟต์แวร์ในเครื่องพัฒนา; ยังต้องทดสอบ printer/drawer จริงที่ POS

## Legacy files

โครงสร้างเดิมเก็บสำรองใน _legacy/v1 ไม่ถูกเรียกโดย build ใหม่ ชุด artifacts/pos6-hardware-workshop(.zip) เป็นรุ่นก่อนหน้า ห้ามใช้แทน v2; ระบบตรวจอนุมัติไม่อนุญาตให้ลบชุดนั้นถาวรในรอบนี้ ส่วน EXE/ZIP drawer-only รุ่นแรกลบแล้ว

## ปุ่มใหม่: พิมพ์ EJ จากเว็บ (v3)

- เปิดลิ้นชัก: คำสั่งเดิม
- พิมพ์ EJ: อ่าน ada-gateway/data/ej-mock.json บน POS ตามเดิม
- พิมพ์ EJ จากเว็บ: หน้า React โหลด frontend/src/features/workshop/ej-web-mock.json แล้วแนบ receipt ในคำขอ ทั้งทาง web relay และ iframe Host/Tauri

API ใหม่: POST /v1/pos/ej/print-from-web, body = {requestId, receipt}
receipt ประกอบด้วย docNo, date, lines[{productCode,productName,unit,qty,price,discount}], subTotal, discount, tax, total, paid
line.discount คือส่วนลดรวมของบรรทัด; receipt.discount คือส่วนลดท้ายบิล ยอด total ต้องตรง subTotal ลบส่วนลดทั้งสองระดับ
Gateway ตรวจขนาดไม่เกิน 64 KiB/100 รายการ ชนิดข้อมูล และยอดรวม แล้วสร้างข้อมูล receipt ให้ renderer POS6 ไม่รับ HTML/URL รูป/การเลือกเครื่องพิมพ์จากเว็บ ตัวพิมพ์และ driver ใช้ของเดิม ไม่สั่งเปิดลิ้นชัก
ข้อมูลตัวอย่างจากเว็บพิมพ์ WEB JSON — TEST ONLY เลข EJ-WEB-0001 ยอด 105 บาท เพื่อแยกจาก mock เดิมบน POS ยอด 85 บาท

ต้องอัปเดต ZIP v3 ทั้งชุดบน POS ปิด Client เดิมก่อน แล้วเปิด POS6-Workshop.exe จากโฟลเดอร์ใหม่ เครื่องพัฒนาหยุดเว็บเดิมและรัน npm.cmd run dev:web ใหม่ ไม่ต้องแก้ firewall เพิ่ม
