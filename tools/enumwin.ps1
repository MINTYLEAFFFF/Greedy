Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public class W2 {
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
$script:pid_ = 21044
$rows = @()
$cb = [W2+EnumProc]{
  param($h, $l)
  $p = 0; [W2]::GetWindowThreadProcessId($h, [ref]$p) | Out-Null
  if ($p -eq $script:pid_) {
    $cls = New-Object System.Text.StringBuilder 256
    [W2]::GetClassName($h, $cls, 256) | Out-Null
    $txt = New-Object System.Text.StringBuilder 256
    [W2]::GetWindowText($h, $txt, 256) | Out-Null
    $vis = [W2]::IsWindowVisible($h)
    $r = New-Object W2+RECT
    [W2]::GetWindowRect($h, [ref]$r) | Out-Null
    $rows += [pscustomobject]@{ Hwnd=$h; Vis=$vis; W=($r.R-$r.L); H=($r.B-$r.T); Cls=$cls.ToString(); Txt=$txt.ToString() }
  }
  return $true
}
[W2]::EnumWindows($cb, [IntPtr]::Zero) | Out-Null
$rows | Format-Table -AutoSize | Out-String -Width 200