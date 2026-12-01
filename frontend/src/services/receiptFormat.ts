import type { CartLine, ReceiptFormat, ReceiptPreview } from "../types/models";

const DEFAULT_VISIBLE_SECTIONS = new Set([
  "003",
  "004",
  "005",
  "006",
  "010",
  "011",
  "012",
  "014",
  "015",
  "016",
]);

export function hasReceiptFormat(receipt: ReceiptPreview): boolean {
  return Boolean(receipt.format?.sections.length);
}

export function isReceiptSectionVisible(receipt: ReceiptPreview, code: string): boolean {
  const sections = receipt.format?.sections;
  if (!sections?.length) {
    return DEFAULT_VISIBLE_SECTIONS.has(code);
  }
  return sections.some((section) => section.code === code);
}

export function isReceiptFieldVisible(
  receipt: ReceiptPreview,
  sectionCode: string,
  subCode: string,
): boolean {
  const section = receipt.format?.sections.find((item) => item.code === sectionCode);
  if (!section) {
    return true;
  }
  if (section.fields.length === 0) {
    return true;
  }
  return section.fields.some((field) => field.subCode === subCode);
}

export function receiptSectionCodes(receipt: ReceiptPreview): string[] {
  const sections = receipt.format?.sections;
  if (!sections?.length) {
    return [...DEFAULT_VISIBLE_SECTIONS];
  }
  return sections.map((section) => section.code);
}

export function receiptHeaderLines(receipt: ReceiptPreview): string[] {
  const configured = receipt.format?.messages.header.filter(Boolean) ?? [];
  if (configured.length > 0) {
    return configured;
  }
  return [receipt.branch?.name ?? "ProShop สาขาห้า"];
}

export function receiptFooterLines(receipt: ReceiptPreview): string[] {
  const configured = receipt.format?.messages.footer.filter(Boolean) ?? [];
  if (configured.length > 0) {
    return configured;
  }
  return ["ขอบคุณที่ใช้บริการ"];
}

export function receiptPosLabel(receipt: ReceiptPreview): string {
  const pos = receipt.format?.posCode;
  const branch = receipt.format?.branchCode ?? receipt.branch?.code;
  if (pos && branch) {
    return `${branch} / ${pos}`;
  }
  return pos ?? branch ?? "POS";
}

export function formatReceiptLineDetail(receipt: ReceiptPreview, line: CartLine): string {
  const parts: string[] = [];
  if (isReceiptFieldVisible(receipt, "006", "PdtCode") && line.productCode) {
    parts.push(line.productCode);
  }
  if (isReceiptFieldVisible(receipt, "006", "BarCode") && line.barcode) {
    parts.push(line.barcode);
  }
  const qtyUnit = [
    isReceiptFieldVisible(receipt, "006", "Qty") ? String(line.qty) : "",
    isReceiptFieldVisible(receipt, "006", "Unit") ? line.unit : "",
  ]
    .filter(Boolean)
    .join(" ");
  if (qtyUnit) {
    parts.push(qtyUnit);
  }
  if (isReceiptFieldVisible(receipt, "006", "Price")) {
    parts.push(`x ${money(line.isFreeItem ? 0 : line.unitPrice)}`);
  }
  return parts.join(" · ");
}

export function receiptSectionName(format: ReceiptFormat | undefined, code: string): string | null {
  return format?.sections.find((section) => section.code === code)?.name ?? null;
}

function money(value: number): string {
  return new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: "THB",
    maximumFractionDigits: 2,
  }).format(value);
}
