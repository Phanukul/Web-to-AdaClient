import type { HardwareResult } from '../../services/hardware/protocol';
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { invoke, isTauri } from '@tauri-apps/api/core';
import { VERSION, READY, fromFrame, isRequest, resultMessage } from '../../services/hardware/protocol';
import './BackOfficeDocumentHost.css';
import { createRequestId } from '../../services/hardware/request-id';

const webOrigin = 'http://172.16.100.91:1421';
const sessionId = createRequestId();
const frameUrl = `${webOrigin}/#${new URLSearchParams({ sessionId, hostOrigin: location.origin })}`;

function Host() {
  const frame = useRef<HTMLIFrameElement | null>(null);
  const jobs = useRef(new Map<string, Promise<HardwareResult>>());
  const busy = useRef(false);
  const [status, setStatus] = useState('กำลังเชื่อมต่อหน้าเว็บ…');
  useEffect(() => {
    const receive = async (event: MessageEvent) => {
      if (!fromFrame(event, frame.current?.contentWindow, webOrigin)) return;
      const message = event.data;
      if (message?.type === READY && message.version === VERSION && message.sessionId === sessionId) {
        setStatus(isTauri() ? 'เชื่อมต่อแล้ว · พร้อมรับคำขอเปิดลิ้นชักจริง' : 'เปิดผ่าน npm run dev เพื่อใช้ Tauri');
        return;
      }
      if (!isRequest(message, sessionId)) return;
      const { requestId } = message;
      const reply = (result: HardwareResult) => frame.current?.contentWindow?.postMessage(resultMessage(sessionId, requestId, result), webOrigin);
      if (jobs.current.has(requestId)) { reply(await jobs.current.get(requestId)!); return; }
      if (busy.current) { reply({ status: 'rejected', message: 'กำลังทำรายการก่อนหน้า' }); return; }
      if (jobs.current.size >= 1000) { reply({ status: 'rejected', message: 'ครบขีดจำกัด workshop กรุณาเริ่มแอปใหม่' }); return; }
      busy.current = true;
      setStatus('Host ส่งคำขอไปยัง POS Gateway…');
      const job: Promise<HardwareResult> = (async () => {
        try {
          if (!isTauri()) return { status: 'rejected', message: 'ต้องเปิดผ่านแอป Tauri (npm run dev)' };
          return await invoke<HardwareResult>('hardware_command', { requestId, action: message.action, receipt: message.receipt ?? null });
        } catch {
          return { status: 'unknown', message: 'ไม่ได้รับผลจาก Tauri ไม่มีการส่งซ้ำอัตโนมัติ' };
        }
      })();
      jobs.current.set(requestId, job);
      const result = await job;
      busy.current = false;
      setStatus(result.message);
      reply(result);
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, []);
  return <main className="shell">
    <header><div><span className="eyebrow">POS6 HARDWARE WORKSHOP</span><h1>Drawer &amp; EJ</h1></div><span className="badge">GATEWAY → ADACLIENT</span></header>
    <p className="intro">เว็บส่งคำขอผ่าน iframe แล้วให้แอปเดสก์ท็อปจัดการ</p>
    <div className="flow"><span>React Web</span><i>→</i><span>Host</span><i>→</i><span>Gateway</span><i>→</i><span>AdaClient</span></div>
    <section className="frame"><div className="frame-title">WEB APPLICATION <span>iframe · 172.16.100.91:1421</span></div>
      <iframe ref={frame} src={frameUrl} title="เว็บเปิดลิ้นชัก" sandbox="allow-scripts allow-same-origin" />
    </section>
    <footer role="status"><span className="dot" />{status}</footer>
    <p className="note">Gateway → Named Pipe → AdaClient/C# · เปิดลิ้นชักและพิมพ์ EJ · Tauri เป็น Host</p>
  </main>;
}
createRoot(document.getElementById('root')!).render(<Host />);
