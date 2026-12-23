Add-Type @"
using System;
using System.Runtime.InteropServices;
public class W8 {
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr h);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L,T,R,B; }
}
"@
$h = [IntPtr]265058
$is = [W8]::IsWindow($h)
"exists=$is visible=$([W8]::IsWindowVisible($h)) iconic=$([W8]::IsIconic($h))"
$r = New-Object W8+RECT
[W8]::GetWindowRect($h, [ref]$r) | Out-Null
"rect=$($r.L),$($r.T)-$($r.R),$($r.B)  size=$($r.R-$r.L)x$($r.B-$r.T)"