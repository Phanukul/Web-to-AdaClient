namespace AdaClient.Core.Interfaces;

public interface IRawPrinterHelper
{
    bool C_PRCbSendBytesToPrinter(string ptPrinterName, byte[] paBytes);

    /// <summary>
    /// ส่งคำสั่ง ESC/POS แล้วอ่านไบต์ตอบกลับ (เช่น DLE EOT 1 = สถานะเรียลไทม์) — ขึ้นกับไดรเวอร์ RAW/USB ว่าอ่านคืนได้หรือไม่
    /// </summary>
    bool C_PRCbTryEscPosRealtimeStatus(
        string ptPrinterName,
        byte[] query,
        int readMaxBytes,
        int readDelayMs,
        out byte[]? response,
        out string detail);
}
