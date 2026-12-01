using AdaClient.WebSocket;
using System.Security.Cryptography;
using System.Text;
using AdaClient.Core.Models;
using AdaClient.Services.Hardware;
using AdaClient.App.Services;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Newtonsoft.Json.Linq;

namespace AdaClient.App.Services;

internal static class cHardwareRequestHandler
{
    public static async Task<Func<JObject, Task<JObject>>> CreateAsync(IConfiguration config)
    {
        var raw = new cRawPrinterHelper();
        var context = new cHardwareTerminalContext();
        var profiles = new cTerminalHardwareProfileProvider(config, NullLogger<cTerminalHardwareProfileProvider>.Instance);
        var drawer = new cCashDrawerService(NullLogger<cCashDrawerService>.Instance, raw, context, profiles, config);
        var printer = new cHtmlReceiptPrinter(NullLogger<cHtmlReceiptPrinter>.Instance, raw);
        var gate = new SemaphoreSlim(1, 1);
        var cache = new Dictionary<string, JObject>();
        var uncertain = false;
        var dataPath = Environment.GetEnvironmentVariable("WORKSHOP_DATA") ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Pos6HardwareWorkshop");
        Directory.CreateDirectory(dataPath);
        var journal = Path.Combine(dataPath, "adaclient-jobs.json");
        if (File.Exists(journal)) {
            foreach (var entry in JObject.Parse(await File.ReadAllTextAsync(journal)).Properties()) {
                var saved = (JObject)entry.Value;
                if (saved.Value<string>("status") == "pending") saved = Result("unknown", "AdaClient หยุดระหว่างงาน ตรวจอุปกรณ์ก่อนสั่งใหม่");
                cache[entry.Name] = saved;
            }
            uncertain = cache.Values.Any(v => v.Value<string>("status") == "unknown");
        }
        void Save() {
            var temp = journal + ".tmp";
            File.WriteAllText(temp, JObject.FromObject(cache).ToString());
            File.Move(temp, journal, true);
        }
        return async wire => {
                        var payload = wire["payload"] as JObject ?? throw new InvalidOperationException("Missing payload");
                        var id = payload.Value<string>("requestId") ?? "";
                        if (!Guid.TryParseExact(id, "D", out _)) throw new InvalidOperationException("Invalid requestId");
                        if (!await gate.WaitAsync(0)) { return Result("rejected", "อุปกรณ์กำลังทำงาน"); }
                        try {
                            if (cache.TryGetValue(id, out var previous)) { return previous; }
                            if (uncertain) { return Result("unknown", "มีงานไม่ทราบผล ตรวจอุปกรณ์และประวัติก่อนปลดล็อก"); }
                            var kind = wire.Value<string>("kind");
                            var action = payload.Value<string>("action");
                            var print = payload["payload"] as JObject;
                            if (!(kind == "command" && action == "open_drawer") && !(kind == "printJob" && print?.Value<string>("type") == "receipt-reprint")) throw new InvalidOperationException("Unsupported operation");
                            var name = config["Hardware:PrinterName"];
                            if (string.IsNullOrWhiteSpace(name)) throw new InvalidOperationException("Hardware.PrinterName required");
                            if (!new System.Drawing.Printing.PrinterSettings { PrinterName = name }.IsValid) {
                                return Result("rejected", $"ไม่พบ Windows printer queue: {name} กรุณาแก้ Hardware.PrinterName");
                            }
                            cache[id] = Result("pending", "Starting device command"); Save();
                            JObject result;
                            try {
                                if (kind == "command") {
                                    context.CurrentTerminalId = payload.Value<string>("terminalId");
                                    var response = await drawer.C_PRCoOpenDrawer(payload.ToObject<cmlWebSocketRequest>()!);
                                    var data = response.oData == null ? null : JObject.FromObject((object)response.oData);
                                    var code = data?.Value<string>("code");
                                    result = Result(response.bSuccess ? "submitted" : code == "DRAWER_ALREADY_OPEN" ? "already_open" : code is "DRAWER_STATUS_UNKNOWN" or "DRAWER_REASON_REQUIRED" ? "rejected" : "unknown",
                                        response.bSuccess ? "ส่งคำสั่งเปิดลิ้นชักเข้า Windows แล้ว โปรดตรวจอุปกรณ์จริง" : response.tMessage ?? "ไม่ทราบผล");
                                    result["data"] = data;
                                } else {
                                    var html = print!.Value<string>("html") ?? "";
                                    if (html.Length == 0 || html.Length > 500_000) throw new InvalidOperationException("Invalid EJ HTML");
                                    // Same HTML receipt adapter used by POS6's EJ print-job route.
                                    var (ok, error) = await printer.PrintAsync(html, name, CancellationToken.None, requirePhysicalPrinter: true);
                                    result = Result(ok ? "submitted" : "unknown", ok ? "ส่ง EJ เข้า Windows แล้ว โปรดตรวจเอกสารจริง" : error ?? "ไม่ทราบผลการพิมพ์");
                                }
                            } catch (Exception error) { result = Result("unknown", error.Message); }
                            uncertain = result.Value<string>("status") == "unknown";
                            cache[id] = result; Save(); return result;
                        } finally { gate.Release(); }
        };
    }
    private static JObject Result(string status, string message) => new() { ["status"] = status, ["message"] = message };
}
