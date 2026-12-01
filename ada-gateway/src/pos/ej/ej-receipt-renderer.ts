export const EJ_RENDERER_VERSION = 'storefront-receipt-v1' as const;
const MAX_EJ_RECEIPT_HTML_BYTES = 1536 * 1024;

export function assertEjReceiptHtmlSize(html: string): void {
  if (Buffer.byteLength(html, 'utf8') > MAX_EJ_RECEIPT_HTML_BYTES) throw new Error('EJ receipt HTML exceeds the 1.5 MiB limit');
}

interface ReceiptRenderer {
  mapGatewayReceiptToPreview(receipt: unknown): { printCount?: number };
  buildReceiptHtml(receipt: { printCount?: number }, options: { forceCopyLabel: boolean }): string;
}

export function renderEjReceipt(receipt: unknown, copy: boolean): string {
  if (typeof receipt !== 'object' || receipt === null || !('docNo' in receipt)
    || typeof receipt.docNo !== 'string' || !receipt.docNo.trim()
    || !('date' in receipt) || typeof receipt.date !== 'string'
    || !('lines' in receipt) || !Array.isArray(receipt.lines)
    || !('payments' in receipt) || !Array.isArray(receipt.payments)) {
    throw new Error('EJ receipt has invalid render data');
  }

  const renderer = require('./storefront-receipt-v1.generated.cjs') as ReceiptRenderer;
  const preview = renderer.mapGatewayReceiptToPreview({ ...receipt, ejHtml: undefined });
  const html = renderer.buildReceiptHtml({ ...preview, printCount: copy ? 1 : 0 }, { forceCopyLabel: copy });
  assertEjReceiptHtmlSize(html);
  return html;
}
