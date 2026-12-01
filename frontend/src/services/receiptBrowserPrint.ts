import { getPaymentTenderLabel } from "../features/payment/paymentHelpers";
import { code128Svg } from "./receiptCode128";
import { buildProfileReceiptHtml, RECEIPT_POINTS_PENDING_TEXT } from "./receiptSlipProfile";
import {
  formatReceiptLineDetail,
  isReceiptFieldVisible,
  receiptFooterLines,
  receiptHeaderLines,
  receiptPosLabel,
  receiptSectionCodes,
} from "./receiptFormat";
import type { CartLine, PaymentTenderInput, ReceiptPreview } from "../types/models";

const pointFormatter = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 0 });

function money(value: number): string {
  return new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB", maximumFractionDigits: 2 }).format(value);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function printableLines(receipt: ReceiptPreview): CartLine[] {
  if (!receipt.format?.sumItemsOnPrint) return receipt.lines;
  const grouped: CartLine[] = [];
  const indexes = new Map<string, number>();
  for (const line of receipt.lines) {
    // Only combine ordinary sales with identical printed details and pricing.
    // Serial, promotion, free and void lines must retain their own evidence.
    const canCombine = !line.note && !line.voided && !line.isFreeItem
      && !line.serialNumbers?.length && !line.isSerialTracked
      && !line.promotionGiftFor && !line.promotionGiftDiscount
      && !line.promotionLineDiscount && !line.repackDiscount;
    const key = canCombine ? JSON.stringify([
      line.productCode, line.barcode, line.name, line.shortProductName,
      line.otherProductName, line.unit, line.unitCode, line.unitFactor,
      line.unitPrice, line.discount, line.lineAdjustment,
    ]) : null;
    const index = key === null ? undefined : indexes.get(key);
    if (index !== undefined) {
      grouped[index] = { ...grouped[index], qty: grouped[index].qty + line.qty };
    } else {
      if (key !== null) indexes.set(key, grouped.length);
      grouped.push(line);
    }
  }
  return grouped;
}

function printableName(receipt: ReceiptPreview, line: CartLine): string {
  if (!isReceiptFieldVisible(receipt, "006", "PdtName")) return "";
  if (line.voided) return line.name;
  switch (receipt.format?.productNameMode ?? 2) {
    case 0: return "";
    case 1: return line.shortProductName || line.name;
    case 3: return line.otherProductName || line.name;
    default: return line.name;
  }
}

