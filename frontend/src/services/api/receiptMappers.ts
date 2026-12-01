import type { CartLine, PaymentMethod, PaymentTenderInput, ReceiptPreview } from "../../types/models";
import type { GatewaySaleReceiptResult } from "./gatewayTypes";

function mapPaymentMethodLabel(label: string | null | undefined, fmtCode?: string | null): PaymentMethod {
  const cleanFmtCode = fmtCode?.trim();
  if (cleanFmtCode === "001" || cleanFmtCode === "004") return "cash";
  if (cleanFmtCode === "002") return "card";
  if (cleanFmtCode === "007") return "clear_debt";
  if (cleanFmtCode === "013") return "qr";
  if (cleanFmtCode === "026") return "credit";

  const normalized = (label ?? "").toLowerCase();

  if (normalized.includes("qr") || normalized.includes("promptpay")) return "qr";
  if (normalized.includes("card") || normalized.includes("edc") || normalized.includes("บัตร")) return "card";
  if (normalized.includes("credit") || normalized.includes("เงินเชื่อ")) return "credit";
  if (normalized.includes("split")) return "split";
  if (normalized.includes("cash") || normalized.includes("เงินสด")) return "cash";

  return "cash";
}

function formatReceiptDate(value: string): string {
  // Legacy SQL timestamps without an offset are already Bangkok wall-clock values.
  const localTimestamp = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(value);
  const date = new Date(localTimestamp ? `${value.replace(" ", "T")}+07:00` : value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString("th-TH", { timeZone: "Asia/Bangkok" });
}

function customerVisibleLineNote(note: string | null | undefined): string | undefined {
  const visibleParts = (note ?? "")
    .split(" | ")
    .map((part) => part.trim())
    .filter((part) => (
      part &&
      !part.startsWith("pricing={") &&
      !part.startsWith("priceType=EDI;") &&
      !part.startsWith("priceType=WGT;")
    ));
  return visibleParts.length > 0 ? visibleParts.join(" | ") : undefined;
}

function mapReceiptLines(receipt: GatewaySaleReceiptResult): ReceiptPreview["lines"] {
  return receipt.lines.map((line) => {
    const variantKey = line.barcode ?? line.productCode;
    return {
      saleLineNo: line.line,
      sku: variantKey,
      productCode: line.productCode,
      variantKey,
      barcode: line.barcode ?? "",
      name: line.productName,
      shortProductName: line.shortProductName,
      otherProductName: line.otherProductName,
      unit: line.unitName?.trim() || line.unit?.trim() || line.unitCode?.trim() || "",
      unitCode: line.unitCode,
      unitFactor: line.unitFactor ?? 0,
      vatRate: line.vatRate,
      qty: line.qty,
      unitPrice: line.isFreeItem ? 0 : line.price,
      netAmount: line.netAmount ?? line.amount,
      discount: line.isFreeItem ? 0 : line.qty > 0 ? line.discount / line.qty : line.discount,
      fiscal: line.netAfterHeaderDiscount == null || line.vatable == null || line.vat == null ? undefined
        : { amount: line.netAfterHeaderDiscount, vatable: line.vatable, vat: line.vat },
      note: customerVisibleLineNote(line.note),
      serialNumbers: line.serialNumbers ?? [],
      isSerialTracked: line.isSerialTracked,
      voided: line.voided === true,
      isFreeItem: line.isFreeItem === true,
    };
  });
}

function mapReceiptPayments(receipt: GatewaySaleReceiptResult): PaymentTenderInput[] {
  return receipt.payments.map((payment) => ({
    method: mapPaymentMethodLabel(payment.method, payment.fmtCode),
    rcvCode: payment.rcvCode ?? undefined,
    rcvName: payment.method,
    amount: payment.amount,
    received: payment.received,
    rateCode: payment.rateCode ?? undefined,
    rateFactor: payment.rateFactor ?? undefined,
    leftAmount: payment.leftAmount ?? undefined,
    changeRateCode: payment.changeRateCode ?? undefined,
    changeRateFactor: payment.changeRateFactor ?? undefined,
    changeRateAmount: payment.changeRateAmount ?? undefined,
    changeRounding: payment.changeRounding ?? undefined,
    refNo: payment.refNo ?? undefined,
    card: payment.card ?? undefined,
    promptPay: payment.promptPay ?? undefined,
    cashCoupon: payment.cashCoupon ?? undefined,
  }));
}

export function mapGatewayReceiptToPreview(
  receipt: GatewaySaleReceiptResult,
  fallbackMethod: PaymentMethod = "cash",
): ReceiptPreview {
  const paymentEntries = mapReceiptPayments(receipt);
  const method = paymentEntries.length > 1 ? "split" : paymentEntries[0]?.method ?? fallbackMethod;

  return {
    receiptNo: receipt.docNo,
    ejHtml: receipt.ejHtml,
    printCount: receipt.printCount ?? 0,
    promotions: receipt.promotions?.map((promotion) => ({ ...promotion })) ?? [],
    docType: receipt.docType,
    refDocNo: receipt.refDocNo ?? null,
    depositRefDocNo: receipt.depositRefDocNo ?? null,
    depositAppliedNet: receipt.depositAppliedNet ?? 0,
    depositAppliedAmount: receipt.depositAppliedAmount ?? 0,
    issuedAt: formatReceiptDate(receipt.date),
    method,
    subtotal: receipt.subTotal,
    discount: receipt.discount,
    vat: receipt.tax,
    total: receipt.total,
    remark: receipt.remark ?? null,
    customerName: receipt.customer?.name ?? null,
    customer: receipt.customer
      ? {
          code: receipt.customer.code,
          name: receipt.customer.name,
          phone: receipt.customer.phone,
          cardId: receipt.customer.cardId,
          email: receipt.customer.email,
        }
      : null,
    customerPointsPending: receipt.customer?.pointsPending,
    customerPoints: receipt.customer?.pointsPending ? undefined : receipt.customer?.points,
    paymentEntries,
    format: receipt.format,
    branch: receipt.branch,
    cashier: receipt.cashier,
    salesperson: receipt.salesperson,
    lines: mapReceiptLines(receipt),
    repack: receipt.repack?.map((group) => ({
      groupSeq: group.groupSeq,
      productCode: group.productCode,
      discountAmount: group.discountAmount,
      composition: group.composition.map((row) => ({ ...row })),
    })) ?? [],
  };
}
