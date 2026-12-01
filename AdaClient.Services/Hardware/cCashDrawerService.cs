using System.Threading;
using AdaClient.Core.Interfaces;
using AdaClient.Core.Models;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Newtonsoft.Json.Linq;

namespace AdaClient.Services.Hardware;

public class cCashDrawerService : ICashDrawerService
{
    private const string tC_ProcessCode = "PMC-CASH-DRAWER";
    private const string tC_OpenDrawerEventCode = "004";
    private const string tC_ManualReasonGroupCode = "006";

    private readonly ILogger<cCashDrawerService> oW_Logger;
    private readonly IRawPrinterHelper oW_RawPrinter;
    private readonly IHardwareTerminalContext oW_TermCtx;
    private readonly ITerminalHardwareProfileProvider oW_Profile;
    private readonly IConfiguration oW_Config;

    public cCashDrawerService(
        ILogger<cCashDrawerService> poLogger,
        IRawPrinterHelper poRawPrinter,
        IHardwareTerminalContext poTermCtx,
        ITerminalHardwareProfileProvider poProfile,
        IConfiguration poConfig)
    {
        oW_Logger = poLogger;
        oW_RawPrinter = poRawPrinter;
        oW_TermCtx = poTermCtx;
        oW_Profile = poProfile;
        oW_Config = poConfig;
    }

    private string C_GEToPrinterName()
    {
        var o = oW_Profile.C_GEToResolve(oW_TermCtx.CurrentTerminalId);
        return string.IsNullOrWhiteSpace(o.tPrinterName) ? "POS-Printer" : o.tPrinterName;
    }

    private string C_GEToPrinterType()
    {
        var o = oW_Profile.C_GEToResolve(oW_TermCtx.CurrentTerminalId);
        return C_GETtNormalizePrinterType(
            o.tPrinterType ??
            oW_Config["Hardware:PrinterType"] ??
            oW_Config["Hardware:PrinterModel"] ??
            oW_Config["Hardware:DrawerPrinterType"]);
    }

