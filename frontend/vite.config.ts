import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import relayPlugin from './server/hardware-relay';
export default defineConfig(({mode})=>{
 const desktop=mode==='desktop';
 return {root:fileURLToPath(new URL('.',import.meta.url)),plugins:[react(),...desktop?[]:[relayPlugin()]],
 server:{host:desktop?'127.0.0.1':'0.0.0.0',port:desktop?1420:1421,strictPort:true,fs:{deny:['.env','.env.*','**/*.local.json','**/hardware-config.json','**/artifacts/**','**/*.{pem,crt}']}},
 preview:{host:'0.0.0.0'},
 build:{outDir:desktop?'../dist/host':'../dist/web',emptyOutDir:true,rollupOptions:{input:fileURLToPath(new URL(desktop?'host.html':'index.html',import.meta.url))},
 },
 };
});
