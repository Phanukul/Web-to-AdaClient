export type AppMode = "retail" | "wholesale";
export type DeviceState = "ok" | "warn" | "offline";
export type PaymentMethod = "cash" | "card" | "qr" | "credit" | "clear_debt" | "split";
export type PaymentPhase = "idle" | "pending" | "confirmed" | "timeout";
export type PaymentFormatCode = "001" | "002" | "004" | "013" | "022" | string;
export type PaymentPattern = "cash" | "card" | "cash-coupon" | "reference" | "points" | "credit";
export type WholesaleStage = "quote" | "sales-order" | "deposit" | "picking-list" | "invoice" | "billing" | "receipt";
export type ProductSalePrepType = string;
export type ProductPriceType = "FIX" | "EDI" | "SCL" | "WGT";
export type ProductPriceSource = "PRICE_MASTER" | "MANUAL_OVERRIDE" | "SCALE_BARCODE" | "WEIGHT_INPUT";
export type PriceSourceLayer = "EXPLICIT_PRICE_LIST" | "CUSTOMER_OVERLAY" | "CHANNEL_STANDARD" | "STANDARD" | "PRODUCT_INITIAL" | "BRANCH" | "SHOP" | "ZONE" | "COMPANY";
export type SalePriceRowType = "PRICE_OFF" | "STEP_PRICE" | "BASE_PRICE";

export interface PriceResolutionTraceEntry {
  layer: PriceSourceLayer | "CALENDAR";
  priceListCode: string | null;
  outcome: "NO_PRICE" | "RESOLVED" | "CALENDAR_TARGET_NO_PRICE" | "CALENDAR_APPLIED";
  priceType?: SalePriceRowType | null;
  documentNo?: string | null;
  ruleCode?: string | null;
}

export interface SalePriceSnapshot {
  status: "RESOLVED";
  priceMethod: ProductPriceType;
  priceSource: "PRICE_LIST" | "PRODUCT_INITIAL" | "EDITABLE_INPUT" | "SCALE_BARCODE";
  baseUnitPrice?: number | null;
  finalUnitPrice: number;
  finalPriceListCode: string | null;
  salePriceType?: string | null;
  salesChannelCode?: string | null;
  assignmentType?: "CUSTOMER_SPECIAL" | "STANDARD" | null;
  assignmentSequence?: number | null;
  assignmentCustomerCode?: string | null;
  sourceLayer: PriceSourceLayer | null;
  priceType: SalePriceRowType | null;
  priceDocumentType?: string | null;
  priceDocumentNo: string | null;
  priceSourceSequence?: number | null;
  pricePublishSequence?: number | null;
  vatInOrEx?: string | null;
  autoDiscountRaw?: string | null;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  calendarApplied: boolean;
  calendarRuleCode: string | null;
  resolutionTrace: PriceResolutionTraceEntry[];
}

export interface SalePriceContext {
  salesChannelCode: string;
  saleTypeCode?: string;
  explicitPriceListCode?: string;
  customerCode?: string;
  branchCode?: string;
  merchantCode?: string;
  shopCode?: string;
  zoneCode?: string;
  companyCode?: string;
  agencyCode?: string;
  posCode?: string;
  saleDateTime: string;
  timezone: string;
}

export interface AuthSession {
  cashierId: string;
  cashierName: string;
  role: string;
  roles?: string[];
  loginType?: "pos" | "demo";
  canCashIn?: boolean;
  canCashOut?: boolean;
  agencyCode?: string;
  agencyName?: string;
  companyCode?: string;
  companyName?: string;
  branchName: string;
  branchId?: string;
  merchantCode?: string;
  shopCode?: string;
  zoneCode?: string;
  terminalCode: string;
  locked?: boolean;
}
export interface BillCashier {
  id: string;
  name: string;
  role?: string;
}

export interface ShiftPrecheck {
  code: string;
  label: string;
  status: DeviceState;
  detail: string;
  actionLabel?: string;
}

export interface ShiftSession {
  shiftCode: string;
  openingCash: number;
  openedAt: string;
  businessDate: string;
  branchId?: string;
  branchName?: string;
  terminalId?: string;
  channelCode?: string;
  channelName?: string;
}

export interface ShiftCrossDayPolicy {
  isCrossDay: boolean;
  mode: "force-close" | "warn";
  configuredValue: "1" | "2";
  businessDate: string;
  todayBusinessDate: string;
  saleBlocked: boolean;
  message: string | null;
}
export interface SalesChannelOption {
  channelCode: string;
  channelName: string;
  appCode: string;
  channelGroup: string | null;
  sequence: number;
  agencyCode: string;
  priceLevelCode: string | null;
  warehouseCode: string | null;
}

export interface ConfigSpcOption {
  sysCode: string;
  sysApp: string;
  sysKey: string;
  sysSeq: string;
  agencyCode: string;
  dataType: string | null;
  userValue: string | null;
}

export interface ShiftEventDefinition {
  eventCode: string;
  langId: number;
  eventName: string;
  functionRef: string;
  active: boolean;
}

export interface ShiftReasonOption {
  reasonCode: string;
  reasonGroupCode: string;
  reasonName: string;
  reasonRemark: string | null;
  agencyCode: string;
}

