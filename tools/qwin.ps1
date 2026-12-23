Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public class W4 {
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] public static extern IntPtr GetWindow(IntPtr h, uint cmd);
  [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr h, int idx);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L,T,R,B; }
}
"@
$h = [IntPtr]3410742
$cls = New-Object System.Text.StringBuilder 256
[W4]::GetClassName($h, $cls, 256) | Out-Null
$txt = New-Object System.Text.StringBuilder 256
[W4]::GetWindowText($h, $txt, 256) | Out-Null
$pid_ = 0
[W4]::GetWindowThreadProcessId($h, [ref]$pid_) | Out-Null
$r = New-Object W4+RECT
[W4]::GetWindowRect($h, [ref]$r) | Out-Null
"hwnd=3410742 class='$($cls)' title='$($txt)' pid=$pid_ vis=$([W4]::IsWindowVisible($h)) rect=$($r.L),$($r.T)-$($r.R),$($r.B) style=0x$([W4]::GetWindowLong($h,-16).ToString('X8')) exstyle=0x$([W4]::GetWindowLong($h,-20).ToString('X8'))"
# walk owner/child chain
$cur = $h
for ($i=0; $i -lt 5; $i++) {
  $cur = [W4]::GetWindow($cur, 4)  # GW_OWNER
  if ($cur -eq [IntPtr]::Zero) { break }
  $c2 = New-Object System.Text.StringBuilder 256
  [W4]::GetClassName($cur, $c2, 256) | Out-Null
  $p2 = 0; [W4]::GetWindowThreadProcessId($cur, [ref]$p2) | Out-Null
  "owner: hwnd=$cur class='$($c2)' pid=$p2 vis=$([W4]::IsWindowVisible($cur))"
}