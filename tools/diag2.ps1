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
[W2]::SetProcessDPIAware()

$targetPid = (Get-Process Madium -ErrorAction SilentlyContinue | Select-Object -First 1).Id
"targetPid = $targetPid (type $($targetPid.GetType().Name))"

$log = New-Object System.Collections.Generic.List[string]
$cb = [W2+EnumProc]{
  param($h, $l)
  $p = 0; [W2]::GetWindowThreadProcessId($h, [ref]$p) | Out-Null
  $cls = New-Object System.Text.StringBuilder 256
  [W2]::GetClassName($h, $cls, 256) | Out-Null
  $vis = [W2]::IsWindowVisible($h)
  $r = New-Object W2+RECT
  [W2]::GetWindowRect($h, [ref]$r) | Out-Null
  $script:log.Add("hwnd=$h pid=$p class='$($cls)' vis=$vis rect=$($r.L),$($r.T)-$($r.R),$($r.B) match=$($p -eq $targetPid)")
  return $true
}
[W2]::EnumWindows($cb, [IntPtr]::Zero) | Out-Null
"--- enumeration log (first 40) ---"
$log | Select-Object -First 40
"--- madium windows ---"
$log | Where-Object { $_ -match "pid=$targetPid" }