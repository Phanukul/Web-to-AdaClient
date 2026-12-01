using Newtonsoft.Json;

namespace AdaClient.Core.Models;

public class cmlWebSocketRequest
{
    [JsonProperty("action")]
    public string? tAction { get; set; }

    [JsonProperty("requestId")]
    public string? tRequestId { get; set; }

    /// <summary>ระบุเทอร์มินัล/เครื่อง POS — แมปไปที่ Hardware:TerminalProfiles:{id} เมื่อมีหลายเครื่องเชื่อมพร้อมกัน</summary>
    [JsonProperty("terminalId")]
    public string? tTerminalId { get; set; }

    [JsonProperty("data")]
    public dynamic? oData { get; set; }
}

public class cmlWebSocketResponse
{
    [JsonProperty("action")]
    public string? tAction { get; set; }

    [JsonProperty("requestId")]
    public string? tRequestId { get; set; }

    [JsonProperty("success")]
    public bool bSuccess { get; set; }

    [JsonProperty("message")]
    public string? tMessage { get; set; }

    [JsonProperty("data")]
    public dynamic? oData { get; set; }
}