    public async Task<cmlWebSocketResponse> C_PRCoOpenDrawer(cmlWebSocketRequest poRequest)
    {
        var tPrinter = C_GEToPrinterName();
        var tPrinterType = C_GEToPrinterType();
        var tTerm = oW_TermCtx.CurrentTerminalId;
        var oDrawerContext = C_GEToDrawerOpenContext(poRequest.oData);
        try
        {
            if (oDrawerContext.bManualOpen && string.IsNullOrWhiteSpace(oDrawerContext.tReasonCode))
            {
                return new cmlWebSocketResponse
                {
                    tAction = poRequest.tAction,
                    tRequestId = poRequest.tRequestId,
                    bSuccess = false,
                    tMessage = "Manual cash drawer open requires a reason code.",
                    oData = new
                    {
                        code = "DRAWER_REASON_REQUIRED",
                        processCode = tC_ProcessCode,
                        eventCode = tC_OpenDrawerEventCode,
                        openMode = oDrawerContext.tOpenMode,
                        reasonGroupCode = oDrawerContext.tReasonGroupCode
                    }
                };
            }

            var bForce = C_PRCbTryGetForce(poRequest.oData);
            var bStatusEnabled = oW_Config.GetValue("Hardware:DrawerEscPosStatusEnabled", true);

            bool? pinBefore = null;
            string? tStatusDetail = null;
            string? statusBytesHex = null;

            if (bStatusEnabled && !bForce)
            {
                pinBefore = C_PRCoTryGetDrawerPinOpen(tPrinter, out tStatusDetail!, out statusBytesHex);
                if (pinBefore == true)
                {
                    oW_Logger.LogInformation(
                        "C_PRCoOpenDrawer: Skipped kick — drawer pin reports OPEN (terminal={Terminal})",
                        tTerm ?? "default");
                    return new cmlWebSocketResponse
                    {
                        tAction = poRequest.tAction,
                        tRequestId = poRequest.tRequestId,
                        bSuccess = false,
                        tMessage =
                            "ลิ้นชักเปิดอยู่ (ตรวจสอบจากสถานะ ESC/POS) — ไม่ส่งคำสั่งเปิดซ้ำ",
                        oData = new
                        {
                            code = "DRAWER_ALREADY_OPEN",
                            statusDetail = tStatusDetail,
                            statusBytesHex,
                            hint = "ส่ง data.force=true เฉพาะเมื่อจำเป็นต้องบังคับ kick ทั้งที่สถานะรายงานว่าเปิด"
                        }
                    };
                }

                if (pinBefore == null &&
                    oW_Config.GetValue("Hardware:DrawerBlockOpenWhenStatusUnknown", false))
                {
                    oW_Logger.LogWarning(
                        "C_PRCoOpenDrawer: Blocked — status unknown and DrawerBlockOpenWhenStatusUnknown=true");
                    return new cmlWebSocketResponse
                    {
                        tAction = poRequest.tAction,
                        tRequestId = poRequest.tRequestId,
                        bSuccess = false,
                        tMessage =
                            "อ่านสถานะลิ้นชักจากเครื่องพิมพ์ไม่ได้ — ไม่สั่งเปิด (ตั้งค่า DrawerBlockOpenWhenStatusUnknown หรือใช้ data.force)",
                        oData = new
                        {
                            code = "DRAWER_STATUS_UNKNOWN",
                            statusDetail = tStatusDetail,
                            hint =
                                "ตรวจสอบไดรเวอร์ RAW/USB; หรือตั้ง Hardware:DrawerEscPosStatusEnabled=false เพื่อสั่ง kick โดยไม่ตรวจ (ไม่แนะนำ)"
                        }
                    };
                }
            }

            if (pinBefore == null && !bForce)
            {
                oW_Logger.LogWarning(
                    "C_PRCoOpenDrawer: สถานะลิ้นชักไม่ทราบแน่ชัด — จะสั่ง kick ต่อเพราะ DrawerBlockOpenWhenStatusUnknown=false; " +
                    "ถ้าไม่ต้องการให้สั่งเมื่ออ่านสถานะไม่ได้ ให้ตั้ง Hardware:DrawerBlockOpenWhenStatusUnknown=true");
            }
            else if (pinBefore == false)
            {
                oW_Logger.LogInformation(
                    "C_PRCoOpenDrawer: สถานะรายงานว่าปิด — สั่ง kick (ถ้าลิ้นชักจริงเปิดอยู่ ให้ดู statusBytesHex / ปรับ DrawerStatusByteIndex หรือ DrawerOpenBitInverted)");
            }

            oW_Logger.LogInformation(
                "C_PRCoOpenDrawer: Opening drawer on {Printer} type {PrinterType} for {ReqId} (terminal={Terminal}, force={Force})",
                (object)tPrinter,
                (object)tPrinterType,
                (object)(poRequest.tRequestId ?? ""),
                (object)(tTerm ?? "default"),
                (object)bForce);

            var abKick = C_GETaDrawerKickCommand(tPrinterType);

            bool bSuccess = await Task.Run(() => oW_RawPrinter.C_PRCbSendBytesToPrinter(tPrinter, abKick));

            object? oAuditTrail = bSuccess ? C_GEToDrawerAuditTrail(oDrawerContext) : null;
            var oExtra = new
            {
                processCode = tC_ProcessCode,
                eventCode = tC_OpenDrawerEventCode,
                openMode = oDrawerContext.tOpenMode,
                reasonGroupCode = oDrawerContext.tReasonGroupCode,
                reasonCode = oDrawerContext.tReasonCode,
                printerName = tPrinter,
                printerType = tPrinterType,
                terminalId = tTerm,
                kickCommand = abKick.Select(b => (int)b).ToArray(),
                drawerEscPosStatusEnabled = bStatusEnabled,
                drawerPinOpenBeforeKick = pinBefore,
                statusDetail = tStatusDetail,
                statusBytesHex,
                auditTrail = oAuditTrail
            };

            return new cmlWebSocketResponse
            {
                tAction = poRequest.tAction,
                tRequestId = poRequest.tRequestId,
                bSuccess = bSuccess,
                tMessage = bSuccess ? "Drawer opened." : "Failed to send open drawer command.",
                oData = oExtra
            };
        }
        catch (Exception ex)
        {
            oW_Logger.LogError(ex, "C_PRCoOpenDrawer: Error {ReqId}", poRequest.tRequestId);
            return new cmlWebSocketResponse
            {
                tAction = poRequest.tAction,
                tRequestId = poRequest.tRequestId,
                bSuccess = false,
                tMessage = "Internal error: " + ex.Message
            };
        }
    }

