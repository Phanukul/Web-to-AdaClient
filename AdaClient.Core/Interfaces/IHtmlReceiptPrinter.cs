namespace AdaClient.Core.Interfaces;

public interface IHtmlReceiptPrinter
{
    Task<(bool Success, string? Error)> PrintAsync(
        string html,
        string? printerName,
        CancellationToken cancellationToken,
        TimeSpan? timeout = null,
        bool requirePhysicalPrinter = false);
}
