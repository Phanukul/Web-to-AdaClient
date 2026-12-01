using System.Drawing;
using System.Drawing.Printing;
using System.Globalization;
using System.Text.Json;
using System.Windows.Forms;
using AdaClient.Core.Interfaces;
using Microsoft.Extensions.Logging;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace AdaClient.App.Services;

/// <summary>Prints the same HTML shown in StoreFront directly to the Windows printer queue.</summary>
public sealed class cHtmlReceiptPrinter : IHtmlReceiptPrinter
{
    private readonly ILogger<cHtmlReceiptPrinter> oW_Logger;
    private readonly IRawPrinterHelper oW_RawPrinter;

    public cHtmlReceiptPrinter(ILogger<cHtmlReceiptPrinter> poLogger, IRawPrinterHelper poRawPrinter)
    {
        oW_Logger = poLogger;
        oW_RawPrinter = poRawPrinter;
    }

    public async Task<(bool Success, string? Error)> PrintAsync(
        string html,
        string? printerName,
        CancellationToken cancellationToken,
        TimeSpan? printTimeout = null,
        bool requirePhysicalPrinter = false)
    {
        if (string.IsNullOrWhiteSpace(html))
            return (false, "Print job has no HTML content");

        string selectedPrinter;
        try
        {
            selectedPrinter = string.IsNullOrWhiteSpace(printerName)
                ? new PrinterSettings().PrinterName
                : printerName.Trim();
            var printerSettings = new PrinterSettings { PrinterName = selectedPrinter };
            if (!printerSettings.IsValid)
                return (false, $"Printer '{selectedPrinter}' is not installed");
            if (requirePhysicalPrinter && (
                selectedPrinter.Contains("Print to PDF", StringComparison.OrdinalIgnoreCase)
                || selectedPrinter.Contains("XPS Document Writer", StringComparison.OrdinalIgnoreCase)
                || selectedPrinter.Contains("Adobe PDF", StringComparison.OrdinalIgnoreCase)))
                return (false, $"Physical receipt printer is not configured (selected: {selectedPrinter})");
        }
        catch (Exception ex)
        {
            oW_Logger.LogError(ex, "Unable to inspect the Windows printer queue");
            return (false, ex.Message);
        }

        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        var effectiveTimeout = printTimeout ?? TimeSpan.FromSeconds(90);
        timeout.CancelAfter(effectiveTimeout);
        var completion = new TaskCompletionSource<(bool Success, string? Error)>(
            TaskCreationOptions.RunContinuationsAsynchronously);
        var thread = new Thread(() => C_PRCxRunPrintWindow(html, selectedPrinter, completion, timeout.Token))
        {
            IsBackground = true,
            Name = "AdaClient HTML receipt printer"
        };
        thread.SetApartmentState(ApartmentState.STA);
        thread.Start();

        try
        {
            return await completion.Task.WaitAsync(timeout.Token);
        }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            oW_Logger.LogError("HTML printing timed out for printer {Printer}", selectedPrinter);
            return (false, $"Printer did not respond within {effectiveTimeout.TotalSeconds:0} seconds");
        }
    }

    private void C_PRCxRunPrintWindow(
        string html,
        string printerName,
        TaskCompletionSource<(bool Success, string? Error)> completion,
        CancellationToken cancellationToken)
    {
        try
        {
            using var form = new Form
            {
                ShowInTaskbar = false,
                StartPosition = FormStartPosition.Manual,
                Location = new System.Drawing.Point(-32000, -32000),
                Width = 800,
                Height = 1000,
                Text = "AdaClient print renderer"
            };
            using var browser = new WebView2 { Dock = DockStyle.Fill };
            form.Controls.Add(browser);

            using var cancellation = cancellationToken.Register(() =>
            {
                try
                {
                    if (form.IsHandleCreated)
                        form.BeginInvoke((Action)(() => form.Close()));
                }
                catch (InvalidOperationException) { }
            });

            form.Shown += async (_, _) =>
            {
                try
                {
                    var dataFolder = Path.Combine(
                        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                        "AdaStoreFront", "PrinterWebView2");
                    Directory.CreateDirectory(dataFolder);
                    var environment = await CoreWebView2Environment.CreateAsync(userDataFolder: dataFolder);
                    await browser.EnsureCoreWebView2Async(environment);

                    var navigation = new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);
                    void OnNavigation(object? sender, CoreWebView2NavigationCompletedEventArgs args)
                    {
                        browser.CoreWebView2.NavigationCompleted -= OnNavigation;
                        navigation.TrySetResult(args.IsSuccess);
                    }
                    browser.CoreWebView2.NavigationCompleted += OnNavigation;
                    browser.NavigateToString(html);
                    if (!await navigation.Task || cancellationToken.IsCancellationRequested)
                    {
                        completion.TrySetResult((false, "Unable to render receipt HTML"));
                        return;
                    }

                    await browser.CoreWebView2.ExecuteScriptAsync("document.fonts.ready");
                    for (var attempt = 0; attempt < 40 && !cancellationToken.IsCancellationRequested; attempt++)
                    {
                        var imagesReady = await browser.CoreWebView2.ExecuteScriptAsync(
                            "Array.from(document.images).every(image => image.complete)");
                        if (imagesReady == "true") break;
                        await Task.Delay(200, cancellationToken);
                    }
                    // Chromium stretches the body to the hidden renderer's 1000px viewport,
                    // even when a receipt only occupies a few lines. Measure the rendered
                    // body children instead so the custom roll length follows the document.
                    var heightJson = await browser.CoreWebView2.ExecuteScriptAsync(
                        "(() => { const rootTop = document.documentElement.getBoundingClientRect().top; " +
                        "const bodyStyle = getComputedStyle(document.body); " +
                        "const bottom = Math.max(0, ...Array.from(document.body.children, child => { " +
                        "const rect = child.getBoundingClientRect(); const style = getComputedStyle(child); " +
                        "return rect.bottom - rootTop + (parseFloat(style.marginBottom) || 0); })); " +
                        "return Math.ceil(bottom + (parseFloat(bodyStyle.paddingBottom) || 0) + " +
                        "(parseFloat(bodyStyle.marginBottom) || 0)); })()");
                    var heightPixels = double.TryParse(heightJson, NumberStyles.Float,
                        CultureInfo.InvariantCulture, out var parsedHeight) &&
                        double.IsFinite(parsedHeight) && parsedHeight > 0
                            ? parsedHeight
                            : 96;

                    AppContext.TryGetSwitch("AdaClient.ForceRawReceipt", out var forceRawReceipt);
                    var captureForSnagit = printerName.Contains("Snagit", StringComparison.OrdinalIgnoreCase);
                    if (forceRawReceipt || printerName.Contains("TM-T82II", StringComparison.OrdinalIgnoreCase)
                        || captureForSnagit)
                    {
                        // Receipt5 can substitute its fixed roll-paper length for a
                        // WebView2 custom page. RAW raster uses the rendered content
                        // length and leaves paper advance/cut to ESC/POS instead.
                        const int captureTailPixels = 96;
                        const int minimumClearTailPixels = 48;
                        const int maximumCaptureHeight = 16000;
                        var captureHeight = Math.Max(96, (int)Math.Ceiling(heightPixels + captureTailPixels));
                        await browser.CoreWebView2.ExecuteScriptAsync(
                            "document.documentElement.style.backgroundColor = 'white'; " +
                            "document.body.style.backgroundColor = 'white'");

                        // Resizing the viewport can reflow a receipt. Confirm that the
                        // barcode and every body child fit before capturing. The raster
                        // encoder discards this blank capture tail, so it adds no paper.
                        double renderedBottom = 0;
                        for (var attempt = 0; attempt < 4; attempt++)
                        {
                            if (captureHeight > maximumCaptureHeight)
                            {
                                completion.TrySetResult((false, "Receipt is too long for raster printing"));
                                return;
                            }

                            form.ClientSize = new Size(302, captureHeight);
                            await browser.CoreWebView2.ExecuteScriptAsync(
                                "new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))");
                            var bottomJson = await browser.CoreWebView2.ExecuteScriptAsync(
                                "(() => { const rootTop = document.documentElement.getBoundingClientRect().top; " +
                                "const bodyStyle = getComputedStyle(document.body); " +
                                "const childrenBottom = Math.max(0, ...Array.from(document.body.children, child => { " +
                                "const rect = child.getBoundingClientRect(); const style = getComputedStyle(child); " +
                                "return rect.bottom - rootTop + (parseFloat(style.marginBottom) || 0); })); " +
                                "const barcode = document.querySelector('.barcode .code128'); " +
                                "const barcodeBottom = barcode ? barcode.getBoundingClientRect().bottom - rootTop : 0; " +
                                "return Math.ceil(Math.max(childrenBottom + (parseFloat(bodyStyle.paddingBottom) || 0) + " +
                                "(parseFloat(bodyStyle.marginBottom) || 0), barcodeBottom)); })()");
                            if (!double.TryParse(bottomJson, NumberStyles.Float,
                                    CultureInfo.InvariantCulture, out renderedBottom) ||
                                !double.IsFinite(renderedBottom) || renderedBottom <= 0)
                            {
                                completion.TrySetResult((false, "Unable to measure receipt content"));
                                return;
                            }

                            if (browser.ClientSize.Height - renderedBottom >= minimumClearTailPixels)
                                break;
                            captureHeight = (int)Math.Ceiling(renderedBottom + captureTailPixels);
                        }

                        var requiredCaptureHeight = (int)Math.Ceiling(renderedBottom + captureTailPixels);
                        if (requiredCaptureHeight > maximumCaptureHeight)
                        {
                            completion.TrySetResult((false, "Receipt is too long for raster printing"));
                            return;
                        }

                        var viewportFits = browser.ClientSize.Height - renderedBottom >= minimumClearTailPixels;
                        if (!viewportFits)
                            oW_Logger.LogInformation(
                                "Capturing receipt beyond the renderer viewport: viewport={ViewportHeight}px content={ContentHeight:F0}px",
                                browser.ClientSize.Height, renderedBottom);
                        using var image = viewportFits
                            ? await C_FNCoCaptureViewport(browser.CoreWebView2)
                            : await C_FNCoCaptureBeyondViewport(browser.CoreWebView2, requiredCaptureHeight);
                        if (image.Height - renderedBottom < minimumClearTailPixels)
                        {
                            completion.TrySetResult((false, "Receipt barcode is outside the capture area"));
                            return;
                        }
                        if (C_FNCbCaptureEndsWithInk(image))
                        {
                            completion.TrySetResult((false, "Receipt capture clipped the barcode"));
                            return;
                        }
                        if (captureForSnagit)
                        {
                            if (!C_PRCbHasVisibleReceiptContent(image))
                                throw new InvalidOperationException("Rendered receipt is blank; the print job was not sent.");
                            oW_Logger.LogInformation("Printing raster receipt to {Printer}: capture={Width}x{Height}px",
                                printerName, image.Width, image.Height);
                            C_PRCxPrintRasterToWindowsQueue(printerName, image);
                            completion.TrySetResult((true, null));
                            return;
                        }
                        var bytes = cEscPosRasterReceipt.Encode(image);
                        oW_Logger.LogInformation(
                            "Printing RAW raster receipt to {Printer}: content={ContentHeight:F0}px capture={Width}x{Height}px bytes={Bytes}",
                            printerName, heightPixels, image.Width, image.Height, bytes.Length);
                        completion.TrySetResult(oW_RawPrinter.C_PRCbSendBytesToPrinter(printerName, bytes)
                            ? (true, null)
                            : (false, "Windows printer queue rejected RAW receipt"));
                        return;
                    }

                    var settings = environment.CreatePrintSettings();
                    settings.PrinterName = printerName;
                    settings.ShouldPrintHeaderAndFooter = false;
                    settings.ShouldPrintBackgrounds = true;
                    settings.MarginTop = 0;
                    settings.MarginBottom = 0;
                    settings.MarginLeft = 0;
                    settings.MarginRight = 0;
                    settings.MediaSize = CoreWebView2PrintMediaSize.Custom;
                    settings.Orientation = CoreWebView2PrintOrientation.Portrait;
                    settings.PageWidth = 80.0 / 25.4;
                    // A short 80 mm document may measure less than 80 mm tall. Keep
                    // the custom sheet taller than it is wide so the driver cannot
                    // treat a cash deposit slip as a landscape page.
                    settings.PageHeight = Math.Max(settings.PageWidth + 0.05,
                        heightPixels / 96.0 + 0.2);
                    oW_Logger.LogInformation(
                        "Printing portrait receipt to {Printer}: width={PageWidth:F2}in height={PageHeight:F2}in content={ContentHeight:F0}px",
                        printerName, settings.PageWidth, settings.PageHeight, heightPixels);

                    var status = await browser.CoreWebView2.PrintAsync(settings);
                    completion.TrySetResult(status == CoreWebView2PrintStatus.Succeeded
                        ? (true, null)
                        : (false, $"Printer returned {status}"));
                }
                catch (Exception ex)
                {
                    oW_Logger.LogError(ex, "HTML printing failed on {Printer}", printerName);
                    completion.TrySetResult((false, ex.Message));
                }
                finally
                {
                    form.Close();
                }
            };

            Application.Run(form);
            completion.TrySetResult((false, "Printer window closed before the print job completed"));
        }
        catch (Exception ex)
        {
            oW_Logger.LogError(ex, "Unable to start HTML print renderer");
            completion.TrySetResult((false, ex.Message));
        }
    }

    private static async Task<Bitmap> C_FNCoCaptureViewport(CoreWebView2 browser)
    {
        using var capture = new MemoryStream();
        await browser.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, capture);
        if (AppContext.GetData("AdaClient.RawCapturePath") is string capturePath)
            File.WriteAllBytes(capturePath, capture.ToArray());
        capture.Position = 0;
        using var decoded = new Bitmap(capture);
        return new Bitmap(decoded);
    }

    private static async Task<Bitmap> C_FNCoCaptureBeyondViewport(CoreWebView2 browser, int height)
    {
        // A hidden WinForms window may be capped at the monitor height. CDP
        // captures document coordinates without stretching that window.
        var widthJson = await browser.ExecuteScriptAsync("window.innerWidth");
        if (!double.TryParse(widthJson, NumberStyles.Float, CultureInfo.InvariantCulture,
                out var width) || !double.IsFinite(width) || width < 80)
            throw new InvalidOperationException("Unable to measure receipt capture width");

        await browser.ExecuteScriptAsync(
            $"document.body.style.minHeight = '{height}px'; " +
            "document.documentElement.style.backgroundColor = 'white'; " +
            "document.body.style.backgroundColor = 'white'");
        await browser.ExecuteScriptAsync(
            "new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))");

        var parameters = JsonSerializer.Serialize(new
        {
            format = "png",
            captureBeyondViewport = true,
            clip = new { x = 0, y = 0, width = (int)Math.Ceiling(width), height, scale = 1 },
        });
        var resultJson = await browser.CallDevToolsProtocolMethodAsync("Page.captureScreenshot", parameters);
        using var result = JsonDocument.Parse(resultJson);
        var base64 = result.RootElement.GetProperty("data").GetString();
        if (string.IsNullOrEmpty(base64))
            throw new InvalidOperationException("Unable to capture receipt beyond the viewport");
        var bytes = Convert.FromBase64String(base64);
        if (AppContext.GetData("AdaClient.RawCapturePath") is string capturePath)
            File.WriteAllBytes(capturePath, bytes);
        using var capture = new MemoryStream(bytes);
        using var decoded = new Bitmap(capture);
        return new Bitmap(decoded);
    }

    private static bool C_FNCbCaptureEndsWithInk(Bitmap image)
    {
        // The last capture rows must be blank. Dark pixels here indicate that
        // Chromium clipped content despite the DOM measurement above.
        for (var y = Math.Max(0, image.Height - 8); y < image.Height; y++)
        {
            for (var x = 0; x < image.Width; x += 4)
            {
                var color = image.GetPixel(x, y);
                if ((color.R * 299 + color.G * 587 + color.B * 114) / 1000 < 175)
                    return true;
            }
        }
        return false;
    }

    private static void C_PRCxPrintRasterToWindowsQueue(string printerName, Bitmap image)
    {
        using var document = new PrintDocument();
        document.PrintController = new StandardPrintController();
        document.PrinterSettings.PrinterName = printerName;
        if (!document.PrinterSettings.IsValid)
            throw new InvalidOperationException($"Printer '{printerName}' is not ready.");
        document.DocumentName = "AdaStoreFront receipt";
        document.DefaultPageSettings.Margins = new Margins(12, 12, 12, 12);
        var sourceY = 0;
        document.PrintPage += (_, page) =>
        {
            if (page.Graphics == null) throw new InvalidOperationException("Printer graphics are unavailable.");
            var bounds = page.MarginBounds;
            var targetWidth = Math.Min(bounds.Width, 315); // 80 mm in hundredths of an inch.
            var scale = targetWidth / (float)image.Width;
            var sourceHeight = Math.Min(image.Height - sourceY,
                Math.Max(1, (int)Math.Floor(bounds.Height / scale)));
            page.Graphics.DrawImage(image,
                new RectangleF(bounds.Left, bounds.Top, targetWidth, sourceHeight * scale),
                new Rectangle(0, sourceY, image.Width, sourceHeight), GraphicsUnit.Pixel);
            sourceY += sourceHeight;
            page.HasMorePages = sourceY < image.Height;
        };
        document.Print();
    }

    private static bool C_PRCbHasVisibleReceiptContent(Bitmap image)
    {
        for (var y = 0; y < image.Height; y += 2)
        for (var x = 0; x < image.Width; x += 2)
        {
            var pixel = image.GetPixel(x, y);
            if (pixel.A > 64 && (pixel.R < 200 || pixel.G < 200 || pixel.B < 200))
                return true;
        }
        return false;
    }
}