    /// <summary> true = เปิด, false = ปิด, null = ไม่ทราบ </summary>
    private bool? C_PRCoTryGetDrawerPinOpen(
        string tPrinter,
        out string statusDetail,
        out string? statusBytesHex)
    {
        statusDetail = "";
        statusBytesHex = null;
        var hexQ = oW_Config["Hardware:DrawerStatusQueryHex"] ?? "100401";
        var query = C_GEToBytesFromHex(hexQ);
        if (query == null || query.Length == 0)
        {
            statusDetail = "ค่า Hardware:DrawerStatusQueryHex ไม่ถูกต้อง";
            return null;
        }

        var readMax = oW_Config.GetValue("Hardware:DrawerStatusReadMaxBytes", 8);
        var baseDelay = oW_Config.GetValue("Hardware:DrawerStatusReadDelayMs", 50);
        var delayStep = oW_Config.GetValue("Hardware:DrawerStatusReadDelayStepMs", 50);
        var attempts = Math.Max(1, oW_Config.GetValue("Hardware:DrawerStatusQueryAttempts", 3));
        var pauseBetween = oW_Config.GetValue("Hardware:DrawerStatusRetryPauseMs", 30);

        byte[]? response = null;
        string detail = "";
        for (var attempt = 0; attempt < attempts; attempt++)
        {
            var delay = baseDelay + attempt * delayStep;
            if (attempt > 0)
                Thread.Sleep(pauseBetween);

            if (!oW_RawPrinter.C_PRCbTryEscPosRealtimeStatus(
                    tPrinter,
                    query,
                    readMax,
                    delay,
                    out response,
                    out detail))
            {
                statusDetail = $"ครั้งที่ {attempt + 1}/{attempts}: {detail}";
                if (attempt == attempts - 1)
                    return null;
                continue;
            }

            if (response == null || response.Length == 0)
            {
                statusDetail = $"ครั้งที่ {attempt + 1}/{attempts}: ได้ response ว่าง";
                if (attempt == attempts - 1)
                    return null;
                continue;
            }

            break;
        }

        if (response is null || response.Length == 0)
        {
            statusDetail = "ไม่ได้รับข้อมูลสถานะหลังลองครบทุกครั้ง";
            return null;
        }

        statusBytesHex = BitConverter.ToString(response).Replace("-", "", StringComparison.Ordinal);
        var idx = oW_Config.GetValue("Hardware:DrawerStatusByteIndex", 0);
        // Cash Drawer มักอยู่ที่บิต 2 ของไบต์สถานะ (mask 0x04 = 4): 0 = ปิด, 1 = เปิด
        // ปรับ DrawerOpenBitMask / DrawerOpenBitInverted ใน appsettings ถ้ารุ่นเครื่องกลับความหมายบิต
        var mask = oW_Config.GetValue("Hardware:DrawerOpenBitMask", 4);
        if (idx < 0 || idx >= response.Length)
        {
            statusDetail = $"ข้อมูลสถานะสั้นเกินไป (ต้องการ index {idx})";
            return null;
        }

        var bitOn = (response[idx] & mask) != 0;
        var inverted = oW_Config.GetValue("Hardware:DrawerOpenBitInverted", false);
        var isOpen = inverted ? !bitOn : bitOn;
        statusDetail =
            $"byte[{idx}]=0x{response[idx]:X2}, mask=0x{mask:X}, inverted={inverted} => open={isOpen}";
        return isOpen;
    }