export interface ShiftEventRecord {
  branchId: string;
  terminalId: string;
  shiftId: string;
  sequenceNo: number;
  occurredAt: string;
  eventCode: string;
  qty: number;
  amount: number;
  reasonCode: string | null;
  approverCode: string | null;
  remark: string | null;
  agencyCode: string;
}

export interface ShiftCashEventSummary {
  count: number;
  totalAmount: number;
}

export interface CashInMeta {
  event: ShiftEventDefinition;
  functionGroupCode: string;
  functionCode: string;
  functionName: string;
  requireOpenShift: boolean;
  requireReason: boolean;
  requireRemark: boolean;
  authorizationMode: "assume-allowed" | "approval-when-no-permission";
  reasons: ShiftReasonOption[];
  latestEvents: ShiftEventRecord[];
  eventTotal: number;
}

export interface ShiftCashBalanceSummary {
  cashInTotal: number;
  cashSalesTotal: number;
  cashOutTotal: number;
  availableCash: number;
}

export type CloseShiftSeverity = "blocker" | "warning";

export interface CloseShiftRisk {
  code: string;
  label: string;
  detail: string;
  severity: CloseShiftSeverity;
  forceAllowed: boolean;
}

export interface CloseShiftCashDenomination {
  rateCode?: string;
  banknoteCode: string;
  name: string;
  rateAmount: number;
  exchangeRate: number;
  qty: number;
  amount: number;
}

export interface CloseShiftPaymentSummary {
  rcvCode: string;
  rcvName: string;
  fmtCode: string;
  mode: "1" | "2";
  editable: boolean;
  systemAmount: number;
  userAmount: number;
  variance: number;
}

export interface CloseShiftSummary {
  shift: {
    shiftId: string;
    shiftCode: string;
    businessDate: string;
    branchId: string;
    branchName: string;
    terminalId: string;
    posRegistrationNo?: string | null;
    cashierId: string;
    openedAt: string | null;
  };
  sales: {
    grossSales: number;
    billCount: number;
    itemCount: number;
    voidCount: number;
    refundCount: number;
    saleAmount: number;
    saleBillCount: number;
    returnAmount: number;
    returnBillCount: number;
    receiptAmount?: number;
    receiptBillCount?: number;
    depositReturnAmount?: number;
    depositReturnBillCount?: number;
    roundingAmount: number;
    saleDocFrom: string | null;
    saleDocTo: string | null;
    returnDocFrom: string | null;
    returnDocTo: string | null;
    receiptDocFrom?: string | null;
    receiptDocTo?: string | null;
    depositReturnDocFrom?: string | null;
    depositReturnDocTo?: string | null;
  };
  cash: {
    openingFloat: number;
    cashInTotal: number;
    cashInCount?: number | null;
    cashSalesTotal: number;
    cashOutTotal: number;
    cashOutCount?: number | null;
    expectedCash: number;
    cashCount: number | null;
    variance: number | null;
    denominations: CloseShiftCashDenomination[];
  };
  payments: CloseShiftPaymentSummary[];
  reportDetails?: {
    companyName: string;
    paymentBreakdown: Array<{
      rcvCode: string;
      rcvName: string;
      saleAmount: number;
      returnAmount: number;
      netAmount: number;
    }> | null;
    currencies: Array<{ code: string; name: string; amount: number }>;
    controlledProducts: Array<{ code: string; name: string; qty: number; amount: number }>;
  };
  printOptions?: {
    shiftRcv: boolean;
    shiftBnk: boolean;
    shiftSum: boolean;
  };
  operations: {
    pendingSync: number;
    blockedSync: number;
    paymentRecoveryCount: number;
    activeCartLines: number;
    heldBillCount?: number;
    printerState: string;
    drawerState: string;
  };
  crossDay: ShiftCrossDayPolicy;
  policy: {
    canClose: boolean;
    requiresApproval: boolean;
    blockers: CloseShiftRisk[];
    warnings: CloseShiftRisk[];
  };
}

export interface CloseShiftPreflight {
  shift: CloseShiftSummary["shift"];
  operations: CloseShiftSummary["operations"];
  crossDay: ShiftCrossDayPolicy;
  policy: CloseShiftSummary["policy"];
  canSkipCashCount: boolean;
}

export interface CloseShiftAuthorization {
  authorizationId: string;
  cashierId: string;
  expiresAt: string;
}

export interface CloseShiftAttempt {
  attemptId: string;
  state: "revealed" | "invalidated" | "closed";
  createdAt: string;
  requiresReason: boolean;
  requiresApprover: boolean;
  summary: CloseShiftSummary;
}

export interface CloseShiftResult {
  closed: boolean;
  shift: unknown;
  summary: CloseShiftSummary;
  blockers: CloseShiftRisk[];
  warnings: CloseShiftRisk[];
  syncQueueId?: string;
  attemptId?: string;
}

