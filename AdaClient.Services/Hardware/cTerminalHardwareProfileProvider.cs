using AdaClient.Core.Interfaces;
using AdaClient.Core.Models;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace AdaClient.Services.Hardware;

public class cTerminalHardwareProfileProvider : ITerminalHardwareProfileProvider
{
    private readonly IConfiguration oW_Config;
    private readonly ILogger<cTerminalHardwareProfileProvider> oW_Logger;

    public cTerminalHardwareProfileProvider(
        IConfiguration poConfig,
        ILogger<cTerminalHardwareProfileProvider> poLogger)
    {
        oW_Config = poConfig;
        oW_Logger = poLogger;
    }

    public cmlTerminalHardwareProfile C_GEToResolve(string? ptTerminalId)
    {
        var oDef = new cmlTerminalHardwareProfile
        {
            tPrinterName = oW_Config.GetValue<string>("Hardware:PrinterName", "POS-Printer"),
            tPrinterType = oW_Config["Hardware:PrinterType"] ?? oW_Config["Hardware:PrinterModel"] ?? oW_Config["Hardware:DrawerPrinterType"],
            tEdcCom = oW_Config["Hardware:EDC_COM"] ?? oW_Config.GetValue<string>("Hardware:EdcPort", "COM1"),
            tEdcModel = oW_Config.GetValue<string>("Hardware:EdcModel", "KASIKORN")
        };

        if (string.IsNullOrWhiteSpace(ptTerminalId))
            return oDef;

        var oSec = oW_Config.GetSection($"Hardware:TerminalProfiles:{ptTerminalId}");
        if (!oSec.Exists())
        {
            oW_Logger.LogWarning(
                "ไม่พบ Hardware:TerminalProfiles:{TerminalId} — ใช้ค่า Hardware default",
                ptTerminalId);
            return oDef;
        }

        return new cmlTerminalHardwareProfile
        {
            tPrinterName = oSec["PrinterName"] ?? oDef.tPrinterName,
            tPrinterType = oSec["PrinterType"] ?? oSec["PrinterModel"] ?? oSec["DrawerPrinterType"] ?? oDef.tPrinterType,
            tEdcCom = oSec["EDC_COM"] ?? oSec["EdcPort"] ?? oDef.tEdcCom,
            tEdcModel = oSec["EdcModel"] ?? oDef.tEdcModel
        };
    }
}
