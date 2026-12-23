param(
  [string]$Exe = "C:\Users\OG-Ai\AppData\Local\Madium\Bin\Madium.exe",
  [string]$OutDir = "C:\Users\OG-Ai\AppData\Local\Temp\madium_shots",
  [int]$WaitMs = 6000
)

Add-Type -AssemblyName System.Drawing
Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public class W {
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc proc, IntPtr l);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int cmd);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern bool SwitchToThisWindow(IntPtr h, bool fAltTab);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool AttachThreadInput(uint a, uint b, bool attach);
  [DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra);
  [DllImport("kernel32.dll")] public static extern uint GetCurrentThreadId();
  [DllImport("user32.dll")] public static extern IntPtr PrintWindow(IntPtr h, IntPtr hdc, uint flags);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L,T,R,B; }
}
"@
[W]::SetProcessDPIAware() | Out-Null

if (-not (Test-Path $OutDir)) { New-Item -ItemType Directory -Path $OutDir | Out-Null }

# Launch Madium if not running
$proc = Get-Process Madium -ErrorAction SilentlyContinue
if (-not $proc) { Start-Process $Exe -WorkingDirectory (Split-Path $Exe); Start-Sleep -Seconds 4 }

# Find its visible top-level window
# NOTE: delegate callbacks run in their own scope, so += would rebind a local
# copy; use a List and .Add() which mutates the shared object.
$found = New-Object System.Collections.Generic.List[object]
$cb = [W+EnumProc]{
  param($h, $l)
  $p = 0; [W]::GetWindowThreadProcessId($h, [ref]$p) | Out-Null
  if ($p -eq $script:targetPid) {
    $cls = New-Object System.Text.StringBuilder 256
    [W]::GetClassName($h, $cls, 256) | Out-Null
    $vis = [W]::IsWindowVisible($h)
    $r = New-Object W+RECT
    [W]::GetWindowRect($h, [ref]$r) | Out-Null
    if ($vis -and ((($r.R - $r.L) -gt 200) -or [W]::IsIconic($h))) {
      $found.Add([pscustomobject]@{ Hwnd=$h; Class=$cls.ToString(); W=($r.R-$r.L); H=($r.B-$r.T); L=$r.L; T=$r.T })
    }
  }
  return $true
}

$script:targetPid = (Get-Process Madium -ErrorAction SilentlyContinue | Select-Object -First 1).Id
if (-not $script:targetPid) { Write-Output "NO_PROCESS"; exit 1 }
[W]::EnumWindows($cb, [IntPtr]::Zero) | Out-Null

if ($found.Count -eq 0) { Write-Output "NO_WINDOW pid=$($script:targetPid)"; exit 1 }

Write-Output ("WINDOWS: " + ($found | ForEach-Object { "$($_.Hwnd) [$($_.Class)] $($_.W)x$($_.H)" }) -join "; ")

# Capture the largest window (main app, not popups)
$win = $found | Sort-Object { $_.W * $_.H } -Descending | Select-Object -First 1
$h = $win.Hwnd
[W]::ShowWindow($h, 9) | Out-Null   # SW_RESTORE
Start-Sleep -Milliseconds 300

# Force foreground: attach to the current foreground window's thread input and
# fake an Alt keystroke to defeat the foreground lock, then SetForegroundWindow.
$fg = [W]::GetForegroundWindow()
$dummyPid = 0
$fgThread = [W]::GetWindowThreadProcessId($fg, [ref]$dummyPid)   # returns thread id
$myThread = [W]::GetCurrentThreadId()
if ($fgThread -ne $myThread) { [W]::AttachThreadInput($myThread, $fgThread, $true) | Out-Null }
[W]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero)    # ALT down
[W]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero)    # ALT up
[W]::SwitchToThisWindow($h, $true) | Out-Null
[W]::SetForegroundWindow($h) | Out-Null
if ($fgThread -ne $myThread) { [W]::AttachThreadInput($myThread, $fgThread, $false) | Out-Null }
Start-Sleep -Milliseconds 1500

$fgNow = [W]::GetForegroundWindow()
Write-Output ("FOREGROUND: " + $fgNow + " target=" + $h + " match=" + ($fgNow -eq $h))

# Re-query: the window was parked minimized; use its real restored rect.
$r2 = New-Object W+RECT
[W]::GetWindowRect($h, [ref]$r2) | Out-Null
$win.L = $r2.L; $win.T = $r2.T
$win.W = $r2.R - $r2.L; $win.H = $r2.B - $r2.T
if ($win.W -lt 200 -or [W]::IsIconic($h)) {
  Write-Output "STILL_MINIMIZED rect=$($r2.L),$($r2.T) $($win.W)x$($win.H)"
  exit 1
}

$w = $win.W; $hh = $win.H
$bmp = New-Object System.Drawing.Bitmap $w, $hh
$g = [System.Drawing.Graphics]::FromImage($bmp)

# Try screen copy first (reliable for WebView2/Chromium)
$g.CopyFromScreen($win.L, $win.T, 0, 0, $bmp.Size)
$file = Join-Path $OutDir ("screen_{0}x{1}.png" -f $w, $hh)
$bmp.Save($file, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose()
Write-Output ("SAVED " + $file)

# Also try PrintWindow PW_RENDERFULLCONTENT as backup
$bmp2 = New-Object System.Drawing.Bitmap $w, $hh
$g2 = [System.Drawing.Graphics]::FromImage($bmp2)
$hdc = $g2.GetHdc()
[W]::PrintWindow($h, $hdc, 2) | Out-Null
$g2.ReleaseHdc($hdc)
$file2 = Join-Path $OutDir ("printwindow_{0}x{1}.png" -f $w, $hh)
$bmp2.Save($file2, [System.Drawing.Imaging.ImageFormat]::Png)
$g2.Dispose(); $bmp2.Dispose()
Write-Output ("SAVED " + $file2)