export interface CurrentSalesReport {
  reportNo: string;
  isClosedShift: boolean;
  sampledAt: string;
  company: {
    companyCode: string;
    companyName: string;
    branchCode: string;
    branchName: string;
    terminalCode: string;
    cashierCode: string;
  };
  shift: CloseShiftSummary["shift"];
  activity: {
    drawerOpenWithoutSaleCount: number | null;
    voidBillCount: number;
    heldBillCount: number;
    cashInCount: number;
    cashInAmount: number;
    cashOutCount: number;
    cashOutAmount: number;
    saleBillCount: number;
    saleAmount: number;
    returnBillCount: number;
    returnAmount: number;
    receiptBillCount: number | null;
    receiptAmount: number | null;
    depositReturnBillCount: number | null;
    depositReturnAmount: number | null;
    roundingAmount: number;
  };
  totals: {
    netSales: number;
    paymentTotal: number;
    cashSalesTotal: number;
    expectedDrawerCash: number;
  };
  payments: Array<{ code: string; name: string; formatCode: string; amount: number }>;
  currencies: Array<{ code: string; name: string; amount: number }>;
  documents: {
    saleFrom: string | null;
    saleTo: string | null;
    returnFrom: string | null;
    returnTo: string | null;
    receiptFrom: string | null;
    receiptTo: string | null;
    depositReturnFrom: string | null;
    depositReturnTo: string | null;
  };
  controlledProducts: Array<{ code: string; name: string; qty: number; amount: number }>;
}

export interface CashOutMeta {
  event: ShiftEventDefinition;
  functionGroupCode: string;
  functionCode: string;
  functionName: string;
  requireOpenShift: boolean;
  requireReason: boolean;
  requireRemark: boolean;
  authorizationMode: "assume-allowed" | "approval-when-no-permission";
  reasons: ShiftReasonOption[];
  latestEvents: ShiftEventRecord[];
  cashBalance: ShiftCashBalanceSummary;
}

export interface ShiftSurveyCheck {
  checked: boolean;
  checkedAt: string;
  shift: {
    shiftId: string;
    shiftCode: string;
    businessDate: string;
    branchId: string;
    branchName: string;
    terminalId: string;
    cashierId: string;
    openedAt: string | null;
  };
  cash: {
    openingFloat: number;
    cashInTotal: number;
    cashSalesTotal: number;
    cashChangeTotal?: number;
    cashRefundTotal: number;
    cashOutTotal: number;
    reversalTotal?: number;
    expectedDrawerCash: number;
  };
  formula: string;
  limit: {
    configured: boolean;
    limitCode: string;
    status: "normal" | "warning" | "blocked" | "not-configured" | "ok" | "notice" | "ack-required" | "invalid" | "stale";
    side: "min" | "max" | null;
    limitAmount: number | null;
    varianceFromLimit: number | null;
    message: string | null;
    config: unknown | null;
  };
  workPolicy?: {
    configured: boolean;
    status: "unconfigured" | "ok" | "notice" | "ack-required" | "blocked" | "invalid" | "stale";
    action: "NOTICE" | "ACK_REQUIRED" | "BLOCK_NEW_SALE" | null;
    reasonCode: string | null;
    message: string | null;
    balanceMinor: number;
    currencyCode: string;
    ruleId: string | null;
    threshold: string | null;
    acknowledged: boolean;
    policyCode: string | null;
    policyVersion: number | null;
    policyChecksum: string | null;
    fetchedAt: string | null;
  } | null;
}

export interface ShiftSurveySaveResult {
  check: ShiftSurveyCheck;
  saved: {
    sequenceNo: number;
    rows: number;
  };
}

export interface ProductSummary {
  productAgnCode?: string | null;
  sku: string;
  productCode?: string;
  salePolicyCount?: number;
  variantKey?: string;
  barcode: string;
  name: string;
  category: string;
  unit: string;
  unitCode?: string | null;
  unitFactor?: number;
  retailPrice: number;
  wholesalePrice: number;
  priceType?: ProductPriceType | null;
  saleType?: string | null;
  allowDiscount?: boolean;
  vatType?: string | null;
  vatCode?: string | null;
  vatRate?: number;
  stockOnHand: number | null;
  touchGroupCode?: string | null;
  touchGroupName?: string | null;
  favorite?: boolean;
  imageUrls?: string[];
  imageColorCode?: string | null;
  colorCode?: string | null;
  colorName?: string | null;
  sizeCode?: string | null;
  sizeName?: string | null;
  fashionRefCode?: string | null;
  setOrSerialType?: string | null;
  stockControlled?: boolean;
  isSerialTracked?: boolean;
  serialNumbers?: string[];
  salePrepType?: ProductSalePrepType | null;
  scanProfile?: string | null;
  salePrepFlags?: Record<string, boolean> | null;
  /** Promotion document that owns a selected free-gift line. */
  promotionGiftFor?: string;
}

