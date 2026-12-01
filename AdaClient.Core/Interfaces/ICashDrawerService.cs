using AdaClient.Core.Models;

namespace AdaClient.Core.Interfaces;

/// <summary>
/// Interface สำหรับการจัดการลิ้นชักเก็บเงิน (Cash Drawer)
/// </summary>
public interface ICashDrawerService
{
    Task<cmlWebSocketResponse> C_PRCoOpenDrawer(cmlWebSocketRequest poRequest);
    Task<cmlWebSocketResponse> C_PRCoGetStatus(cmlWebSocketRequest poRequest);

    /// <summary>เก็บไว้เพื่อความเข้ากันได้ — ไม่จำเป็นหากอ่านสถานะจาก ESC/POS</summary>
    Task<cmlWebSocketResponse> C_PRCoDrawerClosedAck(cmlWebSocketRequest poRequest);
}
