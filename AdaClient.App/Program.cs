using AdaClient.WebSocket;
using System.Security.Cryptography;
using System.Text;
using AdaClient.Core.Models;
using AdaClient.Services.Hardware;
using AdaClient.App.Services;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Newtonsoft.Json.Linq;

namespace AdaClient.App;
internal static class Program
{
    private static async Task Main(string[] args)
    {
        if (args.Contains("--self-test")) { SelfTest(); return; }
        var configPath = Environment.GetEnvironmentVariable("WORKSHOP_CONFIG") ?? Path.Combine(AppContext.BaseDirectory, "hardware-config.json");
        var pipeName = Environment.GetEnvironmentVariable("ADA_CLIENT_PIPE_NAME") ?? throw new InvalidOperationException("Missing pipe name");
        var token = Environment.GetEnvironmentVariable("ADA_CLIENT_SESSION_TOKEN") ?? throw new InvalidOperationException("Missing pipe token");
        var config = new ConfigurationBuilder().AddJsonFile(configPath, false, true).Build();
        var dispatch = await cHardwareRequestHandler.CreateAsync(config);
        if (int.TryParse(Environment.GetEnvironmentVariable("WORKSHOP_PARENT_PID"), out var parentId))
            _ = Task.Run(async () => { try { await System.Diagnostics.Process.GetProcessById(parentId).WaitForExitAsync(); } catch { } Environment.Exit(0); });
        await new cNamedPipeServer().C_PRCxStartAsync(pipeName, token, dispatch);
    }
    private static void SelfTest() {
        if (cNamedPipeServer.TokenEquals("bad", new string('x', 32))) throw new Exception("Token check failed");
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string,string?> { ["Hardware:PrinterName"]="TEST", ["Hardware:DrawerEscPosStatusEnabled"]="false" }).Build();
        var raw = new FakeRaw(); var context = new cHardwareTerminalContext();
        var profiles = new cTerminalHardwareProfileProvider(config, NullLogger<cTerminalHardwareProfileProvider>.Instance);
        var service = new cCashDrawerService(NullLogger<cCashDrawerService>.Instance, raw, context, profiles, config);
        var response = service.C_PRCoOpenDrawer(new cmlWebSocketRequest { tAction="open_drawer", tRequestId=Guid.NewGuid().ToString(), oData=JObject.FromObject(new {openMode="automatic"}) }).GetAwaiter().GetResult();
        if (!response.bSuccess || !raw.Bytes!.SequenceEqual(new byte[]{27,112,48,55,121})) throw new Exception("POS6 default drawer test failed");
        using var bitmap = new System.Drawing.Bitmap(302, 180);
        using (var g = System.Drawing.Graphics.FromImage(bitmap)) { g.Clear(System.Drawing.Color.White); g.FillRectangle(System.Drawing.Brushes.Black, 30, 20, 100, 20); }
        var raster = cEscPosRasterReceipt.Encode(bitmap);
        if (raster.Length < 10) throw new Exception("EJ raster encoder test failed");
        Console.WriteLine("PASS: token validation, original POS6 drawer bytes, original EJ raster encoding (no physical hardware)");
    }
    private sealed class FakeRaw : AdaClient.Core.Interfaces.IRawPrinterHelper {
        public byte[]? Bytes;
        public bool C_PRCbSendBytesToPrinter(string name, byte[] bytes) { Bytes=bytes; return true; }
        public bool C_PRCbTryEscPosRealtimeStatus(string name, byte[] query, int max, int delay, out byte[]? response, out string detail) { response=null; detail="fake"; return false; }
    }
}
