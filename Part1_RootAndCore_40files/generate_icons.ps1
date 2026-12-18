$ErrorActionPreference = "Stop"

Add-Type -AssemblyName System.Drawing

$srcIconPath = Join-Path $PSScriptRoot "public\app-icon.png"
$playStoreIconPath = Join-Path $PSScriptRoot "dist-android\play-store-assets\app-icon-512x512.png"
if (-not (Test-Path $srcIconPath)) {
    throw "Missing source app icon at: $srcIconPath"
}

try {
    $playDir = Split-Path $playStoreIconPath -Parent
    if (-not (Test-Path $playDir)) {
        New-Item -ItemType Directory -Path $playDir -Force | Out-Null
    }
    Copy-Item $srcIconPath $playStoreIconPath -Force
} catch {
    # Ignore optional play-store sync errors
}

Add-Type -TypeDefinition @"
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class AppIconGenerator {
    public static Bitmap ResizeHighQuality(Bitmap src, int width, int height) {
        Bitmap dst = new Bitmap(width, height, PixelFormat.Format32bppArgb);
        dst.SetResolution(src.HorizontalResolution, src.VerticalResolution);
        using (Graphics g = Graphics.FromImage(dst)) {
            g.CompositingMode = CompositingMode.SourceCopy;
            g.CompositingQuality = CompositingQuality.HighQuality;
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.SmoothingMode = SmoothingMode.HighQuality;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            using (ImageAttributes wrapMode = new ImageAttributes()) {
                wrapMode.SetWrapMode(WrapMode.TileFlipXY);
                Rectangle destRect = new Rectangle(0, 0, width, height);
                g.DrawImage(src, destRect, 0, 0, src.Width, src.Height, GraphicsUnit.Pixel, wrapMode);
            }
        }
        return dst;
    }

    public static Bitmap CreateRoundIcon(Bitmap src, int size) {
        int hiSize = size * 4;
        using (Bitmap hiSrc = ResizeHighQuality(src, hiSize, hiSize))
        using (Bitmap hiRound = new Bitmap(hiSize, hiSize, PixelFormat.Format32bppArgb)) {
            using (Graphics g = Graphics.FromImage(hiRound)) {
                g.Clear(Color.Transparent);
                g.SmoothingMode = SmoothingMode.HighQuality;
                g.PixelOffsetMode = PixelOffsetMode.HighQuality;
                using (GraphicsPath path = new GraphicsPath()) {
                    path.AddEllipse(0, 0, hiSize, hiSize);
                    g.SetClip(path);
                    g.DrawImage(hiSrc, 0, 0, hiSize, hiSize);
                }
            }
            Bitmap dst = new Bitmap(size, size, PixelFormat.Format32bppArgb);
            using (Graphics g2 = Graphics.FromImage(dst)) {
                g2.Clear(Color.Transparent);
                g2.CompositingQuality = CompositingQuality.HighQuality;
                g2.InterpolationMode = InterpolationMode.HighQualityBicubic;
                g2.SmoothingMode = SmoothingMode.HighQuality;
                g2.PixelOffsetMode = PixelOffsetMode.HighQuality;
                g2.DrawImage(hiRound, 0, 0, size, size);
            }
            return dst;
        }
    }

    public static Bitmap CreateAdaptiveForeground(Bitmap src, int fgSize) {
        int innerSize = (int)Math.Round(fgSize * (75.0 / 108.0));
        int pad = (fgSize - innerSize) / 2;
        int maxIdx = pad + innerSize - 1;

        using (Bitmap innerBmp = ResizeHighQuality(src, innerSize, innerSize)) {
            Bitmap dst = new Bitmap(fgSize, fgSize, PixelFormat.Format32bppArgb);

            BitmapData inData = innerBmp.LockBits(new Rectangle(0, 0, innerSize, innerSize), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
            byte[] inBuf = new byte[Math.Abs(inData.Stride) * innerSize];
            Marshal.Copy(inData.Scan0, inBuf, 0, inBuf.Length);
            innerBmp.UnlockBits(inData);

            BitmapData outData = dst.LockBits(new Rectangle(0, 0, fgSize, fgSize), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
            byte[] outBuf = new byte[Math.Abs(outData.Stride) * fgSize];

            int inStride = Math.Abs(inData.Stride);
            int outStride = Math.Abs(outData.Stride);

            for (int y = 0; y < fgSize; y++) {
                int clampedY = y < pad ? pad : (y > maxIdx ? maxIdx : y);
                int sy = clampedY - pad;
                int inRowOffset = sy * inStride;
                int outRowOffset = y * outStride;

                for (int x = 0; x < fgSize; x++) {
                    int clampedX = x < pad ? pad : (x > maxIdx ? maxIdx : x);
                    int sx = clampedX - pad;
                    int inOff = inRowOffset + sx * 4;
                    int outOff = outRowOffset + x * 4;

                    outBuf[outOff]     = inBuf[inOff];
                    outBuf[outOff + 1] = inBuf[inOff + 1];
                    outBuf[outOff + 2] = inBuf[inOff + 2];
                    outBuf[outOff + 3] = 255;
                }
            }

            Marshal.Copy(outBuf, 0, outData.Scan0, outBuf.Length);
            dst.UnlockBits(outData);
            return dst;
        }
    }
}
"@ -ReferencedAssemblies System.Drawing

$resDir = Join-Path $PSScriptRoot "android\app\src\main\res"
$srcBitmap = New-Object System.Drawing.Bitmap($srcIconPath)

$densities = @(
    @{ Folder = "mipmap-mdpi";    Legacy = 48;  Foreground = 108 },
    @{ Folder = "mipmap-hdpi";    Legacy = 72;  Foreground = 162 },
    @{ Folder = "mipmap-xhdpi";   Legacy = 96;  Foreground = 216 },
    @{ Folder = "mipmap-xxhdpi";  Legacy = 144; Foreground = 324 },
    @{ Folder = "mipmap-xxxhdpi"; Legacy = 192; Foreground = 432 }
)

try {
    foreach ($entry in $densities) {
        $targetDir = Join-Path $resDir $entry.Folder
        if (-not (Test-Path $targetDir)) {
            New-Item -ItemType Directory -Path $targetDir -Force | Out-Null
        }

        $legacyBmp = [AppIconGenerator]::ResizeHighQuality($srcBitmap, $entry.Legacy, $entry.Legacy)
        $legacyBmp.Save((Join-Path $targetDir "ic_launcher.png"), [System.Drawing.Imaging.ImageFormat]::Png)
        $legacyBmp.Dispose()

        $roundBmp = [AppIconGenerator]::CreateRoundIcon($srcBitmap, $entry.Legacy)
        $roundBmp.Save((Join-Path $targetDir "ic_launcher_round.png"), [System.Drawing.Imaging.ImageFormat]::Png)
        $roundBmp.Dispose()

        $fgBmp = [AppIconGenerator]::CreateAdaptiveForeground($srcBitmap, $entry.Foreground)
        $fgBmp.Save((Join-Path $targetDir "ic_launcher_foreground.png"), [System.Drawing.Imaging.ImageFormat]::Png)
        $fgBmp.Dispose()

        Write-Host ("Generated icons in {0}: legacy={1}px, foreground={2}px" -f $entry.Folder, $entry.Legacy, $entry.Foreground)
    }
} finally {
    $srcBitmap.Dispose()
}