export function buildReceiptHtml(receipt: ReceiptPreview, { forceCopyLabel = false } = {}): string {
  if (receipt.ejHtml) return forceCopyLabel || (receipt.printCount ?? 0) > 0 ? receipt.ejHtml.copy : receipt.ejHtml.original;
  if (receipt.format?.slipProfile) return buildProfileReceiptHtml(receipt);
  const issuedAtParts = receipt.issuedAt.split(" ");
  const issuedDate = issuedAtParts[0] ?? receipt.issuedAt;
  const issuedTime = issuedAtParts.slice(1).join(" ") || receipt.issuedAt;
  const repackDiscount = Math.round((receipt.repack?.reduce(
    (sum, group) => sum + Math.max(0, Number(group.discountAmount) || 0),
    0,
  ) ?? 0) * 100) / 100;
  const otherAdjustment = Math.round((receipt.discount - repackDiscount) * 100) / 100;
  const adjustmentLabel = otherAdjustment >= 0 ? "ส่วนลดอื่น/โปรโมชั่น" : "ชาร์จ";
  const adjustmentValue = otherAdjustment >= 0 ? `-${money(otherAdjustment)}` : `+${money(Math.abs(otherAdjustment))}`;
  const promotions = (receipt.promotions ?? []).filter((promotion) => Number.isFinite(promotion.discount) && promotion.discount > 0);
  const promotionDiscount = Math.round(promotions.reduce((sum, promotion) => sum + promotion.discount, 0) * 100) / 100;
  const showPromotionBreakdown = promotionDiscount > 0
    && Math.round(otherAdjustment * 100) >= Math.round(promotionDiscount * 100);
  const remainingAdjustment = showPromotionBreakdown
    ? Math.max(0, Math.round((otherAdjustment - promotionDiscount) * 100) / 100)
    : otherAdjustment;
  const remainingAdjustmentLabel = showPromotionBreakdown && remainingAdjustment > 0 ? "ส่วนลดอื่น/คูปอง" : adjustmentLabel;
  const remainingAdjustmentValue = showPromotionBreakdown ? `-${money(remainingAdjustment)}` : adjustmentValue;
  const paymentEntries: PaymentTenderInput[] = receipt.paymentEntries?.length
    ? receipt.paymentEntries
    : receipt.depositRefDocNo && receipt.total === 0 ? []
    : [{ method: receipt.method, amount: receipt.total, received: receipt.total }];
  const changeAmount = paymentEntries.reduce(
    (sum, payment) => sum + (payment.cashCoupon ? 0 : Math.max(0, (payment.received ?? payment.amount) - payment.amount)),
    0,
  );
  const lineDiscountTotal = receipt.lines.reduce((sum, line) => sum + Math.max(0, line.discount * line.qty), 0);
  const roundingAmount = paymentEntries.reduce((sum, payment) => sum + Number(payment.changeRounding ?? 0), 0);
  const taxableAmount = Math.max(0, receipt.total - receipt.vat);
  const depositAppliedAmount = receipt.depositRefDocNo && Number.isFinite(receipt.depositAppliedAmount)
    ? Math.max(0, receipt.depositAppliedAmount ?? 0) : 0;
  const couponNames = paymentEntries
    .filter((payment) => payment.cashCoupon)
    .map((payment) => payment.cashCoupon?.name || payment.cashCoupon?.couponDocNo || payment.cashCoupon?.barcode)
    .filter((value): value is string => Boolean(value));
  const headerLines = receiptHeaderLines(receipt);
  const footerLines = receiptFooterLines(receipt);

  const displayLines = printableLines(receipt);
  const qtyFormatter = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 4 });
  const linesHtml = displayLines
    .map(
      (line) => {
        const name = printableName(receipt, line);
        return `
        <div class="line">
          <div class="row">
            <span class="product-name${receipt.format?.productNameWrap === false ? " no-wrap" : ""}">${escapeHtml(name)}</span>
            <span>${isReceiptFieldVisible(receipt, "006", "TotalAmt") ? money(line.isFreeItem ? 0 : line.qty * line.unitPrice) : ""}</span>
          </div>
          <div class="muted">${escapeHtml(formatReceiptLineDetail(receipt, line))}</div>
          ${line.note ? `<div class="muted note">หมายเหตุ: ${escapeHtml(line.note)}</div>` : ""}
        </div>
      `;
      },
    )
    .join("");
  const itemsSummaryHtml = displayLines.length
    ? `<div class="row items-summary"><span>สรุปรายการ ${qtyFormatter.format(displayLines.length)} รายการ</span><span>รวมจำนวน ${qtyFormatter.format(displayLines.reduce((sum, line) => sum + line.qty, 0))}</span></div>`
    : "";
  const paymentsHtml = paymentEntries
    .map(
      (payment) => `
        <div class="row">
          <span>${escapeHtml(getPaymentTenderLabel(payment))}</span>
          <span>${money(payment.cashCoupon ? payment.amount : payment.received ?? payment.amount)}</span>
        </div>
      `,
    )
    .join("");
  const headerHtml = headerLines.map((line, index) => {
    const className = index === 0 ? "brand" : "muted";
    return `<div class="${className}">${escapeHtml(line)}</div>`;
  }).join("");
  const footerHtml = footerLines.map((line) => escapeHtml(line)).join("<br />");
  const pendingPointsHtml = receipt.customerPointsPending ? `<div class="center muted">${RECEIPT_POINTS_PENDING_TEXT}</div>` : "";
  const footerImagesHtml = (receipt.format?.footerImages ?? [])
    .filter((src) => /^(https:\/\/|data:image\/(png|jpeg|webp);base64,)/i.test(src))
    .map((src) => `<img class="receipt-footer-image" src="${escapeHtml(src)}" alt="" style="display:block;max-width:100%;max-height:24mm;margin:1mm auto;object-fit:contain" />`)
    .join("");
  const logoUrl = receipt.format?.logoUrl;
  const sectionCodes = receiptSectionCodes(receipt);
  if (forceCopyLabel && (receipt.printCount ?? 0) > 0 && !sectionCodes.includes("014")) sectionCodes.push("014");
  const hasTotalSummary = sectionCodes.includes("010");
  const billBarcode = code128Svg(receipt.receiptNo);
  const sectionHtml = sectionCodes
    .map((code) => {
      switch (code) {
        case "001":
          return logoUrl ? `<section class="center"><img class="receipt-logo" src="${escapeHtml(logoUrl)}" alt="โลโก้ร้านค้า" /></section>` : "";
        case "002":
          return `<div class="spacer" aria-hidden="true"></div>`;
        case "003":
          return `<section class="center">${headerHtml}</section>`;
        case "004":
          return `<section class="section"><div class="row"><span>POS</span><span>${escapeHtml(receiptPosLabel(receipt))}</span></div></section>`;
        case "005":
          return `<section class="section">
            <div class="row doc-no"><span>เลขที่</span><span>${escapeHtml(receipt.receiptNo)}</span></div>
            <div class="row"><span>วันที่</span><span>${escapeHtml(issuedDate)}</span></div>
            <div class="row"><span>เวลา</span><span>${escapeHtml(issuedTime)}</span></div>
          </section>`;
        case "006":
          return `<section class="section">${linesHtml}${itemsSummaryHtml}</section>`;
        case "007":
          return !hasTotalSummary && lineDiscountTotal > 0
            ? `<section class="section dash"><div class="row"><span>ส่วนลดโปรโมชั่น</span><span>-${money(lineDiscountTotal)}</span></div></section>`
            : "";
        case "008":
          return hasTotalSummary
            ? ""
            : `<section class="section dash"><div class="row"><span>ยอดรวม</span><span>${money(receipt.subtotal)}</span></div></section>`;
        case "009":
          return !hasTotalSummary && receipt.discount !== 0
            ? `<section class="section"><div class="row"><span>${adjustmentLabel}ท้ายบิล</span><span>${adjustmentValue}</span></div></section>`
            : "";
        case "019":
          return roundingAmount !== 0
            ? `<section class="section"><div class="row"><span>ยอดปัดเศษ</span><span>${money(roundingAmount)}</span></div></section>`
            : "";
        case "010":
          return `<section class="section dash">
            <div class="row"><span>ยอดรวม</span><span>${money(receipt.subtotal)}</span></div>
            ${repackDiscount > 0 ? `<div class="row"><span>ส่วนลด Repack</span><span>-${money(repackDiscount)}</span></div>` : ""}
            ${showPromotionBreakdown ? `<div class="row"><span>ส่วนลดโปรโมชั่น</span><span>-${money(promotionDiscount)}</span></div>
              ${promotions.map((promotion) => `<div class="row discount-detail"><span>${escapeHtml(promotion.name || promotion.docNo)}</span><span>-${money(promotion.discount)}</span></div>`).join("")}` : ""}
            ${remainingAdjustment !== 0 ? `<div class="row"><span>${remainingAdjustmentLabel}</span><span>${remainingAdjustmentValue}</span></div>` : ""}
            ${depositAppliedAmount > 0 ? `<div class="row"><span>ยอดก่อนหักมัดจำ</span><span>${money(receipt.total + depositAppliedAmount)}</span></div>
              <div class="row"><span>ใช้มัดจำ</span><span>-${money(depositAppliedAmount)}</span></div>` : ""}
            ${isReceiptFieldVisible(receipt, "010", "Vatable") ? `<div class="row"><span>มูลค่าก่อนภาษี</span><span>${money(taxableAmount)}</span></div>` : ""}
            ${isReceiptFieldVisible(receipt, "010", "Vat") ? `<div class="row"><span>VAT 7%</span><span>${money(receipt.vat)}</span></div>` : ""}
            <div class="row total"><span>สุทธิ</span><span>${money(receipt.total)}</span></div>
            ${receipt.depositRefDocNo ? `<div class="row"><span>อ้างใบมัดจำ</span><span>${escapeHtml(receipt.depositRefDocNo)}</span></div>` : ""}
          </section>`;
        case "011":
          return `<section class="section dash">
            ${paymentsHtml}
            <div class="row"><span>เงินทอน</span><span>${money(changeAmount)}</span></div>
          </section>`;
        case "012":
          return receipt.customerName
            ? `<section class="section dash">
                ${isReceiptFieldVisible(receipt, "012", "MemCode") && receipt.customer?.code ? `<div class="row"><span>รหัสสมาชิก</span><span>${escapeHtml(receipt.customer.code)}</span></div>` : ""}
                ${isReceiptFieldVisible(receipt, "012", "MemName") ? `<div class="row"><span>สมาชิก</span><span>${escapeHtml(receipt.customerName)}</span></div>` : ""}
                ${isReceiptFieldVisible(receipt, "012", "CardCode") && receipt.customer?.cardId ? `<div class="row"><span>หมายเลขบัตร</span><span>${escapeHtml(receipt.customer.cardId)}</span></div>` : ""}
                ${isReceiptFieldVisible(receipt, "012", "Point") && receipt.customerPoints ? `<div class="point-grid">
                  <div><span>แต้มเดิม</span><strong>${pointFormatter.format(receipt.customerPoints.previous)}</strong></div>
                  <div><span>ใช้/ได้รับ</span><strong>${pointFormatter.format(receipt.customerPoints.earned - receipt.customerPoints.used)}</strong></div>
                  <div><span>แต้มโปร.</span><strong>${pointFormatter.format(receipt.customerPoints.promotion)}</strong></div>
                  <div><span>คงเหลือ</span><strong>${pointFormatter.format(receipt.customerPoints.balance)}</strong></div>
                </div>` : ""}
              </section>`
            : "";
        case "013":
          return receipt.cashier
            ? `<section class="section"><div class="row"><span>Cashier</span><span>${escapeHtml(receipt.cashier.name ?? receipt.cashier.id)}</span></div>${
                receipt.salesperson
                  ? `<div class="row"><span>Salesperson</span><span>${escapeHtml(receipt.salesperson.name ?? receipt.salesperson.id)}</span></div>`
                  : ""
              }</section>`
            : "";
        case "014":
          return receipt.printCount && receipt.printCount > 0
            ? `<section class="section copy"><strong>สำเนา</strong>${receipt.refDocNo ? `<div class="muted">อ้างอิง: ${escapeHtml(receipt.refDocNo)}</div>` : ""}</section>`
            : "";
        case "015":
          return `<section class="footer">${footerHtml}${footerImagesHtml}</section>`;
        case "016":
          return billBarcode
            ? `<section class="section barcode">${billBarcode}</section>`
            : "";
        case "017":
          return couponNames.length > 0
            ? `<section class="section"><div class="muted">โปรโมชั่น/คูปอง</div>${couponNames.map((name) => `<div>${escapeHtml(name)}</div>`).join("")}</section>`
            : "";
        case "018":
          return receipt.remark
            ? `<section class="section"><div class="muted note">หมายเหตุ: ${escapeHtml(receipt.remark)}</div></section>`
            : "";
        default:
          return "";
      }
    })
    .join("");

  return `<!doctype html>
<html lang="th">
<head>
  <meta charset="utf-8" />
  <title>Receipt ${escapeHtml(receipt.receiptNo)}</title>
  <style>
    @page { size: 80mm auto; margin: 0; }
    * { box-sizing: border-box; }
    html, body { scrollbar-width: none; -ms-overflow-style: none; }
    html::-webkit-scrollbar, body::-webkit-scrollbar { display: none; width: 0; height: 0; }
    body { width: 80mm; max-width: 100%; margin: 0 auto; color: #111827; font-family: Tahoma, "Noto Sans Thai", sans-serif; font-size: 12px; line-height: 1.4; overscroll-behavior: contain; touch-action: pan-y; }
    .receipt { width: 70mm; max-width: 100%; margin: 0 auto; }
    @media print { .receipt { transform: translateX(-1mm); } }
    .center { text-align: center; }
    .brand { font-size: 15px; font-weight: 700; margin-bottom: 3px; }
    .receipt-logo { display: block; width: 32mm; max-width: 100%; height: auto; max-height: 24mm; margin: 0 auto 1mm; object-fit: contain; }
    .spacer { height: 4px; }
    .muted { color: #4b5563; line-height: 1.3; }
    .section { border-top: 1px solid #d1d5db; margin-top: 7px; padding-top: 6px; }
    .dash { border-top-style: dashed; }
    .row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, max-content); gap: 8px; line-height: 1.4; }
    .row span:first-child { min-width: 0; overflow-wrap: anywhere; }
    .row span:last-child { min-width: 0; overflow-wrap: anywhere; text-align: right; font-variant-numeric: tabular-nums; }
    .row.doc-no { grid-template-columns: max-content minmax(0, 1fr); gap: 6px; }
    .row.doc-no span:last-child { white-space: normal; overflow-wrap: anywhere; font-family: monospace; font-size: 12px; }
    .discount-detail { padding-left: 8px; color: #4b5563; font-size: 11px; }
    .line { margin-bottom: 4px; }
    .line:last-child { margin-bottom: 0; }
    .product-name.no-wrap { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; overflow-wrap: normal; }
    .items-summary { border-top: 1px dashed #d1d5db; padding-top: 5px; margin-top: 5px; font-weight: 700; }
    .point-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; margin-top: 5px; padding-top: 5px; border-top: 1px dashed #d1d5db; text-align: center; }
    .point-grid span, .point-grid strong { display: block; white-space: nowrap; }
    .point-grid span { color: #4b5563; font-size: 11px; }
    .point-grid strong { margin-top: 3px; font-size: 12px; }
    .note { overflow-wrap: anywhere; white-space: pre-wrap; }
    .total { font-size: 14px; font-weight: 700; }
    .footer { margin-top: 8px; border-top: 1px solid #d1d5db; padding-top: 6px; line-height: 1.4; text-align: center; }
    .copy { text-align: center; }
    .copy strong { font-size: 15px; }
    .barcode { text-align: center; }
    .barcode .code128 { display: block; width: 100%; height: 12mm; margin: 0 auto; }
  </style>
</head>
<body>
  <main class="receipt">
    ${sectionHtml}${pendingPointsHtml}
  </main>
</body>
</html>`;
}

export function printReceiptInBrowser(receipt: ReceiptPreview): boolean {
  if (typeof document === "undefined") {
    return false;
  }

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";

  document.body.appendChild(iframe);

  const printWindow = iframe.contentWindow;
  const printDocument = printWindow?.document;
  if (!printWindow || !printDocument) {
    iframe.remove();
    return false;
  }

  let printed = false;
  const cleanup = () => {
    window.setTimeout(() => iframe.remove(), 1200);
  };

  const printNow = () => {
    if (printed) {
      return;
    }
    printed = true;
    printWindow.focus();
    printWindow.print();
    cleanup();
  };

  printDocument.open();
  printDocument.write(buildReceiptHtml(receipt));
  printDocument.close();

  iframe.onload = printNow;
  window.setTimeout(printNow, 250);
  return true;
}
