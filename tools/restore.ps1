Add-Type @"
using System;
using System.Runtime.InteropServices;
public class W6 {
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int cmd);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
}
"@
$h = [IntPtr]265058
"isIconic before: $([W6]::IsIconic($h))"
[W6]::ShowWindow($h, 9) | Out-Null   # SW_RESTORE
Start-Sleep -Milliseconds 800
[W6]::SetForegroundWindow($h) | Out-Null
Start-Sleep -Milliseconds 800
"isIconic after: $([W6]::IsIconic($h))"