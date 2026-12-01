import type { CartLineSerialReservation, CashCouponPaymentData, CreditCardPaymentData, PromptPayPaymentData, SalePriceSnapshot, ShiftSurveyCheck } from "../../types/models";
import type { GatewayErrorDetails } from "../../features/sale-policy/salePolicyTypes";

export type {
  SaleLineValidationResult,
  SalePolicyCheckpoint,
  SalePolicyEvaluationResult,
  SalePolicyRequirement,
} from "../../features/sale-policy/salePolicyTypes";
export type {
  OperationPolicyIntent,
  OperationPolicyPreflight,
  OperationPolicyProof,
  PosOperationId,
} from "../../features/work-policy/operationPolicyTypes";

export interface GatewayApiMeta {
  requestId: string;
  timestamp: string;
}

export interface GatewayApiSuccess<T> {
  ok: true;
  data: T;
  meta: GatewayApiMeta;
}

export interface GatewayApiFailure {
  ok: false;
  error: {
    code: string;
    message: string;
    retryable?: boolean;
    correlationId?: string;
    details?: GatewayErrorDetails;
  };
  meta: GatewayApiMeta;
}

export type GatewayApiResponse<T> = GatewayApiSuccess<T> | GatewayApiFailure;

export interface GatewayAuthSessionResult {
  cashier: { id: string; name: string; role: string; avatar: string | null; loginType?: "pos" | "demo" };
  roles: string[];
  canCashIn: boolean;
  canCashOut: boolean;
  agencyCode: string;
  agencyName?: string;
  companyCode: string;
  companyName?: string;
  branchId: string;
  branchName: string;
  terminalCode: string;
  locked: boolean;
}

export interface GatewayLoginResult extends GatewayAuthSessionResult {
  sessionToken: string;
}

export interface GatewayCashierVerifyResult {
  cashier: { id: string; name: string; role: string; avatar: string | null };
}

export interface GatewayCashierDto {
  id: string;
  name: string;
  role: string;
  avatar: string | null;
  loginType: "pos" | "demo";
  isDemo?: boolean;
  demoPin?: string;
}

export type GatewayLoginCredentialType = "1" | "2" | "3";

export interface GatewayLoginMethodDto {
  type: GatewayLoginCredentialType;
  label: "Password" | "PIN" | "RFID";
  requiresUserSelection: boolean;
  isDefault: boolean;
}

export interface GatewayLoginOptionsDto {
  appCode: string;
  source: "TCNMAppModule" | "fallback";
  methods: GatewayLoginMethodDto[];
}

export interface GatewaySalePolicyApproverDto {
  id: string;
  name: string;
  credentialTypes: Array<"PIN" | "PASSWORD">;
}

export interface GatewayProductDto {
  productAgnCode?: string | null;
  code: string;
  productCode?: string | null;
  salePolicyCount?: number;
  variantKey?: string | null;
  name: string;
  barcode: string | null;
  price: number;
  unit: string | null;
  unitCode?: string | null;
  unitFactor?: number | null;
  categoryCode: string | null;
  touchGroupCode?: string | null;
  touchGroupName?: string | null;
  image: string | null;
  imageColorCode?: string | null;
  stock: number | null;
  colorCode?: string | null;
  colorName?: string | null;
  sizeCode?: string | null;
  sizeName?: string | null;
  fashionRefCode?: string | null;
  priceType?: "FIX" | "EDI" | "SCL" | "WGT" | null;
  saleType?: string | null;
  allowDiscount?: boolean | null;
  vatType?: string | null;
  vatCode?: string | null;
  vatRate?: number | null;
  setOrSerialType?: string | null;
  stockControlled?: boolean | null;
  isSerialTracked?: boolean | null;
  salePrepType?: string | null;
  scanProfile?: string | null;
  salePrepFlags?: Record<string, boolean> | string | null;
}

