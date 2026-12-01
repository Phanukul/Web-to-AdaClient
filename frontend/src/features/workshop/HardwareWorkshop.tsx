import webEj from './ej-web-mock.json';
import type { HardwareAction, HardwareResult } from '../../services/hardware/protocol';
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { VERSION, REQUEST, RESULT, READY } from '../../services/hardware/protocol';
import { createRequestId } from '../../services/hardware/request-id';
import './HardwareWorkshop.css';
const params = new URLSearchParams(location.hash.slice(1));
const sessionId = params.get('sessionId');
const hostOrigin = params.get('hostOrigin');
const allowedHosts = new Set(['http://127.0.0.1:1420', 'http://tauri.localhost', 'https://tauri.localhost', 'tauri://localhost']);
const inHost = window.parent !== window && Boolean(sessionId) && allowedHosts.has(hostOrigin!);
const standalone = window.parent === window;
function HardwareWeb() {
  const [pending, setPending] = useState(false);
  const [locked, setLocked] = useState(false);
  const [message, setMessage] = useState(inHost ? 'พร้อมใช้งานผ่าน POS Client' : standalone ? 'พร้อมส่งคำขอผ่าน LAN ไปยัง POS' : 'Host ไม่ถูกต้อง');
  const active = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const finish = (data: HardwareResult) => {
    clearTimeout(timer.current); active.current = null; setPending(false);
    const known=['submitted','already_open','rejected','failed','unknown'].includes(data?.status);
    setLocked(!known || data.status === 'unknown');
    setMessage(known && typeof data.message==='string' ? data.message : 'ผลลัพธ์ไม่ถูกต้อง ตรวจอุปกรณ์ก่อนทำรายการใหม่');
  };
  useEffect(() => {
    if (!inHost) return;
    const receive = (event: MessageEvent) => {
      const data=event.data;
      if(event.source!==parent||event.origin!==hostOrigin||data?.type!==RESULT||data.version!==VERSION||data.sessionId!==sessionId||data.requestId!==active.current)return;
      finish(data);
    };
    window.addEventListener('message',receive);
    parent.postMessage({type:READY,version:VERSION,sessionId},hostOrigin!);
    return ()=>{window.removeEventListener('message',receive);clearTimeout(timer.current);};
  },[]);
  const execute = async (action: HardwareAction) => {
    if((!inHost&&!standalone)||active.current||locked)return;
    let requestId;try{requestId=createRequestId();}catch{setMessage('สร้างรหัสคำขอไม่ได้');return;}
    active.current=requestId;setPending(true);setMessage(action!=='open_drawer'?'กำลังส่ง EJ ตัวอย่างไปพิมพ์…':'กำลังส่งคำสั่งเปิดลิ้นชัก…');
    const receipt=action==='print_ej_web'?webEj:undefined;
    if(inHost){
      parent.postMessage({type:REQUEST,version:VERSION,sessionId,requestId,action,receipt},hostOrigin!);
      timer.current=setTimeout(()=>{setLocked(true);setMessage('ยังไม่ได้รับผล ตรวจอุปกรณ์ก่อนสั่งใหม่ ไม่มีการส่งซ้ำอัตโนมัติ');},170000);
      return;
    }
    try{
      const response=await fetch('/api/hardware/command',{method:'POST',headers:{'Content-Type':'application/json','X-Workshop-Client':'1'},body:JSON.stringify({action,requestId,receipt}),signal:AbortSignal.timeout(170000)});
      finish(await response.json());
    }catch{finish({status:'unknown',message:'ไม่ได้รับผลจาก POS ตรวจอุปกรณ์ก่อนสั่งใหม่ ไม่มีการส่งซ้ำอัตโนมัติ'});}
  };
  return <main><span className="label">POS6 HARDWARE</span><h2>ลิ้นชัก &amp; พิมพ์ EJ</h2><p>{inHost?'POS Client → Gateway → AdaClient':'เว็บบนเครื่องคุณ → LAN → POS Gateway → AdaClient'}</p>
    <div className="actions"><button disabled={(!inHost&&!standalone)||pending||locked} onClick={()=>execute('open_drawer')}>เปิดลิ้นชัก</button><button className="secondary" disabled={(!inHost&&!standalone)||pending||locked} onClick={()=>execute('print_ej')}>พิมพ์ EJ</button><button className="secondary" disabled={(!inHost&&!standalone)||pending||locked} onClick={()=>execute('print_ej_web')}>พิมพ์ EJ จากเว็บ</button></div>
    <div className="status" role="status">{message}</div><small>EJ ตัวอย่างเพื่อทดสอบ • ไม่ใช่บิลจริง • การพิมพ์ไม่สั่งเปิดลิ้นชัก</small>
  </main>;
}
createRoot(document.getElementById('root')!).render(<HardwareWeb />);