export interface ScaleDeviceInfo {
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

export interface ScaleReadResult {
  connected: boolean;
  weight: number | null;
  source: "DEVICE" | "MANUAL";
  status?: "ONLINE" | "OFFLINE" | "ERROR";
  message: string;
  raw?: unknown;
}

export interface BasketSizeOption {
  code: string;
  name: string;
  weight: number;
}

export interface ProductScanDecision {
  allowed: boolean;
  action: "ADD" | "ENTER_PRICE" | "ENTER_WEIGHT" | "BLOCK";
  reasonCode: string | null;
  message: string;
  product: ProductSummary | null;
  priceType: ProductPriceType | null;
  priceSource: ProductPriceSource | null;
  quantity: number;
  weight: number | null;
  unitPrice: number | null;
  totalAmount: number | null;
  scaleDevice: ScaleDeviceInfo | null;
  pricing?: SalePriceSnapshot | null;
  candidates?: ProductSummary[];
  scannedSerial?: SerialAvailableItem;
}
export interface ProductPageSummary {
  products: ProductSummary[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

export interface ProductTouchGroupSummary {
  total: number;
  touchTotal: number;
  groups: Array<{
    code: string;
    name: string;
    count: number;
  }>;
}

export interface CartLineSerialReservation {
  billNo: string;
  status: "reserved" | "reconciliation-required";

  reasonCode: string | null;
  warehouseCode: string | null;
  reservedAt: string;
}

export interface SerialAvailableItem {
  agencyCode?: string;
  productCode: string;
  serialCode: string;
  lotNo: string | null;
  batchNo?: string | null;
  branchCode?: string;
  warehouseCode: string | null;
  bookingStatus: string;
  saleStatus: string;
  documentNo: string | null;
  checkedAt: string | null;
}

export interface SerialInputMetadata {
  lotNo?: string | null;
  batchNo?: string | null;
}

export interface SerialAvailabilityResult {
  ok: boolean;
  code: string;
  description: string;
  reasonCode: string;
  items: SerialAvailableItem[];
}

export interface SerialOperationItem {
  serialCode: string;
  status: string;
  reasonCode: string;
}

export interface SerialOperationResult {
  ok: boolean;
  code: string;
  description: string;
  reasonCode: string;
  items: SerialOperationItem[];
}
export interface CartLine {
  cartLineId?: string;
  saleLineNo?: number;
  sku: string;
  productCode?: string;
  variantKey?: string;
  barcode: string;
  name: string;
  shortProductName?: string | null;
  otherProductName?: string | null;
  unit: string;
  unitCode?: string | null;
  unitFactor: number;
  qty: number;
  unitPrice: number;
  /** Recorded net from a completed receipt line. */
  netAmount?: number;
  priceType?: ProductPriceType | null;
  priceSource?: ProductPriceSource | null;
  pricingSnapshot?: SalePriceSnapshot | null;
  saleType?: string | null;
  allowDiscount?: boolean;
  vatType?: string | null;
  vatCode?: string | null;
  vatRate?: number;
  weight?: number | null;
  weightSource?: "MANUAL" | "DEVICE" | null;
  priceOverrideReason?: string | null;
  priceConfirmedBy?: string | null;
  discount: number;
  /** Full line discount shown on the customer display for document entry. */
  documentLineDiscount?: number;
  adjustmentMethod?: "AMOUNT" | "PERCENT";
  adjustmentValue?: number;
  /** Per-unit item discount (positive) or charge (negative) shown in line-level UI. */
  lineAdjustment?: number;
  note?: string;
  userRefs?: CartLineUserRef[];
  activities?: CartLineActivity[];
  imageUrls?: string[];
  imageColorCode?: string | null;
  colorCode?: string | null;
  colorName?: string | null;
  sizeCode?: string | null;
  sizeName?: string | null;
  fashionRefCode?: string | null;
  setOrSerialType?: string | null;
  stockControlled?: boolean;
  isSerialTracked?: boolean;
  serialNumbers?: string[];
  serialBatchIds?: Record<string, string>;
  serialReservation?: CartLineSerialReservation;
  voided?: boolean;
  isFreeItem?: boolean;
  salePrepType?: ProductSalePrepType | null;
  scanProfile?: string | null;
  salePrepFlags?: Record<string, boolean> | null;
  /** Promotion document that owns a selected free-gift line. */
  promotionGiftFor?: string;
  /** Per-unit FR promotion reduction applied to a physically scanned gift. */
  promotionGiftDiscount?: number;
  /** Display-only per-unit allocation of a non-gift promotion. Its bill total is held by the promotion payload. */
  promotionLineDiscount?: number;
  /** Total line allocation from the Repack resolver. Authoritative evidence stays in the quote proof. */
  repackDiscount?: number;
  unitPriceBeforeRepack?: number;
  /** Promotion beforeDisc base: after Repack, before Promotion. */
  unitPriceBeforeDisc?: number;
  unitPriceAfterDisc?: number;
}

export type CartLineActivityType =
  | "discount-amount"
  | "surcharge-amount"
  | "price-override"
  | "discount-percent"
  | "surcharge-percent"
  | "free-item"
  | "item-note"
  | "serial-add"
  | "serial-remove";

export interface CartLineActivity {
  id: string;
  type: CartLineActivityType;
  label: string;
  reason: string;
  createdAt: string;
  beforeTotal: number;
  afterTotal: number;
  value?: number;
  percent?: number;
  note?: string;
}

export interface HeldBill {
  id: string;
  docNo?: string;
  customerLabel: string;
  createdAt: string;
  cashierName: string;
  note: string;
  mode: AppMode;
  lines: CartLine[];
}

export interface RecoveryIssue {
  id: string;
  topic: string;
  detail: string;
  status: "attention" | "retrying" | "resolved";
  amount: number;
  updatedAt: string;
}

export interface DeviceStatus {
  id: string;
  label: string;
  state: DeviceState;
  detail: string;
}

export interface SyncStatus {
  /** Whether counts were obtained from a successful status refresh. */
  available?: boolean;
  network: DeviceState;
  networkLabel: string;
  masterTaskCount: number;
  uploadPendingCount: number;
  uploadDueCount: number;
  uploadFailedCount: number;
  uploadTotalCount: number;
  uploadWorkerEnabled: boolean;
  uploadApiConfigured: boolean;
  lastSyncAt: string;
}

export interface PaymentState {
  phase: PaymentPhase;
  method: PaymentMethod;
  amountTendered: number;
}

export interface PaymentMethodConfig {
  rcvCode: string;
  name: string;
  imageUrl?: string | null;
  fmtCode: PaymentFormatCode;
  edcCode?: string | null;
  edcName?: string | null;
  edcBound?: boolean;
  payLast: "1" | "2";
  requireReason: boolean;
  allowCancel: boolean;
  allowDrawer: boolean;
  allowAccPoint: boolean;
  licenseStartFinish: string | null;
  enabled: boolean;
  disabledReason: string | null;
  method: PaymentMethod;
  pattern: PaymentPattern;
  sequence: number;
  shiftSummaryMode?: "1" | "2" | "3";
  configCount?: number;
  promptPayConfig?: PromptPayConfig | null;
  allowAllRates?: boolean;
  refRateCode?: string | null;
  hotkeyCallByName?: string | null;
  hotkeySelectSeq?: number | null;
}

export interface BanknoteShortcut {
  rateCode?: string;
  banknoteCode: string;
  name: string;
  imageUrl?: string | null;
  rateAmount: number;
  exchangeRate: number;
  amount: number;
  show: boolean;
}

export interface CurrencyRateOption {
  rateCode: string;
  isoCode?: string | null;
  rateName: string;
  shortName: string | null;
  sign: string | null;
  rateFactor: number;
  fraction: number;
  paymentRoundingType: string | null;
  changeRoundingType: string | null;
  changeType: string | null;
  changeCalculationType: string | null;
  local: boolean;
  enabled: boolean;
  allowChange: boolean;
  maxChangeAmount: number;
  rateUnits: number[];
}

export interface BankOption {
  bankCode: string;
  bankName: string;
  agencyCode?: string | null;
}

export interface PaymentRuntimeSettings {
  maxChangeLimit: number;
  stockCheckStatus: string;
}

export interface PaymentReasonOption {
  reasonCode: string;
  reasonName: string;
  remark?: string | null;
}

export interface CreditCardPaymentData {
  cardNumber: string;
  paymentStatus?: "SUCCESS" | "MANUAL";
  bankCode?: string;
  bankName?: string;
  cardTypeCode?: string;
  traceCode?: string;
  approvalCode?: string;
  edcHardwareCode?: string;
  reasonCode?: string | null;
  refDate?: string;
  offline?: boolean;
}

export interface PromptPayConfig {
  tag?: string;
  mode?: string;
  url?: string;
  xKey?: string;
  timeQuery?: number;
  timeout?: number;
  merchantId?: string;
  billerId?: string;
  prefix?: string;
  suffix?: string;
  merchantRef?: string;
  urlGenQr?: string;
  raw: Record<string, string>;
}

export interface PromptPayPaymentData {
  transId: string;
  refNo2?: string;
  traceCode?: string;
  approvalCode?: string;
  bankCode?: string;
  bankName?: string;
  edcHardwareCode?: string;
  refDate?: string;
  offline?: boolean;
  source?: "TAG29" | "TAG30" | "TAG31" | "EDC" | "MANUAL" | string;
  tag?: string;
  paymentStatus?: string;
  reasonCode?: string | null;
}

export interface CashCouponPaymentData {
  barcode: string;
  couponDocNo?: string;
  couponTypeCode?: string;
  seqNo?: number;
  name?: string;
  provider?: "LOCAL" | "WALLET" | "CRM" | string;
  faceValue?: number;
  appliedAmount?: number;
  refDate?: string;
  walletReference?: string;
  walletStatus?: 'checked' | 'paid';
}

export interface EdcTransactionData {
  tTransCode: string;
  tTransType: string;
  tTransValue: string;
  tTransKey?: string;
  tTransValueType?: string;
  nTransLenData?: number | null;
  tTransFixedValue?: string;
}

export interface EdcDeviceOption {
  hardwareCode: string;
  hardwareName: string;
  edcCode: string | null;
  edcName: string;
  sedCode: string | null;
  model: string | null;
  bankCode: string | null;
  connType: string | null;
  connRef: string | null;
  comPort: string | null;
  timeoutSeconds: number | null;
  useAck: boolean | null;
  offline: boolean;
  edcData: EdcTransactionData[];
  inquiryEdcData?: EdcTransactionData[];
  supportsInquiry?: boolean;
}

export interface CreditCardBinInfo {
  cardTypeCode: string | null;
  cardTypeName: string | null;
  bankCode: string | null;
  bankName: string | null;
  cardNumberFormat: string | null;
}

export interface EdcPaymentCommandResult {
  action?: string;
  requestId?: string;
  success?: boolean;
  message?: string;
  data?: unknown;
}

export interface PromptPayQueryCommandResult {
  action?: string;
  requestId?: string;
  success?: boolean;
  message?: string;
  data?: {
    paymentStatus?: string | null;
    respCode?: string | null;
    respDesc?: string | null;
    adaTransId?: string | null;
    transId?: string | null;
    sendingBank?: string | null;
    receivingBank?: string | null;
    bankSlipNo?: string | null;
    refNo2?: string | null;
  } | null;
}

export interface PromptPayQrCommandResult {
  action?: string;
  requestId?: string;
  success?: boolean;
  message?: string;
  data?: {
    qrPayload?: string | null;
    qrImageDataUrl?: string | null;
    imageMime?: string | null;
    tag?: string | null;
    mode?: string | null;
    qrSource?: string | null;
  } | null;
}

export interface PaymentTenderInput {
  method: PaymentMethod;
  rcvCode?: string;
  rcvName?: string;
  reasonCode?: string;
  amount: number;
  received?: number;
  rateCode?: string;
  rateFactor?: number;
  leftAmount?: number;
  changeRateCode?: string;
  changeRateFactor?: number;
  changeRateAmount?: number;
  changeLocalAmount?: number;
  changeRounding?: number;
  refNo?: string;
  payoutTransfer?: { bankCode: string; referenceDate: string };
  card?: CreditCardPaymentData;
  promptPay?: PromptPayPaymentData;
  cashCoupon?: CashCouponPaymentData;
  creditSale?: {
    customerCode: string;
    walletCode: string;
    decisionReference: string;
    approvalReference?: string;
  };
  allowDrawer?: boolean;
}

export interface ReceiptPreview {
  receiptNo: string;
  ejHtml?: { original: string; copy: string };
  printCount?: number;
  promotions?: Array<{ docNo: string; name: string; discount: number }>;
  docType?: number;
  refDocNo?: string | null;
  depositRefDocNo?: string | null;
  depositAppliedNet?: number;
  depositAppliedAmount?: number;
  issuedAt: string;
  method: PaymentMethod;
  subtotal: number;
  discount: number;
  vat: number;
  total: number;
  lines: Array<CartLine & { fiscal?: { amount: number; vatable: number; vat: number } }>;
  repack?: Array<{
    groupSeq: number;
    productCode: string;
    discountAmount: string;
    composition: Array<{
      unitCode: string;
      factor: string;
      quantity: string;
      unitPrice: string;
      amount: string;
    }>;
  }>;
  remark?: string | null;
  customerName?: string | null;
  customer?: {
    code: string | null;
    name: string | null;
    phone: string | null;
    cardId: string | null;
    email: string | null;
    address?: string | null;
    taxId?: string | null;
  } | null;
  customerPointsPending?: boolean;
  customerPoints?: {
    previous: number;
    used: number;
    earned: number;
    promotion: number;
    balance: number;
  };
  paymentEntries?: PaymentTenderInput[];
  format?: ReceiptFormat;
  branch?: {
    code: string;
    name: string;
    terminal: string | null;
    address: string | null;
    taxRate: number;
    currency: string;
  } | null;
  cashier?: {
    id: string;
    name: string | null;
  };
  salesperson?: {
    id: string;
    name: string | null;
  };
}

export interface SaleUserRef {
  type: "01" | "02" | "03";
  userCode: string;
  userName: string;
}

export type CartLineUserRef = SaleUserRef;

export interface ReceiptFormat {
  agencyCode: string | null;
  merchantName?: string;
  branchCode: string | null;
  posCode: string | null;
  slipMessageCode: string | null;
  logoUrl?: string | null;
  footerImages?: string[];
  sumItemsOnPrint?: boolean;
  productNameMode?: 0 | 1 | 2 | 3;
  productNameWrap?: boolean;
  messages: {
    header: string[];
    footer: string[];
  };
  sections: ReceiptFormatSection[];
  slipProfile?: {
    code: string;
    owner: string;
    paperWidthMm: 58 | 80;
    templateJson: string;
  } | { code: string; unavailable: true };
}

export interface ReceiptFormatSection {
  seq: number;
  code: string;
  name: string;
  fields: ReceiptFormatField[];
}

export interface ReceiptFormatField {
  subCode: string;
  line: number;
  seq: number;
  name: string;
}

export interface RecentOrderSummary {
  docNo: string;
  date: string;
  cashierId: string;
  cashierName: string | null;
  total: number;
  status: "completed" | "draft" | string;
}

export interface BillPrintBillSummary {
  docNo: string;
  date: string;
  docType: number;
  branchCode: string;
  posCode: string | null;
  cashierId: string;
  cashierName: string | null;
  total: number;
  status: "completed" | string;
}

export interface BillPrintSearchResult {
  items: BillPrintBillSummary[];
  page: number;
  pageSize: number;
  total: number;
}

export interface WholesaleCustomer {
  id: string;
  name: string;
  tier: string;
  creditLimit: number;
  outstandingBalance: number;
  route: string;
  contactName: string;
  phone: string;
}

export interface HomeMenuItem {
  sysCode: string;
  page: number | null;
  buttonSizeX: number | null;
  buttonSizeY: number | null;
  callByName: string | null;
  name: string;
  keyboardScreen: string | null;
  keyFunction: string | null;
  licenseStartFinish: string | null;
}

export interface HomeWorkflowMenuItem extends HomeMenuItem {
  groupCode: string;
  userSequence: number | null;
}

export type MenuSurface = "home-action" | "left-nav" | "hidden";

export interface SaleFunctionMenuItem {
  sysCode: string;
  page: number | null;
  userSequence: number | null;
  callByName: string | null;
  name: string;
  keyboardScreen: string | null;
  keyboardGroupName: string | null;
  keyFunction: string | null;
  licenseStartFinish: string | null;
  visible: boolean;
  enabled: boolean;
  disabledReason: string | null;
}

export interface WholesaleDocumentSummary {
  docId: string;
  stage: WholesaleStage;
  customerId: string;
  amount: number;
  requiredDeposit: number;
  reservedItems: number;
  note: string;
}

export interface AppSettings {
  offlineCardAllowed: boolean;
  autoPrintReceipt: boolean;
  compactDensity: boolean;
  printVoidedItems: boolean;
  returnRefundOption: 1 | 2 | 3 | 4;
}

export interface CouponWalletTraceConfig {
  enabled: boolean;
}
export type CouponWalletTraceStatus = "accepted" | "rejected" | "failed";

export interface CouponWalletTraceLogEntry {
  id: string;
  timestamp: string;
  action: string;
  kind: string;
  method: "POST";
  url: string;
  endpoint: string;
  status: CouponWalletTraceStatus;
  httpStatus?: number;
  durationMs: number;
  couponCode: string;
  barcode: string;
  couponDocNo: string;
  docNo: string;
  branchCode: string;
  posCode: string;
  request: unknown;
  response?: unknown;
  message?: string;
  error?: string;
}

export interface CouponWalletTraceLogSummary {
  enabled: boolean;
  total: number;
  logs: CouponWalletTraceLogEntry[];
}
export interface RuntimeUrlEntry {
  id: string;
  label: string;
  url: string;
  source: string;
  sourceDetail: string;
  configCode: string | null;
  envName: string | null;
  urlType: number | null;
  urlTable: string | null;
  urlRefId: string | null;
  status: "ready" | "missing";
  onlineStatus: "online" | "offline" | "unchecked";
  editable: boolean;
  overrideSource: "env" | "config" | "url-object" | "missing";
}

export interface RuntimeUrlSummary {
  generatedAt: string;
  branchCode: string;
  posCode: string;
  urls: RuntimeUrlEntry[];
}

export interface RuntimeUrlUpdateInput {
  masterApiUrl?: string;
  saleApiUrl?: string;
}

export type DocumentRunningActualSource =
  | "history"
  | "document"
  | "temporary-document"
  | "configured-start";

export interface DocumentRunningEntry {
  id: string;
  label: string;
  tableName: string;
  fieldCode: string;
  docType: string;
  formatPattern: string;
  resetKey: string;
  runningLength: number;
  maxRunning: number;
  historyLastRunning: number;
  historyLastDocumentNo: string;
  documentLastRunning: number;
  documentLastDocumentNo: string;
  temporaryLastRunning: number;
  temporaryLastDocumentNo: string;
  actualLastRunning: number;
  actualLastDocumentNo: string;
  actualSource: DocumentRunningActualSource;
  actualSourceLabel: string;
  lastRunning: number;
  nextRunning: number;
  lastDocumentNo: string;
  nextDocumentNo: string;
  updatedAt: string | null;
  editable: boolean;
}

export interface DocumentRunningSummary {
  generatedAt: string;
  agnCode: string;
  branchCode: string;
  posCode: string;
  items: DocumentRunningEntry[];
  voidRunning: { localLastRunning: number; lastRunning: number; nextRunning: number };
}

export interface DocumentRunningUpdateInput {
  values: Record<string, number>;
}

export type DocumentRunningCentralImportStatus =
  | "imported"
  | "local-higher"
  | "not-found";

export interface DocumentRunningCentralImportItem {
  id: string;
  docType: string;
  centralLastRunning: number | null;
  centralLastDocumentNo: string;
  effectiveLastRunning: number;
  effectiveLastDocumentNo: string;
  nextRunning: number;
  status: DocumentRunningCentralImportStatus;
}

export interface DocumentRunningCentralImportResult {
  generatedAt: string;
  agnCode: string;
  branchCode: string;
  posCode: string;
  items: DocumentRunningCentralImportItem[];
  summary: DocumentRunningSummary;
}
export interface PosIdentity {
  /** รหัสบริษัท/ตัวแทนจำหน่าย แก้ไขได้และเป็นค่าว่างได้ */
  agnCode: string;
  /** รหัสสาขา */
  bchCode: string;
  /** รหัสจุดขาย */
  posCode: string;
  /** แหล่งที่มาของค่าปัจจุบัน */
  source: "env" | "db" | "none";
  locked: boolean;
  lockReason: string | null;
}

export type MachineUserSettingCode =
  | "nPS_SaleMode"
  | "tPS_ChnDef"
  | "tPS_PrnModelDef"
  | "nPS_DelayPrint"
  | "nPS_Refund"
  | "nVB_PdtRow";

export interface MachineUserSettingEntry {
  code: MachineUserSettingCode;
  label: string;
  control: "number" | "text" | "sales-channel" | "refund-mode";
  dataType: string | null;
  maxLength: number | null;
  defaultValue: string;
  userValue: string;
  effectiveValue: string;
}
export interface BranchOption {
  branchCode: string;
  branchName: string;
  agencyCode: string | null;
}

export interface TerminalOption {
  branchCode: string;
  posCode: string;
  posName: string;
  displayRows?: number | null;
  displayColumns?: number | null;
  sumScanEnabled: boolean;
}

export type SqliteStoreKey = "XD" | "XU";

export interface SqliteStoreInfo {
  key: SqliteStoreKey;
  code: "AdaAccD" | "AdaAccU";
  label: string;
  path: string;
  purpose: string;
}

export interface SqliteStoreHealth {
  status: "ready" | "damaged";
  message: string;
  checkedAt: string;
}

export interface SqliteTablesResponse {
  store: SqliteStoreInfo;
  health: SqliteStoreHealth;
  tables: SqliteTableInfo[];
}

export interface SqliteTableInfo {
  name: string;
  type: "table" | "view";
  rowCount: number | null;
}

export interface SqliteTableColumn {
  name: string;
  type: string;
  notNull: boolean;
  primaryKey: boolean;
}

export interface SqliteTablePreview {
  store: SqliteStoreInfo;
  table: SqliteTableInfo;
  columns: SqliteTableColumn[];
  rows: Array<Record<string, string | number | null>>;
  limit: number;
}

export type RuntimeSyncMode = "online" | "offline";
export type RuntimeSyncJobStatus = "pending" | "processing" | "blocked" | "completed" | "failed";

export interface RuntimeSyncStatus {
  mode: RuntimeSyncMode;
  pendingCount: number;
  blockedCount: number;
  completedCount: number;
  lastSyncAt: string | null;
  nextAttemptAt: string | null;
}

export interface RuntimeSyncQueueItem {
  id: string;
  type: string;
  entityId: string | null;
  status: RuntimeSyncJobStatus;
  payload: Record<string, unknown>;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RuntimeSyncProcessResult {
  processed: RuntimeSyncQueueItem | null;
  status: RuntimeSyncStatus;
}

export interface SqlServerBootstrapStatus {
  enabled: boolean;
  configured: boolean;
  mode: "temporary-sql-bootstrap";
  message: string;
}

export interface SqlServerSourceTable {
  schema: string;
  name: string;
  targetTableName: string;
  type: "table" | "view";
  rowCount: number | null;
  columnCount: number;
}

export interface SqlServerSourceTablesResponse {
  status: SqlServerBootstrapStatus;
  tables: SqlServerSourceTable[];
}

export interface SqlServerTableSyncResult {
  source: SqlServerSourceTable;
  target: {
    storeKey: SqliteStoreKey;
    tableName: string;
    rowCount: number | null;
  };
  schema: {
    columnCount: number;
    primaryKeyColumns: string[];
    includeData: boolean;
    limit: number | null;
  };
  syncedRows: number;
  mode: "schema-and-data" | "schema-only";
}

export interface SqliteTableDeleteResult {
  store: SqliteStoreInfo;
  tableName: string;
  deleted: boolean;
}
export type PrinterMode = "1" | "2" | "3" | "4";
export type PrinterAgentStatus = "ready" | "unavailable";
export type PrinterAvailability = "installed" | "unavailable" | "agent-offline";

export interface InstalledPrinterQueue {
  name: string;
  isDefault: boolean;
}

export interface PrinterHardwareSetting {
  hardwareCode: string;
  hardwareName: string;
  printerName: string;
  connectionType: string;
  printMode: PrinterMode | "";
  selectedPrinterName: string;
  availability: PrinterAvailability;
}

export interface DocumentPrinterSetting {
  tableName: string;
  fieldCode: string;
  docType: string;
  description: string;
  hardwareCode: string;
  printMode: PrinterMode | "";
  selectedPrinterName: string;
  availability: PrinterAvailability;
  slipProfileCode: string;
  slipProfiles: Array<{ profileCode: string; profileName: string; paperWidthMm: 58 | 80 }>;
}

export interface PrinterSettingsView {
  branchCode: string;
  posCode: string;
  agentStatus: PrinterAgentStatus;
  defaultPrinterName: string;
  installedPrinters: InstalledPrinterQueue[];
  hardware: PrinterHardwareSetting[];
  documents: DocumentPrinterSetting[];
  loadedAt: string;
  slipFormatSync?: { status: "updated" | "unavailable"; count: number; message?: string };
}

export interface PrinterSettingsSaveInput {
  branchCode: string;
  posCode: string;
  hardwareSelections: Array<{ hardwareCode: string; printerName: string; printMode: PrinterMode | "" }>;
  documentBindings: Array<{
    tableName: string;
    fieldCode: string;
    docType: string;
    hardwareCode: string;
    slipProfileCode?: string;
  }>;
}
