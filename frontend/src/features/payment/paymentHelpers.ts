import type { PaymentMethod, PaymentPhase, PaymentTenderInput } from "../../types/models";

export function getPaymentMethodLabel(method: PaymentMethod, recordedName?: string): string {
  const name = recordedName?.trim();
  if (name && name.toLowerCase() !== method) return name;
  switch (method) {
    case "cash":
      return "เงินสด";
    case "card":
      return "บัตร EDC";
    case "qr":
      return "QR PromptPay";
    case "credit":
      return "เงินเชื่อ";
    case "clear_debt":
      return "เคลียร์หนี้";
    case "split":
      return "Split payment";
  }
}

export function getPaymentTenderLabel(payment: PaymentTenderInput): string {
  return payment.cashCoupon?.name?.trim()
    || payment.rcvName?.trim()
    || getPaymentMethodLabel(payment.method);
}

export function getPaymentPhaseTone(phase: PaymentPhase): "success" | "warning" | "danger" | "muted" {
  switch (phase) {
    case "confirmed":
      return "success";
    case "timeout":
      return "danger";
    case "pending":
      return "warning";
    default:
      return "muted";
  }
}

export type PaymentSessionExitReason = "user-cancel" | "commit-failure";

export interface PaymentSessionExitPolicy {
  discardDraft: boolean;
  clearDocumentContext: boolean;
  clearBillContext: boolean;
}

export function getPaymentSessionExitPolicy(
  reason: PaymentSessionExitReason,
  documentType: "sale" | "return" | null,
): PaymentSessionExitPolicy {
  if (documentType === "return" && (reason === "user-cancel" || reason === "commit-failure")) {
    return {
      discardDraft: false,
      clearDocumentContext: false,
      clearBillContext: false,
    };
  }
  return { discardDraft: true, clearDocumentContext: true, clearBillContext: true };
}
