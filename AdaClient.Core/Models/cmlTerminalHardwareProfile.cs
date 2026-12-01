namespace AdaClient.Core.Models;

/// <summary>ค่าฮาร์ดแวร์ที่ resolve ได้สำหรับหนึ่งเทอร์มินัล (หรือค่า default)</summary>
public class cmlTerminalHardwareProfile
{
    public string? tPrinterName { get; set; }
    public string? tPrinterType { get; set; }
    public string? tEdcCom { get; set; }
    public string? tEdcModel { get; set; }
}