    private static byte[]? C_GEToBytesFromHex(string? hex)
    {
        if (string.IsNullOrWhiteSpace(hex))
            return null;
        var t = hex.Replace(" ", "", StringComparison.Ordinal).Trim();
        if (t.Length % 2 != 0)
            return null;
        var a = new byte[t.Length / 2];
        for (var i = 0; i < a.Length; i++)
            a[i] = Convert.ToByte(t.Substring(i * 2, 2), 16);
        return a;
    }

    public async Task<cmlWebSocketResponse> C_PRCoGetStatus(cmlWebSocketRequest poRequest)
    {
        await Task.CompletedTask;
        var tTerm = oW_TermCtx.CurrentTerminalId;
        var tPrinter = C_GEToPrinterName();
        var bEn = oW_Config.GetValue("Hardware:DrawerEscPosStatusEnabled", true);
        bool? pinOpen = null;
        string? detail = null;
        string? hex = null;
        if (bEn)
            pinOpen = C_PRCoTryGetDrawerPinOpen(tPrinter, out detail!, out hex);

        return new cmlWebSocketResponse
        {
            tAction = poRequest.tAction,
            tRequestId = poRequest.tRequestId,
            bSuccess = true,
            tMessage = pinOpen switch
            {
                true => "Drawer pin: OPEN (ESC/POS).",
                false => "Drawer pin: CLOSED (ESC/POS).",
                _ => bEn
                    ? "Drawer: could not read ESC/POS status — see data.statusDetail."
                    : "DrawerEscPosStatusEnabled=false — ไม่ได้ตรวจสถานะจากเครื่องพิมพ์."
            },
            oData = new
            {
                printerName = tPrinter,
                terminalId = tTerm,
                drawerEscPosStatusEnabled = bEn,
                drawerPinOpen = pinOpen,
                statusDetail = detail,
                statusBytesHex = hex
            }
        };
    }

    public async Task<cmlWebSocketResponse> C_PRCoDrawerClosedAck(cmlWebSocketRequest poRequest)
    {
        await Task.CompletedTask;
        return new cmlWebSocketResponse
        {
            tAction = poRequest.tAction,
            tRequestId = poRequest.tRequestId,
            bSuccess = true,
            tMessage =
                "ไม่มีการล็อกตามเวลาแล้ว — สถานะลิ้นชักอ่านจาก ESC/POS; action นี้จึงไม่จำเป็น (เก็บไว้เพื่อความเข้ากันได้กับ client เก่า)",
            oData = new { code = "DRAWER_CLOSED_ACK_LEGACY" }
        };
    }

    private static byte[] C_GETaDrawerKickCommand(string? ptPrinterType)
    {
        var tPrinterType = C_GETtNormalizePrinterType(ptPrinterType);
        return tPrinterType switch
        {
            "TMU950" => new byte[] { 27, 112, 48, 19, 10 },
            "STAR" => new byte[] { 27, 7, 11, 55, 7 },
            _ => new byte[] { 27, 112, 48, 55, 121 }
        };
    }

    private static string C_GETtNormalizePrinterType(string? ptPrinterType)
    {
        if (string.IsNullOrWhiteSpace(ptPrinterType))
            return "DEFAULT";

        var t = ptPrinterType.Trim().Replace("-", "", StringComparison.Ordinal)
            .Replace("_", "", StringComparison.Ordinal)
            .Replace(" ", "", StringComparison.Ordinal)
            .ToUpperInvariant();

        if (t.Contains("TMU950", StringComparison.Ordinal))
            return "TMU950";
        if (t.Contains("STAR", StringComparison.Ordinal))
            return "STAR";
        return string.IsNullOrWhiteSpace(t) ? "DEFAULT" : t;
    }

