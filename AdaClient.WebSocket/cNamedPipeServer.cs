using System.IO.Pipes;
using System.Security.Cryptography;
using System.Text;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;

namespace AdaClient.WebSocket;

// POS6 AdaClientPipe/1 transport, trimmed to command and printJob.
// Workshop adds bounded reads and same-user ACL. Business logic stays in App/Services.
public sealed class cNamedPipeServer
{
    public async Task C_PRCxStartAsync(string pipeName, string token, Func<JObject, Task<JObject>> dispatch, CancellationToken cancellation = default)
    {
        if (token.Length < 32) throw new InvalidOperationException("Pipe token too short");
        var announced = false;
        while (!cancellation.IsCancellationRequested)
        {
            var pipe = new NamedPipeServerStream(pipeName, PipeDirection.InOut, 8, PipeTransmissionMode.Byte, PipeOptions.Asynchronous | PipeOptions.CurrentUserOnly);
            if (!announced) { Console.WriteLine("AdaClient ready (Named Pipe)"); announced = true; }
            await pipe.WaitForConnectionAsync(cancellation);
            _ = Task.Run(async () => {
                using (pipe)
                using (var reader = new StreamReader(pipe, new UTF8Encoding(false)))
                using (var writer = new StreamWriter(pipe, new UTF8Encoding(false)) { AutoFlush = true })
                {
                    try
                    {
                        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(15));
                        var wire = JObject.Parse(await ReadBoundedLine(reader, timeout.Token));
                        if (wire.Value<string>("protocol") != "AdaClientPipe/1" || !TokenEquals(wire.Value<string>("token"), token))
                        {
                            await writer.WriteLineAsync(new JObject { ["ok"] = false, ["status"] = 401, ["message"] = "Unauthorized" }.ToString(Formatting.None)); return;
                        }
                        var result = await dispatch(wire);
                        await Reply(writer, result);
                    }
                    catch (Exception error)
                    {
                        try { await Reply(writer, new JObject { ["status"] = "unknown", ["message"] = error.Message }); } catch { }
                    }
                }
            }, CancellationToken.None);
        }
    }
    public static bool TokenEquals(string? provided, string expected) => provided != null && CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(provided), Encoding.UTF8.GetBytes(expected));
    private static Task Reply(StreamWriter writer, JObject result) => writer.WriteLineAsync(new JObject { ["ok"] = true, ["status"] = 200, ["body"] = result }.ToString(Formatting.None));
    private static async Task<string> ReadBoundedLine(StreamReader reader, CancellationToken token)
    {
        var text = new StringBuilder(); var chars = new char[4096];
        while (text.Length < 600_000)
        {
            var n = await reader.ReadAsync(chars.AsMemory(), token);
            if (n == 0) throw new IOException("Pipe closed");
            var newline = Array.IndexOf(chars, '\n', 0, n);
            text.Append(chars, 0, newline < 0 ? n : newline);
            if (newline >= 0) return text.ToString();
        }
        throw new IOException("Request too large");
    }
}
