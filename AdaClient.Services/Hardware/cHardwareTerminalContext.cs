using AdaClient.Core.Interfaces;

namespace AdaClient.Services.Hardware;

public class cHardwareTerminalContext : IHardwareTerminalContext
{
    public string? CurrentTerminalId { get; set; }
}
