namespace AdaClient.Core.Interfaces;

/// <summary>บริบทรายการทำงานต่อคำสั่ง — ใช้แยกเทอร์มินัลเมื่อมีหลายเครื่องเชื่อมพร้อมกัน</summary>
public interface IHardwareTerminalContext
{
    string? CurrentTerminalId { get; set; }
}