export interface GatewayScaleDeviceDto {
  code: string;
  name: string;
  hardwareCode?: string | null;
  hardwareTypeCode?: string | null;
  hardwareTypeKey?: string | null;
  connType?: string | null;
  connRef?: string | null;
  comPort?: string | null;
  tcpHost?: string | null;
  tcpPort?: number | null;
  supportsCom?: boolean;
  supportsTcp?: boolean;
  timeoutMs?: number | null;
  custom?: string | null;
}
export interface GatewayProductScanDecisionDto {
  allowed: boolean;
  action: "ADD" | "ENTER_PRICE" | "ENTER_WEIGHT" | "BLOCK";
  reasonCode: string | null;
  message: string;
  product: GatewayProductDto | null;
  priceType: "FIX" | "EDI" | "SCL" | "WGT" | null;
  priceSource: "PRICE_MASTER" | "MANUAL_OVERRIDE" | "SCALE_BARCODE" | "WEIGHT_INPUT" | null;
  quantity: number;
  weight: number | null;
  unitPrice: number | null;
  totalAmount: number | null;
  scaleDevice: GatewayScaleDeviceDto | null;
  pricing?: SalePriceSnapshot | null;
  candidates?: GatewayProductDto[];
}
export interface GatewayProductPageDto {
  items: GatewayProductDto[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

export interface GatewayProductCatalogValidationDto {
  foundCodes: string[];
  missingCodes: string[];
}

export interface GatewayProductTouchGroupDto {
  code: string;
  name: string;
  count: number;
}

export interface GatewayProductTouchGroupSummaryDto {
  total: number;
  touchTotal: number;
  groups: GatewayProductTouchGroupDto[];
}

export interface GatewayCheckPriceProductDto {
  productCode: string;
  barcode: string | null;
  name: string;
  unitCode: string | null;
  unitName: string | null;
  unitFactor: number;
  stockQty: number | null;
  categoryCode: string | null;
  categoryName: string | null;
  setOrSerialType: string | null;
  stockControlled: boolean;
  isSerialTracked: boolean;
}

export interface GatewayCheckPriceRowDto {
  barcode: string | null;
  unitCode: string | null;
  unitName: string | null;
  unitFactor: number;
  startDate: string | null;
  stopDate: string | null;
  startTime: string | null;
  stopTime: string | null;
  adjustTypeCode: string | null;
  adjustTypeName: string;
  price: number;
  priceGroupCode: string | null;
  priceGroupName: string | null;
  documentNo: string | null;
  activeNow: boolean;
}

export interface GatewayCheckPromotionRowDto {
  documentNo: string | null;
  name: string | null;
  startDate: string | null;
  stopDate: string | null;
}

export interface GatewayCheckStockRowDto {
  warehouseCode: string | null;
  warehouseName: string | null;
  qty: number;
}

export interface GatewayCheckSerialAvailabilityRowDto {
  serialCode: string;
  warehouseCode: string | null;
  bookingStatus: string;
  saleStatus: string;
  documentNo: string | null;
  checkedAt: string | null;
}

export interface GatewayCheckSerialAvailabilityDto {
  status: "ready" | "warning";
  productCode: string;
  warehouseCode: string | null;
  availableCount: number;
  reasonCode: string | null;
  warning: string | null;
  items: GatewayCheckSerialAvailabilityRowDto[];
}

export interface GatewayCheckPriceResultDto {
  source: "online" | "local";
  found: boolean;
  warning: string | null;
  product: GatewayCheckPriceProductDto | null;
  prices: GatewayCheckPriceRowDto[];
  promotions: GatewayCheckPromotionRowDto[];
  stocks: GatewayCheckStockRowDto[];
  serialAvailability: GatewayCheckSerialAvailabilityDto | null;
}

export interface GatewaySerialAvailableItemDto {
  agencyCode: string;
  productCode: string;
  serialCode: string;
  lotNo: string | null;
  batchNo?: string | null;
  branchCode: string;
  warehouseCode: string;
  bookingStatus: string;
  saleStatus: string;
  documentNo: string | null;
  checkedAt: string;
}

export interface GatewaySerialOperationItemDto {
  serialCode: string;
  status: string;
  reasonCode: string;
}

export interface GatewaySerialAvailableResultDto {
  ok: boolean;
  code: string;
  description: string;
  reasonCode: string;
  items: GatewaySerialAvailableItemDto[];
}

export interface GatewaySerialOperationResultDto {
  ok: boolean;
  code: string;
  description: string;
  reasonCode: string;
  items: GatewaySerialOperationItemDto[];
}
export interface GatewayCatalogPrepareResult {
  productCount: number;
  priceCount: number;
  businessDate: string;
  skipped: boolean;
  reason?: string;
}

export interface GatewaySyncTaskResult {
  table: string;
  name: string | null;
  ok: boolean;
  rtCode?: string;
  message?: string;
  skipped?: boolean;
  skippedProcessor?: boolean;
  downloadedCount?: number | null;
}

export interface GatewaySyncDownloadReport {
  startedAt: string;
  finishedAt: string;
  metadataRefreshed: boolean;
  tasksTotal: number;
  success: number;
  failed: number;
  results: GatewaySyncTaskResult[];
  preparedCatalog?: GatewayCatalogPrepareResult;
}

export interface GatewayCatalogRefreshResult {
  refreshedAt: string;
  businessDate: string;
  synced: boolean;
  tables: string[];
  downloadReport: GatewaySyncDownloadReport | null;
  preparedCatalog: GatewayCatalogPrepareResult;
  imageCache?: {
    total: number;
    cached: number;
    skipped: number;
    failed: number;
  };
}

export interface GatewaySaleBeginResult {
  docNo: string;
  bchCode: string;
  agnCode: string;
  posCode: string;
  shiftCode: string;
}

export interface GatewaySaleCommitResult {
  docNo: string;
  date: string;
  subTotal: number;
  taxRate: number;
  tax: number;
  discount: number;
  total: number;
  change: number;
  status: string;
  receiptUrl: string;
  taxCreditNote?: { status: "issued" | "existing" | "not-applicable" | "failed"; docNo?: string };
  pointRedemption?: { status: 'redeemed' | 'reversed' | 'needs_reconciliation'; points: number };
  cashDrawerCheck?: ShiftSurveyCheck;
  crmPoint?: {
    status: "earned" | "reversed" | "skipped" | "failed";
    operation: "earn" | "void-earn";
    eligibleAmount: number;
    earnedPoints?: number;
    reversedPoints?: number;
    currentPoints?: number | null;
    message?: string;
  };
}

export interface GatewayReturnableLine {
  line: number;
  productCode: string;
  productName: string;
  barcode: string | null;
  unitCode: string | null;
  qty: number;
  qtyLeft: number;
  qtyRefunded: number;
  price: number;
  discount: number;
  lineAdjustment: number;
  amount: number;
  promotionGroupIds: string[];
  serialNumbers: string[];
  serialLots: Record<string, string>;
}

export interface GatewayReturnOptionPolicy {
  option: 1 | 2 | 3 | 4;
  label: string;
  mode: "full-bill-once" | "selected-once" | "multi-qty-left" | "multi-no-validation";
  requireReason: boolean;
  forceFullBill: boolean;
  allowPartial: boolean;
  enforceQtyLeft: boolean;
  updatesOriginalQty: boolean;
}

export interface GatewayReturnCandidate {
  docNo: string;
  date: string | null;
  cashierId: string | null;
  branchCode: string;
  posCode: string | null;
  total: number;
  qtyLeft: number;
  lineCount: number;
  source: "tmp" | "permanent" | "api";
  returnOption: GatewayReturnOptionPolicy;
}

export interface GatewayReturnableBillResult {
  refDocNo: string;
  source: "tmp" | "permanent" | "api";
  date: string | null;
  total: number;
  returnOption: GatewayReturnOptionPolicy;
  lines: GatewayReturnableLine[];
}

export interface GatewayReturnBeginResult {
  docNo: string;
  refDocNo: string;
  bchCode: string;
  agnCode: string;
  posCode: string;
  shiftCode: string;
  total: number;
  returnOption: GatewayReturnOptionPolicy;
  lines: GatewayReturnableLine[];
}

export type GatewayReturnEdcVoidState =
  | "NONE"
  | "VOID_PENDING"
  | "VOID_FAILED"
  | "VOID_UNCERTAIN"
  | "VOID_SUCCEEDED_COMMIT_PENDING"
  | "COMPLETED";

export interface GatewayReturnEdcVoidCandidate {
  sourceDocNo: string;
  sourceRcSeqNo: number;
  receiveCode: string;
  receiveName: string;
  formatCode: string;
  amount: number;
  maskedCardRef: string;
  maskedTrace: string;
  bankCode: string | null;
  bankName: string | null;
  hardwareCode: string;
  edcName: string;
  referenceDate: string | null;
  eligible: boolean;
  blockingReason: string | null;
  suggestedCashPayment?: { method: "CASH"; rcvCode?: string; rcvName?: string; amount: number; received?: number } | null;
}

export interface GatewayReturnEdcVoidCandidatesResult {
  returnDocNo: string;
  returnTotal: number;
  candidates: GatewayReturnEdcVoidCandidate[];
  manualFallbackAllowed?: boolean;
}

export interface GatewayReturnEdcVoidStatus {
  state: GatewayReturnEdcVoidState;
  returnDocNo: string;
  sourceDocNo: string | null;
  sourceRcSeqNo: number | null;
  amount: number | null;
  maskedTrace: string | null;
  canRetryCommit: boolean;
  errorCode: string | null;
  errorMessage: string | null;
  otherRefundConfirmationRequired?: boolean;
  otherRefundAmount?: number;
  processedCount?: number;
  totalCount?: number;
  sourceRcSeqNos?: number[];
}

export interface GatewayReturnEdcVoidCompleteResult extends GatewayReturnEdcVoidStatus {
  receipt?: GatewaySaleReceiptResult;
  taxCreditNote?: GatewaySaleCommitResult["taxCreditNote"];
}

export type GatewayReferReturnCandidate = GatewayReturnCandidate;
export type GatewayReferReturnBillResult = GatewayReturnableBillResult;
export type GatewayReferReturnBeginResult = GatewayReturnBeginResult;

export interface GatewayBranchDto {
  code: string;
  name: string;
  terminal: string | null;
  address: string | null;
  taxRate: number;
  currency: string;
}

export interface GatewaySaleReceiptResult {
  docNo: string;
  ejHtml?: { original: string; copy: string };
  printCount?: number;
  promotions?: Array<{ docNo: string; name: string; discount: number }>;
  docType?: number;
  refDocNo?: string | null;
  depositRefDocNo?: string | null;
  depositAppliedNet?: number;
  depositAppliedAmount?: number;
  remark?: string | null;
  date: string;
  cashier: { id: string; name: string | null };
  salesperson?: { id: string; name: string | null };
  branch: GatewayBranchDto | null;
  repack?: Array<{
    groupSeq: number;
    productCode: string;
    discountAmount: string;
    reasonCode: string;
    policyCode: string;
    policyVersion: number;
    resolverVersion: number;
    inputHash: string;
    composition: Array<{
      unitCode: string;
      factor: string;
      quantity: string;
      unitPrice: string;
      amount: string;
    }>;
  }>;
  lines: Array<{
    line: number;
    productCode: string;
    productName: string;
    shortProductName?: string | null;
    otherProductName?: string | null;
    unit?: string | null;
    unitCode?: string | null;
    unitFactor?: number;
    vatRate?: number;
    qty: number;
    price: number;
    discount: number;
    amount: number;
    unitName?: string | null;
    netAfterHeaderDiscount?: number | null;
    vatable?: number | null;
    vat?: number | null;
    netAmount?: number;
    barcode: string | null;
    note?: string | null;
    voided?: boolean;
    isFreeItem?: boolean;
    setOrSerialType?: string | null;
    stockControlled?: boolean;
    isSerialTracked?: boolean;
    serialNumbers?: string[];
    serialBatchIds?: Record<string, string>;
  }>;
  payments: Array<{
    rcvCode?: string | null;
    fmtCode?: string | null;
    method: string;
    amount: number;
    received: number;
    change: number;
    rateCode?: string | null;
    rateFactor?: number | null;
    leftAmount?: number | null;
    changeRateCode?: string | null;
    changeRateFactor?: number | null;
    changeRateAmount?: number | null;
    changeRounding?: number | null;
    refNo: string | null;
    card?: CreditCardPaymentData | null;
    promptPay?: PromptPayPaymentData | null;
    cashCoupon?: CashCouponPaymentData | null;
    status: string;
  }>;
  customer?: {
    code: string | null;
    name: string | null;
    phone: string | null;
    cardId: string | null;
    email: string | null;
    pointsPending?: boolean;
    points?: {
      previous: number;
      used: number;
      earned: number;
      promotion: number;
      balance: number;
    };
  } | null;
  subTotal: number;
  taxRate: number;
  tax: number;
  discount: number;
  total: number;
  status: string;
  format?: GatewayReceiptFormat;
}

export interface GatewayReceiptFormat {
  agencyCode: string | null;
  merchantName?: string;
  branchCode: string | null;
  posCode: string | null;
  slipMessageCode: string | null;
  logoUrl: string | null;
  footerImages?: string[];
  sumItemsOnPrint?: boolean;
  productNameMode?: 0 | 1 | 2 | 3;
  productNameWrap?: boolean;
  messages: {
    header: string[];
    footer: string[];
  };
  sections: GatewayReceiptFormatSection[];
  slipProfile?: {
    code: string;
    owner: string;
    paperWidthMm: 58 | 80;
    templateJson: string;
  } | { code: string; unavailable: true };
}

export interface GatewayReceiptFormatSection {
  seq: number;
  code: string;
  name: string;
  fields: GatewayReceiptFormatField[];
}

export interface GatewayReceiptFormatField {
  subCode: string;
  line: number;
  seq: number;
  name: string;
}

export interface GatewayRecentOrderDto {
  docNo: string;
  date: string;
  cashierId: string;
  cashierName: string | null;
  total: number;
  status: "completed" | "draft" | string;
}
