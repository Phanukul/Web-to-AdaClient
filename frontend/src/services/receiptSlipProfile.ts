import qrcode from "qrcode-generator";
import bwipjs from "bwip-js/browser";
import { getPaymentTenderLabel } from "../features/payment/paymentHelpers";
import type { PaymentTenderInput, ReceiptPreview } from "../types/models";

export const RECEIPT_POINTS_PENDING_TEXT = "ข้อมูลคะแนนอยู่ระหว่างตรวจสอบ";

type Element = {
  id: string;
  type: string;
  props: Record<string, unknown>;
  bindings?: Record<string, { key: string; type: "string" | "array"; required?: boolean }>;
};

const money = (value: number) => new Intl.NumberFormat("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
const escape = (value: unknown) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;")
  .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
const cssClass = (value: unknown, options: readonly string[], fallback: string) =>
  options.includes(String(value)) ? String(value) : fallback;
const barcodeTypes: Record<string, string> = {
  CODE128: "code128", EAN13: "ean13", EAN8: "ean8",
  CODE39: "code39", ITF14: "itf14", UPC: "upca",
};

function dataFor(receipt: ReceiptPreview): Record<string, string | Array<Record<string, string>>> {
  const payments: PaymentTenderInput[] = receipt.paymentEntries?.length
    ? receipt.paymentEntries : [{ method: receipt.method, amount: receipt.total, received: receipt.total }];
  return {
    "merchant.name": receipt.format?.merchantName ?? "",
    "merchant.logo": receipt.format?.logoUrl ?? "",
    "branch.name": receipt.branch?.name ?? "",
    "document.number": receipt.receiptNo,
    "document.dateTime": receipt.issuedAt,
    "document.barcode": receipt.receiptNo,
    "document.reference": receipt.refDocNo ?? "",
    "document.qr": "",
    "sale.items": receipt.lines.map((line) => ({
      desc: line.name, qty: String(line.qty), unit: line.unit,
      price: money(line.unitPrice), total: money(line.isFreeItem ? 0 : line.netAmount ?? line.qty * line.unitPrice),
      discount: line.discount > 0 ? money(line.discount * line.qty) : "",
      vat: line.vatRate && line.vatRate > 0 ? "V" : "",
    })),
    "sale.totals": payments.map((payment) => ({
      type: getPaymentTenderLabel(payment), received: money(payment.received ?? payment.amount),
      paid: money(payment.amount), net: money(payment.amount),
    })),
    "sale.netAmount": money(receipt.total),
    "sale.depositRefDocNo": receipt.depositRefDocNo ?? "",
    "sale.depositAppliedAmount": receipt.depositRefDocNo && (receipt.depositAppliedAmount ?? 0) > 0
      ? money(receipt.depositAppliedAmount ?? 0) : "",
    "sale.beforeDepositAmount": receipt.depositRefDocNo && (receipt.depositAppliedAmount ?? 0) > 0
      ? money(receipt.total + (receipt.depositAppliedAmount ?? 0)) : "",
    "sale.subtotal": money(receipt.subtotal),
    "sale.discount": money(receipt.discount),
    "sale.vat": money(receipt.vat),
    "customer.code": receipt.customer?.code ?? "",
    "customer.name": receipt.customer?.name ?? receipt.customerName ?? "",
    "customer.memberCardNo": "",
    "customer.pointsBalance": receipt.customerPointsPending ? RECEIPT_POINTS_PENDING_TEXT
      : receipt.customerPoints ? String(receipt.customerPoints.balance) : "",
    "customer.tierName": "",
  };
}

function value(element: Element, slot: string, data: Record<string, string | Array<Record<string, string>>>): unknown {
  const binding = element.bindings?.[slot];
  if (!binding) return element.props[slot];
  const bound = data[binding.key];
  const present = binding.type === "array" ? Array.isArray(bound) : typeof bound === "string" && bound.length > 0;
  if (!present && binding.required) throw new Error(`รูปแบบสลิปขาดข้อมูลที่จำเป็น: ${binding.key}`);
  return present ? bound : binding.type === "array" ? [] : "";
}

function safeLogo(value: unknown): string {
  const src = String(value ?? "");
  return /^(https:\/\/|data:image\/(png|jpeg|webp);base64,)/i.test(src) ? src : "";
}

function render(element: Element, data: Record<string, string | Array<Record<string, string>>>): string {
  const props = element.props;
  const alignment = cssClass(props.align, ["left", "center", "right"], "left");
  const size = cssClass(props.fontSize, ["xs", "sm", "md", "lg", "xl"], "sm");
  const style = `class="slip-${alignment} slip-${size}${props.bold === true ? " slip-bold" : ""}"`;
  switch (element.type) {
    case "logo":
    case "image": {
      const src = safeLogo(value(element, "src", data));
      const height = Math.max(10, Math.min(120, Number(element.type === "logo" ? props.logoHeight : props.imageHeight) || 40));
      const alt = element.type === "image" ? escape(props.alt) : "";
      return src ? `<div ${style}><img src="${escape(src)}" alt="${alt}" style="max-height:${height}px;max-width:100%"></div>` : "";
    }
    case "text": return `<div ${style}>${escape(value(element, "text", data))}</div>`;
    case "two-col": return `<div class="slip-two ${alignment} ${size}${props.bold === true ? " slip-bold" : ""}"><span>${escape(value(element, "label", data))}</span><span>${escape(value(element, "value", data))}</span></div>`;
    case "separator": return `<div class="slip-separator" aria-hidden="true">${escape(String(props.char || "-").slice(0, 1).repeat(42))}</div>`;
    case "spacer": return `<div style="height:${Math.max(0, Math.min(100, Number(props.height) || 0))}px"></div>`;
    case "line-items": {
      const items = value(element, "items", data);
      if (!Array.isArray(items)) throw new Error("ข้อมูลรายการสินค้าของสลิปไม่ถูกต้อง");
      return `<section class="slip-items">${items.map((item: Record<string, unknown>) => `<div class="slip-item"><div>${escape(item.desc)}${item.vat ? " V" : ""}</div><div class="slip-two"><span>${escape(item.qty)} × ${escape(item.price)} ${escape(item.unit)}</span><strong>${escape(item.total)}</strong></div>${item.discount ? `<small>ส่วนลด ${escape(item.discount)}</small>` : ""}</div>`).join("")}</section>`;
    }
    case "totals-table": {
      const totals = value(element, "totals", data);
      if (!Array.isArray(totals)) throw new Error("ข้อมูลยอดชำระของสลิปไม่ถูกต้อง");
      return `<table class="slip-totals"><thead><tr><th>ประเภท</th><th>รับ</th><th>ชำระ</th><th>สุทธิ</th></tr></thead><tbody>${totals.map((row: Record<string, unknown>) => `<tr><td>${escape(row.type)}</td><td>${escape(row.received)}</td><td>${escape(row.paid)}</td><td>${escape(row.net)}</td></tr>`).join("")}</tbody></table>`;
    }
    case "barcode": {
      const barcode = String(value(element, "data", data) ?? "");
      if (!barcode) return "";
      const bcid = barcodeTypes[String(props.barcodeFormat ?? "CODE128")];
      if (!bcid) throw new Error(`รูปแบบบาร์โค้ดยังไม่รองรับ: ${String(props.barcodeFormat)}`);
      let image: string;
      try { image = bwipjs.toSVG({ bcid, text: barcode, height: Math.max(8, Math.min(80, Number(props.barHeight) || 40)) / 4 }); }
      catch { throw new Error("ข้อมูลบาร์โค้ดไม่ถูกต้อง"); }
      return `<div ${style}>${image}${props.showText === true ? `<div>${escape(barcode)}</div>` : ""}</div>`;
    }
    case "qrcode": {
      const qrData = String(value(element, "data", data) ?? "");
      if (!qrData) return "";
      const qr = qrcode(0, cssClass(props.qrEcc, ["L", "M", "Q", "H"], "M") as "L" | "M" | "Q" | "H");
      qr.addData(qrData);
      qr.make();
      const width = Math.max(48, Math.min(200, Number(props.qrSize) || 80));
      return `<div ${style}><span class="slip-qr" style="width:${width}px">${qr.createSvgTag({ cellSize: 2, margin: 0, scalable: true })}</span></div>`;
    }
    default: throw new Error(`รูปแบบสลิปมีองค์ประกอบที่ยังไม่รองรับ: ${element.type}`);
  }
}

export function buildProfileReceiptHtml(receipt: ReceiptPreview): string {
  const selected = receipt.format?.slipProfile;
  if (!selected) throw new Error("ยังไม่ได้เลือกรูปแบบสลิป");
  if ("unavailable" in selected) throw new Error(`รูปแบบสลิป ${selected.code} ไม่พร้อมใช้งาน กรุณาซิงก์ข้อมูลหรือตั้งค่าใหม่`);
  const template = JSON.parse(selected.templateJson) as { paperWidthMm?: unknown; elements?: unknown };
  if (template.paperWidthMm !== selected.paperWidthMm || !Array.isArray(template.elements)
    || template.elements.length > 200) throw new Error("รูปแบบสลิปไม่ถูกต้อง");
  const data = dataFor(receipt);
  const elements = template.elements as Element[];
  const content = elements.map((element) => {
    if (!element || !element.props || typeof element.props !== "object") throw new Error("องค์ประกอบสลิปไม่ถูกต้อง");
    return render(element, data);
  }).join("\n");
  const footer = (receipt.format?.footerImages ?? []).map(safeLogo).filter(Boolean)
    .map((src) => `<div class="slip-center"><img class="receipt-footer-image" src="${escape(src)}" alt="" style="max-width:100%;max-height:24mm"></div>`)
    .join("");
  const pendingPoints = receipt.customerPointsPending && !content.includes(RECEIPT_POINTS_PENDING_TEXT)
    ? `<div class="slip-center">${RECEIPT_POINTS_PENDING_TEXT}</div>` : "";
  return `<!doctype html><html lang="th"><head><meta charset="utf-8"><title>${escape(receipt.receiptNo)}</title>
    <style>@page{size:${selected.paperWidthMm}mm auto;margin:0}*{box-sizing:border-box}
    body{width:${selected.paperWidthMm}mm;margin:0;padding:3mm;font:12px/1.4 "Noto Sans Thai",Tahoma,sans-serif;color:#111;background:#fff}
    .slip-left{text-align:left}.slip-center{text-align:center}.slip-right{text-align:right}.slip-bold{font-weight:700}
    .slip-xs{font-size:10px}.slip-sm{font-size:12px}.slip-md{font-size:14px}.slip-lg{font-size:18px}.slip-xl{font-size:22px}
    .slip-two{display:flex;justify-content:space-between;gap:4mm}.slip-two span{min-width:0;overflow-wrap:anywhere}
    .slip-two span:last-child{text-align:right}.slip-separator{border:0;border-top:1px dashed #555;margin:3mm 0}
    .slip-item{margin:2mm 0}.slip-item small{display:block}.slip-separator{overflow:hidden;white-space:nowrap}
    .slip-totals{width:100%;border-collapse:collapse;table-layout:fixed}.slip-totals th,.slip-totals td{overflow-wrap:anywhere;text-align:right;vertical-align:top}.slip-totals th:first-child,.slip-totals td:first-child{text-align:left}
    .slip-qr{display:inline-block}.slip-qr svg{width:100%;height:auto}
    </style></head><body>${(receipt.printCount ?? 0) > 0 ? '<div class="slip-center slip-bold">สำเนา</div>' : ''}${content}${pendingPoints}${footer}</body></html>`;
}
