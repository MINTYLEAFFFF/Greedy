Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public class W3 {
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc proc, IntPtr l);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L,T,R,B; }
}
"@
Get-Process | Where-Object { $_.ProcessName -match "madium|tauri|webview" } | ForEach-Object {
  "PROC pid=$($_.Id) name=$($_.ProcessName) started=$($_.StartTime) title='$($_.MainWindowTitle)' hwnd=$($_.MainWindowHandle)"
}
$rows = @()
$cb = [W3+EnumProc]{
  param($h, $l)
  $p = 0; [W3]::GetWindowThreadProcessId($h, [ref]$p) | Out-Null
  $pn = ""
  try { $pn = (Get-Process -Id $p -ErrorAction Stop).ProcessName } catch { $pn = "?" }
  if ($pn -match "madium|tauri|webview") {
    $cls = New-Object System.Text.StringBuilder 256
    [W3]::GetClassName($h, $cls, 256) | Out-Null
    $txt = New-Object System.Text.StringBuilder 256
    [W3]::GetWindowText($h, $txt, 256) | Out-Null
    $vis = [W3]::IsWindowVisible($h)
    $r = New-Object W3+RECT
    [W3]::GetWindowRect($h, [ref]$r) | Out-Null
    $rows += [pscustomobject]@{ Pid_=$p; Vis=$vis; W=($r.R-$r.L); H=($r.B-$r.T); Cls=$cls.ToString(); Txt=$txt.ToString(); Hwnd=$h }
  }
  return $true
}
[W3]::EnumWindows($cb, [IntPtr]::Zero) | Out-Null
"--- windows ---"
$rows | Format-Table -AutoSize | Out-String -Width 250