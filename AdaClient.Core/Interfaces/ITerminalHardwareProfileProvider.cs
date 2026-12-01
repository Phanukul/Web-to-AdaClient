using AdaClient.Core.Models;

namespace AdaClient.Core.Interfaces;

public interface ITerminalHardwareProfileProvider
{
    /// <summary>ถ้า ptTerminalId ว่าง หรือไม่มีใน TerminalProfiles จะใช้ค่า Hardware ระดับราก</summary>
    cmlTerminalHardwareProfile C_GEToResolve(string? ptTerminalId);
}
