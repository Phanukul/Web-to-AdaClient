using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;

namespace AdaClient.App.Services;

/// <summary>Converts an 80 mm HTML capture to ESC/POS graphics for TM-T82II.</summary>
internal static class cEscPosRasterReceipt
{
    // The TM-T82II can be configured for a 546-dot print area. Stay inside it
    // even when the printer/driver is in that mode (68 bytes = 544 dots).
    private const int PrintWidthDots = 544;
    private const int BytesPerRow = PrintWidthDots / 8;
    private const int RowsPerBand = 384;
    private const int BlankRunToFeed = 24;

    public static byte[] Encode(Bitmap capture)
    {
        if (capture.Width < 80 || capture.Height < 1)
            throw new ArgumentException("Receipt capture has an invalid size", nameof(capture));

        // Keep the HTML document's 70 mm content while removing only the
        // unprintable 4 mm on either side of the 80 mm capture.
        var cropLeft = (int)Math.Round(capture.Width * 4.0 / 80.0);
        var cropWidth = (int)Math.Round(capture.Width * 72.0 / 80.0);
        var bitmapHeight = (int)Math.Ceiling(capture.Height * (double)PrintWidthDots / cropWidth);
        using var bitmap = new Bitmap(PrintWidthDots, bitmapHeight, PixelFormat.Format24bppRgb);
        using (var graphics = Graphics.FromImage(bitmap))
        {
            graphics.Clear(Color.White);
            graphics.InterpolationMode = InterpolationMode.HighQualityBicubic;
            graphics.PixelOffsetMode = PixelOffsetMode.HighQuality;
            graphics.DrawImage(capture,
                new Rectangle(0, 0, PrintWidthDots, bitmapHeight),
                new Rectangle(cropLeft, 0, cropWidth, capture.Height),
                GraphicsUnit.Pixel);
        }

        var raster = new byte[BytesPerRow * bitmapHeight];
        var rowHasInk = new bool[bitmapHeight];
        var inkDots = 0;
        for (var y = 0; y < bitmapHeight; y++)
        {
            for (var x = 0; x < PrintWidthDots; x++)
            {
                var color = bitmap.GetPixel(x, y);
                var luminance = (color.R * 299 + color.G * 587 + color.B * 114) / 1000;
                if (luminance >= 175) continue;
                raster[y * BytesPerRow + x / 8] |= (byte)(0x80 >> (x % 8));
                rowHasInk[y] = true;
                inkDots++;
            }
        }

        var lastInkRow = Array.FindLastIndex(rowHasInk, hasInk => hasInk);
        if (lastInkRow < 0)
            throw new InvalidOperationException("Receipt capture is blank");
        if (inkDots > PrintWidthDots * (lastInkRow + 1) * 0.6)
            throw new InvalidOperationException("Receipt capture is mostly black");

        using var output = new MemoryStream();
        output.Write(new byte[] { 0x1B, 0x40, 0x1B, 0x61, 0x00 }); // init, left align
        var row = 0;
        while (row <= lastInkRow)
        {
            var blankEnd = row;
            while (blankEnd <= lastInkRow && !rowHasInk[blankEnd]) blankEnd++;
            if (blankEnd - row >= BlankRunToFeed)
            {
                FeedDots(output, blankEnd - row);
                row = blankEnd;
                continue;
            }

            var bandEnd = Math.Min(row + RowsPerBand, lastInkRow + 1);
            for (var candidate = row + 1; candidate < bandEnd; candidate++)
            {
                if (rowHasInk[candidate]) continue;
                var end = candidate;
                while (end < bandEnd && !rowHasInk[end]) end++;
                if (end - candidate >= BlankRunToFeed)
                {
                    bandEnd = candidate;
                    break;
                }
                candidate = end - 1;
            }

            var rows = bandEnd - row;
            var dataLength = BytesPerRow * rows;
            var parameterLength = 10 + dataLength;
            // GS ( L fn 112: store raster graphics in the print buffer.
            output.Write(new byte[] { 0x1D, 0x28, 0x4C,
                (byte)parameterLength, (byte)(parameterLength >> 8),
                0x30, 0x70, 0x30, 0x01, 0x01, 0x31,
                (byte)(PrintWidthDots & 0xff), (byte)(PrintWidthDots >> 8),
                (byte)rows, (byte)(rows >> 8) });
            output.Write(raster, row * BytesPerRow, dataLength);
            output.Write(new byte[] { 0x1D, 0x28, 0x4C, 0x02, 0x00, 0x30, 0x32 }); // fn 50: print buffer
            row = bandEnd;
        }

        // GS V feeds to the cutter itself. A preceding LF creates needless
        // paper between successive close-shift documents.
        output.Write(new byte[] { 0x1D, 0x56, 0x42, 0x00 }); // partial cut
        return output.ToArray();
    }

    private static void FeedDots(Stream output, int dots)
    {
        while (dots > 0)
        {
            var feed = Math.Min(dots, 255);
            output.Write(new byte[] { 0x1B, 0x4A, (byte)feed }); // ESC J
            dots -= feed;
        }
    }
}
