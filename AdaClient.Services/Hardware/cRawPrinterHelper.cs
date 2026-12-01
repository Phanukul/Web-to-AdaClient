using System;
using System.Runtime.InteropServices;
using System.Threading;
using AdaClient.Core.Interfaces;

namespace AdaClient.Services.Hardware;

public class cRawPrinterHelper : IRawPrinterHelper
{
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Ansi)]
    public class DOCINFOA
    {
        [MarshalAs(UnmanagedType.LPStr)]
        public string pDocName = default!;
        [MarshalAs(UnmanagedType.LPStr)]
        public string pOutputFile = default!;
        [MarshalAs(UnmanagedType.LPStr)]
        public string pDataType = default!;
    }

    [DllImport("winspool.Drv", EntryPoint = "OpenPrinterA", SetLastError = true, CharSet = CharSet.Ansi, ExactSpelling = true, CallingConvention = CallingConvention.StdCall)]
    public static extern bool OpenPrinter([MarshalAs(UnmanagedType.LPStr)] string szPrinter, out IntPtr hPrinter, IntPtr pd);

    [DllImport("winspool.Drv", EntryPoint = "ClosePrinter", SetLastError = true, ExactSpelling = true, CallingConvention = CallingConvention.StdCall)]
    public static extern bool ClosePrinter(IntPtr hPrinter);

    [DllImport("winspool.Drv", EntryPoint = "StartDocPrinterA", SetLastError = true, CharSet = CharSet.Ansi, ExactSpelling = true, CallingConvention = CallingConvention.StdCall)]
    public static extern bool StartDocPrinter(IntPtr hPrinter, Int32 level, [In, MarshalAs(UnmanagedType.LPStruct)] DOCINFOA di);

    [DllImport("winspool.Drv", EntryPoint = "EndDocPrinter", SetLastError = true, ExactSpelling = true, CallingConvention = CallingConvention.StdCall)]
    public static extern bool EndDocPrinter(IntPtr hPrinter);

    [DllImport("winspool.Drv", EntryPoint = "StartPagePrinter", SetLastError = true, ExactSpelling = true, CallingConvention = CallingConvention.StdCall)]
    public static extern bool StartPagePrinter(IntPtr hPrinter);

    [DllImport("winspool.Drv", EntryPoint = "EndPagePrinter", SetLastError = true, ExactSpelling = true, CallingConvention = CallingConvention.StdCall)]
    public static extern bool EndPagePrinter(IntPtr hPrinter);

    [DllImport("winspool.Drv", EntryPoint = "WritePrinter", SetLastError = true, ExactSpelling = true, CallingConvention = CallingConvention.StdCall)]
    public static extern bool WritePrinter(IntPtr hPrinter, IntPtr pBytes, Int32 dwCount, out Int32 dwWritten);

    [DllImport("winspool.Drv", EntryPoint = "ReadPrinter", SetLastError = true, ExactSpelling = true, CallingConvention = CallingConvention.StdCall)]
    public static extern bool ReadPrinter(IntPtr hPrinter, IntPtr pBuf, int cbBuf, out int pNoBytesRead);

    public bool C_PRCbSendBytesToPrinter(string ptPrinterName, byte[] paBytes)
    {
        IntPtr hPrinter = new IntPtr(0);
        var di = new DOCINFOA();
        bool bSuccess = false;

        di.pDocName = "AdaClient RAW document";
        di.pDataType = "RAW";

        int nLength = paBytes.Length;
        IntPtr pUnmanagedBytes = Marshal.AllocCoTaskMem(nLength);
        Marshal.Copy(paBytes, 0, pUnmanagedBytes, nLength);

        try
        {
            if (OpenPrinter(ptPrinterName.Normalize(), out hPrinter, IntPtr.Zero))
            {
                if (StartDocPrinter(hPrinter, 1, di))
                {
                    if (StartPagePrinter(hPrinter))
                    {
                        bSuccess = WritePrinter(hPrinter, pUnmanagedBytes, nLength, out int dwWritten)
                            && dwWritten == nLength;
                        EndPagePrinter(hPrinter);
                    }
                    EndDocPrinter(hPrinter);
                }
                ClosePrinter(hPrinter);
            }
        }
        finally
        {
            Marshal.FreeCoTaskMem(pUnmanagedBytes);
        }

        return bSuccess;
    }

    public bool C_PRCbTryEscPosRealtimeStatus(
        string ptPrinterName,
        byte[] query,
        int readMaxBytes,
        int readDelayMs,
        out byte[]? response,
        out string detail)
    {
        response = null;
        detail = "";
        if (readMaxBytes < 1)
            readMaxBytes = 16;

        IntPtr hPrinter = IntPtr.Zero;
        IntPtr pQuery = IntPtr.Zero;
        IntPtr pRead = IntPtr.Zero;

        try
        {
            pQuery = Marshal.AllocCoTaskMem(query.Length);
            Marshal.Copy(query, 0, pQuery, query.Length);
            pRead = Marshal.AllocCoTaskMem(readMaxBytes);

            if (!OpenPrinter(ptPrinterName.Normalize(), out hPrinter, IntPtr.Zero))
            {
                detail = "OpenPrinter failed";
                return false;
            }

            var di = new DOCINFOA { pDocName = "AdaClient RAW status", pDataType = "RAW" };
            if (!StartDocPrinter(hPrinter, 1, di))
            {
                detail = "StartDocPrinter failed, Win32=" + Marshal.GetLastWin32Error();
                return false;
            }

            try
            {
                if (!StartPagePrinter(hPrinter))
                {
                    detail = "StartPagePrinter failed, Win32=" + Marshal.GetLastWin32Error();
                    return false;
                }

                try
                {
                    if (!WritePrinter(hPrinter, pQuery, query.Length, out _))
                    {
                        detail = "WritePrinter(status query) failed, Win32=" + Marshal.GetLastWin32Error();
                        return false;
                    }

                    if (readDelayMs > 0)
                        Thread.Sleep(readDelayMs);

                    if (!ReadPrinter(hPrinter, pRead, readMaxBytes, out int nRead))
                    {
                        detail = "ReadPrinter failed, Win32=" + Marshal.GetLastWin32Error();
                        return false;
                    }

                    if (nRead <= 0)
                    {
                        detail =
                            "ReadPrinter returned 0 bytes — ไดรเวอร์/สปูลเลอร์อาจไม่รองรับการอ่านสถานะย้อนกลับ";
                        return false;
                    }

                    response = new byte[nRead];
                    Marshal.Copy(pRead, response, 0, nRead);
                    return true;
                }
                finally
                {
                    try
                    {
                        EndPagePrinter(hPrinter);
                    }
                    catch
                    {
                        // ignore
                    }
                }
            }
            finally
            {
                try
                {
                    EndDocPrinter(hPrinter);
                }
                catch
                {
                    // ignore
                }
            }
        }
        finally
        {
            if (pQuery != IntPtr.Zero)
                Marshal.FreeCoTaskMem(pQuery);
            if (pRead != IntPtr.Zero)
                Marshal.FreeCoTaskMem(pRead);
            if (hPrinter != IntPtr.Zero)
            {
                try
                {
                    ClosePrinter(hPrinter);
                }
                catch
                {
                    // ignore
                }
            }
        }
    }
}
