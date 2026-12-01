import { randomUUID } from 'node:crypto';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const gatewayRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outfile = resolve(gatewayRoot, 'src/pos/ej/storefront-receipt-v1.generated.cjs');

const { outputFiles: [bundle] } = await build({
  stdin: {
    contents: `export { mapGatewayReceiptToPreview } from './src/services/api/receiptMappers';
      export { buildReceiptHtml } from './src/services/receiptBrowserPrint';`,
    resolveDir: resolve(gatewayRoot, '../frontend'),
    sourcefile: 'storefront-receipt-v1',
    loader: 'ts',
  },
  outfile,
  write: false,
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  legalComments: 'none',
});

const previous = await readFile(outfile).catch((err) => {
  if (err.code !== 'ENOENT') throw err;
  return null;
});

// Desktop packaging uses the generated file's timestamp to detect a shared renderer change.
if (!previous?.equals(bundle.contents)) {
  const tempFile = `${outfile}.${randomUUID()}.tmp`;
  try {
    await writeFile(tempFile, bundle.contents, { flag: 'wx' });
    await rename(tempFile, outfile);
  } finally {
    await rm(tempFile, { force: true });
  }
}
