Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public class W5 {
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
$target = 21044
$sb = New-Object System.Collections.ArrayList
$cb = [W5+EnumProc]{
  param($h, $l)
  $p = 0; [W5]::GetWindowThreadProcessId($h, [ref]$p) | Out-Null
  if ($p -eq $target) {
    $cls = New-Object System.Text.StringBuilder 256
    [W5]::GetClassName($h, $cls, 256) | Out-Null
    $txt = New-Object System.Text.StringBuilder 256
    [W5]::GetWindowText($h, $txt, 256) | Out-Null
    $vis = [W5]::IsWindowVisible($h)
    $r = New-Object W5+RECT
    [W5]::GetWindowRect($h, [ref]$r) | Out-Null
    [void]$sb.Add(("hwnd={0} vis={1} rect={2},{3}-{4},{5} cls='{6}' title='{7}'" -f $h, $vis, $r.L, $r.T, $r.R, $r.B, $cls, $txt))
  }
  return $true
}
[W5]::EnumWindows($cb, [IntPtr]::Zero) | Out-Null
"windows for pid $target : $($sb.Count)"
$sb | ForEach-Object { $_ }