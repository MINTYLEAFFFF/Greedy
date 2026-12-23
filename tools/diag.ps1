Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public class W9 {
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc proc, IntPtr l);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L,T,R,B; }
}
"@
$all = Get-Process Madium -ErrorAction SilentlyContinue
"Madium processes: " + (($all | ForEach-Object { $_.Id }) -join ", ")

# Which pids own visible top-level windows?
$owners = @{}
$cb = [W9+EnumProc]{
  param($h, $l)
  $p = 0; [W9]::GetWindowThreadProcessId($h, [ref]$p) | Out-Null
  if ($owners.ContainsKey($p)) { $owners[$p] = $owners[$p] + 1 } else { $owners[$p] = 1 }
  return $true
}
[W9]::EnumWindows($cb, [IntPtr]::Zero) | Out-Null
foreach ($k in ($owners.Keys | Sort-Object)) {
  $isMad = ($all | Where-Object { $_.Id -eq $k })
  if ($isMad) { "pid $k owns $($owners[$k]) windows  <- Madium" }
}

# Inspect hwnd 265058 directly
$h = [IntPtr]265058
$p2 = 0; [W9]::GetWindowThreadProcessId($h, [ref]$p2) | Out-Null
$cls = New-Object System.Text.StringBuilder 256
[W9]::GetClassName($h, $cls, 256) | Out-Null
$txt = New-Object System.Text.StringBuilder 256
[W9]::GetWindowText($h, $txt, 256) | Out-Null
$r = New-Object W9+RECT
[W9]::GetWindowRect($h, [ref]$r) | Out-Null
"target hwnd 265058: pid=$p2 class='$($cls)' title='$($txt)' vis=$([W9]::IsWindowVisible($h)) rect=$($r.L),$($r.T)-$($r.R),$($r.B)"