export type SalePolicyCheckpoint =
  | "SCAN"
  | "CART_MUTATION"
  | "PRE_PROMOTION"
  | "PRE_PAYMENT"
  | "COMMIT";

export interface SalePolicyAgeVerification {
  policyId: string;
  policyVersion: number;
  minimumAge: number;
  verifiedAt: string;
  verifiedBy: string;
  method: "ID_CARD";
}

export interface SalePolicyContext {
  companyCode?: string;
  branchCode?: string;
  posCode?: string;
  channelCode?: string;
  businessDate?: string;
  saleDateTime?: string;
  offline?: boolean;
  customerCode?: string;
  ageVerifications?: SalePolicyAgeVerification[];
  approvalIds?: string[];
}

export interface SalePolicyRequirement {
  policyId: string;
  policyVersion: number;
  ruleId: string;
  decision: "BLOCK" | "WARN" | "REQUIRE_ID" | "REQUIRE_APPROVAL";
  reasonCode: string;
  messageKey: string;
  requiredPermission?: string;
  messageParams: {
    productGroupName: string;
    limit: string;
    requested: string;
    exceededBy: string;
    unitName: string;
    minimumAge?: string;
    policyMessage?: string;
    allowedScheduleText?: string;
    allowedScheduleRows?: Array<{
      type: string;
      dayOfWeek: string;
      dateFrom: string | null;
      dateTo: string | null;
      timeFrom: string;
      timeTo: string;
      allowState: string;
    }>;
    priorUsage?: string;
    cartQuantity?: string;
    projectedUsage?: string;
    periodLabel?: string;
    subjectType?: "CUSTOMER" | "MEMBER";
  };
  matchedLineIds: string[];
  measuredValue: string;
  limitValue: string;
  exceededValue: string;
  baseUnitCode: string;
}

export interface SalePolicyEvaluationResult {
  evaluationId: string;
  checkpoint: SalePolicyCheckpoint;
  cartFingerprint: string;
  snapshotVersion: string;
  decision: "PASS" | "WARN" | "BLOCK" | "REQUIRE_ID" | "REQUIRE_APPROVAL";
  allowed: boolean;
  requirements: SalePolicyRequirement[];
}

export interface SaleLineValidationResult {
  valid: boolean;
  lineCount: number;
  evaluation: SalePolicyEvaluationResult;
  timings?: {
    setupMs: number;
    resolveLinesMs: number;
    policyInputMs: number;
    policyEvaluateMs: number;
  };
}

export interface SalePolicyCommitProof {
  evaluationId: string;
  cartFingerprint: string;
  snapshotVersion: string;
  ageVerifications?: SalePolicyAgeVerification[];
  approvalIds?: string[];
  warningAcknowledgements?: SalePolicyWarningAcknowledgement[];
}

export interface SalePolicyWarningAcknowledgement {
  policyId: string;
  policyVersion: number;
  acknowledgedAt: string;
  acknowledgedBy: string;
}

export interface SalePolicyApprovalReference {
  approvalId: string;
  cartFingerprint: string;
  expiresAt: string;
}

export interface SalePolicyApprovalResult {
  approvalId: string;
  expiresAt: string;
  mode: "USER_PIN" | "USER_PASSWORD";
}

export type SalePolicyApprovalCredentialType = "PIN" | "PASSWORD";

export interface GatewayErrorDetails {
  evaluation?: SalePolicyEvaluationResult;
  [key: string]: unknown;
}

export interface GatewayRequestError extends Error {
  status?: number;
  code?: string;
  retryable?: boolean;
  correlationId?: string;
  details?: GatewayErrorDetails;
}
