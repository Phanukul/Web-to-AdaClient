export type PosOperationId =
  | "REFERENCED_RETURN" | "CANCEL_SALE_BILL" | "VOID_SALE_LINE"
  | "LINE_DISCOUNT_PERCENT" | "LINE_DISCOUNT_AMOUNT"
  | "LINE_SURCHARGE_AMOUNT" | "LINE_SURCHARGE_PERCENT" | "LINE_PRICE_OVERRIDE" | "LINE_FREE_ITEM"
  | "BILL_DISCOUNT_PERCENT" | "BILL_DISCOUNT_AMOUNT";

export interface OperationPolicyIntent {
  operationId: PosOperationId;
  metricValue: string;
  discountMetricValue?: string;
  currencyCode?: string;
  lineKey?: string;
  requestedAmount?: string;
  basisAmount?: string;
  sourceType?: string;
  sourceRefId?: string;
  cartFingerprint: string;
}

export type CentralApprovalCapability =
  | { state: "READY" }
  | { state: "UNAVAILABLE" | "REAUTH_REQUIRED"; code: "IDENTITY_REJECTED" | "FORBIDDEN" | "TIMEOUT" | "UNAVAILABLE" | "INVALID_RESPONSE" };

export interface OperationPolicyPreflight {
  operationId: PosOperationId;
  fingerprint: string;
  status: "unconfigured" | "resolved" | "invalid";
  outcome: "ALLOW" | "WARN" | "VERIFY" | "APPROVAL" | "BLOCK";
  allowed: boolean;
  reasonCode: string | null;
  policyCode: string | null;
  policyVersion: number | null;
  policyChecksum: string | null;
  bindingId: string | null;
  ruleId: string | null;
  message: string | null;
  expiresInSeconds: number;
  approvalChannels: Array<"LOCAL_CREDENTIAL" | "CENTRAL_REQUEST">;
}

export interface OperationPolicyProof {
  operationId: PosOperationId;
  lineKey?: string;
  fingerprint: string;
  approvalId?: string;
  expiresAt?: string;
}

export interface OperationPolicyCentralResult {
  ok: boolean;
  code: string;
  terminal: boolean;
  retryable: boolean;
  requestId: string | null;
  status: string | null;
  deepLink: string | null;
  expiresAt: string | null;
  approvedAt: string | null;
  consumedAt?: string | null;
  blockedReason?: string | null;
}
