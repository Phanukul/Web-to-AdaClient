import {build} from 'esbuild';
import {copyFile} from 'node:fs/promises';
await copyFile('src/pos/ej/storefront-receipt-v1.generated.cjs','dist/pos/ej/storefront-receipt-v1.generated.cjs');
// Compile with tsc/Nest first: esbuild does not emit Nest constructor metadata.
await build({entryPoints:['dist/main.js'],outfile:'dist/main.runtime.cjs',bundle:true,platform:'node',target:'node20',format:'cjs',external:['@nestjs/microservices','@nestjs/microservices/*','@nestjs/websockets/*','class-transformer','class-validator','@nestjs/platform-socket.io'],loader:{'.html':'text'}});