    private static cmlDrawerOpenContext C_GEToDrawerOpenContext(object? oData)
    {
        var oJo = C_GEToJObject(oData);
        var tRequestedMode = C_GETtJsonString(oJo, "openMode") ?? C_GETtJsonString(oJo, "trigger");
        var bManual = C_PRCbIsManualOpen(tRequestedMode);
        return new cmlDrawerOpenContext
        {
            bManualOpen = bManual,
            tOpenMode = bManual ? "manual" : "automatic",
            tReasonGroupCode = C_GETtJsonString(oJo, "reasonGroupCode") ?? (bManual ? tC_ManualReasonGroupCode : ""),
            tReasonCode = C_GETtJsonString(oJo, "reasonCode"),
            tOperatorCode = C_GETtJsonString(oJo, "operatorCode"),
            tBranchCode = C_GETtJsonString(oJo, "branchCode"),
            tPosCode = C_GETtJsonString(oJo, "posCode"),
            tShiftCode = C_GETtJsonString(oJo, "shiftCode"),
            nShiftSequence = C_GETnJsonInt(oJo, "shiftSequence")
        };
    }

    private static object C_GEToDrawerAuditTrail(cmlDrawerOpenContext poContext)
    {
        return new
        {
            table = "TPSTShiftEvent",
            FTBchCode = poContext.tBranchCode,
            FTPosCode = poContext.tPosCode,
            FTShfCode = poContext.tShiftCode,
            FNSdtSeqNo = poContext.nShiftSequence,
            FDHisDateTime = DateTime.Now.ToString("O"),
            FTEvnCode = tC_OpenDrawerEventCode,
            FNSvnQty = 1,
            FCSvnAmt = 0m,
            FTRsnCode = poContext.tReasonCode,
            FTSvnApvCode = poContext.tOperatorCode
        };
    }

    private static bool C_PRCbIsManualOpen(string? ptOpenMode)
    {
        if (string.IsNullOrWhiteSpace(ptOpenMode))
            return false;

        var t = ptOpenMode.Trim().Replace("-", "_", StringComparison.Ordinal).ToLowerInvariant();
        return t is "manual" or "manual_open" or "open_drawer_manual";
    }

    private static JObject C_GEToJObject(object? oData)
    {
        if (oData is null)
            return new JObject();
        if (oData is JObject oJo)
            return oJo;
        try
        {
            return JObject.FromObject(oData);
        }
        catch
        {
            return new JObject();
        }
    }

    private static string? C_GETtJsonString(JObject poData, string ptName)
    {
        var oTok = poData[ptName];
        if (oTok == null || oTok.Type == JTokenType.Null)
            return null;
        var tValue = oTok.ToString().Trim();
        return string.IsNullOrWhiteSpace(tValue) ? null : tValue;
    }

    private static int? C_GETnJsonInt(JObject poData, string ptName)
    {
        var oTok = poData[ptName];
        if (oTok == null || oTok.Type == JTokenType.Null)
            return null;
        if (oTok.Type == JTokenType.Integer)
            return oTok.Value<int>();
        return int.TryParse(oTok.ToString(), out var nValue) ? nValue : null;
    }

    private sealed class cmlDrawerOpenContext
    {
        public bool bManualOpen { get; set; }
        public string tOpenMode { get; set; } = "automatic";
        public string tReasonGroupCode { get; set; } = "";
        public string? tReasonCode { get; set; }
        public string? tOperatorCode { get; set; }
        public string? tBranchCode { get; set; }
        public string? tPosCode { get; set; }
        public string? tShiftCode { get; set; }
        public int? nShiftSequence { get; set; }
    }
    private static bool C_PRCbTryGetForce(object? oData)
    {
        var oJo = C_GEToJObject(oData);
        var oTok = oJo["force"];
        if (oTok == null || oTok.Type == JTokenType.Null)
            return false;
        if (oTok.Type == JTokenType.Boolean)
            return oTok.Value<bool>();
        return string.Equals(oTok.ToString(), "true", StringComparison.OrdinalIgnoreCase);
    }
}
